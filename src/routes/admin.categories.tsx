import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Eye, EyeOff, GripVertical, ImagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { adminCategoriesQuery, type Category } from "@/lib/store";
import { slugify, uniqueSlug } from "@/lib/slug";

import { AdminMedia } from "@/components/admin/AdminMedia";
import { isPrivateMediaUrl, mediaPath, privateMediaUrl } from "@/lib/media-links";
export const Route = createFileRoute("/admin/categories")({ component: Categories });

const TEN_YEARS = 60 * 60 * 24 * 365 * 10;
const blank = { name_en: "", name_ar: "", description_en: "", description_ar: "", slug: "", is_visible: true, image_url: null as string | null };

const pathOf = mediaPath;
/** Deletes the stored file so any previously issued link stops working. */
async function removeImage(url: string | null) {
  const path = pathOf(url);
  if (path) await supabase.storage.from("product-media").remove([path]);
}
async function shareableLink(path: string) {
  const { data, error } = await supabase.storage.from("product-media").createSignedUrl(path, TEN_YEARS);
  if (error || !data) throw error ?? new Error("Could not refresh image link");
  return data.signedUrl;
}
/**
 * Moves the image to a fresh random path so old links die. A visible category gets a shareable
 * link; a hidden one only a private reference that needs an admin session to open.
 */
async function rotateImage(url: string, visible: boolean) {
  const from = pathOf(url);
  if (!from) return url;
  const to = `categories/${crypto.randomUUID()}.${from.split(".").pop() || "jpg"}`;
  const { error } = await supabase.storage.from("product-media").move(from, to);
  if (error) throw error;
  return visible ? shareableLink(to) : privateMediaUrl(to);
}

