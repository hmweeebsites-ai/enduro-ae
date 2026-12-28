import { z } from "zod";

// "online" = manual payment arranged over WhatsApp; "ziina" = Ziina hosted checkout.
export const checkoutPaymentMethod = z.enum(["cod", "online", "ziina"]);
export type CheckoutPaymentMethod = z.infer<typeof checkoutPaymentMethod>;

/**
 * Checkout never needs a payment gateway: Online Payment is always the manual
 * option (the store sends a payment link over WhatsApp), so an order can be
 * placed without paying. Ziina is not offered at checkout. The admin switches
 * Cash on Delivery and Online Payment on or off in Settings.
 */
export function checkoutPaymentAvailability(codEnabled: boolean, onlineEnabled = true) {
  return { cod: codEnabled, online: onlineEnabled, ziina: false };
}

/** Whether a new order may use this method, given what the admin switched on in Settings. */
export function paymentMethodAllowed(
  method: CheckoutPaymentMethod,
  settings: { cod_enabled: boolean; online_enabled: boolean },
) {
  if (method === "cod") return settings.cod_enabled;
  if (method === "online") return settings.online_enabled;
  return true; // "ziina" has its own gateway checks in placeOrder
}

/**
 * What checkout shows for payment. "No payment method" is only said once the
 * saved settings have been read and every method is off — never while the
 * answer is still loading or when it could not be read.
 */
export function checkoutPaymentView(
  avail: Record<CheckoutPaymentMethod, boolean> | undefined,
  failed = false,
): { state: "loading" | "error" | "none" | "ready"; methods: CheckoutPaymentMethod[] } {
  if (!avail) return { state: failed ? "error" : "loading", methods: [] };
  const methods = (["cod", "ziina", "online"] as const).filter((m) => avail[m]);
  return { state: methods.length ? "ready" : "none", methods };
}
