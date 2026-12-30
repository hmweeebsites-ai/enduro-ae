import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { ZodError } from "zod";
import {
  orderInput,
  orderTokenInput,
  paymentStatusInput,
  ziinaStartInput,
} from "@/lib/orders-schema";

// Backend for the separately hosted storefront (enduroaee.com). That copy has no private
// keys, so it calls these endpoints; every secret stays on the Lovable-hosted server.
const BROWSER_ORIGINS = new Set(["https://enduroaee.com", "https://www.enduroaee.com"]);

function cors(origin: string | null): Record<string, string> {
  const base = { Vary: "Origin", "Cache-Control": "no-store" };
  if (!origin || !BROWSER_ORIGINS.has(origin)) return base;
  return {
    ...base,
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "authorization, content-type",
    "Access-Control-Max-Age": "600",
  };
}

class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Verifies the signed-in user's token and re-checks the admin role on every request. */
async function requireAdmin(request: Request): Promise<string> {
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!token || token.split(".").length !== 3) throw new HttpError(401, "Unauthorized");
  if (!url || !key) throw new HttpError(503, "Backend is not configured");
  const client = createClient(url, key, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await client.auth.getClaims(token);
  const userId = data?.claims?.sub;
  if (error || !userId) throw new HttpError(401, "Unauthorized");
  const { data: isAdmin } = await client.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (isAdmin !== true) throw new HttpError(403, "Forbidden");
  return userId;
}

async function run(action: string, body: unknown, request: Request): Promise<unknown> {
  const orders = await import("@/lib/orders.server");
  switch (action) {
    case "payment-methods":
      return orders.readPaymentAvailability();
    case "place-order":
      return orders.createOrder(orderInput.parse(body));
    case "order":
      return orders.findOrderByToken(orderTokenInput.parse(body));
    case "track-order":
      // Retired: order number, phone and name do not prove who placed an order.
      // Older site copies get "not found"; tracking uses the private order link.
      return null;
    case "ziina-start":
      return orders.startZiina(ziinaStartInput.parse(body));
    case "ziina-refresh":
      return orders.refreshZiina(orderTokenInput.parse(body));
    case "admin-payment-status": {
      const input = paymentStatusInput.parse(body);
      return orders.savePaymentStatus(input, await requireAdmin(request));
    }
    case "admin-register-ziina-webhook":
      await requireAdmin(request);
      return orders.registerWebhookWithZiina();
    default:
      throw new HttpError(404, "Unknown action");
  }
}

export const Route = createFileRoute("/api/public/store/$action")({
  server: {
    handlers: {
      OPTIONS: async ({ request }) => {
        const origin = request.headers.get("origin");
        return new Response(null, {
          status: origin && BROWSER_ORIGINS.has(origin) ? 204 : 403,
          headers: cors(origin),
        });
      },
      POST: async ({ request, params }) => {
        const origin = request.headers.get("origin");
        const headers = cors(origin);
        // A browser on any other website is refused. Requests without an Origin come from
        // servers (the storefront's own server rendering), not from a visitor's browser.
        if (origin && !BROWSER_ORIGINS.has(origin))
          return Response.json({ error: "Origin not allowed" }, { status: 403, headers });
        let body: unknown = {};
        try {
          const raw = await request.text();
          if (raw.length > 20_000) throw new HttpError(413, "Request too large");
          if (raw) body = JSON.parse(raw);
          const result = await run(params.action, body, request);
          return Response.json({ result: result ?? null }, { headers });
        } catch (error) {
          if (error instanceof HttpError)
            return Response.json({ error: error.message }, { status: error.status, headers });
          if (error instanceof ZodError || error instanceof SyntaxError)
            return Response.json({ error: "Invalid request" }, { status: 400, headers });
          // The helpers throw customer-facing messages only (stock, delivery, payment).
          const message = error instanceof Error ? error.message : "Request failed";
          return Response.json({ error: message }, { status: 400, headers });
        }
      },
    },
  },
});
