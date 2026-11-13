// Confirmed against the original files: identical pixels/re-encoded copies,
// not just similarly shaped sunglasses. Different colourways stay distinct.
const ORIGINAL_GROUPS = [
  ["a480d328-d786-4bad-8e21-cb1c50fd5371", "e24cccee-bceb-4571-a8d3-08bc571564c8"],
  ["6ee2065a-aa6e-4542-bbb3-9e106559f619", "45276f6f-e13c-49ff-b67d-26ffa5e64745"],
  ["e2462c30-1452-4cce-9aff-a0e1667df23b", "1943ca37-b04d-4334-80a4-f7cefd6ed321", "6f1cfdad-b5ca-471d-9843-53d8449d9060"],
  ["b041d1aa-98a1-4072-9337-476d640aad45", "8910d7e0-c541-4abc-b515-cbe4a9eeeb68"],
];

export function originalPhotoKey(url: string): string {
  const parsed = new URL(url, "https://enduroaee.com");
  const asset = parsed.pathname.match(/\/assets-v1\/([^/]+)/)?.[1];
  if (asset) return ORIGINAL_GROUPS.find((group) => group.includes(asset))?.[0] ?? asset;
  // Signed URLs, resized render endpoints and display crops identify one source.
  return parsed.origin + parsed.pathname.replace("/storage/v1/render/image/", "/storage/v1/object/");
}

export function createPhotoAllocator(reserved: string[] = []) {
  const used = new Set(reserved.map(originalPhotoKey));
  return (urls: string[]) => urls.filter((url) => {
    const key = originalPhotoKey(url);
    if (used.has(key)) return false;
    used.add(key);
    return true;
  });
}
