/** Server-only Ziina helpers. Browser redirects never mark an order as paid. */
export type ZiinaPaymentIntent = {
  id: string;
  status: string;
  amount?: number;
  currency_code?: string;
  redirect_url?: string;
};

export function nextPaymentStatus(
  current: string,
  payment: Pick<ZiinaPaymentIntent, "status" | "amount" | "currency_code">,
  expectedTotal: number,
): string {
  if (current === "paid") return "paid";
  if (payment.status === "completed") {
    return payment.amount === Math.round(expectedTotal * 100) && payment.currency_code === "AED"
      ? "paid"
      : current;
  }
  if (payment.status === "failed") return "failed";
  if (payment.status === "canceled") return "cancelled";
  return "pending";
}

export async function fetchZiinaPaymentIntent(
  intentId: string,
  key: string,
): Promise<ZiinaPaymentIntent | null> {
  const res = await fetch(
    `https://api-v2.ziina.com/api/payment_intent/${encodeURIComponent(intentId)}`,
    { headers: { Authorization: `Bearer ${key}` } },
  );
  if (!res.ok) return null;
  const payment = (await res.json()) as Partial<ZiinaPaymentIntent>;
  if (typeof payment.id !== "string" || typeof payment.status !== "string") return null;
  return payment as ZiinaPaymentIntent;
}

/** Re-fetches Ziina directly and atomically prevents a paid order from regressing. */
export async function applyZiinaStatus(
  intentId: string,
  key: string,
  suppliedPayment?: ZiinaPaymentIntent,
): Promise<string> {
  const payment = suppliedPayment ?? (await fetchZiinaPaymentIntent(intentId, key));
  if (!payment) return "unknown";
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: order } = await supabaseAdmin
    .from("orders")
    .select("id, total, payment_status")
    .eq("payment_reference", intentId)
    .maybeSingle();
  if (!order) return "unknown";
  const next = nextPaymentStatus(order.payment_status, payment, Number(order.total));
  if (next !== order.payment_status) {
    await supabaseAdmin
      .from("orders")
      .update({ payment_status: next, updated_at: new Date().toISOString() })
      .eq("id", order.id)
      .neq("payment_status", "paid");
  }
  return next;
}

export async function verifyHmac(body: string, signature: string, secret: string) {
  const k = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(body));
  const hex = [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (!/^[a-fA-F0-9]{64}$/.test(signature) || hex.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++)
    diff |= hex.charCodeAt(i) ^ signature.toLowerCase().charCodeAt(i);
  return diff === 0;
}
