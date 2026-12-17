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

const ZIINA_API = "https://api-v2.ziina.com/api";

/** True only when Ziina accepts the key. A rejected key must never reach checkout. */
export async function ziinaKeyWorks(key: string): Promise<boolean> {
  try {
    // An unknown intent id answers 404 for a valid key and 401 for a rejected one.
    const res = await fetch(`${ZIINA_API}/payment_intent/00000000-0000-4000-8000-000000000000`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(5000),
    });
    return res.status !== 401 && res.status !== 403 && res.status < 500;
  } catch {
    return false;
  }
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
  // Not one of this store's orders (e.g. a payment link sent from the Ziina app).
  if (!order) return "unmatched";
  const next = nextPaymentStatus(order.payment_status, payment, Number(order.total));
  const now = new Date().toISOString();
  const becamePaid = next === "paid" && order.payment_status !== "paid";
  // Repeated webhooks rewrite the same values, so processing one twice changes nothing.
  const changed = next !== order.payment_status;
  let write = supabaseAdmin
    .from("orders")
    .update({
      payment_provider_status: payment.status,
      ...(changed ? { payment_status: next, updated_at: now } : {}),
      ...(becamePaid && typeof payment.amount === "number"
        ? { payment_amount: payment.amount / 100, paid_at: now }
        : {}),
    })
    .eq("id", order.id)
    .eq("payment_reference", intentId);
  // A paid order can never be moved back by a late or out-of-order update.
  if (changed) write = write.neq("payment_status", "paid");
  const { error } = await write;
  if (error) {
    console.error("Ziina status could not be saved", error.message);
    return "unknown";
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
