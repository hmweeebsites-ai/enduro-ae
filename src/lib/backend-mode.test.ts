import { describe, expect, it } from "vitest";
import { isPrivateBackendKey } from "./backend-mode";

const jwt = (role: string) => `h.${btoa(JSON.stringify({ role })).replace(/=+$/, "")}.s`;

describe("isPrivateBackendKey", () => {
  it("accepts only a real private key", () => {
    expect(isPrivateBackendKey("sb_secret_abc")).toBe(true);
    expect(isPrivateBackendKey(jwt("service_role"))).toBe(true);
  });
  it("treats a missing or public key as no private key", () => {
    expect(isPrivateBackendKey(undefined)).toBe(false);
    expect(isPrivateBackendKey("")).toBe(false);
    expect(isPrivateBackendKey("sb_publishable_abc")).toBe(false);
    expect(isPrivateBackendKey(jwt("anon"))).toBe(false);
    expect(isPrivateBackendKey("not-a-key")).toBe(false);
  });
});
