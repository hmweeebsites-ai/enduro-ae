ALTER TABLE public.orders
  ADD COLUMN inventory_reserved boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.create_order_with_stock(p_order jsonb, p_items jsonb)
RETURNS TABLE(order_number text, access_token uuid)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order_id uuid;
BEGIN
  IF jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'INSUFFICIENT_STOCK';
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
    customer_name, phone, phone_normalized, email, emirate, area, address,
    delivery_notes, payment_method, payment_status, subtotal, delivery_fee,
    total, lang, inventory_reserved
  )
  SELECT
    p_order->>'customer_name', p_order->>'phone', p_order->>'phone_normalized',
    NULLIF(p_order->>'email', ''), p_order->>'emirate', p_order->>'area',
    p_order->>'address', NULLIF(p_order->>'delivery_notes', ''),
    p_order->>'payment_method', 'pending',
    (p_order->>'subtotal')::numeric, (p_order->>'delivery_fee')::numeric,
    (p_order->>'total')::numeric, p_order->>'lang', true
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
$$;

REVOKE ALL ON FUNCTION public.create_order_with_stock(jsonb, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_order_with_stock(jsonb, jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.sync_order_stock_on_cancellation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'cancelled' AND OLD.status IS DISTINCT FROM 'cancelled' THEN
    IF OLD.inventory_reserved THEN
      PERFORM p.id
      FROM public.products p
      WHERE p.id IN (
        SELECT i.product_id FROM public.order_items i
        WHERE i.order_id = NEW.id AND i.product_id IS NOT NULL
      )
      ORDER BY p.id
      FOR UPDATE;

      WITH returned AS (
        SELECT i.product_id, SUM(i.quantity)::integer AS quantity
        FROM public.order_items i
        WHERE i.order_id = NEW.id AND i.product_id IS NOT NULL
        GROUP BY i.product_id
      )
      UPDATE public.products p
      SET
        stock_quantity = p.stock_quantity + returned.quantity,
        in_stock = true,
        updated_at = now()
      FROM returned
      WHERE p.id = returned.product_id;

      NEW.inventory_reserved := false;
    END IF;

  ELSIF OLD.status = 'cancelled' AND NEW.status IS DISTINCT FROM 'cancelled' THEN
    IF NOT OLD.inventory_reserved THEN
      PERFORM p.id
      FROM public.products p
      WHERE p.id IN (
        SELECT i.product_id FROM public.order_items i
        WHERE i.order_id = NEW.id AND i.product_id IS NOT NULL
      )
      ORDER BY p.id
      FOR UPDATE;

      IF EXISTS (
        WITH requested AS (
          SELECT i.product_id, SUM(i.quantity)::integer AS quantity
          FROM public.order_items i
          WHERE i.order_id = NEW.id AND i.product_id IS NOT NULL
          GROUP BY i.product_id
        )
        SELECT 1 FROM requested r
        JOIN public.products p ON p.id = r.product_id
        WHERE p.stock_quantity < r.quantity
      ) THEN
        RAISE EXCEPTION 'Cannot reopen this order: insufficient stock to reserve its items again.';
      END IF;

      WITH requested AS (
        SELECT i.product_id, SUM(i.quantity)::integer AS quantity
        FROM public.order_items i
        WHERE i.order_id = NEW.id AND i.product_id IS NOT NULL
        GROUP BY i.product_id
      )
      UPDATE public.products p
      SET
        stock_quantity = p.stock_quantity - requested.quantity,
        in_stock = (p.stock_quantity - requested.quantity) > 0,
        updated_at = now()
      FROM requested
      WHERE p.id = requested.product_id;

      NEW.inventory_reserved := true;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_order_stock_on_cancellation() FROM PUBLIC, anon, authenticated;

DROP TRIGGER orders_sync_stock_on_cancellation ON public.orders;
CREATE TRIGGER orders_sync_stock_on_cancellation
BEFORE UPDATE OF status ON public.orders
FOR EACH ROW
EXECUTE FUNCTION public.sync_order_stock_on_cancellation();