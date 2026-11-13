import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import clearImage from "@/assets/enduro-hero-sunglasses-clear.webp";

export function DesertHero({ price }: { price: number }) {
  const [mode, setModeState] = useState<"sun" | "clear">("sun");
  const touched = useRef(false);
  const setMode = (m: "sun" | "clear") => {
    touched.current = true;
    setModeState(m);
  };
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => {
      if (!touched.current) setModeState("clear");
    }, 3200);
    return () => clearTimeout(t);
  }, []);
  return (
    <section data-mode={mode} className="desert-hero relative isolate flex min-h-[100svh] flex-col overflow-hidden">
      <svg aria-hidden="true" className="dune dune-back absolute bottom-[14%] left-0 h-[34%] w-[120%]" viewBox="0 0 1200 300" preserveAspectRatio="none">
        <path d="M0 180 C200 90 380 150 560 110 C760 60 960 160 1200 100 L1200 300 L0 300Z" fill="var(--dune-1)" />
      </svg>
      <svg aria-hidden="true" className="dune dune-mid absolute bottom-[6%] left-[-10%] h-[30%] w-[125%]" viewBox="0 0 1200 300" preserveAspectRatio="none">
        <path d="M0 200 C240 120 420 220 640 150 C840 90 1000 190 1200 140 L1200 300 L0 300Z" fill="var(--dune-2)" />
      </svg>
      <svg aria-hidden="true" className="dune dune-front absolute bottom-0 left-0 h-[22%] w-[120%]" viewBox="0 0 1200 300" preserveAspectRatio="none">
        <path d="M0 160 C300 60 520 200 760 130 C940 80 1080 150 1200 120 L1200 300 L0 300Z" fill="var(--dune-3)" />
      </svg>

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center px-5 pt-16 text-center md:pt-20">
        <p className="eyebrow fade-up text-desert-ink/70">ENDURO.AE · Photochromic</p>
        <h2 className="fade-up mt-4 text-4xl uppercase leading-[0.9] text-desert-ink sm:text-5xl md:text-7xl">
          One lens.<br />Made to ride.
        </h2>

        <div aria-live="polite" key={mode} className="time-in mt-6 flex items-center gap-3 text-desert-ink">
          <span className="font-display text-2xl tracking-wide md:text-3xl">{mode === "sun" ? "9:30 AM" : "6:30 PM"}</span>
          <span className="h-px w-6 bg-desert-ink/40" />
          <span className="text-xs font-bold uppercase tracking-[0.3em]">{mode === "sun" ? "Sunlight mode" : "Clear mode"}</span>
        </div>

        <div className="relative my-10 flex w-full flex-1 items-center justify-center md:my-4">
          <div className="relative w-[82%] max-w-[600px]">
            <div aria-hidden="true" className="glasses-shadow absolute -bottom-6 left-1/2 h-6 w-3/4 rounded-full" />
            <div className="glasses-in relative">
              <img src={clearImage} alt={`ENDURO sports sunglasses with ${mode === "sun" ? "dark smoke" : "clear"} lenses`} width={1100} height={373} decoding="async" className="relative w-full drop-shadow-2xl" />
              <svg aria-hidden="true" viewBox="0 0 1100 373" className={`lens-demo pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-[2400ms] ease-in-out motion-reduce:transition-none ${mode === "sun" ? "opacity-100" : "opacity-0"}`}>
                <path d="M85 65 Q120 48 165 68 L207 90 Q179 111 178 161 L174 239 Q175 275 149 302 Q102 286 62 236 L39 151 Q30 95 85 65Z" />
                <path d="M300 95 Q407 84 526 115 L661 157 Q677 175 678 197 L713 223 Q729 234 708 256 L652 329 Q638 344 609 345 L365 344 Q329 338 311 310 L290 275 Q318 238 301 200 L280 158 Q267 116 300 95Z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="fade-up mb-5">
          <p className="text-sm font-bold uppercase tracking-[0.3em] text-desert-ink md:text-base">Clear indoors. Dark in sunlight.</p>
          <p dir="rtl" lang="ar" className="mt-2 text-sm text-desert-ink/75">شفافة داخل الأماكن، وتصبح داكنة تحت أشعة الشمس.</p>
        </div>

        <div role="radiogroup" aria-label="Lens type" className="fade-up mb-10 inline-flex rounded-full border border-desert-ink/20 bg-background/40 p-1 shadow-card backdrop-blur">
          {(["clear", "sun"] as const).map((m) => {
            return (
            <Button variant="ghost" key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={`inline-flex h-auto min-w-28 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.25em] transition-all duration-300 ${mode === m ? "bg-desert-ink text-desert-sky shadow-lg hover:bg-desert-ink hover:text-desert-sky" : "text-desert-ink/70 hover:text-desert-ink"}`}>
              {m}
            </Button>
            );
          })}
        </div>

        <div className="fade-up mb-12 flex flex-col items-center gap-5 md:mb-16">
                    <div className="flex items-center gap-5">
            <span className="font-display text-3xl text-desert-ink">AED {price}</span>
            <a href="#collection" className="bg-desert-ink px-8 py-4 text-sm font-semibold uppercase tracking-widest text-desert-sky transition-transform hover:scale-[1.03]">
              Shop now
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
