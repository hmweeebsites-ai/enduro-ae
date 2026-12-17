import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const webhookEvent = z.object({
  event: z.string().max(100),
  data: z.object({ id: z.string().uuid() }).passthrough(),
});

// Ziina webhook. Paid status requires both a valid HMAC and a fresh Ziina API fetch.
export const Route = createFileRoute("/api/public/ziina-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const key = process.env["ZIINA_API_KEY"];
        const secret = process.env["ZIINA_WEBHOOK_SECRET"];
        if (!key || !secret) return new Response("Not configured", { status: 503 });
        const raw = await request.text();
        const { verifyHmac, applyZiinaStatus } = await import("@/lib/ziina.server");
        const signature = request.headers.get("x-hmac-signature") ?? "";
        if (!signature || !(await verifyHmac(raw, signature, secret)))
          return new Response("Invalid signature", { status: 401 });
        let json: unknown;
        try {
          json = JSON.parse(raw);
        } catch {
          return Response.json({ error: "Invalid JSON" }, { status: 400 });
        }
        const parsed = webhookEvent.safeParse(json);
        if (!parsed.success) return Response.json({ error: "Invalid payload" }, { status: 400 });
        if (parsed.data.event !== "payment_intent.status.updated")
          return Response.json({ ok: true, ignored: true });
        const status = await applyZiinaStatus(parsed.data.data.id, key);
        if (status === "unmatched") return Response.json({ ok: true, ignored: true });
        if (status === "unknown")
          return Response.json({ error: "Payment could not be verified" }, { status: 503 });
        return Response.json({ ok: true });
      },
    },
  },
});
