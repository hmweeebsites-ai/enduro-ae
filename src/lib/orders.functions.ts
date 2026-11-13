import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { calcTotals, isValidUaeMobile, normalizePhone } from "./pricing";

const ZIINA_API = "https://api-v2.ziina.com/api";

const orderInput = z.object({
  customer_name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(20),
  email: z.string().trim().email().max(255).optional().or(z.literal("")),
  emirate: z.string().min(2).max(40),
  area: z.string().trim().min(2).max(100),
  address: z.string().trim().min(5).max(500),
  delivery_notes: z.string().trim().max(500).optional(),
  payment_method: z.enum(["cod", "ziina"]),
  lang: z.enum(["en", "ar"]),
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        variantId: z.string().uuid().nullable(),
        quantity: z.number().int().min(1).max(20),
      }),
    )
    .min(1)
    .max(30),
});

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

/** Ziina is offered only when the admin enabled it AND the real API key + webhook secret are configured. */
function ziinaConfigured() {
  return Boolean(process.env["ZIINA_API_KEY"] && process.env["ZIINA_WEBHOOK_SECRET"]);
}

export const getPaymentAvailability = createServerFn({ method: "GET" }).handler(async () => {
  const db = await admin();
  const { data: s } = await db.from("store_settings").select("cod_enabled, ziina_enabled").eq("id", 1).single();
  return { cod: Boolean(s?.cod_enabled), ziina: Boolean(s?.ziina_enabled) && ziinaConfigured(), ziinaConfigured: ziinaConfigured() };
});

export const placeOrder = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => orderInput.parse(d))
  .handler(async ({ data }) => {
    if (!isValidUaeMobile(data.phone)) throw new Error("Invalid phone number");
    const db = await admin();
    const { data: s, error: se } = await db.from("store_settings").select("*").eq("id", 1).single();
    if (se || !s) throw new Error("Store unavailable");
    const fees = s.delivery_fees as Record<string, number>;
    if (!(data.emirate in fees)) throw new Error("We don't deliver to this emirate");
    if (data.payment_method === "cod" && !s.cod_enabled)
      throw new Error("Cash on delivery is not available");
    if (data.payment_method === "ziina" && (!s.ziina_enabled || !ziinaConfigured()))
      throw new Error("Online payment is not available yet");

    const ids = [...new Set(data.items.map((i) => i.productId))];
    const { data: prods } = await db
      .from("products")
      .select(
        "id, name_en, in_stock, stock_quantity, is_published, product_images(url, kind, sort_order), product_variants(id, name_en, in_stock)",
      )
      .in("id", ids);
    const unit = Number(s.unit_price);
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
        unit_price: unit,
        quantity: i.quantity,
      };
    });
    const t = calcTotals(
      rows.map((r) => r.quantity),
      unit,
      Number(fees[data.emirate] ?? 0),
    );

    // One database transaction locks the product rows, verifies aggregate quantities,
    // reserves stock, and creates the order. A failed insert cannot consume inventory.
    const { data: order, error } = await db.rpc("create_order_with_stock", {
      p_order: {
        customer_name: data.customer_name,
        phone: data.phone,
        phone_normalized: normalizePhone(data.phone),
        email: data.email || null,
        emirate: data.emirate,
        area: data.area,
        address: data.address,
        delivery_notes: data.delivery_notes || null,
        payment_method: data.payment_method,
        subtotal: t.subtotal,
        delivery_fee: t.deliveryFee,
        total: t.total,
        lang: data.lang,
      },
      p_items: rows,
    });
    if (error?.message.includes("INSUFFICIENT_STOCK"))
      throw new Error("Not enough stock for one or more items. Please review your cart.");
    if (error || !order?.[0]) throw new Error("Could not save order");
    return { orderNumber: order[0].order_number, token: order[0].access_token };
  });

const publicFields =
  "order_number, customer_name, emirate, area, address, payment_method, payment_status, status, subtotal, delivery_fee, total, created_at, order_items(product_name, variant_name, image_url, unit_price, quantity)";

export const getOrderByToken = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ orderNumber: z.string().max(30), token: z.string().uuid() }).parse(d),
  )
  .handler(async ({ data }) => {
    const db = await admin();
    const { data: o } = await db
      .from("orders")
      .select(publicFields)
      .eq("order_number", data.orderNumber)
      .eq("access_token", data.token)
      .maybeSingle();
    return o;
  });

export const trackOrder = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ orderNumber: z.string().trim().max(30), phone: z.string().max(25) }).parse(d),
  )
  .handler(async ({ data }) => {
    const phone = normalizePhone(data.phone);
    if (phone.replace(/\D/g, "").length < 9) return null;
    const db = await admin();
    const num = data.orderNumber.toUpperCase().replace(/^(?!END-)/, "END-");
    const { data: o } = await db
      .from("orders")
      .select(
"order_number, status, payment_status")
      .eq("order_number", num)
      .eq("phone_normalized", phone)
      .maybeSingle();
    return o;
  });

/** Creates a Ziina payment intent. Only active when ZIINA_API_KEY is set and Ziina is enabled in settings. */
export const startZiinaPayment = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        orderNumber: z.string().max(30),
        token: z.string().uuid(),
        origin: z.string().url(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const key = process.env["ZIINA_API_KEY"];
    if (!key) throw new Error("Online payment is not configured yet");
    const db = await admin();
    const { data: o } = await db
      .from("orders")
      .select("id, total, payment_status, payment_method")
      .eq("order_number", data.orderNumber)
      .eq("access_token", data.token)
      .maybeSingle();
    if (!o || o.payment_method !== "ziina" || o.payment_status === "paid")
      throw new Error("Order cannot be paid");
    const back = `${data.origin}/order/${data.orderNumber}?t=${data.token}`;
    const res = await fetch(`${ZIINA_API}/payment_intent`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: Math.round(Number(o.total) * 100),
        currency_code: "AED",
        message: `ENDURO.AE ${data.orderNumber}`,
        success_url: back,
        cancel_url: back,
        failure_url: back,
        test: process.env["ZIINA_TEST_MODE"] === "true",
      }),
    });
    const j = (await res.json()) as { id?: string; redirect_url?: string };
    if (!res.ok || !j.id || !j.redirect_url) throw new Error("Could not start payment");
    await db
      .from("orders")
      .update({ payment_reference: j.id, payment_status: "pending" })
      .eq("id", o.id);
    return { url: j.redirect_url };
  });

/** Re-checks payment status directly with Ziina (never trusts the browser). */
export const refreshZiinaStatus = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ orderNumber: z.string().max(30), token: z.string().uuid() }).parse(d),
  )
  .handler(async ({ data }) => {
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
  });
