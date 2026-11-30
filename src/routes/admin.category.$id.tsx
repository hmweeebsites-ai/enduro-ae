import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowLeft, ArrowUp, Pencil, Plus, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { isLowStock } from "@/lib/inventory";
import { FIXED_PRICE_AED, parsePriceInput, regularPrice } from "@/lib/pricing";
import { adminCategoriesQuery, settingsQuery, type Product } from "@/lib/store";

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

  if (!cat && !isLoading) return <p className="text-muted-foreground">Category not found. <Link to="/admin/categories" className="underline">Back</Link></p>;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <Link to="/admin/categories" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
            <ArrowLeft className="h-4 w-4" /> Categories
          </Link>
          <h1 className="truncate text-3xl uppercase">{cat?.name_en ?? "…"}</h1>
          <p className="text-sm text-muted-foreground">{inside.length} products · order here is the order shoppers see</p>
        </div>
        <Button asChild>
          <Link to="/admin/products/$id" params={{ id: "new" }} search={{ category: id }}>
            <Plus className="mr-1 h-4 w-4" /> New product
          </Link>
        </Button>
      </div>

      <div className="flex flex-col gap-2 border p-3 sm:flex-row sm:items-center">
        <select
          aria-label="Add existing product"
          className="h-10 min-w-0 flex-1 border bg-background px-2 text-sm"
          value={pick}
          onChange={(e) => setPick(e.target.value)}
        >
          <option value="">Add an existing product…</option>
          {outside.map((p) => (
            <option key={p.id} value={p.id}>{p.name_en}{p.is_published ? "" : " (hidden)"}</option>
          ))}
        </select>
        <Button onClick={addExisting} disabled={!pick || busy}>Add to category</Button>
      </div>

      <ul className="divide-y border">
        {isLoading && <li className="p-6 text-sm text-muted-foreground">Loading…</li>}
        {!isLoading && !inside.length && <li className="p-6 text-sm text-muted-foreground">No products in this category yet.</li>}
        {inside.map((p, i) => {
          const v = draft(p);
          const img = [...p.product_images].sort((a, b) => a.sort_order - b.sort_order).find((m) => m.kind === "image");
          const stockNum = Number(v.stock);
          return (
            <li key={p.id} className="space-y-3 p-3">
              <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                <div className="h-14 w-16 shrink-0 overflow-hidden bg-muted">
                  {img && <img src={img.url} alt="" className="h-full w-full object-contain" />}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-semibold">{p.name_en}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.product_images.length} photos
                    {stockNum === 0 ? " · Out of stock" : isLowStock(stockNum) ? " · Low stock" : ""}
                    {!p.is_published && " · Hidden"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center">
                  <Button size="icon" variant="ghost" aria-label="Move up" disabled={busy} onClick={() => reorder(i, i - 1)}><ArrowUp className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" aria-label="Move down" disabled={busy} onClick={() => reorder(i, i + 1)}><ArrowDown className="h-4 w-4" /></Button>
                  <Button asChild size="icon" variant="ghost" aria-label="Edit details and photos">
                    <Link to="/admin/products/$id" params={{ id: p.id }}><Pencil className="h-4 w-4" /></Link>
                  </Button>
                  <Button size="icon" variant="ghost" aria-label="Remove from category" disabled={busy} onClick={() => remove(p)}><X className="h-4 w-4 text-destructive" /></Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-[repeat(3,minmax(0,8rem))_auto_minmax(0,1fr)_auto] sm:items-end">
                <label className="text-xs">Price (AED)
                  <Input inputMode="decimal" value={v.price} onChange={(e) => setDraft(p, { price: e.target.value })} />
                </label>
                <label className="text-xs">Sale price
                  <Input inputMode="decimal" placeholder="None" value={v.sale} onChange={(e) => setDraft(p, { sale: e.target.value })} />
                </label>
                <label className="text-xs">Stock
                  <Input inputMode="numeric" value={v.stock} onChange={(e) => setDraft(p, { stock: e.target.value })} />
                </label>
                <label className="flex h-10 items-center gap-2 text-xs">
                  <Switch checked={v.published} onCheckedChange={(c) => setDraft(p, { published: c })} /> Available
                </label>
                <select
                  aria-label={`Move ${p.name_en} to category`}
                  className="h-10 min-w-0 border bg-background px-2 text-xs"
                  value=""
                  onChange={(e) => moveTo(p, e.target.value)}
                >
                  <option value="">Move to…</option>
                  {cats.filter((c) => c.id !== id).map((c) => <option key={c.id} value={c.id}>{c.name_en}</option>)}
                </select>
                <Button size="sm" className="h-10" disabled={busy || !drafts[p.id]} onClick={() => save(p)}>Save</Button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
