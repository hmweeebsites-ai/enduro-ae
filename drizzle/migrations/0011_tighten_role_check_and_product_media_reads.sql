CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _user_id IS NOT NULL
    AND (_user_id = auth.uid() OR auth.role() = 'service_role')
    AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

DROP POLICY IF EXISTS "public read" ON public.product_images;
CREATE POLICY "public read published" ON public.product_images FOR SELECT
USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.is_published) OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "public read" ON public.product_variants;
CREATE POLICY "public read published" ON public.product_variants FOR SELECT
USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.is_published) OR public.has_role(auth.uid(), 'admin'));