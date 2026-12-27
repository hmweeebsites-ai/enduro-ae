import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Film, RefreshCw, Star, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { adminCategoriesQuery, type Product } from "@/lib/store";
import { slugify, uniqueSlug } from "@/lib/slug";

import { AdminMedia } from "@/components/admin/AdminMedia";
import { mediaPath, privateMediaUrl } from "@/lib/media-links";
export const Route = createFileRoute("/admin/products/$id")({
  validateSearch: (s: Record<string, unknown>): { category?: string } =>
    typeof s["category"] === "string" ? { category: s["category"] } : {},
  component: EditProduct,
});

const TEN_YEARS = 60 * 60 * 24 * 365 * 10;
/** Deletes the stored file so its previously issued signed link stops working. */
async function deleteStoredMedia(urls: string[]) {
  const paths = urls
    .map((u) => u.match(/\/product-media\/([^?]+)/)?.[1])
    .filter((x): x is string => Boolean(x))
    .map(decodeURIComponent);
  if (paths.length) await supabase.storage.from("product-media").remove(paths);
}
async function uploadMedia(file: File, published: boolean) {
  const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
  const path = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("product-media")
    .upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) throw error;
  const kind = file.type.startsWith("video/") ? "video" : "image";
  // Hidden products never get a shareable link: only a private reference admins can open.
  if (!published) return { url: privateMediaUrl(path), kind };
  const { data, error: e2 } = await supabase.storage
    .from("product-media")
    .createSignedUrl(path, TEN_YEARS);
  if (e2 || !data) throw e2 ?? new Error("Upload failed");
  return { url: data.signedUrl, kind };
}
type MediaRow = { id: string; url: string };
/** Issues shareable links for a product's media (used when it is, or stays, published). */
async function publishProductMedia(rows: MediaRow[]) {
  for (const m of rows) {
    const path = mediaPath(m.url);
    if (!path) continue;
    const { data: sg, error } = await supabase.storage.from("product-media").createSignedUrl(path, TEN_YEARS);
    if (error || !sg) throw error ?? new Error("Could not publish a photo");
    const up = await supabase.from("product_images").update({ url: sg.signedUrl }).eq("id", m.id);
    if (up.error) throw up.error;
  }
}
/**
 * Moves every file to a fresh path so links already handed out stop working, and stores a
 * private reference. If any file cannot be moved, nothing stays half-hidden: it throws.
 */
async function hideProductMedia(rows: MediaRow[]) {
  const moved: MediaRow[] = [];
  try {
    for (const m of rows) {
      const from = mediaPath(m.url);
      if (!from) continue;
      const to = `${crypto.randomUUID()}.${from.split(".").pop() || "bin"}`;
      let mv = await supabase.storage.from("product-media").move(from, to);
      if (mv.error) mv = await supabase.storage.from("product-media").move(from, to);
      if (mv.error) throw mv.error;
      const url = privateMediaUrl(to);
      moved.push({ id: m.id, url });
      const up = await supabase.from("product_images").update({ url }).eq("id", m.id);
      if (up.error) throw up.error;
    }
  } catch (e) {
    await publishProductMedia(moved).catch(() => undefined);
    throw e;
  }
}

const empty = {
  slug: "",
  name_en: "",
  name_ar: "",
  description_en: "",
  description_ar: "",
  is_featured: false,
  is_published: true,
  in_stock: true,
  stock_quantity: 10,
  sort_order: 100,
};

