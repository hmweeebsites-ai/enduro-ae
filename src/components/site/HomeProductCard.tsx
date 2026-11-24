import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useCart } from "@/lib/cart";
import { useI18n } from "@/lib/i18n";
import { productPrice, regularPrice, formatAED } from "@/lib/pricing";
import { hasAvailableStock } from "@/lib/inventory";
import { type Product } from "@/lib/store";

export function HomeProductCard({ p, price, images }: { p: Product; price: number; images: string[] }) {
  const { pick, lang, t } = useI18n();
  const imgs = p.product_images.filter((m) => m.kind === "image");
  const { add } = useCart();
  const nav = useNavigate();
  const options = p.product_variants.length
    ? p.product_variants.map((v) => pick(v.name_en, v.name_ar)).join(", ")
    : `${t("colourway")}: ${pick(p.name_en, p.name_ar)}`;
  const description = pick(p.description_en, p.description_ar);
  const available = hasAvailableStock(p);

  const onAdd = () => {
    if (p.product_variants.length) {
      void nav({ to: "/product/$slug", params: { slug: p.slug } });
      return;
    }
    add({ unitPrice: productPrice(p, price),
      productId: p.id,
      variantId: null,
      slug: p.slug,
      name_en: p.name_en,
      name_ar: p.name_ar,
      image: imgs[0]?.url,
      stockQuantity: p.stock_quantity,
      quantity: 1,
    });
    toast.success(t("added"));
  };

  return (
    <article className="group flex h-full flex-col" data-product-id={p.id}>
      <Link to="/product/$slug" params={{ slug: p.slug }} className="block flex-1">
        <div className="relative aspect-[4/3] overflow-hidden border border-border/60 bg-muted transition-colors duration-500 group-hover:border-foreground/30">
          {images[0] ? (
            <img
              src={images[0]}
              alt={pick(p.name_en, p.name_ar)}
              loading="lazy"
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex h-full items-center justify-center font-display text-muted-foreground">
              ENDURO
            </div>
          )}
          {images[1] && (
            <img
              src={images[1]}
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
        <div className="mt-4 flex items-start justify-between gap-3">
          <h3 className="font-sans text-sm font-semibold leading-snug md:text-base">
            {pick(p.name_en, p.name_ar)}
          </h3>
          <span className="whitespace-nowrap text-sm font-medium">{formatAED(productPrice(p, price), lang)}{productPrice(p, price) < regularPrice(p, price) && <s className="ms-1 text-xs text-muted-foreground">{formatAED(regularPrice(p, price), lang)}</s>}</span>
        </div>
        <p className="mt-3 text-[10px] font-semibold uppercase leading-relaxed tracking-[0.12em] text-muted-foreground">
          {options}
        </p>
        {description && (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground md:text-sm">
            {description}
          </p>
        )}
      </Link>
      <button
        type="button"
        disabled={!available}
        onClick={onAdd}
        className="eyebrow mt-4 w-full border border-foreground py-2.5 transition-colors duration-300 hover:bg-foreground hover:text-background disabled:cursor-not-allowed disabled:opacity-40"
      >
        {available ? t("add_to_cart") : t("out_of_stock")}
      </button>
    </article>
  );
}
