import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import clearImage from "@/assets/enduro-hero-clear-cutout.png";
import sunImage from "@/assets/enduro-hero-clear-darkened.png";
import eveningSky from "@/assets/enduro-clear-evening-sky.jpg";

export function DesertHero({ price }: { price: number }) {
  const [mode, setModeState] = useState<"sun" | "clear">("sun");
  const touched = useRef(false);
  const setMode = (m: "sun" | "clear") => {
    touched.current = true;
    setModeState(m);
  };
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      if (!touched.current) setModeState((m) => (m === "sun" ? "clear" : "sun"));
    }, 4500);
    return () => clearInterval(t);
  }, []);
  return (
    <section data-mode={mode} className="desert-hero relative isolate flex flex-col overflow-hidden">
      <div aria-hidden="true" className={`hero-evening pointer-events-none absolute inset-0 z-[2] transition-opacity duration-[2400ms] ease-in-out motion-reduce:transition-none ${mode === "clear" ? "opacity-100" : "opacity-0"}`}>
        <img src={eveningSky} alt="" width={1536} height={1024} decoding="async" className="h-full w-full object-fill" />
        <div className="hero-evening-soften absolute inset-0" />
      </div>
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

        <div className="relative mb-8 mt-12 flex w-full items-center justify-center md:mb-10 md:mt-16">
          <div className="relative w-[92%] max-w-[600px]">
            <div className="relative grid aspect-[2.9/1] w-full">
              <img src={clearImage} alt="ENDURO sports sunglasses with fully transparent lenses" aria-hidden={mode !== "clear"} width={1377} height={427} decoding="async" className={`col-start-1 row-start-1 h-full w-full object-contain transition-opacity duration-[2400ms] ease-in-out motion-reduce:transition-none ${mode === "clear" ? "opacity-100" : "opacity-0"}`} />
              <img src={sunImage} alt="ENDURO sports sunglasses with dark smoke lenses" aria-hidden={mode !== "sun"} width={1377} height={427} decoding="async" className={`col-start-1 row-start-1 h-full w-full object-contain transition-opacity duration-[2400ms] ease-in-out motion-reduce:transition-none ${mode === "sun" ? "opacity-100" : "opacity-0"}`} />
            </div>
          </div>
        </div>

        <div role="radiogroup" aria-label="Lens type" className="fade-up mb-8 inline-flex rounded-full border border-desert-ink/20 bg-background/40 p-1 shadow-card backdrop-blur">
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
