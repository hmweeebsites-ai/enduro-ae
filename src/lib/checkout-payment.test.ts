import { describe, expect, it } from "vitest";
import { checkoutPaymentAvailability, checkoutPaymentMethod } from "./checkout-payment";

describe("checkout payment options", () => {
  it("always offers manual Online Payment and never needs a payment gateway", () => {
    expect(checkoutPaymentAvailability(false)).toEqual({ cod: false, online: true, ziina: false });
    expect(checkoutPaymentAvailability(true)).toEqual({ cod: true, online: true, ziina: false });
  });
  it("accepts only known payment methods", () => {
    expect(checkoutPaymentMethod.parse("online")).toBe("online");
    expect(checkoutPaymentMethod.parse("ziina")).toBe("ziina");
    expect(checkoutPaymentMethod.parse("cod")).toBe("cod");
    expect(checkoutPaymentMethod.safeParse("card").success).toBe(false);
  });
});
