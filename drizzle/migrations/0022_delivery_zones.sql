CREATE TABLE public.delivery_countries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_en text NOT NULL,
  name_ar text NOT NULL DEFAULT '',
  is_enabled boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.delivery_cities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  country_id uuid NOT NULL REFERENCES public.delivery_countries(id) ON DELETE CASCADE,
  name_en text NOT NULL,
  name_ar text NOT NULL DEFAULT '',
  is_enabled boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.delivery_areas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id uuid NOT NULL REFERENCES public.delivery_cities(id) ON DELETE CASCADE,
  name_en text NOT NULL,
  name_ar text NOT NULL DEFAULT '',
  fee numeric(10,2) NOT NULL DEFAULT 0 CHECK (fee >= 0),
  is_enabled boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX delivery_cities_country_id_idx ON public.delivery_cities (country_id, sort_order);
CREATE INDEX delivery_areas_city_id_idx ON public.delivery_areas (city_id, sort_order);

GRANT SELECT ON public.delivery_countries, public.delivery_cities, public.delivery_areas TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.delivery_countries, public.delivery_cities, public.delivery_areas TO authenticated;
GRANT ALL ON public.delivery_countries, public.delivery_cities, public.delivery_areas TO service_role;

ALTER TABLE public.delivery_countries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_areas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public read enabled" ON public.delivery_countries FOR SELECT TO anon USING (is_enabled);
CREATE POLICY "read enabled or admin" ON public.delivery_countries FOR SELECT TO authenticated USING (is_enabled OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "admin insert" ON public.delivery_countries FOR INSERT TO authenticated WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "admin update" ON public.delivery_countries FOR UPDATE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))) WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "admin delete" ON public.delivery_countries FOR DELETE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

CREATE POLICY "public read enabled" ON public.delivery_cities FOR SELECT TO anon USING (is_enabled);
CREATE POLICY "read enabled or admin" ON public.delivery_cities FOR SELECT TO authenticated USING (is_enabled OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "admin insert" ON public.delivery_cities FOR INSERT TO authenticated WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "admin update" ON public.delivery_cities FOR UPDATE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))) WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "admin delete" ON public.delivery_cities FOR DELETE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

CREATE POLICY "public read enabled" ON public.delivery_areas FOR SELECT TO anon USING (is_enabled);
CREATE POLICY "read enabled or admin" ON public.delivery_areas FOR SELECT TO authenticated USING (is_enabled OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "admin insert" ON public.delivery_areas FOR INSERT TO authenticated WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "admin update" ON public.delivery_areas FOR UPDATE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))) WITH CHECK ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "admin delete" ON public.delivery_areas FOR DELETE TO authenticated USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));

-- Start with what the store delivers to today.
INSERT INTO public.delivery_countries (id, name_en, name_ar, sort_order)
VALUES ('0a000000-0000-4000-8000-000000000001', 'United Arab Emirates', 'الإمارات العربية المتحدة', 0);

WITH e(name_en, name_ar, pos) AS (VALUES
  ('Abu Dhabi', 'أبوظبي', 0), ('Dubai', 'دبي', 1), ('Sharjah', 'الشارقة', 2), ('Ajman', 'عجمان', 3),
  ('Umm Al Quwain', 'أم القيوين', 4), ('Ras Al Khaimah', 'رأس الخيمة', 5), ('Fujairah', 'الفجيرة', 6)
), fees AS (
  SELECT delivery_fees AS f FROM public.store_settings WHERE id = 1
), c AS (
  INSERT INTO public.delivery_cities (country_id, name_en, name_ar, sort_order, is_enabled)
  SELECT '0a000000-0000-4000-8000-000000000001', e.name_en, e.name_ar, e.pos,
         COALESCE((SELECT f ? e.name_en FROM fees), true)
  FROM e
  RETURNING id, name_en
)
INSERT INTO public.delivery_areas (city_id, name_en, name_ar, fee)
SELECT c.id, 'All areas', 'جميع المناطق',
       COALESCE((SELECT GREATEST((f ->> c.name_en)::numeric, 0) FROM fees), 25)
