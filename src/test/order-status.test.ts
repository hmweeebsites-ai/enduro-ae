import { describe, expect, it } from "vitest";
import { ORDER_GROUPS, PAY_GROUPS, orderGroup, payGroup } from "@/components/admin/labels";

describe("admin order status groups", () => {
  it("offers Pending, Active / In Progress, Completed and Cancelled", () => {
    expect(ORDER_GROUPS.map((g) => g.label)).toEqual([
      "Pending",
      "Active / In Progress",
      "Completed",
      "Cancelled",
    ]);
    for (const g of ORDER_GROUPS) expect(orderGroup(g.value)).toBe(g.key);
  });
  it("shows a newly placed order as Pending and Unpaid", () => {
    // New orders are stored as received / pending.
    expect(ORDER_GROUPS.find((g) => g.key === orderGroup("received"))?.label).toBe("Pending");
    expect(PAY_GROUPS.find((g) => g.key === payGroup("pending"))?.label).toBe("Unpaid");
  });
  it("shows every in-between stage as Active", () => {
    for (const s of ["confirmed", "preparing", "shipped", "out_for_delivery"])
      expect(orderGroup(s)).toBe("active");
  });
  it("counts an order as Paid only when its payment is recorded as paid", () => {
    expect(PAY_GROUPS.map((g) => g.label).sort()).toEqual(["Paid", "Unpaid"]);
    expect(payGroup("paid")).toBe("paid");
    for (const s of ["pending", "unpaid", "failed", "cancelled", "refunded"])
      expect(payGroup(s)).toBe("unpaid");
  });
});
