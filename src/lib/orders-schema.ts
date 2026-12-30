import { z } from "zod";
import { checkoutPaymentMethod } from "./checkout-payment";

// Request shapes shared by the server functions and the /api/public/store endpoints.
export const orderInput = z.object({
  customer_name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(7).max(20),
  email: z.string().trim().email().max(255).optional().or(z.literal("")),
  // The delivery area chosen at checkout; older copies of the site send only emirate + area.
  areaId: z.string().uuid().optional(),
  emirate: z.string().min(2).max(100),
  area: z.string().trim().min(2).max(100),
  address: z.string().trim().min(5).max(500),
  delivery_notes: z.string().trim().max(500).optional(),
  payment_method: checkoutPaymentMethod,
  checkoutKey: z.string().uuid(),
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

export const orderTokenInput = z.object({
  orderNumber: z.string().max(30),
  token: z.string().uuid(),
});
export const trackInput = z.object({
  orderNumber: z.string().trim().max(30),
  phone: z.string().max(25),
  name: z.string().trim().min(2).max(100),
});
export const ziinaStartInput = orderTokenInput.extend({ origin: z.string().url() });
export const paymentStatusInput = z.object({
  orderId: z.string().uuid(),
  paymentStatus: z.enum(["paid", "pending"]),
});
export type OrderInput = z.infer<typeof orderInput>;
