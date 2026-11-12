WITH base AS (SELECT coalesce(max(sort_order),0) m FROM public.products),
ins AS (
  INSERT INTO public.products (slug,name_en,description_en,is_published,in_stock,sort_order)
  SELECT v.slug, v.name, v.descr, true, true, (SELECT m FROM base)+v.o FROM (VALUES
    ('crystal-grey-smoke','Crystal Grey · Smoke Lens','Translucent crystal grey frame with dark smoke lenses and black temples.',1),
    ('gloss-black-smoke','Gloss Black · Smoke Lens','Gloss black frame with dark smoke lenses.',2),
    ('crystal-clear','Crystal Clear · Clear Lens','Transparent crystal frame with clear lenses and black temples.',3)
  ) v(slug,name,descr,o)
  RETURNING id, slug)
INSERT INTO public.product_images (product_id,url,kind,sort_order)
SELECT id, CASE slug
  WHEN 'crystal-grey-smoke' THEN '/__l5e/assets-v1/e81b1776-5f93-4f19-bcea-eac64c73c062/enduro-crystal-grey-smoke.jpg'
  WHEN 'gloss-black-smoke' THEN '/__l5e/assets-v1/1943ca37-b04d-4334-80a4-f7cefd6ed321/enduro-gloss-black-smoke.jpg'
  ELSE '/__l5e/assets-v1/45276f6f-e13c-49ff-b67d-26ffa5e64745/enduro-crystal-clear.jpg' END, 'image', 0
FROM ins;