import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ProductCard } from "@/components/site/ProductCard";
import { useI18n } from "@/lib/i18n";
import { FIXED_PRICE_AED, formatAED } from "@/lib/pricing";
import { categoriesQuery, categoryPosition, inCategory, productsQuery, settingsQuery } from "@/lib/store";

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
  const { data: categories = [] } = useQuery(categoriesQuery);
  const [cat, setCat] = useState("all");
  const filters = [
    { id: "all", label: "All Products" },
    ...categories.filter((c) => c.slug !== "all-products").map((c) => ({ id: c.id, label: c.name_en })),
  ];
  const shown = (cat === "all" ? [...products] : products.filter((p) => inCategory(p, cat)))
    .sort((a, b) => cat === "all" ? a.sort_order - b.sort_order : categoryPosition(a, cat) - categoryPosition(b, cat));
  return (
    <div className="mx-auto max-w-7xl px-4 py-16 md:px-8">
      <h1 className="text-5xl uppercase md:text-7xl">{t("all_eyewear")}</h1>
      <p className="mt-3 text-muted-foreground">
        {formatAED(price, lang)} {t("per_pair")} · {products.length}
      </p>
      {filters.length > 1 && (
        <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Product categories">
          {filters.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={cat === c.id}
              onClick={() => setCat(c.id)}
              className={`eyebrow border px-4 py-2 ${cat === c.id ? "border-foreground bg-foreground text-background" : "border-border"}`}
            >
              {c.label}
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
