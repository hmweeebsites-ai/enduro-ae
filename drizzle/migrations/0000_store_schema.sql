create type public.app_role as enum ('admin','user');
create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid references auth.users(id) on delete cascade not null, role app_role not null, unique(user_id,role));
grant select on public.user_roles to authenticated; grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create or replace function public.has_role(_user_id uuid,_role app_role) returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.user_roles where user_id=_user_id and role=_role) $$;
create policy "own roles" on public.user_roles for select to authenticated using (user_id=auth.uid() or public.has_role(auth.uid(),'admin'));

create or replace function public.admin_exists() returns boolean language sql stable security definer set search_path=public as $$ select exists(select 1 from public.user_roles where role='admin') $$;
grant execute on function public.admin_exists() to anon, authenticated;
create or replace function public.claim_first_admin() returns boolean language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null then return false; end if;
  perform pg_advisory_xact_lock(42);
  if exists(select 1 from public.user_roles where role='admin') then return public.has_role(auth.uid(),'admin'); end if;
  insert into public.user_roles(user_id,role) values (auth.uid(),'admin');
  return true;
end $$;
revoke execute on function public.claim_first_admin() from anon; grant execute on function public.claim_first_admin() to authenticated;

create table public.products (
  id uuid primary key default gen_random_uuid(), slug text unique not null,
  name_en text not null, name_ar text not null default '', description_en text not null default '', description_ar text not null default '',
  is_featured boolean not null default false, is_published boolean not null default true, in_stock boolean not null default true,
  sort_order int not null default 0, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.product_images (id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade, url text not null, kind text not null default 'image' check (kind in ('image','video')), sort_order int not null default 0);
create table public.product_variants (id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade, name_en text not null, name_ar text not null default '', in_stock boolean not null default true, sort_order int not null default 0);
grant select on public.products, public.product_images, public.product_variants to anon, authenticated;
grant insert, update, delete on public.products, public.product_images, public.product_variants to authenticated;
grant all on public.products, public.product_images, public.product_variants to service_role;
alter table public.products enable row level security; alter table public.product_images enable row level security; alter table public.product_variants enable row level security;
create policy "public read published" on public.products for select using (is_published or public.has_role(auth.uid(),'admin'));
create policy "admin write" on public.products for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "public read" on public.product_images for select using (true);
create policy "admin write" on public.product_images for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "public read" on public.product_variants for select using (true);
create policy "admin write" on public.product_variants for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create sequence public.order_number_seq start 1001;
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null default ('END-' || nextval('public.order_number_seq')::text),
  access_token uuid not null default gen_random_uuid(),
  customer_name text not null, phone text not null, phone_normalized text not null, email text,
  emirate text not null, area text not null, address text not null, delivery_notes text,
  payment_method text not null check (payment_method in ('cod','ziina')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','pending','paid','failed','refunded')),
  payment_reference text,
  status text not null default 'received' check (status in ('received','confirmed','preparing','shipped','out_for_delivery','delivered','cancelled')),
  subtotal numeric(10,2) not null, delivery_fee numeric(10,2) not null, total numeric(10,2) not null,
  internal_notes text, is_seen boolean not null default false, lang text not null default 'en',
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.order_items (id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade, product_id uuid references public.products(id) on delete set null, product_name text not null, variant_name text, image_url text, unit_price numeric(10,2) not null, quantity int not null check (quantity > 0 and quantity <= 20));
grant select, update, delete on public.orders, public.order_items to authenticated;
grant all on public.orders, public.order_items to service_role;
alter table public.orders enable row level security; alter table public.order_items enable row level security;
create policy "admin all" on public.orders for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
create policy "admin all" on public.order_items for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create table public.store_settings (
  id int primary key default 1 check (id = 1),
  store_name text not null default 'ENDURO.AE', contact_phone text not null default '', whatsapp_number text not null default '', contact_email text not null default '',
  instagram_url text not null default 'https://www.instagram.com/enduro.ae/',
  unit_price numeric(10,2) not null default 130,
  delivery_fees jsonb not null default '{"Abu Dhabi":0,"Dubai":0,"Sharjah":0,"Ajman":0,"Umm Al Quwain":0,"Ras Al Khaimah":0,"Fujairah":0}'::jsonb,
  cod_enabled boolean not null default true, ziina_enabled boolean not null default false,
  announcement_en text not null default '', announcement_ar text not null default '',
  pages jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
grant select on public.store_settings to anon, authenticated; grant update on public.store_settings to authenticated; grant all on public.store_settings to service_role;
alter table public.store_settings enable row level security;
create policy "public read" on public.store_settings for select using (true);
create policy "admin update" on public.store_settings for update to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
insert into public.store_settings(id) values (1);

create table public.customer_reviews (id uuid primary key default gen_random_uuid(), customer_name text not null, body_en text not null default '', body_ar text not null default '', rating int check (rating between 1 and 5), is_published boolean not null default true, created_at timestamptz not null default now());
grant select on public.customer_reviews to anon, authenticated; grant insert, update, delete on public.customer_reviews to authenticated; grant all on public.customer_reviews to service_role;
alter table public.customer_reviews enable row level security;
create policy "public read published" on public.customer_reviews for select using (is_published or public.has_role(auth.uid(),'admin'));
create policy "admin write" on public.customer_reviews for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

alter publication supabase_realtime add table public.orders;

do $$
declare r record; i int := 0; j int;
begin
for r in select * from (values
('black-red-mirror','Black · Red Mirror','أسود · عدسة حمراء عاكسة',true,array['db521c2e-009d-4a44-bcb5-efc89a0cad88/enduro-00']),
('black-blue-mirror','Black · Blue Mirror','أسود · عدسة زرقاء عاكسة',true,array['3a56fa25-6e2c-43d7-837e-4b46d0be1782/enduro-01']),
('pink-gradient','Pink · Rose Gradient','وردي · عدسة متدرجة',true,array['2b6eee79-3308-4113-952f-6553063c371c/enduro-02']),
('white-photochromic','White · Photochromic','أبيض · فوتوكروميك',true,array['a480d328-d786-4bad-8e21-cb1c50fd5371/enduro-04','7ecc7052-02f6-4346-806d-ab154b12537d/enduro-03','e24cccee-bceb-4571-a8d3-08bc571564c8/enduro-24']),
('crystal-photochromic','Crystal · Photochromic','شفاف · فوتوكروميك',false,array['6ee2065a-aa6e-4542-bbb3-9e106559f619/enduro-05']),
('sand-photochromic','Sand · Photochromic','رملي · فوتوكروميك',true,array['455f6138-17ce-4ca8-abba-577f6a34b619/enduro-06','6b5f0e45-600f-463d-97dd-0f052f3037af/enduro-08']),
('black-photochromic','Black · Photochromic','أسود · فوتوكروميك',true,array['b041d1aa-98a1-4072-9337-476d640aad45/enduro-09','cdf1e2ab-eb12-4ff0-8ca3-d8a8257917c7/enduro-07']),
('black-smoke','Black · Smoke','أسود · عدسة دخانية',false,array['e2462c30-1452-4cce-9aff-a0e1667df23b/enduro-10']),
('crystal-violet-mirror','Crystal · Violet Mirror','شفاف · عدسة بنفسجية عاكسة',false,array['af186592-fda8-4057-8cf3-6f4add850e9d/enduro-11']),
('crystal-ice-blue','Crystal · Ice Blue','شفاف · عدسة زرقاء ثلجية',true,array['83a2b569-4f1e-43a5-992a-386a974e7013/enduro-12']),
('black-white-smoke','Black & White · Smoke','أسود وأبيض · عدسة دخانية',false,array['f6c85861-11ee-4e8f-8b08-99a2d83876cd/enduro-13']),
('sand-red-mirror','Sand · Red Mirror','رملي · عدسة حمراء عاكسة',true,array['846fc838-0959-44ba-874e-6236360da285/enduro-14']),
('crystal-silver-mirror','Crystal · Silver Mirror','شفاف · عدسة فضية عاكسة',false,array['5539eeb3-1a15-4f76-98ae-917dbd391e04/enduro-15']),
('white-smoke','White · Smoke','أبيض · عدسة دخانية',false,array['46247ce0-0899-4b8e-9ce6-f79b7d48f442/enduro-16']),
('white-ice-blue','White · Ice Blue','أبيض · عدسة زرقاء ثلجية',false,array['b5548873-09df-4665-a4ba-b7e41f4bfb03/enduro-17']),
('white-dark-smoke','White · Dark Smoke','أبيض · عدسة دخانية داكنة',false,array['24e451d2-6747-42d0-83e9-5354c7730a82/enduro-18']),
('crystal-smoke','Crystal · Smoke','شفاف · عدسة دخانية',false,array['348af877-2c7c-4439-9412-2c7f10e3a8a1/enduro-19'])
) as t(slug,en,ar,feat,imgs) loop
  insert into public.products(slug,name_en,name_ar,description_en,description_ar,is_featured,sort_order)
  values (r.slug,r.en,r.ar,'ENDURO sports eyewear in the '||r.en||' colourway. Made for riders.','نظارة إندورو الرياضية بلون '||r.ar||'. صُممت للفرسان.',r.feat,i);
  for j in 1..array_length(r.imgs,1) loop
    insert into public.product_images(product_id,url,sort_order) select id,'/__l5e/assets-v1/'||r.imgs[j]||'.jpg',j-1 from public.products where slug=r.slug;
  end loop;
  i := i+1;
end loop;
end $$;