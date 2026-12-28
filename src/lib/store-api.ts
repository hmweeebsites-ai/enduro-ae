// The storefront's calls to the server. On the Lovable-hosted site they run as server
// functions. On a copy hosted elsewhere (no private keys) they go to the Lovable-hosted
// backend's /api/public/store endpoints instead, so no secret ever leaves Lovable Cloud.
import { supabase } from "@/integrations/supabase/client";
import { usesRemoteBackend } from "./backend-mode";
import * as orders from "./orders.functions";
import * as ziina from "./ziina.functions";

export const REMOTE_BACKEND = "https://project--b74e54e6-903e-4adb-b6e6-2dc4db3277c5.lovable.app";

let mode: Promise<boolean> | undefined;
function isRemote(): Promise<boolean> {
  if (import.meta.env.SSR) return Promise.resolve(usesRemoteBackend());
  mode ??= orders
    .getBackendMode()
    .then((m) => m.remote)
    .catch(() => {
      mode = undefined;
      return false;
    });
  return mode;
}

async function remote<T>(action: string, data: unknown, asAdmin = false): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (asAdmin) {
    const { data: s } = await supabase.auth.getSession();
    if (!s.session) throw new Error("Please sign in again");
    headers["Authorization"] = `Bearer ${s.session.access_token}`;
  }
  const res = await fetch(`${REMOTE_BACKEND}/api/public/store/${action}`, {
    method: "POST",
    headers,
    body: JSON.stringify(data ?? {}),
  });
  const json = (await res.json().catch(() => null)) as { result?: T; error?: string } | null;
  if (!res.ok || !json) throw new Error(json?.error ?? "Request failed");
  return json.result as T;
}

type Fn<I, O> = (opts: { data: I }) => Promise<O>;
/** Same call shape and result as the server function it wraps. */
function route<I, O>(local: Fn<I, O>, action: string, asAdmin = false): Fn<I, O> {
  return async (opts) => ((await isRemote()) ? remote<O>(action, opts.data, asAdmin) : local(opts));
}

export const getPaymentAvailability = async () =>
  (await isRemote())
    ? remote<Awaited<ReturnType<typeof orders.getPaymentAvailability>>>("payment-methods", {})
    : orders.getPaymentAvailability();
export const placeOrder = route(orders.placeOrder, "place-order");
export const getOrderByToken = route(orders.getOrderByToken, "order");
export const trackOrder = route(orders.trackOrder, "track-order");
export const startZiinaPayment = route(orders.startZiinaPayment, "ziina-start");
export const refreshZiinaStatus = route(orders.refreshZiinaStatus, "ziina-refresh");
export const setOrderPaymentStatus = route(
  ziina.setOrderPaymentStatus,
  "admin-payment-status",
  true,
);
export const registerZiinaWebhook = async () =>
  (await isRemote())
    ? remote<{ ok: boolean; url: string }>("admin-register-ziina-webhook", {}, true)
    : ziina.registerZiinaWebhook();