function EditProduct() {
  const { id } = Route.useParams();
  const isNew = id === "new";
  const nav = useNavigate();
  const qc = useQueryClient();
  const { data: p, refetch } = useQuery({
    queryKey: ["admin", "product", id],
    enabled: !isNew,
    queryFn: async () =>
      (
        await supabase
          .from("products")
          .select("*, product_images(*), product_variants(*), product_categories(category_id)")
          .eq("id", id)
          .single()
      ).data as Product | null,
  });
  const [f, setF] = useState(empty);
  const { data: allCats = [] } = useQuery(adminCategoriesQuery);
  const { category: presetCat } = Route.useSearch();
  const [cats, setCats] = useState<string[]>(isNew && presetCat ? [presetCat] : []);
  const [categoryToAdd, setCategoryToAdd] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const [replacing, setReplacing] = useState<string | null>(null);
  const [vName, setVName] = useState({ en: "", ar: "" });
  const [pending, setPending] = useState<{ file: File; preview: string }[]>([]);
  const pendingRef = useRef<HTMLInputElement>(null);
  const addPending = (files: FileList | null) => {
    if (!files?.length) return;
    setPending((cur) => [...cur, ...Array.from(files).map((file) => ({ file, preview: URL.createObjectURL(file) }))]);
    if (pendingRef.current) pendingRef.current.value = "";
  };
  const movePending = (i: number, d: number) =>
    setPending((cur) => {
      const n = [...cur];
      const j = i + d;
      if (j < 0 || j >= n.length) return cur;
      [n[i], n[j]] = [n[j]!, n[i]!];
      return n;
    });
  useEffect(() => {
    if (p) setCats((p.product_categories ?? []).map((c) => c.category_id));
  }, [p]);
  useEffect(() => {
    if (p)
      setF({
        slug: p.slug,
        name_en: p.name_en,
        name_ar: p.name_ar,
        description_en: p.description_en,
        description_ar: p.description_ar,
        is_featured: p.is_featured,
        is_published: p.is_published,
        in_stock: p.in_stock,
        stock_quantity: p.stock_quantity,
        sort_order: p.sort_order,
      });
  }, [p]);
  const media = [...(p?.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const variants = [...(p?.product_variants ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const done = () => {
    refetch();
    qc.invalidateQueries({ queryKey: ["admin"] });
    qc.invalidateQueries({ queryKey: ["products"] });
    qc.invalidateQueries({ queryKey: ["product"] });
  };

  const save = async () => {
    if (!f.name_en.trim()) {
      toast.error("English name is required");
      return;
    }
    if (!Number.isInteger(f.stock_quantity) || f.stock_quantity < 0) {
      toast.error("Stock quantity must be a whole number of 0 or more");
      return;
    }
    setBusy(true);
    const base = slugify(f.slug || f.name_en);
    const { data: clash, error: ce } = await supabase
      .from("products")
      .select("id,slug")
      .or(`slug.eq.${base},slug.like.${base}-%`);
    if (ce) {
      setBusy(false);
      toast.error(ce.message);
      return;
    }
    const slug = uniqueSlug(
      base,
      (clash ?? []).filter((x) => x.id !== id).map((x) => x.slug),
    );
    const row = {
      ...f,
      slug,
      in_stock: f.stock_quantity > 0 && f.in_stock,
      updated_at: new Date().toISOString(),
    };
    // Hide the photos first: the product is only saved as hidden once every old link is dead.
    const hiding = !isNew && Boolean(p?.is_published) && !row.is_published;
    if (hiding) {
      try {
        await hideProductMedia(p?.product_images ?? []);
      } catch (e) {
        setBusy(false);
        toast.error(
          `The product was not hidden because a photo could not be made private. Please try again. (${e instanceof Error ? e.message : "storage error"})`,
        );
        done();
        return;
      }
    }
    const r = isNew
      ? await supabase.from("products").insert(row).select("id").single()
      : await supabase.from("products").update(row).eq("id", id).select("id").single();
    setBusy(false);
    if (r.error) {
      if (hiding) {
        // Saving failed, so the product is still published: give its photos working links again.
        const { data: imgs } = await supabase.from("product_images").select("id,url").eq("product_id", id);
        await publishProductMedia(imgs ?? []).catch(() => undefined);
        done();
      }
      toast.error(
        r.error.code === "23505" ? "That web address is taken, please save again." : r.error.message,
      );
      return;
    }
    if (slug !== f.slug) setF((cur) => ({ ...cur, slug }));
    if (r.data) {
      const pid = r.data.id;
      // Diff instead of replace so each category keeps this product's position.
      const before = isNew ? [] : (p?.product_categories ?? []).map((c) => c.category_id);
      const removed = before.filter((c) => !cats.includes(c));
      const added = cats.filter((c) => !before.includes(c));
      const d = removed.length
        ? await supabase.from("product_categories").delete().eq("product_id", pid).in("category_id", removed)
        : { error: null };
      const ins = added.length
        ? await supabase
            .from("product_categories")
            .insert(added.map((category_id) => ({ product_id: pid, category_id, sort_order: 100000 })))
        : { error: null };
      if (d.error || ins.error) toast.error((d.error ?? ins.error)!.message);
      qc.invalidateQueries({ queryKey: ["categories"] });
    }
    if (isNew && r.data && pending.length) {
      setBusy(true);
      try {
        let n = 0;
        for (const x of pending) {
          const m = await uploadMedia(x.file, row.is_published);
          const { error } = await supabase
            .from("product_images")
            .insert({ product_id: r.data.id, url: m.url, kind: m.kind, sort_order: n++ });
          if (error) throw error;
        }
        setPending([]);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Upload failed");
      } finally {
        setBusy(false);
      }
    }
    // Hidden products hold private references only; shareable links are issued when published again.
    if (!isNew && !p?.is_published && row.is_published) {
      const { data: imgs } = await supabase.from("product_images").select("id,url").eq("product_id", id);
      try {
        await publishProductMedia(imgs ?? []);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Could not publish a photo");
      }
    }
    toast.success("Saved");
    done();
    if (isNew && r.data) nav({ to: "/admin/products/$id", params: { id: r.data.id } });
  };
  const del = async () => {
    if (
      !confirm("Delete this product permanently? (Tip: switch off 'Published' to hide it instead.)")
    )
      return;
    const { data: imgs } = await supabase.from("product_images").select("url").eq("product_id", id);
    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
      return;
    }
    await deleteStoredMedia((imgs ?? []).map((m) => m.url));
    done();
    nav({ to: "/admin/products" });
  };
  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      let n = media.length ? Math.max(...media.map((m) => m.sort_order)) + 1 : 0;
      for (const file of Array.from(files)) {
        const m = await uploadMedia(file, p?.is_published ?? false);
        const { error } = await supabase
          .from("product_images")
          .insert({ product_id: id, url: m.url, kind: m.kind, sort_order: n++ });
        if (error) throw error;
      }
      toast.success("Uploaded");
      done();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };
  const replaceFile = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file || !replacing) return;
    setBusy(true);
    try {
      const oldUrl = media.find((x) => x.id === replacing)?.url;
      const m = await uploadMedia(file, p?.is_published ?? false);
      const { error } = await supabase
        .from("product_images")
        .update({ url: m.url, kind: m.kind })
        .eq("id", replacing);
      if (error) throw error;
      // Delete the replaced file so its old link stops working, unless another photo still uses it.
      if (oldUrl) {
        const { count } = await supabase
          .from("product_images")
          .select("id", { count: "exact", head: true })
          .eq("url", oldUrl);
        if (count === 0) await deleteStoredMedia([oldUrl]);
      }
      toast.success("Replaced");
      done();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
      setReplacing(null);
      if (replaceRef.current) replaceRef.current.value = "";
    }
  };
  const move = async (i: number, d: -1 | 1) => {
    const a = media[i],
      b = media[i + d];
    if (!a || !b) return;
    await supabase
      .from("product_images")
      .update({ sort_order: b.sort_order === a.sort_order ? a.sort_order + d : b.sort_order })
      .eq("id", a.id);
    await supabase.from("product_images").update({ sort_order: a.sort_order }).eq("id", b.id);
    done();
  };
  const makeMain = async (i: number) => {
    const ordered = [media[i]!, ...media.filter((_, k) => k !== i)];
    for (const [k, m] of ordered.entries())
      await supabase.from("product_images").update({ sort_order: k }).eq("id", m.id);
    done();
  };
  const removeMedia = async (mid: string) => {
    if (!confirm("Remove this media from the product?")) return;
    const url = media.find((m) => m.id === mid)?.url;
    const { error } = await supabase.from("product_images").delete().eq("id", mid);
    if (!error && url) await deleteStoredMedia([url]);
    done();
  };
  const addVariant = async () => {
    if (!vName.en.trim()) return;
    const { error } = await supabase.from("product_variants").insert({
      product_id: id,
      name_en: vName.en,
      name_ar: vName.ar,
      sort_order: variants.length,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    setVName({ en: "", ar: "" });
    done();
  };

  const tf = (k: keyof typeof f, label: string, area = false, dir: "ltr" | "rtl" = "ltr") => (
    <div className="grid gap-2">
      <Label>{label}</Label>
      {area ? (
        <Textarea
          dir={dir}
          rows={4}
          value={String(f[k])}
          onChange={(e) => setF({ ...f, [k]: e.target.value })}
        />
      ) : (
        <Input
          dir={dir}
          value={String(f[k])}
          onChange={(e) => setF({ ...f, [k]: e.target.value })}
        />
      )}
    </div>
  );
  const sw = (k: "is_featured" | "is_published" | "in_stock", label: string) => (
    <label className="flex items-center gap-3 text-sm">
      <Switch
        checked={k === "in_stock" ? f.in_stock && f.stock_quantity > 0 : f[k]}
        disabled={k === "in_stock" && f.stock_quantity === 0}
        onCheckedChange={(v) => setF({ ...f, [k]: v })}
      />
      {label}
    </label>
  );

  return (
    <div className="max-w-4xl">
      <Link to="/admin/products" className="text-sm underline">
        ← Products
      </Link>
      <h1 className="mt-4 text-4xl uppercase">{isNew ? "New product" : f.name_en}</h1>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {tf("name_en", "Name (English)")}
        {tf("name_ar", "Name (Arabic)", false, "rtl")}
        {tf("description_en", "Description (English)", true)}
        {tf("description_ar", "Description (Arabic)", true, "rtl")}
        {tf("slug", "Web address (slug)")}
        <div className="grid gap-2">
          <Label>Sort order</Label>
          <Input
            type="number"
            value={f.sort_order}
            onChange={(e) => setF({ ...f, sort_order: Number(e.target.value) })}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="stock-quantity">Available stock quantity</Label>
          <Input
            id="stock-quantity"
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={f.stock_quantity}
            onChange={(e) => {
              const stockQuantity = Number(e.target.value);
              setF({
                ...f,
                stock_quantity: stockQuantity,
                in_stock: stockQuantity === 0 ? false : f.in_stock,
              });
            }}
          />
          {f.stock_quantity === 0 ? (
            <p className="text-xs font-semibold text-destructive">
              Out of stock — customers cannot add this product to their cart.
            </p>
          ) : (
            f.stock_quantity <= 3 && (
              <p className="text-xs font-semibold text-destructive">
                Low stock — only {f.stock_quantity} remaining.
              </p>
            )
          )}
        </div>
      </div>
      <section className="mt-8 border border-border bg-card p-4">
        <Label htmlFor="product-category">Categories</Label>
        <p className="mt-1 text-xs text-muted-foreground">Choose where this product appears. You can add it to more than one category, then save the product.</p>
        {allCats.length ? (
          <>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <select
                id="product-category"
                className="h-10 min-w-0 flex-1 border border-input bg-background px-3 text-sm"
                value={categoryToAdd}
                onChange={(e) => setCategoryToAdd(e.target.value)}
              >
                <option value="">Choose a category…</option>
                {allCats.filter((c) => !cats.includes(c.id)).map((c) => (
                  <option key={c.id} value={c.id}>{c.name_en}{!c.is_visible ? " (hidden)" : ""}</option>
                ))}
              </select>
              <Button
                type="button"
                variant="outline"
                disabled={!categoryToAdd}
                onClick={() => {
                  if (!categoryToAdd) return;
                  setCats((current) => [...current, categoryToAdd]);
                  setCategoryToAdd("");
                }}
              >
                Add to category
              </Button>
            </div>
            <div className="mt-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">This product appears in</p>
              {cats.length ? (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {cats.map((categoryId) => {
                    const category = allCats.find((c) => c.id === categoryId);
                    if (!category) return null;
                    return (
                      <li key={categoryId} className="flex items-center gap-2 border border-border bg-secondary px-3 py-2 text-sm">
                        <span>{category.name_en}{!category.is_visible ? " (hidden)" : ""}</span>
                        <button
                          type="button"
                          className="text-xs text-muted-foreground underline underline-offset-2"
                          aria-label={`Remove from ${category.name_en}`}
                          onClick={() => setCats((current) => current.filter((idToKeep) => idToKeep !== categoryId))}
                        >
                          Remove
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-2 text-sm text-muted-foreground">No categories selected. Choose one from the dropdown above.</p>
              )}
            </div>
          </>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            No categories yet. Add them under <Link to="/admin/categories" className="underline">Categories</Link>.
          </p>
        )}
      </section>
      <div className="mt-6 flex flex-wrap gap-6">
        {sw("is_published", "Published")}
        {sw("in_stock", "In stock")}
        {sw("is_featured", "Featured on homepage")}
      </div>
      <div className="mt-6 flex gap-3">
        <Button onClick={save} disabled={busy}>
          Save
        </Button>
        {!isNew && (
          <Button variant="destructive" onClick={del}>
            Delete
          </Button>
        )}
      </div>

      {isNew && (
        <section className="mt-12">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-2xl uppercase">Photos & videos</h2>
            <Button variant="outline" disabled={busy} onClick={() => pendingRef.current?.click()}>
              <Upload className="h-4 w-4" />
              Add photos
            </Button>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            The first item is the main photo. Photos upload when you press Save.
          </p>
          <input
            ref={pendingRef}
            type="file"
            accept="image/*,video/mp4,video/webm,video/quicktime"
            multiple
            hidden
            onChange={(e) => addPending(e.target.files)}
          />
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
            {pending.map((x, i) => (
              <div key={x.preview} className="border border-border bg-card">
                <div className="relative aspect-[4/3] bg-muted">
                  {x.file.type.startsWith("video/") ? (
                    <video src={x.preview} muted playsInline className="h-full w-full object-cover" />
                  ) : (
                    <img src={x.preview} alt="" className="h-full w-full object-cover" />
                  )}
                  {i === 0 && (
                    <span className="absolute start-2 top-2 bg-primary px-2 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">
                      Main
                    </span>
                  )}
                </div>
                <div className="flex justify-between p-1">
                  <button aria-label="Move earlier" className="p-2 disabled:opacity-30" disabled={i === 0} onClick={() => movePending(i, -1)}>
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button aria-label="Move later" className="p-2 disabled:opacity-30" disabled={i === pending.length - 1} onClick={() => movePending(i, 1)}>
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button aria-label="Set as main image" className="p-2 disabled:opacity-30" disabled={i === 0} onClick={() => setPending((c) => [c[i]!, ...c.filter((_, k) => k !== i)])}>
                    <Star className="h-4 w-4" />
                  </button>
                  <button aria-label="Remove" className="p-2 text-destructive" onClick={() => setPending((c) => c.filter((_, k) => k !== i))}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          {!pending.length && <p className="mt-4 text-sm text-muted-foreground">No media yet.</p>}
        </section>
      )}
      {!isNew && (
        <>
          <section className="mt-12">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl uppercase">Photos & videos</h2>
              <Button variant="outline" disabled={busy} onClick={() => fileRef.current?.click()}>
                <Upload className="h-4 w-4" />
                {busy ? "Uploading…" : "Upload"}
              </Button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              The first item is the main photo. Videos play on the product page (MP4 recommended, up
              to 50MB).
            </p>
            <input
              ref={fileRef}
              type="file"
              accept="image/*,video/mp4,video/webm,video/quicktime"
              multiple
              hidden
              onChange={(e) => addFiles(e.target.files)}
            />
            <input
              ref={replaceRef}
              type="file"
              accept="image/*,video/mp4,video/webm,video/quicktime"
              hidden
              onChange={(e) => replaceFile(e.target.files)}
            />
            <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
              {media.map((m, i) => (
                <div key={m.id} className="border border-border bg-card">
                  <div className="relative aspect-[4/3] bg-muted">
                    <AdminMedia url={m.url} kind={m.kind} className="h-full w-full object-cover" />
                    {i === 0 && (
                      <span className="absolute start-2 top-2 bg-primary px-2 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">
                        Main
                      </span>
                    )}
                    {m.kind === "video" && (
                      <Film className="absolute end-2 top-2 h-4 w-4 text-ink-foreground" />
                    )}
                  </div>
                  <div className="flex justify-between p-1">
                    <button
                      aria-label="Move earlier"
                      className="p-2 disabled:opacity-30"
                      disabled={i === 0}
                      onClick={() => move(i, -1)}
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      aria-label="Move later"
                      className="p-2 disabled:opacity-30"
                      disabled={i === media.length - 1}
                      onClick={() => move(i, 1)}
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      aria-label="Set as main image"
                      className="p-2 disabled:opacity-30"
                      disabled={i === 0}
                      onClick={() => makeMain(i)}
                    >
                      <Star className="h-4 w-4" />
                    </button>
                    <button
                      aria-label="Replace"
                      className="p-2"
                      onClick={() => {
                        setReplacing(m.id);
                        replaceRef.current?.click();
                      }}
                    >
                      <RefreshCw className="h-4 w-4" />
                    </button>
                    <button
                      aria-label="Remove"
                      className="p-2 text-destructive"
                      onClick={() => removeMedia(m.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {!media.length && <p className="mt-4 text-sm text-muted-foreground">No media yet.</p>}
          </section>
          <section className="mt-12">
            <h2 className="text-2xl uppercase">Variants (optional)</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              If added, customers must pick one. Price stays the same.
            </p>
            <div className="mt-4 grid gap-2">
              {variants.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center gap-4 border border-border bg-card p-3 text-sm"
                >
                  <span className="flex-1">
                    {v.name_en}{" "}
                    {v.name_ar && <span className="text-muted-foreground">/ {v.name_ar}</span>}
                  </span>
                  <label className="flex items-center gap-2">
                    <Switch
                      checked={v.in_stock}
                      onCheckedChange={async (c) => {
                        await supabase
                          .from("product_variants")
                          .update({ in_stock: c })
                          .eq("id", v.id);
                        done();
                      }}
                    />
                    In stock
                  </label>
                  <button
                    aria-label="Delete variant"
                    onClick={async () => {
                      await supabase.from("product_variants").delete().eq("id", v.id);
                      done();
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <div className="flex flex-wrap gap-2">
                <Input
                  placeholder="Variant name (English)"
                  value={vName.en}
                  onChange={(e) => setVName({ ...vName, en: e.target.value })}
                  className="max-w-xs"
                />
                <Input
                  dir="rtl"
                  placeholder="الاسم بالعربية"
                  value={vName.ar}
                  onChange={(e) => setVName({ ...vName, ar: e.target.value })}
                  className="max-w-xs"
                />
                <Button variant="outline" onClick={addVariant}>
                  Add variant
                </Button>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
