ALTER TABLE public.orders
  ADD COLUMN status_updated_at timestamptz,
  ADD COLUMN payment_status_updated_at timestamptz;

CREATE OR REPLACE FUNCTION public.stamp_order_status_change()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    NEW.status_updated_at := now();
  END IF;
  IF NEW.payment_status IS DISTINCT FROM OLD.payment_status THEN
    NEW.payment_status_updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.stamp_order_status_change() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER orders_stamp_status_change
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.stamp_order_status_change();