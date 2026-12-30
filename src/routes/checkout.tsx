import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCart } from "@/lib/cart";
import { useI18n } from "@/lib/i18n";
import { deliveryOptions, placeLabel } from "@/lib/delivery";
import { getPaymentAvailability, placeOrder, startZiinaPayment } from "@/lib/store-api";
import { checkoutPaymentView, type CheckoutPaymentMethod } from "@/lib/checkout-payment";
import { calcTotals, deliveryFeeFor, FIXED_PRICE_AED, formatAED, productPrice } from "@/lib/pricing";
import { countryByIso, isValidNational, toInternational } from "@/lib/phone";
import { PhoneField } from "@/components/site/PhoneField";
import { deliveryQuery, productsQuery, settingsQuery } from "@/lib/store";
import { rememberOrder } from "@/lib/my-orders";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — ENDURO.AE" },
      { name: "description", content: "Complete your ENDURO.AE order with UAE delivery." },
      { property: "og:title", content: "Checkout — ENDURO.AE" },
      { property: "og:description", content: "Complete your ENDURO.AE order." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Checkout,
});

type F = {
  customer_name: string;
  phone: string;
  email: string;
  address: string;
  delivery_notes: string;
};

function Checkout() {
  const { items, clear } = useCart();
  const { t, pick, lang } = useI18n();
  const { data: s } = useQuery(settingsQuery);
  const qc = useQueryClient();
  const nav = useNavigate();
  const place = useServerFn(placeOrder);
  const pay = useServerFn(startZiinaPayment);
  const [f, setF] = useState<F>({
    customer_name: "",
    phone: "",
    email: "",
    address: "",
    delivery_notes: "",
  });
  const [phoneCountry, setPhoneCountry] = useState(countryByIso("AE"));
  const [loc, setLoc] = useState({ country: "", city: "", area: "" });
  const [errs, setErrs] = useState<Partial<Record<keyof F | "country" | "city" | "area", string>>>({});
  const [method, setMethod] = useState<CheckoutPaymentMethod | "">("");
  const [busy, setBusy] = useState(false);
  const checkoutKey = useRef<string | null>(null);

  // Re-read delivery places on opening checkout so admin changes apply straight away.
  const {
    data: tree,
    isPending: zonesLoading,
    isError: zonesFailed,
    refetch: retryZones,
  } = useQuery({ ...deliveryQuery, staleTime: 0, refetchOnMount: "always" });
  const countries = deliveryOptions(tree ?? []);
  // A single choice is selected for the shopper; the first country is the default.
  const country = countries.find((c) => c.id === loc.country) ?? countries[0];
  const cities = country?.delivery_cities ?? [];
  const city = cities.find((c) => c.id === loc.city) ?? (cities.length === 1 ? cities[0] : undefined);
  const areas = city?.delivery_areas ?? [];
  const area = areas.find((a) => a.id === loc.area) ?? (areas.length === 1 ? areas[0] : undefined);
  // Always re-read the saved settings when checkout opens, so a change made in
  // Admin Settings applies straight away instead of an earlier answer.
  const {
    data: payAvail,
    isError: payFailed,
    refetch: retryPay,
  } = useQuery({
    queryKey: ["payment-availability"],
    queryFn: () => getPaymentAvailability(),
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
    retry: 3,
  });
  const { state: payState, methods } = checkoutPaymentView(payAvail, payFailed);
  const methodKey = methods.join(",");
  useEffect(() => {
    // Pick the first enabled method, and drop a choice the admin has switched off.
    if (payState !== "ready") return;
    if (!method || !methods.includes(method)) setMethod(methods[0] ?? "");
  }, [payState, methodKey, method]);
  const price = Number(s?.unit_price ?? FIXED_PRICE_AED);
  const { data: live = [] } = useQuery(productsQuery);
  const priceOf = (i: { productId: string; unitPrice?: number | undefined }) => {
    const lp = live.find((x) => x.id === i.productId);
    return lp ? productPrice(lp, price) : (i.unitPrice ?? price);
  };
  const fee = deliveryFeeFor(items.map((i) => live.find((x) => x.id === i.productId)?.slug), area ? Number(area.fee) : 0);
  const tot = calcTotals(
    items.map((i) => i.quantity * priceOf(i)),
    1,
    fee,
  );

  if (!items.length)
    return (
      <div className="py-32 text-center">
        <p>{t("cart_empty")}</p>
        <Link to="/shop" className="underline">
          {t("continue_shopping")}
        </Link>
      </div>
    );

  const set = (k: keyof F) => (e: { target: { value: string } }) =>
    setF({ ...f, [k]: e.target.value });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: typeof errs = {};
    if (f.customer_name.trim().length < 2) er.customer_name = t("required");
    if (!isValidNational(phoneCountry, f.phone)) er.phone = t("invalid_phone");
    if (f.email && !/^\S+@\S+\.\S+$/.test(f.email)) er.email = "Invalid email";
    if (!country) er.country = t("required");
    if (!city) er.city = t("required");
    if (!area) er.area = t("required");
    if (f.address.trim().length < 5) er.address = t("required");
    setErrs(er);
    if (Object.keys(er).length || !method || !city || !area) return;
    setBusy(true);
    try {
      const submissionKey = (checkoutKey.current ??= crypto.randomUUID());
      const r = await place({
        data: {
          ...f,
          areaId: area.id,
          emirate: city.name_en,
          area: area.name_en,
          phone: toInternational(phoneCountry, f.phone),
          payment_method: method,
          checkoutKey: submissionKey,
          lang,
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId,
            quantity: i.quantity,
          })),
        },
      });
      rememberOrder({ number: r.orderNumber, token: r.token });
      clear();
      void qc.invalidateQueries({ queryKey: ["products"] });
      void qc.invalidateQueries({ queryKey: ["product"] });
      if (method === "ziina") {
        // The order is already saved. If Ziina cannot open, the order page offers a safe retry.
        try {
          const payment = await pay({
            data: { orderNumber: r.orderNumber, token: r.token, origin: window.location.origin },
          });
          window.location.href = payment.url;
          return;
        } catch (err) {
          toast.error(err instanceof Error ? err.message : "Could not open payment");
        }
      }
      nav({ to: "/order/$number", params: { number: r.orderNumber }, search: { t: r.token } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Error");
      setBusy(false);
    }
  };

  const field = (k: keyof F, label: string, props: Record<string, unknown> = {}) => (
    <div className="grid gap-2">
      <Label htmlFor={k}>{label}</Label>
      <Input
        id={k}
        value={f[k]}
        onChange={set(k)}
        aria-invalid={!!errs[k]}
        className="rounded-none"
        {...props}
      />
      {errs[k] && <p className="text-xs text-destructive">{errs[k]}</p>}
    </div>
  );

  const placeSelect = (
    k: "country" | "city" | "area",
    label: string,
    value: string | undefined,
    options: { id: string; name_en: string; name_ar: string }[],
    onPick: (id: string) => void,
  ) => (
    <div className="grid gap-2">
      <Label htmlFor={k}>{label}</Label>
      <select
        id={k}
        value={value ?? ""}
        onChange={(e) => onPick(e.target.value)}
        disabled={options.length === 0}
        aria-invalid={!!errs[k]}
        className="h-11 w-full min-w-0 border border-input bg-background px-3 text-sm disabled:opacity-50"
      >
        {!value && <option value="">—</option>}
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {placeLabel(o)}
          </option>
        ))}
      </select>
      {errs[k] && <p className="text-xs text-destructive">{errs[k]}</p>}
    </div>
  );

  return (
    <form
      onSubmit={submit}
      noValidate
      className="mx-auto grid max-w-6xl gap-12 px-4 py-16 md:grid-cols-[1fr_380px] md:px-8"
    >
      <div className="grid gap-6">
        <h1 className="text-5xl uppercase">{t("checkout")}</h1>
        <h2 className="eyebrow">{t("delivery_details")}</h2>
        {field("customer_name", t("full_name"), { autoComplete: "name", maxLength: 100 })}
        <div className="grid gap-2">
          <Label htmlFor="phone">{t("mobile")}</Label>
          <PhoneField
            id="phone"
            country={phoneCountry}
            onCountry={setPhoneCountry}
            value={f.phone}
            onChange={(v) => setF({ ...f, phone: v })}
            invalid={!!errs.phone}
            lang={lang}
          />
          {errs.phone && <p className="text-xs text-destructive">{errs.phone}</p>}
        </div>
        {field("email", t("email_opt"), { type: "email", autoComplete: "email", dir: "ltr" })}
        {zonesLoading && (
          <p role="status" className="text-sm text-muted-foreground">{t("delivery_loading")}</p>
        )}
        {zonesFailed && (
          <p role="alert" className="text-sm text-destructive">
            {t("delivery_load_failed")}{" "}
            <button type="button" className="underline" onClick={() => void retryZones()}>
              {t("try_again")}
            </button>
          </p>
        )}
        {!zonesLoading && !zonesFailed && countries.length === 0 && (
          <p role="alert" className="text-sm text-destructive">{t("no_delivery")}</p>
        )}
        {countries.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2">
            {placeSelect("country", t("country"), country?.id, countries, (id) =>
              setLoc({ country: id, city: "", area: "" }),
            )}
            {placeSelect("city", t("city"), city?.id, cities, (id) =>
              setLoc({ country: country?.id ?? "", city: id, area: "" }),
            )}
            <div className="sm:col-span-2">
              {placeSelect("area", t("area"), area?.id, areas, (id) =>
                setLoc({ country: country?.id ?? "", city: city?.id ?? "", area: id }),
              )}
              {area && (
                <p role="status" className="mt-2 text-sm text-muted-foreground">
                  {t("delivery")}: {fee === 0 ? t("free") : formatAED(fee, lang)}
                </p>
              )}
            </div>
          </div>
        )}
        <div className="grid gap-2">
          <Label htmlFor="address">{t("address")}</Label>
          <Textarea
            id="address"
            value={f.address}
            onChange={set("address")}
            maxLength={500}
            className="rounded-none"
          />
          {errs.address && <p className="text-xs text-destructive">{errs.address}</p>}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="notes">{t("notes_opt")}</Label>
          <Textarea
            id="notes"
            value={f.delivery_notes}
            onChange={set("delivery_notes")}
            maxLength={500}
            className="rounded-none"
          />
        </div>
        <h2 className="eyebrow mt-4">{t("payment")}</h2>
        {payState === "loading" && (
          <p role="status" className="text-sm text-muted-foreground">{t("payment_loading")}</p>
        )}
        {payState === "error" && (
          <p role="alert" className="text-sm text-destructive">
            {t("payment_load_failed")}{" "}
            <button type="button" className="underline" onClick={() => void retryPay()}>
              {t("try_again")}
            </button>
          </p>
        )}
        {payState === "none" && <p className="text-sm text-destructive">{t("no_payment")}</p>}
        <div className="grid gap-3">
          {methods.map((m) => (
            <label
              key={m}
              className={`flex cursor-pointer items-center gap-3 border p-4 ${method === m ? "border-primary" : "border-border"}`}
            >
              <input type="radio" name="pm" checked={method === m} onChange={() => setMethod(m)} />
              <span className="font-semibold">{m === "cod" ? t("cod") : t("online_payment")}</span>
            </label>
          ))}
          {method === "ziina" && (
            <p role="status" className="text-sm leading-relaxed text-muted-foreground">
              {t("ziina_notice")}
            </p>
          )}
          {method === "online" && (
            <div role="status" className="text-sm leading-relaxed text-muted-foreground">
              <p dir="ltr">{pick(t("online_payment_notice"), "")}</p>
              <p lang="ar" dir="rtl" className="mt-2">{t("online_payment_notice_ar")}</p>
            </div>
          )}
        </div>
      </div>
      <aside className="h-fit bg-secondary p-8 md:sticky md:top-24">
        <h2 className="eyebrow">{t("order_summary")}</h2>
        <ul className="mt-6 grid gap-4">
          {items.map((i) => (
            <li key={i.productId + (i.variantId ?? "")} className="flex gap-3 text-sm">
              <img src={i.image} alt="" className="h-14 w-16 object-cover" />
              <div className="flex-1">
                <p className="font-semibold">{pick(i.name_en, i.name_ar)}</p>
                {i.variant_en && (
                  <p className="text-muted-foreground">{pick(i.variant_en, i.variant_ar)}</p>
                )}
                <p className="text-muted-foreground">
                  {i.quantity} × {formatAED(i.unitPrice ?? price, lang)}
                </p>
              </div>
              <span>{formatAED(priceOf(i) * i.quantity, lang)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6 grid gap-2 border-t border-border pt-6 text-sm">
          <div className="flex justify-between">
            <span>{t("subtotal")}</span>
            <span>{formatAED(tot.subtotal, lang)}</span>
          </div>
          <div className="flex justify-between">
            <span>{t("delivery")}</span>
            <span>{area ? (fee === 0 ? t("free") : formatAED(fee, lang)) : "—"}</span>
          </div>
          <div className="mt-2 flex justify-between text-lg font-bold">
            <span>{t("total")}</span>
            <span>{formatAED(tot.total, lang)}</span>
          </div>
        </div>
        <Button
          type="submit"
          size="lg"
          disabled={busy || !method}
          className="mt-8 w-full rounded-none uppercase tracking-widest"
        >
          {busy ? t("placing") : t("place_order")}
        </Button>
      </aside>
    </form>
  );
}
