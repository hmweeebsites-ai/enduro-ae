import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CartProvider, useCart, type CartItem } from "./cart";

const item = (productId: string, stockQuantity: number): CartItem => ({
  productId,
  variantId: null,
  slug: productId,
  name_en: productId,
  name_ar: "",
  stockQuantity,
  quantity: 1,
});

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("cart stock limits", () => {
  it("does not add an 11th unit when only 10 are available", async () => {
    const { result } = renderHook(() => useCart(), { wrapper: CartProvider });
    await act(async () => {});
    act(() => {
      for (let n = 0; n < 11; n += 1) result.current.add(item("product-a", 10));
    });
    expect(result.current.items[0]?.quantity).toBe(10);
  });

  it("keeps each product's stock limit independent", async () => {
    const { result } = renderHook(() => useCart(), { wrapper: CartProvider });
    await act(async () => {});
    act(() => {
      result.current.add({ ...item("product-a", 2), quantity: 2 });
      result.current.add({ ...item("product-b", 7), quantity: 7 });
    });
    expect(result.current.items.map((x) => x.quantity)).toEqual([2, 7]);
  });
});
