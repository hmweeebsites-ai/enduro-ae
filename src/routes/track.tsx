import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";
import { parseTrackingLink, readMyOrders, type OrderLink } from "@/lib/my-orders";
import { settingsQuery, waLink } from "@/lib/store";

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

function Track() {
  const { t } = useI18n();
  const nav = useNavigate();
  const { data: s } = useQuery(settingsQuery);
  const [link, setLink] = useState("");
  const [bad, setBad] = useState(false);
  // Read after mount: saved orders exist only in this browser.
  const [mine, setMine] = useState<OrderLink[]>([]);
  useEffect(() => setMine(readMyOrders()), []);

  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const found = parseTrackingLink(link);
    setBad(!found);
    if (found) void nav({ to: "/order/$number", params: { number: found.number }, search: { t: found.token } });
  };
  const wa = s?.whatsapp_number
    ? waLink(s.whatsapp_number, "Hello, I would like an update on my ENDURO.AE order.")
    : "";

  return (
    <div className="mx-auto max-w-xl px-4 py-20 md:px-8">
      <h1 className="text-5xl uppercase">{t("track_title")}</h1>
      <p className="mt-3 text-muted-foreground">{t("track_help")}</p>

      {mine.length > 0 && (
        <section className="mt-10">
          <h2 className="eyebrow">Orders placed on this device</h2>
          <ul className="mt-3 divide-y divide-border border-y border-border">
            {mine.map((o) => (
              <li key={o.number}>
                <Link
                  to="/order/$number"
                  params={{ number: o.number }}
                  search={{ t: o.token }}
                  className="flex items-center justify-between py-4 font-semibold"
                >
                  <span dir="ltr">{o.number}</span>
                  <span className="text-sm underline underline-offset-4">View status</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <form onSubmit={go} className="mt-10 grid gap-5">
        <div className="grid gap-2">
          <Label htmlFor="link">Tracking link</Label>
          <Input
            id="link"
            dir="ltr"
            inputMode="url"
            placeholder="https://…/order/END-1001?t=…"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            aria-invalid={bad}
            aria-describedby="link-help"
            className="rounded-none"
          />
          <p id="link-help" className="text-sm text-muted-foreground">
            Paste the link you copied from your order confirmation page.
          </p>
        </div>
        <Button disabled={!link.trim()} className="rounded-none uppercase tracking-widest">
          {t("track_btn")}
        </Button>
      </form>
      {bad && (
        <p role="alert" className="mt-6 text-destructive">
          That is not a tracking link. It should look like the example in the box above.
        </p>
      )}

      <p className="mt-10 text-sm text-muted-foreground">
        Lost your link?{" "}
        {wa ? (
          <a href={wa} target="_blank" rel="noreferrer" className="underline">
            {t("whatsapp_us")}
          </a>
        ) : (
          <Link to="/contact" className="underline">
            Contact us
          </Link>
        )}{" "}
        with your order number and we will send you an update.
      </p>
    </div>
  );
}
