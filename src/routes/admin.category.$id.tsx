import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowLeft, ArrowUp, GripVertical, Pencil, Plus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { isLowStock } from "@/lib/inventory";
import { FIXED_PRICE_AED, parsePriceInput, regularPrice } from "@/lib/pricing";
import { adminCategoriesQuery, settingsQuery, type Product } from "@/lib/store";

import { AdminMedia } from "@/components/admin/AdminMedia";
export const Route = createFileRoute("/admin/category/$id")({ component: CategoryProducts });

type Row = Product & { product_categories: { category_id: string; sort_order: number }[] };
type Draft = { price: string; sale: string; stock: string; published: boolean };

function CategoryProducts() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const { data: cats = [] } = useQuery(adminCategoriesQuery);
  const cat = cats.find((c) => c.id === id);
  const { data: settings } = useQuery(settingsQuery);
  const storePrice = Number(settings?.unit_price ?? FIXED_PRICE_AED);
  const { data: all = [], isLoading } = useQuery({
    queryKey: ["admin", "products", "with-categories"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, product_images(*), product_variants(*), product_categories(category_id, sort_order)")
        .order("sort_order");
      if (error) throw error;
      return data as Row[];
    },
  });
  const pos = (p: Row) => p.product_categories.find((c) => c.category_id === id)?.sort_order ?? 0;
  const inside = all.filter((p) => p.product_categories.some((c) => c.category_id === id)).sort((a, b) => pos(a) - pos(b));
  const outside = all.filter((p) => !p.product_categories.some((c) => c.category_id === id));
  const [pick, setPick] = useState("");
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin"] });
    qc.invalidateQueries({ queryKey: ["categories"] });
    qc.invalidateQueries({ queryKey: ["products"] });
    qc.invalidateQueries({ queryKey: ["product"] });
  };
  const run = async (fn: () => Promise<{ error: { message: string } | null }>, ok?: string) => {
    setBusy(true);
    const { error } = await fn();
    setBusy(false);
    if (error) toast.error(error.message);
    else if (ok) toast.success(ok);
    refresh();
    return !error;
  };

  const addExisting = () => {
    if (!pick) return;
    const next = inside.length ? Math.max(...inside.map(pos)) + 1 : 0;
    run(async () => supabase.from("product_categories").insert({ product_id: pick, category_id: id, sort_order: next }), "Product added").then(() => setPick(""));
  };
  const remove = (p: Row) => {
    if (!confirm(`Remove “${p.name_en}” from this category? The product itself is kept.`)) return;
    run(async () => supabase.from("product_categories").delete().eq("product_id", p.id).eq("category_id", id), "Removed from category");
  };
  const moveTo = (p: Row, target: string) => {
    if (!target) return;
    const already = p.product_categories.some((c) => c.category_id === target);
    run(async () => {
      const d = await supabase.from("product_categories").delete().eq("product_id", p.id).eq("category_id", id);
      if (d.error || already) return d;
      return supabase.from("product_categories").insert({ product_id: p.id, category_id: target, sort_order: 100000 });
    }, "Product moved");
  };
  const reorder = (from: number, to: number) => {
    if (to < 0 || to >= inside.length) return;
    const next = [...inside];
    const [m] = next.splice(from, 1);
    next.splice(to, 0, m!);
    run(async () => {
      const res = await Promise.all(
        next.map((p, i) => supabase.from("product_categories").update({ sort_order: i }).eq("product_id", p.id).eq("category_id", id)),
      );
      return res.find((r) => r.error) ?? { error: null };
    });
  };

  const draft = (p: Row): Draft =>
    drafts[p.id] ?? {
      price: String(regularPrice(p, storePrice)),
      sale: p.sale_price != null ? String(p.sale_price) : "",
      stock: String(p.stock_quantity),
      published: p.is_published,
    };
  const setDraft = (p: Row, patch: Partial<Draft>) => setDrafts((d) => ({ ...d, [p.id]: { ...draft(p), ...patch } }));
  const save = async (p: Row) => {
    const v = draft(p);
    const reg = parsePriceInput(v.price);
    const sale = parsePriceInput(v.sale);
    const stock = Number(v.stock);
    if (!reg.ok || reg.value == null) { toast.error("Enter a valid price greater than 0 (max 2 decimals)."); return; }
    if (!sale.ok) { toast.error("Sale price must be empty or a valid amount greater than 0."); return; }
    if (sale.value != null && sale.value >= reg.value) { toast.error("Sale price must be lower than the regular price."); return; }
    if (!Number.isInteger(stock) || stock < 0) { toast.error("Stock must be a whole number of 0 or more."); return; }
    const ok = await run(
      async () =>
        supabase
          .from("products")
          .update({
            price_override: reg.value === storePrice ? null : reg.value,
            sale_price: sale.value,
            stock_quantity: stock,
            in_stock: stock > 0,
            is_published: v.published,
            updated_at: new Date().toISOString(),
          })
          .eq("id", p.id),
      `Saved ${p.name_en}`,
    );
    if (ok) setDrafts(({ [p.id]: _, ...rest }) => rest);
  };

  if (!cat && !isLoading) return <p className="text-muted-foreground">Category not found. <Link to="/admin/categories" className="underline">Back to categories</Link></p>;

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <Link to="/admin/categories" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to categories
        </Link>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl uppercase">{cat?.name_en ?? "…"}</h1>
            <p className="mt-1 text-sm text-muted-foreground">Choose the products in this category and arrange the order customers see.</p>
          </div>
          <Button asChild>
            <Link to="/admin/products/$id" params={{ id: "new" }} search={{ category: id }}>
              <Plus className="h-4 w-4" /> Create new product
            </Link>
          </Button>
        </div>
      </div>

      <section className="border border-border bg-card p-4">
        <h2 className="text-xl uppercase">Add an existing product</h2>
        <p className="mt-1 text-xs text-muted-foreground">Select a product from the dropdown, then select Add. This does not change or duplicate the product.</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <select
            aria-label="Choose a product to add"
            className="h-10 min-w-0 flex-1 border border-input bg-background px-3 text-sm"
            value={pick}
            onChange={(e) => setPick(e.target.value)}
          >
            <option value="">Choose a product…</option>
            {outside.map((p) => (
              <option key={p.id} value={p.id}>{p.name_en}{p.is_published ? "" : " (hidden)"}</option>
            ))}
          </select>
          <Button onClick={addExisting} disabled={!pick || busy}>Add to this category</Button>
        </div>
        {!isLoading && !outside.length && <p className="mt-2 text-xs text-muted-foreground">Every product is already in this category.</p>}
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl uppercase">Products in this category</h2>
            <p className="mt-1 text-xs text-muted-foreground">Drag a product or use Move up and Move down. The first product appears first on the website.</p>
          </div>
          <span className="text-sm text-muted-foreground">{inside.length} {inside.length === 1 ? "product" : "products"}</span>
        </div>
        <ul className="mt-3 divide-y divide-border border border-border bg-card">
          {isLoading && <li className="p-6 text-sm text-muted-foreground">Loading…</li>}
          {!isLoading && !inside.length && <li className="p-6 text-sm text-muted-foreground">No products yet. Add an existing product above or create a new one.</li>}
          {inside.map((p, i) => {
            const v = draft(p);
            const img = [...p.product_images].sort((a, b) => a.sort_order - b.sort_order).find((m) => m.kind === "image");
            const stockNum = Number(v.stock);
            return (
              <li
                key={p.id}
                draggable={!busy}
                onDragStart={() => setDrag(i)}
                onDragEnd={() => setDrag(null)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (drag !== null) reorder(drag, i);
                  setDrag(null);
                }}
                className={`p-4 ${drag === i ? "opacity-50" : ""}`}
              >
                <div className="flex items-center gap-3">
                  <GripVertical className="h-5 w-5 shrink-0 cursor-grab opacity-50" aria-label="Drag to reorder" />
                  <span className="w-5 shrink-0 text-center text-xs text-muted-foreground">{i + 1}</span>
                  <div className="h-14 w-16 shrink-0 overflow-hidden bg-muted">
                    {img && <AdminMedia url={img.url} className="h-full w-full object-contain" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{p.name_en}</p>
                    <p className="text-xs text-muted-foreground">
                      {stockNum === 0 ? "Out of stock" : isLowStock(stockNum) ? `Low stock: ${stockNum} left` : `${stockNum} in stock`}
                      {!p.is_published && " · Hidden from website"}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2 sm:pl-12">
                  <Button size="sm" variant="outline" disabled={busy || i === 0} onClick={() => reorder(i, i - 1)}><ArrowUp className="h-4 w-4" /> Move up</Button>
                  <Button size="sm" variant="outline" disabled={busy || i === inside.length - 1} onClick={() => reorder(i, i + 1)}><ArrowDown className="h-4 w-4" /> Move down</Button>
                  <Button asChild size="sm" variant="outline">
                    <Link to="/admin/products/$id" params={{ id: p.id }}><Pencil className="h-4 w-4" /> Edit product</Link>
                  </Button>
                  <Button size="sm" variant="ghost" className="text-destructive" disabled={busy} onClick={() => remove(p)}><X className="h-4 w-4" /> Remove from category</Button>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] sm:items-end sm:pl-12">
                  <label className="grid gap-1 text-xs font-medium">
                    Move to another category
                    <select
                      aria-label={`Move ${p.name_en} to another category`}
                      className="h-10 min-w-0 border border-input bg-background px-3 text-sm font-normal"
                      value=""
                      disabled={busy}
                      onChange={(e) => moveTo(p, e.target.value)}
                    >
                      <option value="">Choose a category…</option>
                      {cats.filter((c) => c.id !== id).map((c) => <option key={c.id} value={c.id}>{c.name_en}</option>)}
                    </select>
                  </label>
                  <p className="text-xs text-muted-foreground sm:pb-3">Moving removes the product from this category only. It stays in your store.</p>
                </div>

                <details className="mt-3 border-t border-border pt-3 sm:ml-12">
                  <summary className="cursor-pointer text-sm font-medium">Price, stock and availability</summary>
                  <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-[repeat(3,minmax(0,8rem))_auto_auto] sm:items-end">
                    <label className="grid gap-1 text-xs">Price (AED)
                      <Input inputMode="decimal" value={v.price} onChange={(e) => setDraft(p, { price: e.target.value })} />
                    </label>
                    <label className="grid gap-1 text-xs">Sale price (optional)
                      <Input inputMode="decimal" placeholder="None" value={v.sale} onChange={(e) => setDraft(p, { sale: e.target.value })} />
                    </label>
                    <label className="grid gap-1 text-xs">Stock quantity
                      <Input inputMode="numeric" value={v.stock} onChange={(e) => setDraft(p, { stock: e.target.value })} />
                    </label>
                    <label className="flex h-10 items-center gap-2 text-xs">
                      <Switch checked={v.published} onCheckedChange={(c) => setDraft(p, { published: c })} /> Available
                    </label>
                    <Button size="sm" className="h-10" disabled={busy || !drafts[p.id]} onClick={() => save(p)}>Save changes</Button>
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
