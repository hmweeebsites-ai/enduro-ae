// Server-only order and payment logic. Server functions and the /api/public/store
// endpoints both call these helpers, so the rules exist in one place.
import type { z } from "zod";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { checkoutPaymentAvailability, paymentMethodAllowed } from "./checkout-payment";
import type {
  OrderInput,
  orderTokenInput,
  paymentStatusInput,
  trackInput,
  ziinaStartInput,
} from "./orders-schema";
import { resolveDelivery, type AreaLookup } from "./delivery";
import { parseSupportedPhone } from "./phone";
import { calcTotals, deliveryFeeFor, productPrice, normalizePhone } from "./pricing";

const ZIINA_API = "https://api-v2.ziina.com/api";
// Ziina must call the Lovable-hosted backend, which holds the secrets.
export const ZIINA_WEBHOOK_URL =
  "https://project--b74e54e6-903e-4adb-b6e6-2dc4db3277c5.lovable.app/api/public/ziina-webhook";

async function admin() {
  return supabaseAdmin;
}

export async function readPaymentAvailability() {
  const db = await admin();
  const { data: s, error } = await db
    .from("store_settings")
    .select("cod_enabled, online_enabled")
    .eq("id", 1)
    .single();
  // A failed read must not look like "every method is switched off".
  if (error || !s) throw new Error("Could not load payment options");
  return checkoutPaymentAvailability(Boolean(s?.cod_enabled), Boolean(s?.online_enabled));
}

