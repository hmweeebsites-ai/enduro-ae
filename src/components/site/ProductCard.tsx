import { Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { formatAED } from "@/lib/pricing";
import { firstImage, type Product } from "@/lib/store";

export function ProductCard({ p, price }: { p: Product; price: number }) {
  const { pick, lang, t } = useI18n();
  const imgs = p.product_images.filter((m) => m.kind === "image");
  return (
    <Link to="/product/$slug" params={{ slug: p.slug }} className="group block">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {firstImage(p) ? (
          <img
            src={firstImage(p)}
            alt={pick(p.name_en, p.name_ar)}
            loading="lazy"
            className="h-full w-full object-cover transition-all duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center font-display text-muted-foreground">
            ENDURO
          </div>
        )}
        {imgs[1] && (
          <img
            src={imgs[1].url}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          />
        )}
        {!p.in_stock && (
          <span className="absolute start-3 top-3 bg-background px-2 py-1 text-[10px] font-bold uppercase">
            {t("out_of_stock")}
          </span>
        )}
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <h3 className="font-sans text-sm font-semibold">{pick(p.name_en, p.name_ar)}</h3>
        <span className="whitespace-nowrap text-sm">{formatAED(price, lang)}</span>
      </div>
    </Link>
  );
}
