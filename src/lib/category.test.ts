import { describe, expect, it } from "vitest";
import { categoryPosition, inCategory, type Product } from "./store";

const product = {
  product_categories: [
    { category_id: "sunglasses", sort_order: 4 },
    { category_id: "all-products", sort_order: 7 },
  ],
} as Product;

describe("category product placement", () => {
  it("shows a product only in its assigned categories", () => {
    expect(inCategory(product, "sunglasses")).toBe(true);
    expect(inCategory(product, "all-products")).toBe(true);
    expect(inCategory(product, "masks")).toBe(false);
  });

  it("uses the admin-defined position within each category", () => {
    expect(categoryPosition(product, "sunglasses")).toBe(4);
    expect(categoryPosition(product, "all-products")).toBe(7);
  });
});
