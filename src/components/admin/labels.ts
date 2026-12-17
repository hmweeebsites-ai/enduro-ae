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
  received: "New",
  confirmed: "Processing — Confirmed",
  preparing: "Processing — Preparing",
  shipped: "Shipped",
  out_for_delivery: "Shipped — Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
export const PAY_STATUSES = ["pending", "paid", "failed", "cancelled", "refunded"] as const;
export const PAY_STATUS_EN: Record<string, string> = {
  unpaid: "Pending",
  pending: "Pending Payment",
  paid: "Paid",
  failed: "Failed",
  cancelled: "Cancelled",
  refunded: "Refunded",
};
export const PAY_METHOD_EN: Record<string, string> = { cod: "Cash on Delivery", online: "Online Payment", ziina: "Online Payment (Ziina)" };
