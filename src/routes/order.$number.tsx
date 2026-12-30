import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CheckCircle2, Copy, MessageCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EMIRATE_AR, PAYMENT_LABELS, STATUS_LABELS, useI18n } from "@/lib/i18n";
import { getOrderByToken, refreshZiinaStatus, startZiinaPayment } from "@/lib/store-api";
import { formatAED } from "@/lib/pricing";
import { settingsQuery, waLink } from "@/lib/store";

export const Route = createFileRoute("/order/$number")({
  validateSearch: (s: Record<string, unknown>) => ({ t: typeof s["t"] === "string" ? s["t"] : "" }),
  head: () => ({
    meta: [
      { title: "Order confirmation — ENDURO.AE" },
      { name: "description", content: "Your ENDURO.AE order confirmation." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Order confirmation — ENDURO.AE" },
      { property: "og:description", content: "Your ENDURO.AE order." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Confirmation,
});

function Confirmation() {
  const { number } = Route.useParams();
  const { t: token } = Route.useSearch();
  const { t, lang } = useI18n();
  const get = useServerFn(getOrderByToken);
  const refresh = useServerFn(refreshZiinaStatus);
  const pay = useServerFn(startZiinaPayment);
  const [payBusy, setPayBusy] = useState(false);
  const { data: s } = useQuery(settingsQuery);
  const q = useQuery({
    queryKey: ["order", number, token],
    queryFn: () => get({ data: { orderNumber: number, token } }),
    enabled: !!token,
    // Keep checking while Ziina is still confirming; the status comes only from the server.
    refetchInterval: (query) => {
      const d = query.state.data;
      return d?.payment_method === "ziina" && d.payment_status === "pending" && d.status !== "cancelled"
        ? 5000
        : false;
    },
  });
  const o = q.data;
  useEffect(() => {
    if (o?.payment_method === "ziina" && o.payment_status === "pending")
      refresh({ data: { orderNumber: number, token } })
        .then((r) => (r.status !== "pending" ? q.refetch() : undefined))
        .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [o?.payment_status, q.dataUpdatedAt]);

  if (q.isLoading) return <div className="mx-auto my-20 h-96 max-w-2xl animate-pulse bg-muted" />;
  if (!o)
    return (
      <div className="py-32 text-center">
        <p>{t("not_found")}</p>
        <Link to="/track" className="underline">
          {t("nav_track")}
        </Link>
      </div>
    );

  const L = (m: Record<string, [string, string]>, k: string) => m[k]?.[lang === "ar" ? 1 : 0] ?? k;
  const msg = `ENDURO.AE order ${o.order_number}\n${o.order_items.map((i) => `${i.quantity} × ${i.product_name}${i.variant_name ? ` (${i.variant_name})` : ""}`).join("\n")}\nTotal: AED ${o.total}\n${o.customer_name} — ${o.area}, ${o.emirate}`;
  const wa = s?.whatsapp_number ? waLink(s.whatsapp_number, msg) : "";

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 md:px-8">
      <CheckCircle2 className="h-12 w-12 text-success" />
      <h1 className="mt-6 text-4xl uppercase md:text-5xl">{t("thanks")}</h1>
      <p className="mt-4 text-muted-foreground">
        {t("order_number")}:{" "}
        <span className="font-bold text-foreground" dir="ltr">
          {o.order_number}
        </span>
      </p>
      <div className="mt-2 flex flex-wrap gap-4 text-sm">
        <span>
          {t("status")}: <b>{L(STATUS_LABELS, o.status)}</b>
        </span>
        <span>
          {t("payment_status")}: <b>{L(PAYMENT_LABELS, o.payment_status)}</b> ·{" "}
          {o.payment_method === "cod" ? t("cod") : o.payment_method === "online" ? t("online_payment") : "Ziina"}
        </span>
      </div>
      {o.payment_method === "online" && o.payment_status === "pending" && (
        <div className="mt-4 bg-secondary p-4 text-sm leading-relaxed">
          <p dir="ltr">{t("online_payment_notice")}</p>
          <p lang="ar" dir="rtl" className="mt-2">{t("online_payment_notice_ar")}</p>
        </div>
      )}
      {o.payment_method === "ziina" && o.payment_status !== "paid" && o.payment_status !== "refunded" && o.status !== "cancelled" && (
        <div className="mt-4 bg-secondary p-4 text-sm">
          <p>
            {o.payment_status === "failed" || o.payment_status === "cancelled"
              ? t("pay_failed")
              : t("pay_start")}
          </p>
          <Button
            className="mt-3 rounded-none uppercase tracking-widest"
            disabled={payBusy}
            onClick={async () => {
              setPayBusy(true);
              try {
                const payment = await pay({
                  data: { orderNumber: number, token, origin: window.location.origin },
                });
                window.location.href = payment.url;
              } catch (error) {
                toast.error(error instanceof Error ? error.message : "Could not open payment");
                setPayBusy(false);
              }
            }}
          >
            {payBusy ? "Opening Ziina…" : t("pay_now")}
          </Button>
        </div>
      )}
      <div className="mt-6 border border-border p-4 text-sm">
        <p className="font-semibold">Keep this page's link to track your order</p>
        <p className="mt-1 text-muted-foreground">
          It is your private tracking link. This phone or computer remembers it under Track order; on
          another device you will need the link itself.
        </p>
        <Button
          type="button"
          variant="outline"
          className="mt-3 rounded-none uppercase tracking-widest"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(window.location.href);
              toast.success("Tracking link copied");
            } catch {
              toast.error("Could not copy. Copy the address from your browser instead.");
            }
          }}
        >
          <Copy className="h-4 w-4" /> Copy tracking link
        </Button>
      </div>
      <ul className="mt-10 divide-y divide-border border-y border-border">
        {o.order_items.map((i, k) => (
          <li key={k} className="flex items-center gap-4 py-4 text-sm">
            {i.image_url && <img src={i.image_url} alt="" className="h-14 w-16 object-cover" />}
            <div className="flex-1">
              <p className="font-semibold">{i.product_name}</p>
              {i.variant_name && <p className="text-muted-foreground">{i.variant_name}</p>}
              <p className="text-muted-foreground">
                {i.quantity} × {formatAED(Number(i.unit_price), lang)}
              </p>
            </div>
            <span>{formatAED(Number(i.unit_price) * i.quantity, lang)}</span>
          </li>
        ))}
      </ul>
      <div className="mt-6 grid gap-2 text-sm">
        <div className="flex justify-between">
          <span>{t("subtotal")}</span>
          <span>{formatAED(Number(o.subtotal), lang)}</span>
        </div>
        <div className="flex justify-between">
          <span>{t("delivery")}</span>
          <span>{formatAED(Number(o.delivery_fee), lang)}</span>
        </div>
        <div className="flex justify-between text-lg font-bold">
          <span>{t("total")}</span>
          <span>{formatAED(Number(o.total), lang)}</span>
        </div>
        <p className="mt-4 text-muted-foreground">
          {o.address}, {o.area}, {lang === "ar" ? (EMIRATE_AR[o.emirate] ?? o.emirate) : o.emirate}
          {o.country ? `, ${o.country}` : ""}
        </p>
      </div>
      <div className="mt-10 flex flex-wrap gap-3">
        {wa && (
          <Button asChild className="rounded-none uppercase tracking-widest">
            <a href={wa} target="_blank" rel="noreferrer">
              <MessageCircle className="h-4 w-4" /> {t("whatsapp_us")}
            </a>
          </Button>
        )}
        <Button asChild variant="outline" className="rounded-none uppercase tracking-widest">
          <Link to="/shop">{t("continue_shopping")}</Link>
        </Button>
      </div>
    </div>
  );
}
