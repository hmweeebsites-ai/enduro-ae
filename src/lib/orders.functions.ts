import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { usesRemoteBackend } from "./backend-mode";
import { orderInput, orderTokenInput, trackInput, ziinaStartInput } from "./orders-schema";

// The logic lives in orders.server.ts; the /api/public/store endpoints call the same helpers.
export const getPaymentAvailability = createServerFn({ method: "GET" }).handler(async () => {
  const { readPaymentAvailability } = await import("./orders.server");
  const result = await readPaymentAvailability();
  // Never serve an earlier answer: a change in Admin Settings applies on the next load.
  setResponseHeader("Cache-Control", "no-store");
  return result;
});

/** True when this server holds no real private backend key, i.e. it is not the Lovable-hosted site. */
export const getBackendMode = createServerFn({ method: "GET" }).handler(async () => {
  setResponseHeader("Cache-Control", "no-store");
  return { remote: usesRemoteBackend() };
});

export const placeOrder = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => orderInput.parse(d))
  .handler(async ({ data }) => (await import("./orders.server")).createOrder(data));

export const getOrderByToken = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => orderTokenInput.parse(d))
  .handler(async ({ data }) => (await import("./orders.server")).findOrderByToken(data));

export const trackOrder = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => trackInput.parse(d))
  .handler(async ({ data }) => (await import("./orders.server")).lookupOrder(data));

export const startZiinaPayment = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => ziinaStartInput.parse(d))
  .handler(async ({ data }) => (await import("./orders.server")).startZiina(data));

export const refreshZiinaStatus = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => orderTokenInput.parse(d))
  .handler(async ({ data }) => (await import("./orders.server")).refreshZiina(data));
