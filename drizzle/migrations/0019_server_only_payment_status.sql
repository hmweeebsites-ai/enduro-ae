ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_status_updated_by uuid;

CREATE OR REPLACE FUNCTION public.guard_order_payment_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF coalesce(auth.role(), '') IN ('authenticated', 'anon') AND (
       NEW.payment_status IS DISTINCT FROM OLD.payment_status
    OR NEW.paid_at IS DISTINCT FROM OLD.paid_at
    OR NEW.payment_amount IS DISTINCT FROM OLD.payment_amount
    OR NEW.payment_status_updated_by IS DISTINCT FROM OLD.payment_status_updated_by
  ) THEN
    RAISE EXCEPTION 'Payment status can only be changed through the admin payment control';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_guard_payment_fields ON public.orders;
CREATE TRIGGER orders_guard_payment_fields
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.guard_order_payment_fields();