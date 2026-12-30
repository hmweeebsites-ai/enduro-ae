import { deliveryOptions, type DeliveryCity, type DeliveryCountry } from "@/lib/delivery";
import { Link } from "@tanstack/react-router";

export function RiderGallery({ imgs }: { imgs: string[] }) {
  return (
    <section className="bg-ink py-20 text-ink-foreground">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <p className="eyebrow text-sand">Rider gallery</p>
        <h2 className="mt-3 text-4xl uppercase md:text-6xl">Riders & horses</h2>
        <div className="mt-10 grid auto-rows-[160px] grid-cols-2 gap-2 md:auto-rows-[220px] md:grid-cols-4">
          {imgs.map((u, i) => (
            <div key={u} className={`overflow-hidden ${i === 0 ? "col-span-2 row-span-2" : ""} ${i === 3 ? "md:row-span-2" : ""}`}>
              <img src={u} alt="ENDURO rider with horse" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 hover:scale-105" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  ["Choose your sunglasses", "Browse the collection and pick your colourway."],
  ["Add to cart and complete your details", "Enter your name, mobile number and UAE delivery address."],
  ["Confirm and track", "Place your order and follow its progress with your order number."],
];
export function HowToOrder() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 md:px-8">
      <h2 className="text-4xl uppercase md:text-6xl">How to order</h2>
      <ol className="mt-10 grid gap-px bg-border md:grid-cols-3">
        {STEPS.map(([t, d], i) => (
          <li key={t} className="bg-background p-8">
            <span className="font-display text-5xl text-sand">0{i + 1}</span>
            <h3 className="mt-4 text-xl uppercase">{t}</h3>
            <p className="mt-2 text-muted-foreground">{d}</p>
          </li>
        ))}
      </ol>
      <Link to="/track" className="eyebrow mt-8 inline-block underline underline-offset-4">Track an order</Link>
    </section>
  );
}

type S = { cod_enabled?: boolean | null; online_enabled?: boolean | null } | undefined;
export function Faq({ s, price, delivery }: { s: S; price: number; delivery?: DeliveryCountry[] | undefined }) {
  const zones = deliveryOptions(delivery ?? []);
  const cities = zones.length === 1 ? (zones[0]?.delivery_cities ?? []) : [];
  const feeText = (c: DeliveryCity) => {
    const f = c.delivery_areas.map((a) => Number(a.fee));
    const lo = Math.min(...f);
    const hi = Math.max(...f);
    return lo === hi ? (lo ? `AED ${lo}` : "Free") : `AED ${lo}–${hi}`;
  };
  const methods = [s?.cod_enabled && "Cash on delivery", s?.online_enabled && "Online payment (we send the payment link via WhatsApp)"].filter(Boolean);
  const items: [string, React.ReactNode][] = [
    ["How much is delivery?", cities.length > 0 && cities.length <= 10 ? cities.map((c) => `${c.name_en}: ${feeText(c)}`).join(" · ") : "The delivery fee depends on your area and is shown at checkout."],
    ["How long does delivery take?", <>See our <Link to="/shipping" className="underline">Shipping & Delivery</Link> page.</>],
    ["Which payment methods do you accept?", methods.length ? methods.join(" and ") + "." : "Please contact us on WhatsApp to arrange payment."],
    ["Can I return or exchange?", <>See our <Link to="/returns" className="underline">Returns & Exchange</Link> policy.</>],
    ["How much are the sunglasses?", `Every pair is AED ${price}. For product questions, message us via the Contact page.`],
    ["How do I track my order?", <>Use the <Link to="/track" className="underline">Track order</Link> page on the phone or computer you ordered from, or open the private link from your order confirmation.</>],
  ];
  return (
    <section className="border-t border-border bg-secondary py-20">
      <div className="mx-auto max-w-3xl px-4 md:px-8">
        <h2 className="text-4xl uppercase md:text-6xl">FAQ</h2>
        <div className="mt-8 divide-y divide-border border-y border-border">
          {items.map(([q, a]) => (
            <details key={q} className="group py-5">
              <summary className="flex cursor-pointer list-none justify-between font-semibold uppercase tracking-wide">
                {q}<span className="transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-muted-foreground">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
