import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useCart } from "@/lib/cart";
import { useI18n } from "@/lib/i18n";
import { formatAED } from "@/lib/pricing";
import { firstImage, type Product } from "@/lib/store";

export function ProductCard({ p, price }: { p: Product; price: number }) {
  const { pick, lang, t } = useI18n();
  const imgs = p.product_images.filter((m) => m.kind === "image");
  const { add } = useCart();
  const nav = useNavigate();
  const onAdd = () => {
    if (p.product_variants?.length) { void nav({ to: "/product/$slug", params: { slug: p.slug } }); return; }
    add({ productId: p.id, variantId: null, slug: p.slug, name_en: p.name_en, name_ar: p.name_ar, image: imgs[0]?.url, quantity: 1 });
    toast.success(t("added"));
  };
  return (
    <div>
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
      <button type="button" disabled={!p.in_stock} onClick={onAdd} className="eyebrow mt-3 w-full border border-foreground py-2.5 transition-colors hover:bg-foreground hover:text-background disabled:opacity-40">
        {t("add_to_cart")}
      </button>
    </div>
  );
}
