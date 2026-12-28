import { describe, expect, it } from "vitest";
import { checkoutPaymentAvailability, checkoutPaymentMethod, paymentMethodAllowed } from "./checkout-payment";

describe("checkout payment options", () => {
  it("always offers manual Online Payment and never needs a payment gateway", () => {
    expect(checkoutPaymentAvailability(false)).toEqual({ cod: false, online: true, ziina: false });
    expect(checkoutPaymentAvailability(true)).toEqual({ cod: true, online: true, ziina: false });
  });
  it("offers only the methods the admin enabled", () => {
    expect(checkoutPaymentAvailability(true, false)).toEqual({ cod: true, online: false, ziina: false });
    expect(checkoutPaymentAvailability(false, true)).toEqual({ cod: false, online: true, ziina: false });
    expect(checkoutPaymentAvailability(false, false)).toEqual({ cod: false, online: false, ziina: false });
  });
  it("refuses a new order that uses a disabled method", () => {
    expect(paymentMethodAllowed("online", { cod_enabled: true, online_enabled: false })).toBe(false);
    expect(paymentMethodAllowed("cod", { cod_enabled: false, online_enabled: true })).toBe(false);
    expect(paymentMethodAllowed("online", { cod_enabled: false, online_enabled: true })).toBe(true);
    expect(paymentMethodAllowed("cod", { cod_enabled: true, online_enabled: false })).toBe(true);
  });
  it("accepts only known payment methods", () => {
    expect(checkoutPaymentMethod.parse("online")).toBe("online");
    expect(checkoutPaymentMethod.parse("ziina")).toBe("ziina");
    expect(checkoutPaymentMethod.parse("cod")).toBe("cod");
    expect(checkoutPaymentMethod.safeParse("card").success).toBe(false);
  });
});
