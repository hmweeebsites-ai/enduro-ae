import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useCart } from "@/lib/cart";
import { useI18n } from "@/lib/i18n";
import { productPrice, regularPrice, formatAED } from "@/lib/pricing";
import { hasAvailableStock } from "@/lib/inventory";
import { type Product } from "@/lib/store";
import { productCardPhotos } from "@/lib/product-card-media";

export function ProductCard({ p, price }: { p: Product; price: number }) {
  const { pick, lang, t } = useI18n();
  const imgs = productCardPhotos(p);
  const { add } = useCart();
  const nav = useNavigate();
  const available = hasAvailableStock(p);
  const onAdd = () => {
    if (p.product_variants?.length) { void nav({ to: "/product/$slug", params: { slug: p.slug } }); return; }
    add({ unitPrice: productPrice(p, price), productId: p.id, variantId: null, slug: p.slug, name_en: p.name_en, name_ar: p.name_ar, image: imgs[0], stockQuantity: p.stock_quantity, quantity: 1 });
    toast.success(t("added"));
  };
  return (
    <div>
    <Link to="/product/$slug" params={{ slug: p.slug }} className="group block">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {imgs[0] ? (
          <img
            src={imgs[0]}
            alt={pick(p.name_en, p.name_ar)}
            loading="lazy"
            className="h-full w-full object-contain transition-all duration-700"
          />
        ) : (
          <div className="flex h-full items-center justify-center font-display text-muted-foreground">
            ENDURO
          </div>
        )}
        {imgs[1] && (
          <img
            src={imgs[1]}
            alt=""
            loading="lazy"
            className="absolute inset-0 h-full w-full object-contain opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          />
        )}
        {!available && (
          <span className="absolute start-3 top-3 bg-background px-2 py-1 text-[10px] font-bold uppercase">
            {t("out_of_stock")}
          </span>
        )}
      </div>
      <div className="mt-4 flex items-start justify-between gap-4">
        <h3 className="font-sans text-sm font-semibold">{pick(p.name_en, p.name_ar)}</h3>
        <span className="whitespace-nowrap text-sm">{formatAED(productPrice(p, price), lang)}{productPrice(p, price) < regularPrice(p, price) && <s className="ms-1 text-xs text-muted-foreground">{formatAED(regularPrice(p, price), lang)}</s>}</span>
      </div>
    </Link>
      <button type="button" disabled={!available} onClick={onAdd} className="eyebrow mt-3 w-full border border-foreground py-2.5 transition-colors hover:bg-foreground hover:text-background disabled:opacity-40">
        {t("add_to_cart")}
      </button>
    </div>
  );
}
