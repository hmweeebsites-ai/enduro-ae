-- 1. Deleting an order that still holds reserved stock returns the stock.
CREATE OR REPLACE FUNCTION public.restore_stock_on_order_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF OLD.inventory_reserved AND OLD.status NOT IN ('cancelled', 'delivered') THEN
    PERFORM p.id
    FROM public.products p
    WHERE p.id IN (
      SELECT i.product_id FROM public.order_items i
      WHERE i.order_id = OLD.id AND i.product_id IS NOT NULL
    )
    ORDER BY p.id
    FOR UPDATE;

    WITH returned AS (
      SELECT i.product_id, SUM(i.quantity)::integer AS quantity
      FROM public.order_items i
      WHERE i.order_id = OLD.id AND i.product_id IS NOT NULL
      GROUP BY i.product_id
    )
    UPDATE public.products p
    SET
      stock_quantity = p.stock_quantity + returned.quantity,
      in_stock = true,
      updated_at = now()
    FROM returned
    WHERE p.id = returned.product_id;
  END IF;
  RETURN OLD;
END;
$function$;

-- Items removed on their own (while the order still exists) return their units too.
-- During an order delete the parent row is already gone, so nothing is counted twice.
CREATE OR REPLACE FUNCTION public.restore_stock_on_order_item_delete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF OLD.product_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = OLD.order_id
      AND o.inventory_reserved
      AND o.status NOT IN ('cancelled', 'delivered')
  ) THEN
    UPDATE public.products p
    SET
      stock_quantity = p.stock_quantity + OLD.quantity,
      in_stock = true,
      updated_at = now()
    WHERE p.id = OLD.product_id;
  END IF;
  RETURN OLD;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.restore_stock_on_order_delete() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.restore_stock_on_order_item_delete() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS orders_restore_stock_on_delete ON public.orders;
CREATE TRIGGER orders_restore_stock_on_delete
  BEFORE DELETE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.restore_stock_on_order_delete();

DROP TRIGGER IF EXISTS order_items_restore_stock_on_delete ON public.order_items;
CREATE TRIGGER order_items_restore_stock_on_delete
  BEFORE DELETE ON public.order_items
  FOR EACH ROW EXECUTE FUNCTION public.restore_stock_on_order_item_delete();

-- 2. Browser sessions cannot rewrite what an order is worth or how it is identified.
CREATE OR REPLACE FUNCTION public.guard_order_payment_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
BEGIN
  IF coalesce(auth.role(), '') IN ('authenticated', 'anon') THEN
    IF NEW.payment_status IS DISTINCT FROM OLD.payment_status
      OR NEW.paid_at IS DISTINCT FROM OLD.paid_at
      OR NEW.payment_amount IS DISTINCT FROM OLD.payment_amount
      OR NEW.payment_status_updated_by IS DISTINCT FROM OLD.payment_status_updated_by
    THEN
      RAISE EXCEPTION 'Payment status can only be changed through the admin payment control';
    END IF;
    IF NEW.subtotal IS DISTINCT FROM OLD.subtotal
      OR NEW.delivery_fee IS DISTINCT FROM OLD.delivery_fee
      OR NEW.total IS DISTINCT FROM OLD.total
      OR NEW.payment_method IS DISTINCT FROM OLD.payment_method
      OR NEW.payment_reference IS DISTINCT FROM OLD.payment_reference
      OR NEW.payment_attempt_id IS DISTINCT FROM OLD.payment_attempt_id
      OR NEW.payment_provider_status IS DISTINCT FROM OLD.payment_provider_status
      OR NEW.order_number IS DISTINCT FROM OLD.order_number
      OR NEW.access_token IS DISTINCT FROM OLD.access_token
      OR NEW.checkout_key IS DISTINCT FROM OLD.checkout_key
      OR NEW.inventory_reserved IS DISTINCT FROM OLD.inventory_reserved
    THEN
      RAISE EXCEPTION 'Order amounts and payment details cannot be edited';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

-- 3. A checkout retry only gets the original order back when the phone matches.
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
    customer_name, phone, phone_normalized, email, emirate, area, address,
    delivery_notes, payment_method, payment_status, subtotal, delivery_fee,
    total, lang, inventory_reserved, checkout_key
  )
  SELECT
    p_order->>'customer_name', p_order->>'phone', p_order->>'phone_normalized',
    NULLIF(p_order->>'email', ''), p_order->>'emirate', p_order->>'area',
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