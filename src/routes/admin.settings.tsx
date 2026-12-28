import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import {
  DEFAULT_PAGES,
  pageContent,
  settingsQuery,
  type PageKey,
  type Settings,
} from "@/lib/store";
import { registerZiinaWebhook } from "@/lib/ziina.functions";

export const Route = createFileRoute("/admin/settings")({ component: SettingsPage });

const ALL_EMIRATES = [
  "Abu Dhabi",
  "Dubai",
  "Sharjah",
  "Ajman",
  "Umm Al Quwain",
  "Ras Al Khaimah",
  "Fujairah",
];
const PAGES: [PageKey, string][] = [
  ["about", "About"],
  ["shipping", "Shipping & Delivery"],
  ["returns", "Returns & Exchange"],
  ["privacy", "Privacy"],
  ["terms", "Terms"],
];

function SettingsPage() {
  const qc = useQueryClient();
  const registerWebhook = useServerFn(registerZiinaWebhook);
  const [registering, setRegistering] = useState(false);
  const { data: s } = useQuery(settingsQuery);
  const [f, setF] = useState<Settings | null>(null);
  const [pages, setPages] = useState<Record<string, { en: string; ar: string }>>({});
  useEffect(() => {
    if (s) {
      setF(s);
      setPages(Object.fromEntries(PAGES.map(([k]) => [k, pageContent(s, k)])));
    }
  }, [s]);
  if (!f) return <p>Loading…</p>;
  const fees = f.delivery_fees as Record<string, number>;
  const save = async () => {
    const { id: _id, ...rest } = f;
    const { error } = await supabase
      .from("store_settings")
      .update({ ...rest, pages, updated_at: new Date().toISOString() })
      .eq("id", 1);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Settings saved");
    qc.invalidateQueries({ queryKey: ["settings"] });
    qc.invalidateQueries({ queryKey: ["payment-availability"] });
  };
  const txt = (
    k: "store_name" | "contact_phone" | "whatsapp_number" | "contact_email" | "instagram_url",
    label: string,
    hint?: string,
  ) => (
    <div className="grid gap-2">
      <Label>{label}</Label>
      <Input value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
  return (
    <div className="max-w-3xl pb-20">
      <h1 className="text-4xl uppercase">Settings</h1>
      <section className="mt-8 grid gap-4 md:grid-cols-2">
        {txt("store_name", "Store name")}
        {txt("instagram_url", "Instagram URL")}
        {txt("contact_phone", "Contact phone")}
        {txt("whatsapp_number", "WhatsApp number", "International format, e.g. 971501234567")}
        {txt("contact_email", "Contact email")}
        <div className="grid gap-2">
          <Label>Price per pair (AED)</Label>
          <Input
            type="number"
            value={Number(f.unit_price)}
            onChange={(e) => setF({ ...f, unit_price: Number(e.target.value) })}
          />
          <p className="text-xs text-muted-foreground">Same price for every pair.</p>
        </div>
      </section>
      <section className="mt-10">
        <h2 className="text-2xl uppercase">Delivery fees by emirate</h2>
        <p className="text-xs text-muted-foreground">
          Untick an emirate to stop delivering there. 0 = free.
        </p>
        <div className="mt-4 grid gap-2">
          {ALL_EMIRATES.map((e) => (
            <div key={e} className="flex items-center gap-4">
              <input
                type="checkbox"
                checked={e in fees}
                onChange={(ev) => {
                  const n = { ...fees };
                  if (ev.target.checked) n[e] = 0;
                  else delete n[e];
                  setF({ ...f, delivery_fees: n });
                }}
              />
              <span className="w-40 text-sm">{e}</span>
              {e in fees && (
                <Input
                  type="number"
                  min={0}
                  className="w-28"
                  value={fees[e]}
                  onChange={(ev) =>
                    setF({ ...f, delivery_fees: { ...fees, [e]: Number(ev.target.value) } })
                  }
                />
              )}
            </div>
          ))}
        </div>
      </section>
      <section className="mt-10 grid gap-3">
        <h2 className="text-2xl uppercase">Payment methods</h2>
        <p className="text-xs text-muted-foreground">
          Switch on the ways customers can choose to pay at checkout. Orders are always placed
          without paying — you mark them Paid yourself in Orders. Press Save settings to apply.
        </p>
        <label className="flex items-start gap-3 border border-border p-4 text-sm">
          <Switch
            aria-label="Online Payment"
            checked={f.online_enabled}
            onCheckedChange={(v) => setF({ ...f, online_enabled: v })}
          />
          <span>
            <span className="font-semibold">Online Payment</span>
            <span className="block text-xs text-muted-foreground">
              The customer is told the payment link will be sent via WhatsApp.
            </span>
          </span>
        </label>
        <label className="flex items-start gap-3 border border-border p-4 text-sm">
          <Switch
            aria-label="Cash on Delivery"
            checked={f.cod_enabled}
            onCheckedChange={(v) => setF({ ...f, cod_enabled: v })}
          />
          <span>
            <span className="font-semibold">Cash / Pay on Delivery</span>
            <span className="block text-xs text-muted-foreground">
              The customer pays when the order arrives.
            </span>
          </span>
        </label>
        {!f.online_enabled && !f.cod_enabled && (
          <p role="alert" className="text-sm text-destructive">
            Both methods are off — customers will not be able to place orders.
          </p>
        )}
        <details className="text-sm">
          <summary className="cursor-pointer text-muted-foreground">
            Ziina card payments (not used at checkout)
          </summary>
          <div className="mt-3">
            <Button
              type="button"
              variant="outline"
              disabled={registering}
              onClick={async () => {
                setRegistering(true);
                try {
                  await registerWebhook();
                  toast.success("Secure Ziina webhook registered");
                } catch (error) {
                  toast.error(error instanceof Error ? error.message : "Could not register webhook");
                } finally {
                  setRegistering(false);
                }
              }}
            >
              {registering ? "Registering…" : "Register secure Ziina webhook"}
            </Button>
            <p className="mt-2 text-xs text-muted-foreground">
              This replaces any existing webhook on the connected Ziina account.
            </p>
          </div>
        </details>
      </section>
      <section className="mt-10 grid gap-3">
        <h2 className="text-2xl uppercase">Announcement bar</h2>
        <Input
          placeholder="English"
          value={f.announcement_en}
          onChange={(e) => setF({ ...f, announcement_en: e.target.value })}
        />
        <Input
          dir="rtl"
          placeholder="العربية"
          value={f.announcement_ar}
          onChange={(e) => setF({ ...f, announcement_ar: e.target.value })}
        />
      </section>
      <section className="mt-10 grid gap-6">
        <h2 className="text-2xl uppercase">Pages & policies</h2>
        {PAGES.map(([k, label]) => (
          <div key={k} className="grid gap-2">
            <Label>{label}</Label>
            <Textarea
              rows={5}
              value={pages[k]?.en ?? DEFAULT_PAGES[k].en}
              onChange={(e) =>
                setPages({ ...pages, [k]: { ar: pages[k]?.ar ?? "", en: e.target.value } })
              }
            />
            <Textarea
              dir="rtl"
              rows={5}
              value={pages[k]?.ar ?? DEFAULT_PAGES[k].ar}
              onChange={(e) =>
                setPages({ ...pages, [k]: { en: pages[k]?.en ?? "", ar: e.target.value } })
              }
            />
          </div>
        ))}
      </section>
      <div className="fixed bottom-0 end-0 start-0 border-t border-border bg-background p-4 text-end md:start-60">
        <Button onClick={save}>Save settings</Button>
      </div>
    </div>
  );
}
