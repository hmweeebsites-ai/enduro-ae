import { createFileRoute, Link, Outlet, useMatch } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { FIXED_PRICE_AED, formatAED, parsePriceInput, productPrice, regularPrice } from "@/lib/pricing";
import { settingsQuery } from "@/lib/store";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Product } from "@/lib/store";
import { isLowStock } from "@/lib/inventory";

import { AdminMedia } from "@/components/admin/AdminMedia";
export const Route = createFileRoute("/admin/products")({ component: Products });

function Products() {
  const child = useMatch({ from: "/admin/products/$id", shouldThrow: false });
  const { data = [] } = useQuery({
    queryKey: ["admin", "products"],
    queryFn: async () =>
      ((
        await supabase
          .from("products")
          .select("*, product_images(*), product_variants(*)")
          .order("sort_order")
      ).data ?? []) as Product[],
  });
  const qc = useQueryClient();
  const { data: settings } = useQuery(settingsQuery);
  const storePrice = Number(settings?.unit_price ?? FIXED_PRICE_AED);
  const [edits, setEdits] = useState<Record<string, { price: string; sale: string }>>({});
  const [allPrice, setAllPrice] = useState("");
  const [saving, setSaving] = useState(false);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin"] });
    qc.invalidateQueries({ queryKey: ["products"] });
    qc.invalidateQueries({ queryKey: ["product"] });
    qc.invalidateQueries({ queryKey: ["settings"] });
  };
  const val = (p: Product) =>
    edits[p.id] ?? {
      price: String(regularPrice(p, storePrice)),
      sale: p.sale_price != null ? String(p.sale_price) : "",
    };
  const savePrice = async (p: Product) => {
    const v = val(p);
    const reg = parsePriceInput(v.price);
    const sale = parsePriceInput(v.sale);
    if (!reg.ok || reg.value == null) { toast.error("Enter a valid price greater than 0 (max 2 decimals)."); return; }
    if (!sale.ok) { toast.error("Sale price must be empty or a valid amount greater than 0."); return; }
    if (sale.value != null && sale.value >= reg.value)
      { toast.error("Sale price must be lower than the regular price."); return; }
    setSaving(true);
    const { error } = await supabase
      .from("products")
      .update({
        price_override: reg.value === storePrice ? null : reg.value,
        sale_price: sale.value,
        updated_at: new Date().toISOString(),
      })
      .eq("id", p.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    setEdits(({ [p.id]: _, ...rest }) => rest);
    toast.success(`Price saved for ${p.name_en}`);
    refresh();
  };
  const applyAll = async () => {
    const r = parsePriceInput(allPrice);
    if (!r.ok || r.value == null) { toast.error("Enter a valid price greater than 0 (max 2 decimals)."); return; }
    if (!confirm(`Set every product to ${formatAED(r.value)}? Custom prices and sale prices will be cleared. Existing orders keep their original prices.`)) return;
    setSaving(true);
    const a = await supabase.from("store_settings").update({ unit_price: r.value }).eq("id", 1);
    const b = a.error
      ? a
      : await supabase.from("products").update({ price_override: null, sale_price: null }).not("id", "is", null);
    setSaving(false);
    if (b.error) { toast.error(b.error.message); return; }
    setAllPrice("");
    setEdits({});
    toast.success(`All products now cost ${formatAED(r.value)}`);
    refresh();
  };
  if (child) return <Outlet />;
  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-4xl uppercase">Products</h1>
        <Button asChild>
          <Link to="/admin/products/$id" params={{ id: "new" }}>
            <Plus className="h-4 w-4" />
            Add product
          </Link>
        </Button>
      </div>
      <section className="mt-6 border border-border bg-card p-4">
        <h2 className="text-xl uppercase">Prices</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Changes show in the shop straight away. Orders already placed keep the price they were bought at.
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="grid gap-1 text-xs">
            Set price for all products (AED)
            <Input inputMode="decimal" placeholder={String(storePrice)} value={allPrice} onChange={(e) => setAllPrice(e.target.value)} className="w-40" />
          </label>
          <Button variant="outline" disabled={saving} onClick={applyAll}>Apply to all</Button>
        </div>
      </section>
      <div className="mt-6 grid gap-3">
        {data.map((p) => {
          const img = [...p.product_images]
            .sort((a, b) => a.sort_order - b.sort_order)
            .find((m) => m.kind === "image");
          const v = val(p);
          return (
            <div key={p.id} className="border border-border bg-card">
            <Link
              to="/admin/products/$id"
              params={{ id: p.id }}
              className="flex items-center gap-4 p-3 hover:bg-secondary"
            >
              <div className="h-14 w-20 bg-muted">
                {img && <AdminMedia url={img.url} className="h-full w-full object-cover" />}
              </div>
              <div className="flex-1">
                <p className="font-semibold">{p.name_en}</p>
                <p className="text-xs text-muted-foreground">
                  {p.product_images.length} media · {p.product_variants.length} variants
                </p>
                <p
                  className={`mt-1 text-xs font-semibold ${isLowStock(p.stock_quantity) ? "text-destructive" : "text-muted-foreground"}`}
                >
                  {p.stock_quantity === 0
                    ? "Stock: 0"
                    : isLowStock(p.stock_quantity)
                      ? `Low stock — only ${p.stock_quantity} left`
                      : `Stock: ${p.stock_quantity}`}
                </p>
              </div>
              <div className="flex gap-2 text-[10px] font-bold uppercase">
                {p.is_featured && <span className="bg-accent px-2 py-1">Featured</span>}
                {!p.is_published && <span className="bg-muted px-2 py-1">Hidden</span>}
                {!p.in_stock && (
                  <span className="bg-destructive px-2 py-1 text-destructive-foreground">
                    Out of stock
                  </span>
                )}
              </div>
            </Link>
            <div className="flex flex-wrap items-end gap-2 border-t border-border p-3">
              <label className="grid gap-1 text-xs">
                Price (AED)
                <Input inputMode="decimal" value={v.price} onChange={(e) => setEdits({ ...edits, [p.id]: { ...v, price: e.target.value } })} className="w-28" />
              </label>
              <label className="grid gap-1 text-xs">
                Sale price (optional)
                <Input inputMode="decimal" placeholder="None" value={v.sale} onChange={(e) => setEdits({ ...edits, [p.id]: { ...v, sale: e.target.value } })} className="w-28" />
              </label>
              <Button size="sm" disabled={saving || !edits[p.id]} onClick={() => savePrice(p)}>Save price</Button>
              <span className="text-xs text-muted-foreground">
                Customers pay {formatAED(productPrice(p, storePrice))}
                {p.sale_price != null && productPrice(p, storePrice) < regularPrice(p, storePrice) &&
                  ` (${Math.round((1 - productPrice(p, storePrice) / regularPrice(p, storePrice)) * 100)}% off)`}
              </span>
            </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
