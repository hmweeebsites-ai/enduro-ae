import { describe, expect, it } from "vitest";
import { parseTrackingLink } from "./my-orders";

const token = "3f2b8c1e-4d5a-4f6b-8a7c-9d0e1f2a3b4c";

describe("parseTrackingLink", () => {
  it("accepts the private link from the confirmation page", () => {
    expect(parseTrackingLink(` https://enduroaee.com/order/END-1100?t=${token} `)).toEqual({
      number: "END-1100",
      token,
    });
  });
  it("never accepts an order number, phone or name as proof", () => {
    expect(parseTrackingLink("END-1100")).toBeNull();
    expect(parseTrackingLink("END-1100 0501234567 Hassan")).toBeNull();
    expect(parseTrackingLink("https://enduroaee.com/order/END-1100")).toBeNull();
    expect(parseTrackingLink("https://enduroaee.com/order/END-1100?t=guess")).toBeNull();
  });
});
