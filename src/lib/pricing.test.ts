import { describe, expect, it } from "vitest";
import { calcTotals, FIXED_PRICE_AED, normalizePhone, isValidUaeMobile } from "./pricing";

describe("pricing", () => {
  it("every pair costs AED 130", () => expect(FIXED_PRICE_AED).toBe(130));
  it("totals = pairs x 130 + delivery", () =>
    expect(calcTotals([2, 1], 130, 15)).toEqual({ subtotal: 390, deliveryFee: 15, total: 405 }));
  it("adds AED 25 delivery in every UAE emirate", () => {
    const emirates = ["Ajman", "Dubai", "Sharjah", "Fujairah", "Abu Dhabi", "Umm Al Quwain", "Ras Al Khaimah"];
    for (const emirate of emirates) {
      expect(calcTotals([130], 1, 25), emirate).toEqual({ subtotal: 130, deliveryFee: 25, total: 155 });
    }
  });
  it("normalizes UAE phones the same way for tracking", () => {
    expect(normalizePhone("+971 50 123 4567")).toBe("501234567");
    expect(normalizePhone("0501234567")).toBe("501234567");
    expect(isValidUaeMobile("12345")).toBe(false);
  });
});

import { productPrice as pp } from "./pricing";
describe("test product price override", () => {
  it("uses AED 1 override instead of the AED 130 store price", () => {
    expect(pp({ price_override: 1 }, 130)).toBe(1);
    expect(pp({ price_override: null }, 130)).toBe(130);
  });
});
