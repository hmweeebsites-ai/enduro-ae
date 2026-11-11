export const STATUSES = [
  "received",
  "confirmed",
  "preparing",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;
export const STATUS_EN: Record<string, string> = {
  received: "Order Received",
  confirmed: "Confirmed",
  preparing: "Preparing",
  shipped: "Shipped",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
export const PAY_STATUSES = ["unpaid", "pending", "paid", "failed", "refunded"] as const;