export async function createOrder(data: OrderInput) {
  if (!parseSupportedPhone(data.phone)) throw new Error("Invalid phone number");
  const db = await admin();
  const { data: s, error: se } = await db.from("store_settings").select("*").eq("id", 1).single();
  if (se || !s) throw new Error("Store unavailable");
  // The fee and place names always come from the saved delivery area, never from the browser.
  let place = { country: null as string | null, emirate: data.emirate, area: data.area };
  let baseFee: number;
  if (data.areaId) {
    const { data: a } = await db
      .from("delivery_areas")
      .select(
        "name_en, fee, is_enabled, delivery_cities(name_en, is_enabled, delivery_countries(name_en, is_enabled))",
      )
      .eq("id", data.areaId)
      .maybeSingle();
    const d = resolveDelivery(a as unknown as AreaLookup | null);
    if (!d) throw new Error("We don't deliver to this area right now. Please choose another area.");
    baseFee = d.fee;
    place = { country: d.country, emirate: d.city, area: d.area };
  } else {
    // Older copies of the site (before delivery areas) still send an emirate name.
    const fees = s.delivery_fees as Record<string, number>;
    if (!(data.emirate in fees)) throw new Error("We don't deliver to this emirate");
    baseFee = Number(fees[data.emirate] ?? 0);
  }
  if (!paymentMethodAllowed(data.payment_method, s))
    throw new Error(
      data.payment_method === "cod"
        ? "Cash on delivery is not available"
        : "Online payment is not available right now",
    );
  if (
    data.payment_method === "ziina" &&
    !(s.ziina_enabled && process.env["ZIINA_API_KEY"] && process.env["ZIINA_WEBHOOK_SECRET"])
  )
    throw new Error("Online card payment is not available right now");

  // A retry returns the original order even if its reservation consumed the
  // last available units; do not run the storefront stock precheck again.
  const { data: existing } = await db
    .from("orders")
    .select("order_number, access_token")
    .eq("checkout_key", data.checkoutKey)
    // Only the customer who placed it gets the order back: the key alone is not proof.
    .eq("phone_normalized", normalizePhone(data.phone))
    .maybeSingle();
  if (existing) return { orderNumber: existing.order_number, token: existing.access_token };

  const ids = [...new Set(data.items.map((i) => i.productId))];
  const { data: prods } = await db
    .from("products")
    .select(
      "id, slug, name_en, price_override, sale_price, in_stock, stock_quantity, is_published, product_images(url, kind, sort_order), product_variants(id, name_en, in_stock)",
    )
    .in("id", ids);
  const storeUnit = Number(s.unit_price);
  const requested = new Map<string, number>();
  for (const item of data.items) {
    requested.set(item.productId, (requested.get(item.productId) ?? 0) + item.quantity);
  }
  const rows = data.items.map((i) => {
    const p = prods?.find((x) => x.id === i.productId);
    if (!p || !p.is_published || !p.in_stock || p.stock_quantity <= 0)
      throw new Error("A product in your cart is no longer available");
    const requestedQuantity = requested.get(p.id) ?? 0;
    if (requestedQuantity > p.stock_quantity)
      throw new Error(
        p.stock_quantity === 1
          ? `Only 1 ${p.name_en} remains in stock`
          : `Only ${p.stock_quantity} ${p.name_en} remain in stock`,
      );
    const v = i.variantId ? p.product_variants.find((x) => x.id === i.variantId) : null;
    if (i.variantId && (!v || !v.in_stock))
      throw new Error("A selected option is no longer available");
    const img =
      [...p.product_images]
        .filter((m) => m.kind === "image")
        .sort((a, b) => a.sort_order - b.sort_order)[0]?.url ?? null;
    return {
      product_id: p.id,
      product_name: p.name_en,
      variant_name: v?.name_en ?? null,
      image_url: img,
      unit_price: productPrice(p, storeUnit),
      quantity: i.quantity,
    };
  });
  const t = calcTotals(
    rows.map((r) => r.quantity * r.unit_price),
    1,
    deliveryFeeFor(
      ids.map((id) => prods?.find((x) => x.id === id)?.slug),
      baseFee,
    ),
  );

  if (!(storeUnit > 0) || rows.some((r) => !(r.unit_price > 0)) || !(t.total > 0))
    throw new Error("This order cannot be priced right now. Please contact us.");

  // One database transaction locks the product rows, verifies aggregate quantities,
  // reserves stock, and creates the order. A failed insert cannot consume inventory.
  const { data: order, error } = await db.rpc("create_order_with_stock", {
    p_order: {
      customer_name: data.customer_name,
      phone: data.phone,
      phone_normalized: normalizePhone(data.phone),
      email: data.email || null,
      country: place.country,
      emirate: place.emirate,
      area: place.area,
      address: data.address,
      delivery_notes: data.delivery_notes || null,
      payment_method: data.payment_method,
      checkout_key: data.checkoutKey,
      subtotal: t.subtotal,
      delivery_fee: t.deliveryFee,
      total: t.total,
      lang: data.lang,
    },
    p_items: rows,
  });
  if (error?.message.includes("INSUFFICIENT_STOCK"))
    throw new Error("Not enough stock for one or more items. Please review your cart.");
  if (error?.message.includes("CHECKOUT_KEY_CONFLICT"))
    throw new Error(
      "This order was already submitted with different details. Please refresh the page and try again.",
    );
  if (error || !order?.[0]) throw new Error("Could not save order");
  return { orderNumber: order[0].order_number, token: order[0].access_token };
}

const publicFields =
  "order_number, customer_name, country, emirate, area, address, payment_method, payment_status, status, subtotal, delivery_fee, total, created_at, order_items(product_name, variant_name, image_url, unit_price, quantity)";

export async function findOrderByToken(data: z.infer<typeof orderTokenInput>) {
  const db = await admin();
  const { data: o } = await db
    .from("orders")
    .select(publicFields)
    .eq("order_number", data.orderNumber)
    .eq("access_token", data.token)
    .maybeSingle();
  return o;
}

