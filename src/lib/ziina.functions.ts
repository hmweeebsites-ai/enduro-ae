import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const WEBHOOK_URL = "https://enduroaee.com/api/public/ziina-webhook";

/** Registers the production webhook through Ziina's official API. */
export const registerZiinaWebhook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    const key = process.env["ZIINA_API_KEY"];
    const secret = process.env["ZIINA_WEBHOOK_SECRET"];
    if (!key || !secret) throw new Error("Ziina credentials are not configured");
    const res = await fetch("https://api-v2.ziina.com/api/webhook", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ url: WEBHOOK_URL, secret }),
    });
    const result = (await res.json().catch(() => null)) as { success?: boolean } | null;
    if (!res.ok || !result?.success) {
      throw new Error(
        "Ziina rejected webhook registration. Check that the API token has write_webhooks permission.",
      );
    }
    return { ok: true, url: WEBHOOK_URL };
  });

/**
 * The only way an admin changes an order's payment status by hand. The admin role is re-checked
 * here, the change is written by the server, and the admin who made it is recorded.
 */
export const setOrderPaymentStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({ orderId: z.string().uuid(), paymentStatus: z.enum(["paid", "pending"]) }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin
      .from("orders")
      .update({
        payment_status: data.paymentStatus,
        payment_status_updated_by: context.userId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.orderId)
      .select("id");
    if (error || !rows?.length) {
      if (error) console.error("setOrderPaymentStatus failed", error.message);
      throw new Error("Could not save the payment status");
    }
    return { ok: true };
  });
