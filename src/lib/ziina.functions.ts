import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { paymentStatusInput } from "./orders-schema";

/** Registers the production webhook through Ziina's official API. */
export const registerZiinaWebhook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    return (await import("./orders.server")).registerWebhookWithZiina();
  });

/**
 * The only way an admin changes an order's payment status by hand. The admin role is re-checked
 * here, the change is written by the server, and the admin who made it is recorded.
 */
export const setOrderPaymentStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => paymentStatusInput.parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    return (await import("./orders.server")).savePaymentStatus(data, context.userId);
  });