FROM c;

ALTER TABLE public.orders ADD COLUMN country text;

CREATE OR REPLACE FUNCTION public.create_order_with_stock(p_order jsonb, p_items jsonb)
 RETURNS TABLE(order_number text, access_token uuid)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_order_id uuid;
BEGIN
  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'INSUFFICIENT_STOCK';
  END IF;

  -- Serialize retries of the same browser checkout before touching inventory.
  IF NULLIF(p_order->>'checkout_key', '') IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(p_order->>'checkout_key', 0));
    RETURN QUERY
    SELECT o.order_number, o.access_token
    FROM public.orders o
    WHERE o.checkout_key = (p_order->>'checkout_key')::uuid
      AND o.phone_normalized = p_order->>'phone_normalized';
    IF FOUND THEN
      RETURN;
    END IF;
    -- The key belongs to an order placed with other details: never hand out its access code.
    IF EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.checkout_key = (p_order->>'checkout_key')::uuid
    ) THEN
      RAISE EXCEPTION 'CHECKOUT_KEY_CONFLICT';
    END IF;
  END IF;

  PERFORM p.id
  FROM public.products p
  WHERE p.id IN (
    SELECT (item->>'product_id')::uuid
    FROM jsonb_array_elements(p_items) AS item
  )
  ORDER BY p.id
  FOR UPDATE;

  IF EXISTS (
    WITH requested AS (
      SELECT
        (item->>'product_id')::uuid AS product_id,
        SUM((item->>'quantity')::integer)::integer AS quantity
      FROM jsonb_array_elements(p_items) AS item
      GROUP BY (item->>'product_id')::uuid
    )
    SELECT 1
    FROM requested r
    LEFT JOIN public.products p ON p.id = r.product_id
    WHERE p.id IS NULL
      OR NOT p.is_published
      OR NOT p.in_stock
      OR p.stock_quantity < r.quantity
      OR r.quantity <= 0
  ) THEN
    RAISE EXCEPTION 'INSUFFICIENT_STOCK';
  END IF;

  WITH requested AS (
    SELECT
      (item->>'product_id')::uuid AS product_id,
      SUM((item->>'quantity')::integer)::integer AS quantity
    FROM jsonb_array_elements(p_items) AS item
    GROUP BY (item->>'product_id')::uuid
  )
  UPDATE public.products p
  SET
    stock_quantity = p.stock_quantity - r.quantity,
    in_stock = (p.stock_quantity - r.quantity) > 0,
    updated_at = now()
  FROM requested r
  WHERE p.id = r.product_id;

  INSERT INTO public.orders (
    customer_name, phone, phone_normalized, email, country, emirate, area, address,
    delivery_notes, payment_method, payment_status, subtotal, delivery_fee,
    total, lang, inventory_reserved, checkout_key
  )
  SELECT
    p_order->>'customer_name', p_order->>'phone', p_order->>'phone_normalized',
    NULLIF(p_order->>'email', ''), NULLIF(p_order->>'country', ''),
    p_order->>'emirate', p_order->>'area',
    p_order->>'address', NULLIF(p_order->>'delivery_notes', ''),
    p_order->>'payment_method', 'pending',
    (p_order->>'subtotal')::numeric, (p_order->>'delivery_fee')::numeric,
    (p_order->>'total')::numeric, p_order->>'lang', true,
    NULLIF(p_order->>'checkout_key', '')::uuid
  RETURNING id INTO v_order_id;

  INSERT INTO public.order_items (
    order_id, product_id, product_name, variant_name, image_url, unit_price, quantity
  )
  SELECT
    v_order_id,
    (item->>'product_id')::uuid,
    item->>'product_name',
    NULLIF(item->>'variant_name', ''),
    NULLIF(item->>'image_url', ''),
    (item->>'unit_price')::numeric,
    (item->>'quantity')::integer
  FROM jsonb_array_elements(p_items) AS item;

  RETURN QUERY
  SELECT o.order_number, o.access_token
  FROM public.orders o
  WHERE o.id = v_order_id;
END;
$function$;