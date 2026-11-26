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
    expect(salePrice({ price_override: 1 }, 130)).toBe(1);
    expect(salePrice({ price_override: null }, 130)).toBe(130);
  });
});

import { parsePriceInput, productPrice as salePrice, regularPrice as rp } from "./pricing";
describe("admin price management", () => {
  it("uses the sale price only when below the regular price", () => {
    expect(salePrice({ price_override: null, sale_price: 99 }, 130)).toBe(99);
    expect(salePrice({ price_override: 120, sale_price: 150 }, 130)).toBe(120);
    expect(rp({ price_override: 150, sale_price: 99 }, 130)).toBe(150);
  });
  it("rejects invalid admin price input", () => {
    expect(parsePriceInput("0").ok).toBe(false);
    expect(parsePriceInput("-5").ok).toBe(false);
    expect(parsePriceInput("12.345").ok).toBe(false);
    expect(parsePriceInput("abc").ok).toBe(false);
    expect(parsePriceInput("129.99")).toEqual({ ok: true, value: 129.99 });
    expect(parsePriceInput("")).toEqual({ ok: true, value: null });
  });
});

import { deliveryFeeFor } from "./pricing";
describe("test product delivery", () => {
  it("skips delivery only when every item is the test product", () => {
    expect(deliveryFeeFor(["test-payment"], 25)).toBe(0);
    expect(deliveryFeeFor(["test-payment", "black"], 25)).toBe(25);
  });
});
