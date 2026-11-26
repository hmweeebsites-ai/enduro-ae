import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { useI18n } from "@/lib/i18n";
import { FIXED_PRICE_AED, formatAED, productPrice, regularPrice } from "@/lib/pricing";
import { hasAvailableStock } from "@/lib/inventory";
import { productQuery, settingsQuery } from "@/lib/store";

const PHOTOCHROMIC_COMPARISONS = new Set([
  "/__l5e/assets-v1/7ecc7052-02f6-4346-806d-ab154b12537d/enduro-03.jpg",
  "/__l5e/assets-v1/6b5f0e45-600f-463d-97dd-0f052f3037af/enduro-08.jpg",
]);
const isComparison = (url: string) => PHOTOCHROMIC_COMPARISONS.has(url);

export const Route = createFileRoute("/product/$slug")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "ENDURO sports sunglasses — ENDURO.AE" },
      { name: "description", content: "ENDURO sports eyewear made for riders. AED 130 per pair." },
      { property: "og:title", content: "ENDURO sports sunglasses" },
      { property: "og:description", content: "Made for riders. AED 130 per pair." },
    ],
  }),
  component: ProductPage,
});

function ProductPage() {
  const { slug } = Route.useParams();
  const { t, pick, lang } = useI18n();
  const { data: p, isLoading } = useQuery(productQuery(slug));
  const { data: s } = useQuery(settingsQuery);
  const { add } = useCart();
  const nav = useNavigate();
  const [active, setActive] = useState(0);
  const [qty, setQty] = useState(1);
  const [variantId, setVariantId] = useState<string | null>(null);
  const storePrice = Number(s?.unit_price ?? FIXED_PRICE_AED);

  if (isLoading) return <div className="mx-auto h-[70vh] max-w-7xl animate-pulse bg-muted" />;
  if (!p)
    return (
      <div className="py-32 text-center">
        <p>Not found</p>
        <Link to="/shop" className="underline">
          {t("nav_shop")}
        </Link>
      </div>
    );

  const media = p.product_images;
  const cur = media[active];
  const variants = p.product_variants;
  const v = variants.find((x) => x.id === variantId);
  const needVariant = variants.length > 0 && !v;
  const available = hasAvailableStock(p);
  const price = productPrice(p, storePrice);

  const doAdd = () => {
    if (needVariant) {
      toast.error(t("variant"));
      return false;
    }
    add({
      productId: p.id,
      variantId: v?.id ?? null,
      slug: p.slug,
      name_en: p.name_en,
      name_ar: p.name_ar,
      variant_en: v?.name_en,
      variant_ar: v?.name_ar,
      image: media.find((m) => m.kind === "image")?.url,
      stockQuantity: p.stock_quantity,
      unitPrice: price,
      quantity: qty,
    });
    return true;
  };

  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 md:grid-cols-[1.4fr_1fr] md:px-8 md:py-16">
      <div>
        <div className="aspect-[4/3] overflow-hidden bg-muted">
          {cur?.kind === "video" ? (
            <video
              key={cur.id}
              src={cur.url}
              controls
              playsInline
              preload="metadata"
              className="h-full w-full object-cover"
            />
          ) : cur ? (
            <img
              src={cur.url}
              alt={isComparison(cur.url) ? `${pick(p.name_en, p.name_ar)} — indoor and outdoor lens comparison` : pick(p.name_en, p.name_ar)}
              className={`fade-up h-full w-full ${isComparison(cur.url) ? "object-contain" : "object-cover"}`}
              key={cur.id}
            />
          ) : null}
        </div>
        {media.length > 1 && (
          <div className="mt-3 grid grid-cols-5 gap-2">
            {media.map((m, i) => (
              <button
                key={m.id}
                onClick={() => setActive(i)}
                className={`aspect-square overflow-hidden border-2 ${i === active ? "border-primary" : "border-transparent"}`}
                aria-label={`Media ${i + 1}`}
              >
                {m.kind === "video" ? (
                  <video
                    src={m.url}
                    muted
                    preload="metadata"
                    playsInline
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <img
                    src={m.url}
                    alt={isComparison(m.url) ? "Indoor and outdoor lens comparison" : ""}
                    className={`h-full w-full ${isComparison(m.url) ? "object-contain" : "object-cover"}`}
                    loading="lazy"
                  />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="md:sticky md:top-24 md:self-start">
        <p className="eyebrow text-muted-foreground">ENDURO.AE</p>
        <h1 className="mt-3 text-4xl uppercase md:text-5xl">{pick(p.name_en, p.name_ar)}</h1>
        <p className="mt-4 text-2xl">
          {formatAED(price, lang)}{" "}
          {price < regularPrice(p, storePrice) && (
            <s className="text-base text-muted-foreground">{formatAED(regularPrice(p, storePrice), lang)}</s>
          )}{" "}
          <span className="text-sm text-muted-foreground">{t("per_pair")}</span>
        </p>
        <p className="mt-6 leading-relaxed text-muted-foreground">
          {pick(p.description_en, p.description_ar)
            .split(/\n+/)
            .filter((line) => line.trim())
            .map((line, i) => (
              <span
                key={i}
                dir={/[\u0600-\u06FF]/.test(line) ? "rtl" : "ltr"}
                className={i ? "mt-3 block" : "block"}
              >
                {line}
              </span>
            ))}
        </p>
        {variants.length > 0 && (
          <div className="mt-8">
            <p className="eyebrow mb-3">{t("variant")}</p>
            <div className="flex flex-wrap gap-2">
              {variants.map((x) => (
                <button
                  key={x.id}
                  disabled={!x.in_stock}
                  onClick={() => setVariantId(x.id)}
                  className={`border px-4 py-2 text-sm disabled:opacity-40 ${variantId === x.id ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}
                >
                  {pick(x.name_en, x.name_ar)}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="mt-8">
          <p className="eyebrow mb-3">{t("quantity")}</p>
          <div className="inline-flex items-center border border-border">
            <button
              className="p-3"
              aria-label="Decrease"
              onClick={() => setQty(Math.max(1, qty - 1))}
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-10 text-center">{qty}</span>
            <button
              className="p-3 disabled:opacity-30"
              aria-label="Increase"
              disabled={qty >= Math.min(20, p.stock_quantity)}
              onClick={() => setQty(Math.min(20, p.stock_quantity, qty + 1))}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
        {available ? (
          <div className="mt-8 grid gap-3">
            <Button
              size="lg"
              className="rounded-none uppercase tracking-widest"
              onClick={() => {
                if (doAdd()) toast.success(t("added"));
              }}
            >
              {t("add_to_cart")}
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="rounded-none uppercase tracking-widest"
              onClick={() => {
                if (doAdd()) nav({ to: "/checkout" });
              }}
            >
              {t("buy_now")}
            </Button>
          </div>
        ) : (
          <p className="mt-8 font-semibold">{t("out_of_stock")}</p>
        )}
      </div>
    </div>
  );
}
