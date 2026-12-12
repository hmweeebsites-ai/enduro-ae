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

export const Route = createFileRoute("/admin/categories")({ component: Categories });

const TEN_YEARS = 60 * 60 * 24 * 365 * 10;
const blank = { name_en: "", name_ar: "", description_en: "", description_ar: "", slug: "", is_visible: true, image_url: null as string | null };

const HIDDEN_LINK_TTL = 60 * 60 * 24;
const pathOf = (url: string | null) => {
  const m = url?.match(/\/product-media\/([^?]+)/)?.[1];
  return m ? decodeURIComponent(m) : null;
};
/** Deletes the stored file so any previously issued link stops working. */
async function removeImage(url: string | null) {
  const path = pathOf(url);
  if (path) await supabase.storage.from("product-media").remove([path]);
}
/** Moves the image to a fresh random path so old links die, then signs it for the new visibility. */
async function rotateImage(url: string, visible: boolean) {
  const from = pathOf(url);
  if (!from) return url;
  const to = `categories/${crypto.randomUUID()}.${from.split(".").pop() || "jpg"}`;
  const { error } = await supabase.storage.from("product-media").move(from, to);
  if (error) throw error;
  const { data, error: e2 } = await supabase.storage.from("product-media").createSignedUrl(to, visible ? TEN_YEARS : HIDDEN_LINK_TTL);
  if (e2 || !data) throw e2 ?? new Error("Could not refresh image link");
  return data.signedUrl;
}

async function uploadImage(file: File) {
  const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `categories/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("product-media").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) throw error;
  const { data, error: e2 } = await supabase.storage.from("product-media").createSignedUrl(path, TEN_YEARS);
  if (e2 || !data) throw e2 ?? new Error("Upload failed");
  return data.signedUrl;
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
      else if (image_url && image_url !== prev?.image_url && !f.is_visible)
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
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Label>Name (English)</Label>
          <Input value={f.name_en} onChange={(e) => setF({ ...f, name_en: e.target.value })} />
        </div>
        <div>
          <Label>Name (Arabic)</Label>
          <Input dir="rtl" value={f.name_ar} onChange={(e) => setF({ ...f, name_ar: e.target.value })} />
        </div>
        <div>
          <Label>Description (English)</Label>
          <Textarea value={f.description_en} onChange={(e) => setF({ ...f, description_en: e.target.value })} />
        </div>
        <div>
          <Label>Description (Arabic)</Label>
          <Textarea dir="rtl" value={f.description_ar} onChange={(e) => setF({ ...f, description_ar: e.target.value })} />
        </div>
        <div>
          <Label>Web address</Label>
          <Input placeholder="auto from name" value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} />
        </div>
        <label className="flex items-center gap-3 self-end pb-2 text-sm">
          <Switch checked={f.is_visible} onCheckedChange={(v) => setF({ ...f, is_visible: v })} /> Show on website
        </label>
      </div>
      <div className="mt-4">
        <Label>Image</Label>
        <div className="mt-2 flex items-center gap-4">
          <div className="flex h-24 w-32 items-center justify-center overflow-hidden border border-border bg-muted">
            {f.image_url ? <img src={f.image_url} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6 opacity-40" />}
          </div>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pickImage(e.target.files?.[0])} />
          <Button variant="outline" type="button" disabled={busy} onClick={() => fileRef.current?.click()}>
            {f.image_url ? "Change image" : "Upload image"}
          </Button>
          {f.image_url && (
            <Button variant="ghost" type="button" onClick={() => setF({ ...f, image_url: null })}>
              Remove
            </Button>
          )}
        </div>
      </div>
      <div className="mt-5 flex gap-3">
        <Button onClick={save} disabled={busy}>Save</Button>
        <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
      </div>
    </div>
  );

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl uppercase">Categories</h1>
        <Button onClick={() => open()}>
          <Plus className="h-4 w-4" /> New category
        </Button>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Drag to reorder (or use the arrows). Assign products to categories on each product's edit page.
      </p>
      {editing === "new" && form}
      <ul className="mt-6 divide-y divide-border border border-border bg-card">
        {isLoading && <li className="p-6 text-sm text-muted-foreground">Loading…</li>}
        {!isLoading && !list.length && <li className="p-6 text-sm text-muted-foreground">No categories yet.</li>}
        {list.map((c, i) => (
          <li
            key={c.id}
            draggable={editing !== c.id}
            onDragStart={() => setDrag(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (drag !== null) reorder(drag, i);
              setDrag(null);
            }}
            className={drag === i ? "opacity-50" : ""}
          >
            <div className="grid grid-cols-[auto_auto_minmax(0,1fr)_auto] items-center gap-3 p-3">
              <GripVertical className="h-4 w-4 cursor-grab opacity-50" aria-hidden />
              <div className="h-12 w-16 shrink-0 overflow-hidden bg-muted">
                {c.image_url && <img src={c.image_url} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0">
                <p className="truncate font-semibold">
                  {c.name_en} {c.name_ar && <span className="font-normal text-muted-foreground" dir="rtl">· {c.name_ar}</span>}
                </p>
                <p className="text-xs text-muted-foreground">
                  {c.product_categories.length} products · /category/{c.slug} {!c.is_visible && "· Hidden"}
                </p>
              </div>
              <div className="flex shrink-0 items-center">
                <Button size="icon" variant="ghost" aria-label="Move up" onClick={() => reorder(i, i - 1)}><ArrowUp className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" aria-label="Move down" onClick={() => reorder(i, i + 1)}><ArrowDown className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" aria-label={c.is_visible ? "Hide" : "Show"} onClick={() => toggle(c)}>
                  {c.is_visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                </Button>
                <Button asChild size="sm" variant="outline" className="mr-1">
                  <Link to="/admin/category/$id" params={{ id: c.id }}>Products</Link>
                </Button>
                <Button size="icon" variant="ghost" aria-label="Edit" onClick={() => open(c)}><Pencil className="h-4 w-4" /></Button>
                <Button size="icon" variant="ghost" aria-label="Delete" onClick={() => del(c)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            </div>
            {editing === c.id && <div className="px-3 pb-3">{form}</div>}
          </li>
        ))}
      </ul>
    </div>
  );
}
