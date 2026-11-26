import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ProductCard } from "@/components/site/ProductCard";
import { useI18n } from "@/lib/i18n";
import { FIXED_PRICE_AED, formatAED } from "@/lib/pricing";
import { productsQuery, settingsQuery } from "@/lib/store";

export const Route = createFileRoute("/shop")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Shop all eyewear — ENDURO.AE" },
      {
        name: "description",
        content: "Browse every ENDURO sports sunglasses colourway. AED 130 per pair.",
      },
      { property: "og:title", content: "Shop all eyewear — ENDURO.AE" },
      { property: "og:description", content: "Every ENDURO colourway, AED 130 per pair." },
    ],
  }),
  component: Shop,
});

function Shop() {
  const { t, lang } = useI18n();
  const { data: products = [], isLoading } = useQuery(productsQuery);
  const { data: s } = useQuery(settingsQuery);
  const price = Number(s?.unit_price ?? FIXED_PRICE_AED);
  const [cat, setCat] = useState("All");
  const cats = ["All", ...["Mirror", "Gradient", "Photochromic", "Polarized", "Clear"].filter((c) =>
    products.some((p) => p.name_en?.toLowerCase().includes(c.toLowerCase())),
  )];
  const shown = cat === "All" ? products : products.filter((p) => p.name_en?.toLowerCase().includes(cat.toLowerCase()));
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 md:px-8">
      <h1 className="text-5xl uppercase md:text-7xl">{t("all_eyewear")}</h1>
      <p className="mt-3 text-muted-foreground">
        {formatAED(price, lang)} {t("per_pair")} · {products.length}
      </p>
      {cats.length > 1 && (
        <div className="mt-8 flex flex-wrap gap-2">
          {cats.map((c) => (
            <button key={c} onClick={() => setCat(c)} className={`eyebrow border px-4 py-2 ${cat === c ? "border-foreground bg-foreground text-background" : "border-border"}`}>
              {c}
            </button>
          ))}
        </div>
      )}
      <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
        {isLoading &&
          Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-[4/3] animate-pulse bg-muted" />
          ))}
        {shown.map((p) => (
          <ProductCard key={p.id} p={p} price={price} />
        ))}
      </div>
    </div>
  );
}
