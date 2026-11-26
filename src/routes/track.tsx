import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PAYMENT_LABELS, STATUS_LABELS, useI18n } from "@/lib/i18n";
import { trackOrder } from "@/lib/orders.functions";

export const Route = createFileRoute("/track")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Track my order — ENDURO.AE" },
      { name: "description", content: "Check the delivery status of your ENDURO.AE order." },
      { property: "og:title", content: "Track my order — ENDURO.AE" },
      { property: "og:description", content: "Check your ENDURO.AE order status." },
    ],
  }),
  component: Track,
});

const FLOW = ["received", "confirmed", "preparing", "shipped", "out_for_delivery", "delivered"];

function Track() {
  const { t, lang } = useI18n();
  const track = useServerFn(trackOrder);
  const [num, setNum] = useState("");
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Awaited<ReturnType<typeof trackOrder>> | "none" | null>(null);
  const L = (m: Record<string, [string, string]>, k: string) => m[k]?.[lang === "ar" ? 1 : 0] ?? k;
  const go = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!num || !phone || !name) return;
    setBusy(true);
    try {
      setRes((await track({ data: { orderNumber: num, phone, name } })) ?? "none");
    } finally {
      setBusy(false);
    }
  };
  const o = res && res !== "none" ? res : null;
  const idx = o ? FLOW.indexOf(o.status) : -1;
  return (
    <div className="mx-auto max-w-xl px-4 py-20 md:px-8">
      <h1 className="text-5xl uppercase">{t("track_title")}</h1>
      <p className="mt-3 text-muted-foreground">{t("track_help")}</p>
      <form onSubmit={go} className="mt-10 grid gap-5">
        <div className="grid gap-2">
          <Label htmlFor="n">{t("order_number")}</Label>
          <Input
            id="n"
            dir="ltr"
            placeholder="END-1001"
            value={num}
            onChange={(e) => setNum(e.target.value)}
            className="rounded-none"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="p">{t("mobile")}</Label>
          <Input
            id="p"
            dir="ltr"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="rounded-none"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="nm">Full name used at checkout</Label>
          <Input
            id="nm"
            autoComplete="given-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-none"
          />
        </div>
        <Button disabled={busy} className="rounded-none uppercase tracking-widest">
          {t("track_btn")}
        </Button>
      </form>
      {res === "none" && <p className="mt-8 text-destructive">{t("not_found")}</p>}
      {o && (
        <div className="mt-10 bg-secondary p-6">
          <p className="font-bold" dir="ltr">
            {o.order_number}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("payment_status")}: {L(PAYMENT_LABELS, o.payment_status)}
          </p>
          {o.status === "cancelled" ? (
            <p className="mt-6 font-bold text-destructive">{L(STATUS_LABELS, "cancelled")}</p>
          ) : (
            <ol className="mt-6 grid gap-3">
              {FLOW.map((s, i) => (
                <li
                  key={s}
                  className={`flex items-center gap-3 text-sm ${i <= idx ? "font-semibold" : "text-muted-foreground"}`}
                >
                  <span
                    className={`h-3 w-3 rounded-full ${i <= idx ? "bg-primary" : "border border-border"}`}
                  />
                  {L(STATUS_LABELS, s)}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}
