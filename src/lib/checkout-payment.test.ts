import { describe, expect, it } from "vitest";
import { checkoutPaymentAvailability, checkoutPaymentMethod } from "./checkout-payment";

describe("checkout payment options", () => {
  it("keeps manual Online Payment selectable while Ziina is not ready", () => {
    expect(checkoutPaymentAvailability(false)).toEqual({ cod: false, online: true, ziina: false });
    expect(checkoutPaymentAvailability(true)).toEqual({ cod: true, online: true, ziina: false });
  });
  it("offers Ziina instead of the manual option once Ziina is ready", () => {
    expect(checkoutPaymentAvailability(true, true)).toEqual({ cod: true, online: false, ziina: true });
  });
  it("accepts only known payment methods", () => {
    expect(checkoutPaymentMethod.parse("online")).toBe("online");
    expect(checkoutPaymentMethod.parse("ziina")).toBe("ziina");
    expect(checkoutPaymentMethod.parse("cod")).toBe("cod");
    expect(checkoutPaymentMethod.safeParse("card").success).toBe(false);
  });
});
