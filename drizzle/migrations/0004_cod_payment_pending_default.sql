ALTER TABLE public.orders ALTER COLUMN payment_status SET DEFAULT 'pending';
UPDATE public.orders SET payment_status = 'pending' WHERE payment_status = 'unpaid';