import { describe, expect, it } from "vitest";
import { checkoutPaymentAvailability, checkoutPaymentMethod } from "./checkout-payment";

describe("manual checkout payments", () => {
  it("keeps Online Payment selectable without gateway credentials", () => {
    expect(checkoutPaymentAvailability(false)).toEqual({ cod: false, online: true });
    expect(checkoutPaymentAvailability(true)).toEqual({ cod: true, online: true });
  });
  it("saves manual online orders separately from Ziina payments", () => {
    expect(checkoutPaymentMethod.parse("online")).toBe("online");
    expect(checkoutPaymentMethod.safeParse("ziina").success).toBe(false);
    expect(checkoutPaymentMethod.parse("cod")).toBe("cod");
  });
});