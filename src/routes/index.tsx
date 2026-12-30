import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Instagram, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HomeProductCard } from "@/components/site/HomeProductCard";
import { RiderGallery, HowToOrder, Faq } from "@/components/site/HomeExtras";
import { DesertHero } from "@/components/site/DesertHero";
import { useI18n } from "@/lib/i18n";
import { FIXED_PRICE_AED } from "@/lib/pricing";
import horseRiderHero from "@/assets/enduro-horse-rider-hero.jpg.asset.json";
import riderBrandStory from "@/assets/enduro-rider-brand-story.jpg.asset.json";
import heroClearOriginal from "@/assets/enduro-hero-original-clear.jpeg.asset.json";
import heroSunOriginal from "@/assets/enduro-hero-original-sun.jpeg.asset.json";
import { createPhotoAllocator } from "@/lib/home-media";
import { productCardPhotos } from "@/lib/product-card-media";
import {
  categoriesQuery,
  inCategory,
  LIFESTYLE,
  productsQuery,
  reviewsQuery,
  settingsQuery,
  deliveryQuery,
} from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ENDURO.AE — Born to Ride | Sports eyewear for riders" },
      {
        name: "description",
        content:
          "Performance sports sunglasses made for riders. AED 130 per pair, delivered across the UAE.",
      },
      { property: "og:title", content: "ENDURO.AE — Born to Ride" },
      {
        property: "og:description",
        content: "Performance sports sunglasses made for riders. AED 130 per pair.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const { t, pick } = useI18n();
  const { data: products = [] } = useQuery(productsQuery);
  const { data: reviews = [] } = useQuery(reviewsQuery);
  const { data: s } = useQuery(settingsQuery);
  const { data: delivery } = useQuery(deliveryQuery);
  const price = Number(s?.unit_price ?? FIXED_PRICE_AED);
  const { data: cats = [] } = useQuery(categoriesQuery);
  const [category, setCategory] = useState<string>("all");
  const videos = products
    .flatMap((p) => p.product_images.filter((m) => m.kind === "video"))
    .slice(0, 2);
  const take = createPhotoAllocator([horseRiderHero.url, riderBrandStory.url, heroClearOriginal.url, heroSunOriginal.url]);
  const cards = products.filter((p) => category === "all" || inCategory(p, category)).map((product) => ({ product, images: productCardPhotos(product) }));
  // Gallery uniqueness must never suppress a product's own assigned photo.
  take(cards.flatMap((card) => card.images));
  const storyImage = take(LIFESTYLE.slice(1, 2))[0];
  const lifestyle = take([...(videos.length ? [] : LIFESTYLE.slice(0, 1)), ...LIFESTYLE.slice(2, 3)]);
  const riderGallery = take(LIFESTYLE);
  const insta = take(products.flatMap((p) => p.product_images.filter((m) => m.kind === "image").map((m) => m.url)));

  return (
    <>
      <section className="relative isolate h-[88svh] min-h-[560px] overflow-hidden bg-ink">
        <div className="hero-fade-in absolute inset-0 motion-reduce:animate-none">
          <img
            src={horseRiderHero.url}
            alt="Endurance rider wearing sports sunglasses beside a brown horse"
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover object-[50%_42%] md:object-contain md:object-right"
          />
        </div>
        <div className="absolute inset-0 bg-hero-fade" />
        <div className="absolute inset-0 hidden bg-hero-side md:block" />
        <div className="relative mx-auto flex h-full max-w-7xl flex-col justify-end px-4 pb-12 md:px-8 md:pb-20">
          <p className="eyebrow fade-up text-ink-foreground/80">ENDURO.AE</p>
          <h1 className="fade-up mt-4 max-w-4xl text-6xl leading-[0.9] text-ink-foreground md:text-8xl lg:text-[8rem]">
            {t("hero_title")}
          </h1>
          <p className="fade-up mt-6 max-w-md text-lg text-ink-foreground/85">{t("hero_sub")}</p>
          <div className="fade-up mt-8 flex flex-wrap gap-3">
            <Button
              asChild
              size="lg"
              variant="secondary"
              className="rounded-none px-8 uppercase tracking-widest"
            >
              <a href="#collection">{t("shop_now")}</a>
            </Button>
          </div>
        </div>
      </section>

      <div className="overflow-hidden border-b border-border bg-accent py-3">
        <div
          className="animate-marquee flex w-max gap-12 font-display text-lg uppercase text-accent-foreground"
          dir="ltr"
        >
          {Array.from({ length: 12 }).map((_, i) => (
            <span key={i}>Born to ride · AED {price} / pair ·</span>
          ))}
        </div>
      </div>

      <DesertHero price={price} />

      {cats.length > 0 && (
        <section aria-label="Shop by category" className="mx-auto max-w-7xl px-4 pt-20 md:px-8">
          <h2 className="text-3xl uppercase md:text-5xl">Shop by category</h2>
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {cats.map((c) => (
              <Link
                key={c.id}
                to="/category/$slug"
                params={{ slug: c.slug }}
                className="group relative block aspect-[4/3] overflow-hidden bg-ink text-ink-foreground"
              >
                {c.image_url && (
                  <img
                    src={c.image_url}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover opacity-75 transition-transform duration-500 group-hover:scale-105"
                  />
                )}
                <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent p-4 font-display text-xl uppercase md:text-2xl">
                  {pick(c.name_en, c.name_ar)}
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section id="collection" className="mx-auto max-w-7xl scroll-mt-20 px-4 py-20 md:px-8">
        <div className="flex flex-col gap-8 border-b border-border pb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="eyebrow text-muted-foreground">ENDURO.AE</p>
            <h2 className="mt-3 text-4xl uppercase md:text-6xl">{t("all_eyewear")}</h2>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Product categories">
            {[
              { id: "all", label: "All Products", n: products.length },
              ...cats.filter((c) => c.slug !== "all-products").map((c) => ({
                id: c.id,
                label: pick(c.name_en, c.name_ar),
                n: products.filter((p) => inCategory(p, c.id)).length,
              })),
            ].map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={category === c.id}
                onClick={() => setCategory(c.id)}
                className={`eyebrow border px-4 py-2.5 transition-colors duration-300 ${
                  category === c.id
                    ? "border-foreground bg-foreground text-background"
                    : "border-border bg-transparent hover:border-foreground"
                }`}
              >
                {c.label} <span className="ml-1 opacity-60">{c.n}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="mt-10 grid grid-cols-2 items-stretch gap-x-4 gap-y-10 md:grid-cols-3 md:gap-x-6 lg:grid-cols-4">
          {cards.map(({ product: p, images }) => (
            <HomeProductCard key={p.id} p={p} price={price} images={images} />
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-card py-24 md:py-32">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 md:grid-cols-12 md:gap-16 md:px-8">
          <div className="relative mx-auto w-full max-w-[420px] md:col-span-5 md:col-start-8 md:row-start-1 md:max-w-none">
            <div
              aria-hidden="true"
              className="absolute inset-0 hidden translate-x-4 translate-y-4 border border-sand md:block md:translate-x-6 md:translate-y-6"
            />
            <img
              src={riderBrandStory.url}
              alt="Rider in a green endurance bib on a dark bay horse galloping across desert sand"
              loading="lazy"
              decoding="async"
              className="relative w-full object-cover shadow-card"
            />
          </div>
          <div className="md:col-span-6 md:col-start-1 md:row-start-1">
            <div className="h-px w-14 bg-sand" />
            <p className="eyebrow mt-6 text-muted-foreground">{t("brand_story_eyebrow")}</p>
            <h2 className="mt-4 text-4xl uppercase leading-[0.95] md:text-6xl">
              {t("brand_story_title")}
            </h2>
            <p className="mt-6 text-lg font-semibold uppercase tracking-[0.18em] text-foreground/80 md:text-xl">
              {t("brand_story_sub")}
            </p>
            <p className="mt-8 max-w-lg text-lg leading-relaxed text-muted-foreground">
              {t("brand_story_body")}
            </p>
          </div>
        </div>
      </section>

      <section className="grid bg-ink text-ink-foreground md:grid-cols-2">
        <img
          src={storyImage}
          alt="Endurance rider"
          className="h-[480px] w-full object-cover md:h-full"
          loading="lazy"
        />
        <div className="flex flex-col justify-center px-6 py-16 md:px-16">
          <p className="eyebrow text-sand">ENDURO.AE</p>
          <h2 className="mt-4 text-4xl uppercase leading-tight md:text-6xl">{t("story_title")}</h2>
          <p className="mt-6 max-w-lg opacity-80">{t("story_body")}</p>
          <Link to="/about" className="eyebrow mt-8 text-sand underline underline-offset-4">
            {t("nav_about")}
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 md:px-8">
        <h2 className="text-4xl uppercase md:text-6xl">{t("lifestyle_title")}</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {videos.length > 0 ? (
            videos.map((v) => (
              <video
                key={v.id}
                src={v.url}
                muted
                loop
                autoPlay
                playsInline
                preload="metadata"
                className="aspect-[4/5] w-full bg-muted object-cover"
              />
            ))
          ) : null}
          {lifestyle.map((url) => <img key={url} src={url} alt="Endurance rider" loading="lazy" className="aspect-[4/5] w-full object-cover" />)}
        </div>
      </section>

      <RiderGallery imgs={riderGallery} />
      <HowToOrder />

      {reviews.length > 0 && (
        <section className="bg-secondary py-20">
          <div className="mx-auto max-w-7xl px-4 md:px-8">
            <h2 className="text-4xl uppercase md:text-6xl">{t("reviews_title")}</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {reviews.map((r) => (
                <figure key={r.id} className="bg-card p-8 shadow-card">
                  {r.rating && (
                    <div className="flex gap-1">
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                  )}
                  <blockquote className="mt-4 leading-relaxed">
                    “{pick(r.body_en, r.body_ar)}”
                  </blockquote>
                  <figcaption className="eyebrow mt-6 text-muted-foreground">
                    {r.customer_name}
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-4 py-20 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-4xl uppercase md:text-6xl">{t("insta_title")}</h2>
          <Button asChild className="rounded-none uppercase tracking-widest">
            <a
              href={s?.instagram_url || "https://www.instagram.com/enduro.aee/"}
              target="_blank"
              rel="noreferrer"
            >
              <Instagram className="h-4 w-4" /> {t("insta_btn")}
            </a>
          </Button>
        </div>
        <div className="mt-10 grid grid-cols-2 gap-2 md:grid-cols-4">
          {insta.slice(0, 8).map((u, i) => (
            <a
              key={i}
              href={s?.instagram_url || "https://www.instagram.com/enduro.aee/"}
              target="_blank"
              rel="noreferrer"
              className="group overflow-hidden"
            >
              <img
                src={u}
                alt=""
                loading="lazy"
                className="aspect-square w-full object-cover transition-transform duration-700 group-hover:scale-110"
              />
            </a>
          ))}
        </div>
      </section>
      <Faq s={s} price={price} delivery={delivery} />
    </>
  );
}
