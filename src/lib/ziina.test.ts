import { describe, expect, it } from "vitest";
import { nextPaymentStatus, verifyHmac } from "./ziina.server";

describe("Ziina payment status rules", () => {
  it("marks an exact AED payment as paid only when Ziina reports completed", () => {
    expect(
      nextPaymentStatus("pending", { status: "completed", amount: 13000, currency_code: "AED" }, 130),
    ).toBe("paid");
  });

  it("never marks a completed payment with the wrong amount as paid", () => {
    expect(
      nextPaymentStatus("pending", { status: "completed", amount: 12999, currency_code: "AED" }, 130),
    ).toBe("pending");
  });

  it("handles failed and cancelled payments separately", () => {
    expect(nextPaymentStatus("pending", { status: "failed" }, 130)).toBe("failed");
    expect(nextPaymentStatus("pending", { status: "canceled" }, 130)).toBe("cancelled");
  });

  it("keeps pending and user-action payments pending", () => {
    expect(nextPaymentStatus("pending", { status: "pending" }, 130)).toBe("pending");
    expect(nextPaymentStatus("pending", { status: "requires_user_action" }, 130)).toBe("pending");
  });

  it("never lets a delayed webhook change a paid order back to failed", () => {
    expect(nextPaymentStatus("paid", { status: "failed" }, 130)).toBe("paid");
  });
});

describe("Ziina webhook signatures", () => {
  it("accepts the official hexadecimal SHA-256 HMAC and rejects tampering", async () => {
    const body = JSON.stringify({ event: "payment_intent.status.updated" });
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode("test-secret"),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const signed = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
    const signature = [...new Uint8Array(signed)]
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
    expect(await verifyHmac(body, signature, "test-secret")).toBe(true);
    expect(await verifyHmac(`${body} `, signature, "test-secret")).toBe(false);
  });
});
