// Hidden products and categories store a private reference instead of a shareable signed link.
// A private reference only opens with an admin session, checked by storage on every request.
const BUCKET = "product-media";

export function mediaPath(url: string | null | undefined): string | null {
  const m = url?.match(/\/product-media\/([^?]+)/)?.[1];
  return m ? decodeURIComponent(m) : null;
}

export function isPrivateMediaUrl(url: string | null | undefined): boolean {
  return Boolean(url?.includes(`/storage/v1/object/authenticated/${BUCKET}/`));
}

export function privateMediaUrl(path: string): string {
  const base = String(import.meta.env["VITE_SUPABASE_URL"] ?? "").replace(/\/+$/, "");
  return `${base}/storage/v1/object/authenticated/${BUCKET}/${encodeURI(path)}`;
}
