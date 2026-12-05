import { describe, expect, it } from "vitest";
import { countryByIso, isValidNational, parseSupportedPhone, toInternational } from "./phone";
import { normalizePhone } from "./pricing";

describe("checkout phone countries", () => {
  it("accepts mobiles from UAE, GCC and Libya", () => {
    for (const n of ["+971 50 123 4567", "+966 51 234 5678", "+965 5000 1234", "+974 3312 3456", "+973 3600 1234", "+968 9212 3456", "+218 91 234 5678"])
      expect(parseSupportedPhone(n), n).not.toBeNull();
  });
  it("rejects other countries and wrong lengths", () => {
    expect(parseSupportedPhone("+44 7700 900123")).toBeNull();
    expect(parseSupportedPhone("+966 51 234")).toBeNull();
    expect(isValidNational(countryByIso("KW"), "1234 5678")).toBe(false);
  });
  it("still accepts local UAE numbers", () => expect(parseSupportedPhone("0501234567")?.country.iso).toBe("AE"));
  it("formats internationally", () => expect(toInternational(countryByIso("SA"), "0512345678")).toBe("+966 51 234 5678"));
  it("keeps UAE tracking compatible and other countries distinct", () => {
    expect(normalizePhone(toInternational(countryByIso("AE"), "501234567"))).toBe("501234567");
    expect(normalizePhone(toInternational(countryByIso("SA"), "512345678"))).toBe("966512345678");
  });
});
