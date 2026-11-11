export const FIXED_PRICE_AED = 130;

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