export async function lookupOrder(data: z.infer<typeof trackInput>) {
  const phone = normalizePhone(data.phone);
  if (phone.replace(/\D/g, "").length < 9) return null;
  const db = await admin();
  const num = data.orderNumber.toUpperCase().replace(/^(?!END-)/, "END-");
  const { data: o } = await db
    .from("orders")
    .select("order_number, status, payment_status, customer_name")
    .eq("order_number", num)
    .eq("phone_normalized", phone)
    .maybeSingle();
  if (!o) return null;
  // Require the checkout name too, so a phone number alone cannot reveal orders.
  const norm = (v: string) => v.trim().toLowerCase().replace(/\s+/g, " ");
  if (norm(data.name) !== norm(o.customer_name)) return null;
  return { order_number: o.order_number, status: o.status, payment_status: o.payment_status };
}

const ALLOWED_ORIGINS = new Set([
  "https://enduroaee.com",
  "https://www.enduroaee.com",
  "https://enduro-ae.lovable.app",
  "https://id-preview--b74e54e6-903e-4adb-b6e6-2dc4db3277c5.lovable.app",
]);
function safeOrigin(origin: string) {
  const o = new URL(origin).origin;
  return ALLOWED_ORIGINS.has(o) ? o : "https://enduroaee.com";
}

/** Creates or resumes one Ziina payment attempt. All credentials stay on the server. */
export async function startZiina(data: z.infer<typeof ziinaStartInput>) {
  const key = process.env["ZIINA_API_KEY"];
  if (!key || !process.env["ZIINA_WEBHOOK_SECRET"])
    throw new Error("Online payment is not configured yet");
  const db = await admin();
  const { data: settings } = await db
    .from("store_settings")
    .select("ziina_enabled")
    .eq("id", 1)
    .single();
  if (!settings?.ziina_enabled) throw new Error("Online payment is not available yet");
  const { data: order } = await db
    .from("orders")
    .select("id, total, payment_status, payment_method, status")
    .eq("order_number", data.orderNumber)
    .eq("access_token", data.token)
    .maybeSingle();
  if (!order || order.payment_method !== "ziina" || order.status === "cancelled")
    throw new Error("Order cannot be paid");
  if (order.payment_status === "paid") throw new Error("Order is already paid");

  const claimPayment = async () => {
    const { data: claimRows, error: claimError } = await db.rpc("claim_ziina_payment", {
      p_order_id: order.id,
    });
    const row = claimRows?.[0];
    if (claimError || !row) throw new Error("Could not prepare payment");
    if (row.current_status === "paid") throw new Error("Order is already paid");
    return row;
  };
  let claim = await claimPayment();

  const ziina = await import("./ziina.server");
  // Returns the existing hosted page, or null when that attempt ended and a new one is needed.
  const hostedUrl = async (intentId: string) => {
    const payment = await ziina.fetchZiinaPaymentIntent(intentId, key);
    if (!payment) throw new Error("Could not reach Ziina. Please try again in a moment.");
    const status = await ziina.applyZiinaStatus(intentId, key, payment);
    if (status === "paid") throw new Error("Order is already paid");
    if (status === "failed" || status === "cancelled") return null;
    if (status === "unknown") throw new Error("Could not prepare payment. Please try again.");
    if (!payment.redirect_url) throw new Error("Ziina did not return a payment page");
    return payment.redirect_url;
  };

  if (claim.intent_id) {
    const url = await hostedUrl(claim.intent_id);
    if (url) return { url };
    // The earlier attempt failed, was cancelled or expired: start one fresh attempt.
    claim = await claimPayment();
    if (claim.intent_id) throw new Error("Could not prepare payment. Please try again.");
  }

  // A simultaneous request may be creating the hosted page. Wait briefly for
  // its reference instead of creating a second payment for the same order.
  if (!claim.may_create) {
    let resolvedIntentId: string | null = null;
    for (let attempt = 0; attempt < 8 && !resolvedIntentId; attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 250));
      const { data: current } = await db
        .from("orders")
        .select("payment_reference")
        .eq("id", order.id)
        .eq("payment_attempt_id", claim.attempt_id)
        .single();
      resolvedIntentId = current?.payment_reference ?? null;
    }
    const pendingUrl = resolvedIntentId !== null ? await hostedUrl(resolvedIntentId) : null;
    if (pendingUrl) return { url: pendingUrl };
    throw new Error("Your payment page is being prepared. Please try again.");
  }

  const back = `${safeOrigin(data.origin)}/order/${data.orderNumber}?t=${data.token}`;
  const res = await fetch(`${ZIINA_API}/payment_intent`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: Math.round(Number(order.total) * 100), // exact order total in fils
      currency_code: "AED",
      message: `ENDURO.AE ${data.orderNumber}`,
      success_url: back,
      cancel_url: back,
      failure_url: back,
      test: false, // live only: test-mode payments move no real money
      allow_tips: false,
    }),
    signal: AbortSignal.timeout(15000),
  }).catch(() => null);
  const payment = (res ? await res.json().catch(() => null) : null) as {
    id?: string;
    redirect_url?: string;
    status?: string;
  } | null;
  if (!res?.ok || !payment?.id || !payment.redirect_url) {
    console.error(`Ziina payment_intent failed [${res?.status ?? "network"}]`);
    // Release the claim so the customer can retry immediately.
    await db
      .from("orders")
      .update({ payment_attempt_id: null, payment_attempt_started_at: null })
      .eq("id", order.id)
      .eq("payment_attempt_id", claim.attempt_id)
      .is("payment_reference", null);
    throw new Error(
      res?.status === 401 || res?.status === 403
        ? "Online payment is temporarily unavailable. Your order is saved — please try again later or contact us."
        : "Ziina could not create a payment page. Please try again.",
    );
  }
  const { data: saved, error: saveError } = await db
    .from("orders")
    .update({
      payment_reference: payment.id,
      payment_status: "pending",
      payment_provider_status: payment.status ?? null,
    })
    .eq("id", order.id)
    .eq("payment_attempt_id", claim.attempt_id)
    .is("payment_reference", null)
    .select("payment_reference")
    .maybeSingle();
  if (saveError || !saved) throw new Error("Could not save the Ziina payment reference");
  return { url: payment.redirect_url };
}

