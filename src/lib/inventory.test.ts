import { describe, expect, it } from "vitest";
import { hasAvailableStock, isLowStock } from "./inventory";

describe("product inventory rules", () => {
  it("warns when exactly 3 items remain", () => {
    expect(isLowStock(3)).toBe(true);
  });

  it("does not warn when 4 items remain", () => {
    expect(isLowStock(4)).toBe(false);
  });

  it("marks zero stock unavailable even if the old availability flag is on", () => {
    expect(hasAvailableStock({ in_stock: true, stock_quantity: 0 })).toBe(false);
  });

  it("keeps positive stock available unless the admin manually disables it", () => {
    expect(hasAvailableStock({ in_stock: true, stock_quantity: 1 })).toBe(true);
    expect(hasAvailableStock({ in_stock: false, stock_quantity: 10 })).toBe(false);
  });
});