/** Uploads stay private until the category is saved as visible. */
async function uploadImage(file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `categories/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("product-media").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) throw error;
  return privateMediaUrl(path);
}

function Categories() {
  const qc = useQueryClient();
  const { data: list = [], isLoading } = useQuery(adminCategoriesQuery);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [f, setF] = useState(blank);
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["categories"] });
    qc.invalidateQueries({ queryKey: ["products"] });
  };

  const open = (c?: Category) => {
    setEditing(c?.id ?? "new");
    setF(c ? { name_en: c.name_en, name_ar: c.name_ar, description_en: c.description_en, description_ar: c.description_ar, slug: c.slug, is_visible: c.is_visible, image_url: c.image_url } : blank);
  };

  const save = async () => {
    if (!f.name_en.trim()) { toast.error("English name is required"); return; }
    setBusy(true);
    const base = slugify(f.slug || f.name_en);
    const slug = uniqueSlug(base, list.filter((c) => c.id !== editing).map((c) => c.slug));
    const prev = editing === "new" ? null : list.find((c) => c.id === editing);
    let image_url = f.image_url;
    try {
      if (image_url && prev && image_url === prev.image_url && prev.is_visible !== f.is_visible)
        image_url = await rotateImage(image_url, f.is_visible);
      else if (image_url && isPrivateMediaUrl(image_url) && f.is_visible)
        image_url = await shareableLink(pathOf(image_url) ?? "");
      else if (image_url && !isPrivateMediaUrl(image_url) && !f.is_visible)
        image_url = await rotateImage(image_url, false);
    } catch (e) {
      setBusy(false);
      toast.error(e instanceof Error ? e.message : "Could not update image");
      return;
    }
    const row = { ...f, image_url, name_en: f.name_en.trim(), name_ar: f.name_ar.trim(), slug, updated_at: new Date().toISOString() };
    const r =
      editing === "new"
        ? await supabase.from("categories").insert({ ...row, sort_order: list.length ? Math.max(...list.map((c) => c.sort_order)) + 1 : 0 })
        : await supabase.from("categories").update(row).eq("id", editing!);
    setBusy(false);
    if (r.error) { toast.error(r.error.message); return; }
    if (prev?.image_url && prev.image_url !== f.image_url) await removeImage(prev.image_url);
    toast.success("Category saved");
    setEditing(null);
    refresh();
  };

  const pickImage = async (file?: File) => {
    if (!file) return;
    setBusy(true);
    try {
      const url = await uploadImage(file);
      setF((x) => ({ ...x, image_url: url }));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const del = async (c: Category) => {
    if (!confirm(`Delete the category “${c.name_en}”? Products in it are kept, they are only removed from this category.`)) return;
    const { error } = await supabase.from("categories").delete().eq("id", c.id);
    if (error) { toast.error(error.message); return; }
    await removeImage(c.image_url);
    toast.success("Category deleted");
    refresh();
  };

  const toggle = async (c: Category) => {
    let image_url = c.image_url;
    try {
      if (image_url) image_url = await rotateImage(image_url, !c.is_visible);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not update image");
      return;
    }
    const { error } = await supabase.from("categories").update({ is_visible: !c.is_visible, image_url }).eq("id", c.id);
    if (error) { toast.error(error.message); return; }
    refresh();
  };

  const reorder = async (from: number, to: number) => {
    if (from === to || to < 0 || to >= list.length) return;
    const next = [...list];
    const [m] = next.splice(from, 1);
    next.splice(to, 0, m!);
    qc.setQueryData(adminCategoriesQuery.queryKey, next);
    const res = await Promise.all(next.map((c, i) => supabase.from("categories").update({ sort_order: i }).eq("id", c.id)));
    const err = res.find((x) => x.error)?.error;
    if (err) toast.error(err.message);
    else toast.success("Order saved");
    refresh();
  };

  const form = (
    <div className="mt-4 border border-border bg-card p-5">
      <h2 className="text-xl uppercase">{editing === "new" ? "Add a category" : "Edit category"}</h2>
      <p className="mt-1 text-sm text-muted-foreground">Only the English name is required. Everything else is optional.</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="category-name">Category name</Label>
          <Input id="category-name" placeholder="For example: Sunglasses" value={f.name_en} onChange={(e) => setF({ ...f, name_en: e.target.value })} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="category-description">Description (optional)</Label>
          <Textarea id="category-description" placeholder="A short description for customers" value={f.description_en} onChange={(e) => setF({ ...f, description_en: e.target.value })} />
        </div>
      </div>
      <label className="mt-5 flex items-center gap-3 text-sm">
        <Switch checked={f.is_visible} onCheckedChange={(v) => setF({ ...f, is_visible: v })} />
        Show this category on the website
      </label>
      <div className="mt-5">
        <Label>Category image (optional)</Label>
        <p className="mt-1 text-xs text-muted-foreground">This appears on the category tile and page.</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <div className="flex h-24 w-32 items-center justify-center overflow-hidden border border-border bg-muted">
            {f.image_url ? <AdminMedia url={f.image_url} alt="Category preview" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6 opacity-40" />}
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pickImage(e.target.files?.[0])} />
          <Button variant="outline" type="button" disabled={busy} onClick={() => fileRef.current?.click()}>
            {f.image_url ? "Change image" : "Choose image"}
          </Button>
          {f.image_url && <Button variant="ghost" type="button" onClick={() => setF({ ...f, image_url: null })}>Remove image</Button>}
        </div>
      </div>
      <details className="mt-5 border-t border-border pt-4">
        <summary className="cursor-pointer text-sm font-medium">More options (Arabic text and web address)</summary>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="grid gap-2">
            <Label>Name (Arabic)</Label>
            <Input dir="rtl" value={f.name_ar} onChange={(e) => setF({ ...f, name_ar: e.target.value })} />
          </div>
          <div className="grid gap-2">
            <Label>Description (Arabic)</Label>
            <Textarea dir="rtl" value={f.description_ar} onChange={(e) => setF({ ...f, description_ar: e.target.value })} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="category-web-address">Web address</Label>
            <Input id="category-web-address" placeholder="Created automatically from the name" value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} />
            <p className="text-xs text-muted-foreground">Leave this unchanged unless you need a custom address.</p>
          </div>
        </div>
      </details>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button onClick={save} disabled={busy}>{busy ? "Saving…" : editing === "new" ? "Add category" : "Save changes"}</Button>
        <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
      </div>
    </div>
  );

  return (
    <div className="max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-4xl uppercase">Categories</h1>
          <p className="mt-2 text-sm text-muted-foreground">Organize your store in three simple steps. Changes appear on the website automatically.</p>
        </div>
        <Button onClick={() => open()} disabled={editing === "new"}>
          <Plus className="h-4 w-4" /> Add category
        </Button>
      </div>

      <ol className="mt-6 grid gap-3 sm:grid-cols-3">
        <li className="border border-border bg-card p-4 text-sm"><span className="font-semibold">1. Add a category</span><p className="mt-1 text-xs text-muted-foreground">Give it a name and optional image.</p></li>
        <li className="border border-border bg-card p-4 text-sm"><span className="font-semibold">2. Choose its products</span><p className="mt-1 text-xs text-muted-foreground">Use Manage products to add existing products or create new ones.</p></li>
        <li className="border border-border bg-card p-4 text-sm"><span className="font-semibold">3. Arrange everything</span><p className="mt-1 text-xs text-muted-foreground">Drag rows or use the up and down buttons.</p></li>
      </ol>

      {editing === "new" && form}
      <div className="mt-8 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-2xl uppercase">Your categories</h2>
          <p className="mt-1 text-xs text-muted-foreground">Top to bottom here is left to right on the website. Hidden categories remain visible only to you.</p>
        </div>
        <span className="text-sm text-muted-foreground">{list.length} {list.length === 1 ? "category" : "categories"}</span>
      </div>
      <ul className="mt-3 divide-y divide-border border border-border bg-card">
        {isLoading && <li className="p-6 text-sm text-muted-foreground">Loading…</li>}
        {!isLoading && !list.length && <li className="p-6 text-sm text-muted-foreground">No categories yet. Use Add category to create your first one.</li>}
        {list.map((c, i) => (
          <li
            key={c.id}
            draggable={editing !== c.id}
            onDragStart={() => setDrag(i)}
            onDragEnd={() => setDrag(null)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (drag !== null) reorder(drag, i);
              setDrag(null);
            }}
            className={drag === i ? "opacity-50" : ""}
          >
            <div className="p-4">
              <div className="flex items-center gap-3">
                <GripVertical className="h-5 w-5 shrink-0 cursor-grab opacity-50" aria-label="Drag to reorder" />
                <span className="w-6 shrink-0 text-center text-xs text-muted-foreground">{i + 1}</span>
                <div className="h-12 w-16 shrink-0 overflow-hidden bg-muted">
                  {c.image_url && <AdminMedia url={c.image_url} className="h-full w-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{c.name_en}</p>
                  <p className="text-xs text-muted-foreground">{c.product_categories.length} {c.product_categories.length === 1 ? "product" : "products"}</p>
                </div>
                <span className={`shrink-0 px-2 py-1 text-[10px] font-bold uppercase ${c.is_visible ? "bg-secondary text-secondary-foreground" : "bg-muted text-muted-foreground"}`}>
                  {c.is_visible ? "Visible" : "Hidden"}
                </span>
              </div>
              <div className="mt-3 flex flex-wrap gap-2 pl-0 sm:pl-12">
                <Button asChild size="sm">
                  <Link to="/admin/category/$id" params={{ id: c.id }}>Manage products</Link>
                </Button>
                <Button size="sm" variant="outline" onClick={() => open(c)}><Pencil className="h-4 w-4" /> Edit</Button>
                <Button size="sm" variant="outline" onClick={() => toggle(c)}>
                  {c.is_visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />} {c.is_visible ? "Hide" : "Show"}
                </Button>
                <Button size="sm" variant="ghost" disabled={i === 0} onClick={() => reorder(i, i - 1)}><ArrowUp className="h-4 w-4" /> Move up</Button>
                <Button size="sm" variant="ghost" disabled={i === list.length - 1} onClick={() => reorder(i, i + 1)}><ArrowDown className="h-4 w-4" /> Move down</Button>
                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => del(c)}><Trash2 className="h-4 w-4" /> Delete</Button>
              </div>
            </div>
            {editing === c.id && <div className="px-4 pb-4">{form}</div>}
          </li>
        ))}
      </ul>
    </div>
  );
}
