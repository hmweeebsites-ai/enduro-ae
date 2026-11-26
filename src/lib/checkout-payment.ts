import { z } from "zod";

// Manual online orders are deliberately distinct from legacy Ziina intents.
export const checkoutPaymentMethod = z.enum(["cod", "online"]);
export type CheckoutPaymentMethod = z.infer<typeof checkoutPaymentMethod>;

export function checkoutPaymentAvailability(codEnabled: boolean) {
  return { cod: codEnabled, online: true };
}