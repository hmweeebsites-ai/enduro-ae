ALTER TABLE public.orders
  ADD COLUMN checkout_key uuid,
  ADD COLUMN payment_attempt_id uuid,
  ADD COLUMN payment_attempt_started_at timestamptz;

CREATE UNIQUE INDEX orders_checkout_key_unique
  ON public.orders (checkout_key)
  WHERE checkout_key IS NOT NULL;

CREATE UNIQUE INDEX orders_payment_reference_unique
  ON public.orders (payment_reference)
  WHERE payment_reference IS NOT NULL;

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

  -- Serialize retries of the same browser checkout before touching inventory.
  IF NULLIF(p_order->>'checkout_key', '') IS NOT NULL THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(p_order->>'checkout_key', 0));
    RETURN QUERY
    SELECT o.order_number, o.access_token
    FROM public.orders o
    WHERE o.checkout_key = (p_order->>'checkout_key')::uuid;
    IF FOUND THEN
      RETURN;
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
$$;

REVOKE ALL ON FUNCTION public.create_order_with_stock(jsonb, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_order_with_stock(jsonb, jsonb) TO service_role;

-- Claims the right to create a Ziina intent. A locked order row prevents two
-- simultaneous requests from creating two hosted payments for the same order.
CREATE OR REPLACE FUNCTION public.claim_ziina_payment(p_order_id uuid)
RETURNS TABLE(intent_id text, attempt_id uuid, may_create boolean, current_status text)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
BEGIN
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND OR v_order.payment_method <> 'ziina' THEN
    RETURN;
  END IF;

  IF v_order.payment_status = 'paid' THEN
    RETURN QUERY SELECT v_order.payment_reference, v_order.payment_attempt_id, false, v_order.payment_status;
    RETURN;
  END IF;

  IF v_order.payment_reference IS NOT NULL AND v_order.payment_status NOT IN ('failed', 'cancelled') THEN
    RETURN QUERY SELECT v_order.payment_reference, v_order.payment_attempt_id, false, v_order.payment_status;
    RETURN;
  END IF;

  IF v_order.payment_status IN ('failed', 'cancelled') THEN
    UPDATE public.orders
    SET payment_reference = NULL,
        payment_attempt_id = gen_random_uuid(),
        payment_attempt_started_at = now(),
        payment_status = 'pending',
        updated_at = now()
    WHERE id = p_order_id
    RETURNING payment_attempt_id INTO v_order.payment_attempt_id;
    RETURN QUERY SELECT NULL::text, v_order.payment_attempt_id, true, 'pending'::text;
    RETURN;
  END IF;

  IF v_order.payment_attempt_id IS NULL OR v_order.payment_attempt_started_at < now() - interval '2 minutes' THEN
    UPDATE public.orders
    SET payment_attempt_id = COALESCE(payment_attempt_id, gen_random_uuid()),
        payment_attempt_started_at = now(),
        updated_at = now()
    WHERE id = p_order_id
    RETURNING payment_attempt_id INTO v_order.payment_attempt_id;
    RETURN QUERY SELECT NULL::text, v_order.payment_attempt_id, true, v_order.payment_status;
    RETURN;
  END IF;

  RETURN QUERY SELECT NULL::text, v_order.payment_attempt_id, false, v_order.payment_status;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_ziina_payment(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_ziina_payment(uuid) TO service_role;