import { useState } from "react";
import { ArrowRight } from "lucide-react";
import sunLensDefault from "@/assets/enduro-hero-sunglasses.webp";
import clearLensDefault from "@/assets/enduro-hero-sunglasses-clear.webp";

type LensMode = "sun" | "clear";

/** Swap in real product shots later via sunImage / clearImage (same framing, transparent background). */
export function DesertHero({
  price,
  sunImage = sunLensDefault,
  clearImage = clearLensDefault,
}: {
  price: number;
  sunImage?: string;
  clearImage?: string;
}) {
  const [mode, setMode] = useState<LensMode>("sun");
  const sunglasses = mode === "sun" ? sunImage : clearImage;
  return (
    <section className="desert-hero relative isolate flex min-h-[100svh] flex-col overflow-hidden">
      <div
        aria-hidden="true"
        className="desert-sun absolute left-1/2 top-[18%] h-[62vw] max-h-[460px] w-[62vw] max-w-[460px] rounded-full"
      />
      <svg
        aria-hidden="true"
        className="dune dune-back absolute bottom-[14%] left-0 h-[34%] w-[120%]"
        viewBox="0 0 1200 300"
        preserveAspectRatio="none"
      >
        <path
          d="M0 180 C200 90 380 150 560 110 C760 60 960 160 1200 100 L1200 300 L0 300Z"
          fill="var(--dune-1)"
        />
      </svg>
      <svg
        aria-hidden="true"
        className="dune dune-mid absolute bottom-[6%] left-[-10%] h-[30%] w-[125%]"
        viewBox="0 0 1200 300"
        preserveAspectRatio="none"
      >
        <path
          d="M0 200 C240 120 420 220 640 150 C840 90 1000 190 1200 140 L1200 300 L0 300Z"
          fill="var(--dune-2)"
        />
      </svg>
      <svg
        aria-hidden="true"
        className="dune dune-front absolute bottom-0 left-0 h-[22%] w-[120%]"
        viewBox="0 0 1200 300"
        preserveAspectRatio="none"
      >
        <path
          d="M0 160 C300 60 520 200 760 130 C940 80 1080 150 1200 120 L1200 300 L0 300Z"
          fill="var(--dune-3)"
        />
      </svg>

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center px-5 pt-16 text-center md:pt-20">
        <p className="eyebrow fade-up text-desert-ink/70">ENDURO.AE · AED {price} / pair</p>
        <h2 className="fade-up mt-4 text-5xl uppercase leading-[0.9] text-desert-ink sm:text-6xl md:text-8xl">
          One lens.
          <br />
          Made to ride.
        </h2>

        <div className="relative my-6 flex w-full flex-1 items-center justify-center md:my-4">
          <div className="glasses-float relative w-[92%] max-w-[680px]">
            <div
              aria-hidden="true"
              className="glasses-shadow absolute -bottom-6 inset-x-[12%] h-6 rounded-full"
            />
            <div className="glasses-in relative">
              <img
                src={sunImage}
                alt={mode === "sun" ? "ENDURO sports sunglasses with dark tinted lenses" : ""}
                aria-hidden={mode !== "sun"}
                width={1100}
                height={384}
                decoding="async"
                className={`relative w-full drop-shadow-2xl transition-opacity duration-500 ease-out ${mode === "sun" ? "opacity-100" : "opacity-0"}`}
              />
              <img
                src={clearImage}
                alt={mode === "clear" ? "ENDURO sports sunglasses with clear lenses" : ""}
                aria-hidden={mode !== "clear"}
                width={1100}
                height={373}
                loading="lazy"
                decoding="async"
                className={`absolute inset-0 h-full w-full object-contain drop-shadow-2xl transition-opacity duration-500 ease-out ${mode === "clear" ? "opacity-100" : "opacity-0"}`}
              />
            </div>
            <div
              aria-hidden="true"
              className="lens-glint pointer-events-none absolute inset-0"
              style={{ maskImage: `url(${sunglasses})`, WebkitMaskImage: `url(${sunglasses})` }}
            />
          </div>
        </div>

        <div
          role="radiogroup"
          aria-label="Lens mode"
          className="fade-up mb-6 inline-flex rounded-full border border-desert-ink/20 bg-background/40 p-1 backdrop-blur"
        >
          {(["sun", "clear"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={mode === m}
              onClick={() => setMode(m)}
              className={`min-w-24 rounded-full px-5 py-2.5 text-xs font-bold uppercase tracking-[0.2em] transition-colors duration-300 ${mode === m ? "bg-desert-ink text-background shadow" : "text-desert-ink/70 hover:text-desert-ink"}`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="fade-up mb-12 flex flex-col items-center gap-5 md:mb-16">
          <p className="max-w-xs text-base text-desert-ink/85 md:text-lg">
            Discover eyewear designed for riders.
          </p>
          <div className="flex items-center gap-5">
            <span className="whitespace-nowrap font-display text-3xl text-desert-ink">
              AED {price}
            </span>
            <a href="#collection" className="btn-shop">
              Shop the collection <ArrowRight className="btn-shop-arrow h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
