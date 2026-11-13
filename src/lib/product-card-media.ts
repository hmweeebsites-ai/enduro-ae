import type { Product } from "@/lib/store";
import { createPhotoAllocator } from "@/lib/home-media";

// Audited composite promotional graphics: retain in records/detail galleries,
// but never substitute them for the original product photograph on a card.
const PROMOTIONAL_ASSETS = new Set([
  "7ecc7052-02f6-4346-806d-ab154b12537d", // White photochromic composite
  "6b5f0e45-600f-463d-97dd-0f052f3037af", // Sand photochromic composite
  "cdf1e2ab-eb12-4ff0-8ca3-d8a8257917c7", // Black photochromic composite
]);

export function productCardPhotos(product: Product): string[] {
  const take = createPhotoAllocator();
  return take([...product.product_images]
    .sort((a, b) => a.sort_order - b.sort_order)
    .filter((media) => media.kind === "image" && media.url &&
      !PROMOTIONAL_ASSETS.has(media.url.match(/\/assets-v1\/([^/]+)/)?.[1] ?? ""))
    .map((media) => media.url)).slice(0, 2);
}