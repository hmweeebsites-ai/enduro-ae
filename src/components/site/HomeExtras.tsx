import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { Link } from "@tanstack/react-router";
import horseRiderHero from "@/assets/enduro-horse-rider-hero.jpg.asset.json";
import riderBrandStory from "@/assets/enduro-rider-brand-story.jpg.asset.json";
import { LIFESTYLE } from "@/lib/store";

export function RiderGallery() {
  const imgs = [horseRiderHero.url, riderBrandStory.url, ...LIFESTYLE].filter((u, i, a) => a.indexOf(u) === i);
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    if (open === null) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((o) => (o! + 1) % imgs.length);
      if (e.key === "ArrowLeft") setOpen((o) => (o! - 1 + imgs.length) % imgs.length);
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, imgs.length]);
  return (
    <section className="bg-ink py-20 text-ink-foreground">
      <div className="mx-auto max-w-7xl px-4 md:px-8">
        <p className="eyebrow text-sand">Rider gallery</p>
        <h2 className="mt-3 text-4xl uppercase md:text-6xl">Riders & horses</h2>
        <div className="mt-10 grid gap-3 md:grid-cols-12">
          <button onClick={() => setOpen(0)} className="group overflow-hidden md:col-span-7 md:row-span-2">
            <img src={imgs[0]} alt="ENDURO rider with horse" loading="lazy" className="h-full w-full object-cover object-top transition duration-700 group-hover:scale-[1.03] group-hover:brightness-110" />
          </button>
          <div className="columns-2 gap-3 md:col-span-5 [&>*]:mb-3">
            {imgs.slice(1).map((u, i) => (
              <button key={u} onClick={() => setOpen(i + 1)} className="group block w-full break-inside-avoid overflow-hidden">
                <img src={u} alt="ENDURO rider with horse" loading="lazy" className="w-full transition duration-700 group-hover:scale-[1.04] group-hover:brightness-110" />
              </button>
            ))}
          </div>
        </div>
      </div>
      {open !== null && (
        <div role="dialog" aria-label="Photo viewer" onClick={() => setOpen(null)} className="fixed inset-0 z-[90] flex items-center justify-center bg-ink/95 p-4">
          <img src={imgs[open]} alt="ENDURO rider with horse" className="max-h-[88vh] max-w-full object-contain" onClick={(e) => e.stopPropagation()} />
          <button aria-label="Close" onClick={() => setOpen(null)} className="absolute right-4 top-4 p-2"><X className="h-6 w-6" /></button>
          <button aria-label="Previous" onClick={(e) => { e.stopPropagation(); setOpen((open - 1 + imgs.length) % imgs.length); }} className="absolute left-2 p-3"><ChevronLeft className="h-7 w-7" /></button>
          <button aria-label="Next" onClick={(e) => { e.stopPropagation(); setOpen((open + 1) % imgs.length); }} className="absolute right-2 p-3"><ChevronRight className="h-7 w-7" /></button>
        </div>
      )}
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

type S = { delivery_fees?: unknown; cod_enabled?: boolean | null; ziina_enabled?: boolean | null } | undefined;
export function Faq({ s, price }: { s: S; price: number }) {
  const fees = Object.entries((s?.delivery_fees ?? {}) as Record<string, number>);
  const methods = [s?.cod_enabled && "Cash on delivery", s?.ziina_enabled && "Online payment with Ziina"].filter(Boolean);
  const items: [string, React.ReactNode][] = [
    ["How much is delivery?", fees.length ? fees.map(([e, f]) => `${e}: ${f ? `AED ${f}` : "Free"}`).join(" · ") : "Delivery fees are shown at checkout."],
    ["How long does delivery take?", <>See our <Link to="/shipping" className="underline">Shipping & Delivery</Link> page.</>],
    ["Which payment methods do you accept?", methods.length ? methods.join(" and ") + "." : "Please contact us on WhatsApp to arrange payment."],
    ["Can I return or exchange?", <>See our <Link to="/returns" className="underline">Returns & Exchange</Link> policy.</>],
    ["How much are the sunglasses?", `Every pair is AED ${price}. For product questions, message us via the Contact page.`],
    ["How do I track my order?", <>Use the <Link to="/track" className="underline">Track order</Link> page with your order number and mobile number.</>],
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
