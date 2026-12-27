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

// Simple admin view of an order: four order states and two payment states.
// Each one maps onto the detailed values stored with the order.
export type OrderGroup = "new" | "active" | "completed" | "cancelled";
export type PayGroup = "paid" | "unpaid";
export const ACTIVE_STATUSES = ["confirmed", "preparing", "shipped", "out_for_delivery"];
export const ORDER_GROUPS: { key: OrderGroup; label: string; value: string }[] = [
  { key: "new", label: "New", value: "received" },
  { key: "active", label: "Active / In Progress", value: "confirmed" },
  { key: "completed", label: "Completed", value: "delivered" },
  { key: "cancelled", label: "Cancelled", value: "cancelled" },
];
export const PAY_GROUPS: { key: PayGroup; label: string; value: string }[] = [
  { key: "unpaid", label: "Unpaid", value: "pending" },
  { key: "paid", label: "Paid", value: "paid" },
];
export function orderGroup(status: string): OrderGroup {
  if (status === "received") return "new";
  if (status === "delivered") return "completed";
  if (status === "cancelled") return "cancelled";
  return "active";
}
// Only a recorded "paid" counts as Paid; pending, failed, cancelled and refunded are all Unpaid.
export function payGroup(paymentStatus: string): PayGroup {
  return paymentStatus === "paid" ? "paid" : "unpaid";
}
