import { describe, expect, it } from "vitest";
import { deliveryOptions, parseFeeInput, resolveDelivery, type DeliveryCountry } from "./delivery";

const area = (fee: number, on = true, city = true, country = true) => ({
  name_en: "Marina",
  is_enabled: on,
  fee,
  delivery_cities: {
    name_en: "Dubai",
    is_enabled: city,
    delivery_countries: { name_en: "United Arab Emirates", is_enabled: country },
  },
});

describe("delivery", () => {
  it("charges the selected area's own fee", () => {
    expect(resolveDelivery(area(35))).toEqual({
      fee: 35,
      area: "Marina",
      city: "Dubai",
      country: "United Arab Emirates",
    });
  });
  it("allows free delivery (AED 0)", () => expect(resolveDelivery(area(0))?.fee).toBe(0));
  it("refuses an area, city or country that is switched off", () => {
    expect(resolveDelivery(area(25, false))).toBeNull();
    expect(resolveDelivery(area(25, true, false))).toBeNull();
    expect(resolveDelivery(area(25, true, true, false))).toBeNull();
    expect(resolveDelivery(null)).toBeNull();
  });
  it("offers shoppers only switched-on places that have an area", () => {
    const row = (id: string, on: boolean) => ({
      id,
      name_en: id,
      name_ar: "",
      is_enabled: on,
      sort_order: 0,
      created_at: id,
    });
    const tree: DeliveryCountry[] = [
      {
        ...row("UAE", true),
        delivery_cities: [
          {
            ...row("Dubai", true),
            country_id: "UAE",
            delivery_areas: [
              { ...row("Marina", true), city_id: "Dubai", fee: 0 },
              { ...row("Hatta", false), city_id: "Dubai", fee: 50 },
            ],
          },
          { ...row("Ajman", false), country_id: "UAE", delivery_areas: [{ ...row("All", true), city_id: "Ajman", fee: 25 }] },
          { ...row("Empty", true), country_id: "UAE", delivery_areas: [] },
        ],
      },
      { ...row("Off", false), delivery_cities: [] },
    ];
    const o = deliveryOptions(tree);
    expect(o.map((c) => c.name_en)).toEqual(["UAE"]);
    expect(o[0]?.delivery_cities.map((c) => c.name_en)).toEqual(["Dubai"]);
    expect(o[0]?.delivery_cities[0]?.delivery_areas.map((a) => a.name_en)).toEqual(["Marina"]);
  });
  it("accepts 0 and positive fees, rejects anything else", () => {
    expect(parseFeeInput("0")).toBe(0);
    expect(parseFeeInput("12.50")).toBe(12.5);
    expect(parseFeeInput("")).toBeNull();
    expect(parseFeeInput("-5")).toBeNull();
    expect(parseFeeInput("abc")).toBeNull();
  });
});
