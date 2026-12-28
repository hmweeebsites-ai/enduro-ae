import { z } from "zod";

// "online" = manual payment arranged over WhatsApp; "ziina" = Ziina hosted checkout.
export const checkoutPaymentMethod = z.enum(["cod", "online", "ziina"]);
export type CheckoutPaymentMethod = z.infer<typeof checkoutPaymentMethod>;

/**
 * Checkout never needs a payment gateway: Online Payment is always the manual
 * option (the store sends a payment link over WhatsApp), so an order can be
 * placed without paying. Ziina is not offered at checkout.
 */
export function checkoutPaymentAvailability(codEnabled: boolean) {
  return { cod: codEnabled, online: true, ziina: false };
}
