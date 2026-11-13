ALTER TABLE public.orders ADD COLUMN archived_at timestamptz;
CREATE INDEX orders_archived_at_idx ON public.orders (archived_at);