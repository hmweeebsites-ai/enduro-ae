/** Server-only Ziina helpers. Order is marked paid only when Ziina itself reports "completed" with a matching amount. */
export async function applyZiinaStatus(intentId: string, key: string): Promise<string> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const res = await fetch(
    `https://api-v2.ziina.com/api/payment_intent/${encodeURIComponent(intentId)}`,
    { headers: { Authorization: `Bearer ${key}` } },
  );
  if (!res.ok) return "unknown";
  const pi = (await res.json()) as { status?: string; amount?: number };
  const { data: o } = await supabaseAdmin
    .from("orders")
    .select("id, total, payment_status")
    .eq("payment_reference", intentId)
    .maybeSingle();
  if (!o) return "unknown";
  let next = o.payment_status;
  if (pi.status === "completed" && pi.amount === Math.round(Number(o.total) * 100)) next = "paid";
  else if (pi.status === "failed" || pi.status === "canceled")
    next = o.payment_status === "paid" ? "paid" : "failed";
  if (next !== o.payment_status)
    await supabaseAdmin
      .from("orders")
      .update({ payment_status: next, updated_at: new Date().toISOString() })
      .eq("id", o.id);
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
  if (hex.length !== signature.length) return false;
  let diff = 0;
  for (let i = 0; i < hex.length; i++)
    diff |= hex.charCodeAt(i) ^ signature.toLowerCase().charCodeAt(i);
  return diff === 0;
}