/** Re-checks payment status directly with Ziina (never trusts the browser). */
export async function refreshZiina(data: z.infer<typeof orderTokenInput>) {
  const key = process.env["ZIINA_API_KEY"];
  if (!key) return { status: "unconfigured" };
  const db = await admin();
  const { data: o } = await db
    .from("orders")
    .select("id, payment_reference, payment_status, total")
    .eq("order_number", data.orderNumber)
    .eq("access_token", data.token)
    .maybeSingle();
  if (!o?.payment_reference) return { status: o?.payment_status ?? "unknown" };
  const { applyZiinaStatus } = await import("./ziina.server");
  return { status: await applyZiinaStatus(o.payment_reference, key) };
}

/** Writes a manual Paid / Unpaid change. The caller must already have verified the admin role. */
export async function savePaymentStatus(
  data: z.infer<typeof paymentStatusInput>,
  adminUserId: string,
) {
  const { data: rows, error } = await supabaseAdmin
    .from("orders")
    .update({
      payment_status: data.paymentStatus,
      payment_status_updated_by: adminUserId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", data.orderId)
    .select("id");
  if (error || !rows?.length) {
    if (error) console.error("setOrderPaymentStatus failed", error.message);
    throw new Error("Could not save the payment status");
  }
  return { ok: true };
}

/** Registers the production webhook through Ziina's official API. */
export async function registerWebhookWithZiina() {
  const key = process.env["ZIINA_API_KEY"];
  const secret = process.env["ZIINA_WEBHOOK_SECRET"];
  if (!key || !secret) throw new Error("Ziina credentials are not configured");
  const res = await fetch(`${ZIINA_API}/webhook`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ url: ZIINA_WEBHOOK_URL, secret }),
  });
  const result = (await res.json().catch(() => null)) as { success?: boolean } | null;
  if (!res.ok || !result?.success) {
    throw new Error(
      "Ziina rejected webhook registration. Check that the API token has write_webhooks permission.",
    );
  }
  return { ok: true, url: ZIINA_WEBHOOK_URL };
}
