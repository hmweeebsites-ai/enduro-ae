import { useEffect, useRef, useState } from "react";
import { Sun, Lamp } from "lucide-react";
import sunImage from "@/assets/enduro-hero-sunglasses.webp";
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
  const sunglasses = mode === "sun" ? sunImage : clearImage;
  return (
    <section data-mode={mode} className="desert-hero relative isolate flex min-h-[100svh] flex-col overflow-hidden">
      <div aria-hidden="true" className={`absolute left-1/2 h-[62vw] max-h-[460px] w-[62vw] max-w-[460px] transition-[top,translate,opacity] duration-[2600ms] ease-in-out ${mode === "sun" ? "top-[10%] -translate-x-[30%] opacity-100" : "top-[30%] translate-x-[5%] opacity-90"}`}>
        <div className="desert-sun h-full w-full rounded-full" />
      </div>
      <div aria-hidden="true" className={`sun-sweep pointer-events-none absolute inset-x-0 top-0 h-[70%] ${mode === "sun" ? "opacity-100" : "opacity-30"}`} />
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
          <div className="glasses-float relative w-[82%] max-w-[600px]">
            <div aria-hidden="true" className="glasses-shadow absolute -bottom-6 left-1/2 h-6 w-3/4 rounded-full" />
            <div className="glasses-in relative">
              <img src={sunImage} alt={mode === "sun" ? "ENDURO sports sunglasses with dark smoke lenses" : ""} aria-hidden={mode !== "sun"} width={1100} height={384} decoding="async" className={`relative w-full drop-shadow-2xl transition-opacity duration-[2400ms] ease-in-out ${mode === "sun" ? "opacity-100" : "opacity-0"}`} />
              <img src={clearImage} alt={mode === "clear" ? "ENDURO sports sunglasses with clear lenses" : ""} aria-hidden={mode !== "clear"} width={1100} height={373} decoding="async" className={`absolute inset-0 h-full w-full object-contain drop-shadow-2xl transition-opacity duration-[2400ms] ease-in-out ${mode === "clear" ? "opacity-100" : "opacity-0"}`} />
            </div>
            <div aria-hidden="true" className="lens-glint pointer-events-none absolute inset-0" style={{ maskImage: `url(${sunglasses})`, WebkitMaskImage: `url(${sunglasses})` }} />
          </div>
        </div>

        <div className="fade-up mb-5">
          <p className="text-sm font-bold uppercase tracking-[0.3em] text-desert-ink md:text-base">Clear indoors. Dark in sunlight.</p>
          <p dir="rtl" lang="ar" className="mt-2 text-sm text-desert-ink/75">شفافة داخل الأماكن، وتصبح داكنة تحت أشعة الشمس.</p>
        </div>

        <div role="radiogroup" aria-label="Lens type" className="fade-up mb-10 inline-flex rounded-full border border-desert-ink/20 bg-background/40 p-1 shadow-card backdrop-blur">
          {(["clear", "sun"] as const).map((m) => {
            const Icon = m === "sun" ? Sun : Lamp;
            return (
            <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={`inline-flex min-w-28 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.25em] transition-all duration-300 ${mode === m ? "bg-desert-ink text-desert-sky shadow-lg" : "text-desert-ink/70 hover:text-desert-ink"}`}>
              <Icon aria-hidden="true" className="h-4 w-4" />
              {m}
            </button>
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
