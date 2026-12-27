DROP POLICY IF EXISTS "public read" ON public.product_categories;
CREATE POLICY "public read published" ON public.product_categories
  FOR SELECT TO anon, authenticated
  USING (
    (
      EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_categories.product_id AND p.is_published)
      AND EXISTS (SELECT 1 FROM public.categories c WHERE c.id = product_categories.category_id AND c.is_visible)
    )
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );

CREATE INDEX IF NOT EXISTS product_categories_category_id_idx ON public.product_categories (category_id);

-- Hidden content must never carry a shareable (signed) storage link.
CREATE OR REPLACE FUNCTION public.guard_hidden_product_media()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_TABLE_NAME = 'products' THEN
    IF NOT NEW.is_published AND EXISTS (
      SELECT 1 FROM public.product_images i
      WHERE i.product_id = NEW.id AND i.url LIKE '%/storage/v1/object/sign/%'
    ) THEN
      RAISE EXCEPTION 'Hidden products cannot keep shareable photo links';
    END IF;
  ELSIF TG_TABLE_NAME = 'product_images' THEN
    IF NEW.url LIKE '%/storage/v1/object/sign/%' AND EXISTS (
      SELECT 1 FROM public.products p WHERE p.id = NEW.product_id AND NOT p.is_published
    ) THEN
      RAISE EXCEPTION 'Hidden products cannot keep shareable photo links';
    END IF;
  ELSIF TG_TABLE_NAME = 'categories' THEN
    IF NOT NEW.is_visible AND NEW.image_url LIKE '%/storage/v1/object/sign/%' THEN
      RAISE EXCEPTION 'Hidden categories cannot keep a shareable image link';
    END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER products_guard_hidden_media BEFORE UPDATE OF is_published ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.guard_hidden_product_media();
CREATE TRIGGER product_images_guard_hidden_media BEFORE INSERT OR UPDATE OF url, product_id ON public.product_images
  FOR EACH ROW EXECUTE FUNCTION public.guard_hidden_product_media();
CREATE TRIGGER categories_guard_hidden_media BEFORE INSERT OR UPDATE OF is_visible, image_url ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.guard_hidden_product_media();