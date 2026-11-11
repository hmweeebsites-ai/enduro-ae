import { createFileRoute } from "@tanstack/react-router";

// Ziina webhook. Inactive until ZIINA_API_KEY and ZIINA_WEBHOOK_SECRET are set.
export const Route = createFileRoute("/api/public/ziina-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env["ZIINA_API_KEY"];
        const secret = process.env["ZIINA_WEBHOOK_SECRET"];
        if (!key || !secret) return new Response("Not configured", { status: 503 });
        const raw = await request.text();
        const { verifyHmac, applyZiinaStatus } = await import("@/lib/ziina.server");
        const sig = request.headers.get("x-hmac-signature") ?? "";
        if (!sig || !(await verifyHmac(raw, sig, secret)))
          return new Response("Invalid signature", { status: 401 });
        const evt = JSON.parse(raw) as { data?: { id?: string } };
        if (evt.data?.id) await applyZiinaStatus(evt.data.id, key); // re-fetch from Ziina; never trust payload status alone
        return Response.json({ ok: true });
      },
    },
  },
});
