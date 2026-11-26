import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Minus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { useI18n } from "@/lib/i18n";
import { FIXED_PRICE_AED, formatAED, productPrice } from "@/lib/pricing";
import { productsQuery, settingsQuery } from "@/lib/store";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Your cart — ENDURO.AE" },
      { name: "description", content: "Review the ENDURO eyewear in your cart." },
      { property: "og:title", content: "Your cart — ENDURO.AE" },
      { property: "og:description", content: "Review your ENDURO eyewear." },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { items, setQty, remove } = useCart();
  const { t, pick, lang } = useI18n();
  const { data: s } = useQuery(settingsQuery);
  const price = Number(s?.unit_price ?? FIXED_PRICE_AED);
  const { data: live = [] } = useQuery(productsQuery);
  const priceOf = (i: { productId: string; unitPrice?: number | undefined }) => {
    const lp = live.find((x) => x.id === i.productId);
    return lp ? productPrice(lp, price) : (i.unitPrice ?? price);
  };
  const subtotal = items.reduce((a, i) => a + i.quantity * priceOf(i), 0);
  if (!items.length)
    return (
      <div className="py-32 text-center">
        <h1 className="text-5xl uppercase">{t("cart")}</h1>
        <p className="mt-4 text-muted-foreground">{t("cart_empty")}</p>
        <Button asChild className="mt-8 rounded-none uppercase tracking-widest">
          <Link to="/shop">{t("continue_shopping")}</Link>
        </Button>
      </div>
    );
  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 md:grid-cols-[1fr_360px] md:px-8">
      <div>
        <h1 className="text-5xl uppercase">{t("cart")}</h1>
        <ul className="mt-10 divide-y divide-border border-y border-border">
          {items.map((i) => (
            <li key={i.productId + (i.variantId ?? "")} className="flex gap-4 py-6">
              <img src={i.image} alt="" className="h-24 w-32 bg-muted object-cover" />
              <div className="flex flex-1 flex-col">
                <div className="flex justify-between gap-2">
                  <Link to="/product/$slug" params={{ slug: i.slug }} className="font-semibold">
                    {pick(i.name_en, i.name_ar)}
                  </Link>
                  <button onClick={() => remove(i.productId, i.variantId)} aria-label={t("remove")}>
                    <X className="h-4 w-4" />
                  </button>
                </div>
                {i.variant_en && (
                  <p className="text-sm text-muted-foreground">
                    {pick(i.variant_en, i.variant_ar)}
                  </p>
                )}
                <p className="text-sm text-muted-foreground">{formatAED(i.unitPrice ?? price, lang)}</p>
                {i.stockQuantity !== undefined && i.quantity >= i.stockQuantity && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    Only {i.stockQuantity} available
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between">
                  <div className="inline-flex items-center border border-border">
                    <button
                      className="p-2"
                      aria-label="Decrease"
                      onClick={() => setQty(i.productId, i.variantId, i.quantity - 1)}
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-8 text-center text-sm">{i.quantity}</span>
                    <button
                      className="p-2 disabled:opacity-30"
                      aria-label="Increase"
                      disabled={i.quantity >= Math.min(20, i.stockQuantity ?? 20)}
                      onClick={() => setQty(i.productId, i.variantId, i.quantity + 1)}
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <span className="font-semibold">{formatAED(priceOf(i) * i.quantity, lang)}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <aside className="h-fit bg-secondary p-8">
        <div className="flex justify-between">
          <span>{t("subtotal")}</span>
          <span>{formatAED(subtotal, lang)}</span>
        </div>
        <div className="mt-3 flex justify-between text-sm text-muted-foreground">
          <span>{t("delivery")}</span>
          <span>{t("delivery_calc")}</span>
        </div>
        <Button asChild size="lg" className="mt-8 w-full rounded-none uppercase tracking-widest">
          <Link to="/checkout">{t("checkout")}</Link>
        </Button>
        <Link to="/shop" className="mt-4 block text-center text-sm underline">
          {t("continue_shopping")}
        </Link>
      </aside>
    </div>
  );
}
