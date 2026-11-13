import { createServerFn } from "@tanstack/react-start";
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
