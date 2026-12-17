import { z } from "zod";

// "online" = manual payment arranged over WhatsApp; "ziina" = Ziina hosted checkout.
export const checkoutPaymentMethod = z.enum(["cod", "online", "ziina"]);
export type CheckoutPaymentMethod = z.infer<typeof checkoutPaymentMethod>;

/** Ziina replaces the manual option only while Ziina accepts the store's credentials. */
export function checkoutPaymentAvailability(codEnabled: boolean, ziinaReady = false) {
  return { cod: codEnabled, online: !ziinaReady, ziina: ziinaReady };
}
