export const FIXED_PRICE_AED = 130;

type Priced = { price_override?: number | null; sale_price?: number | null };
/** Regular price: a product-specific price overrides the store-wide price. */
export function regularPrice(p: Priced, storePrice: number) {
  return p.price_override != null ? Number(p.price_override) : storePrice;
}
/** Price the customer pays: a sale price applies only when below the regular price. */
export function productPrice(p: Priced, storePrice: number) {
  const reg = regularPrice(p, storePrice);
  return p.sale_price != null && Number(p.sale_price) < reg ? Number(p.sale_price) : reg;
}
/** Admin price input: empty = none; otherwise a positive amount with at most 2 decimals. */
export function parsePriceInput(raw: string): { ok: true; value: number | null } | { ok: false } {
  const v = raw.trim();
  if (!v) return { ok: true, value: null };
  if (!/^\d+(\.\d{1,2})?$/.test(v) || Number(v) <= 0 || Number(v) > 100000) return { ok: false };
  return { ok: true, value: Number(v) };
}

export function normalizePhone(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("971")) d = d.slice(3);
  if (d.startsWith("0")) d = d.slice(1);
  return d;
}

export function isValidUaeMobile(raw: string): boolean {
  return /^5\d{8}$/.test(normalizePhone(raw));
}

export function calcTotals(quantities: number[], unitPrice: number, deliveryFee: number) {
  const subtotal = quantities.reduce((s, q) => s + q * unitPrice, 0);
  return { subtotal, deliveryFee, total: subtotal + deliveryFee };
}

export function formatAED(n: number, lang: "en" | "ar" = "en") {
  const v = Number.isInteger(n) ? String(n) : n.toFixed(2);
  return lang === "ar" ? `${v} د.إ` : `AED ${v}`;
}

/** Temporary Ziina test product: orders made only of it skip delivery. */
export const NO_DELIVERY_SLUGS = new Set(["test-payment"]);
export function deliveryFeeFor(slugs: (string | undefined)[], fee: number) {
  return slugs.length > 0 && slugs.every((s) => s && NO_DELIVERY_SLUGS.has(s)) ? 0 : fee;
}
