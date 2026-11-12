import sunglasses from "@/assets/enduro-hero-sunglasses.webp";

export function DesertHero({ price }: { price: number }) {
  return (
    <section className="desert-hero relative isolate flex min-h-[100svh] flex-col overflow-hidden">
      <div aria-hidden="true" className="desert-sun absolute left-1/2 top-[18%] h-[62vw] max-h-[460px] w-[62vw] max-w-[460px] rounded-full" />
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
        <p className="eyebrow fade-up text-desert-ink/70">ENDURO.AE · AED {price} / pair</p>
        <h2 className="fade-up mt-4 text-5xl uppercase leading-[0.9] text-desert-ink sm:text-6xl md:text-8xl">
          One lens.<br />Made to ride.
        </h2>

        <div className="relative my-6 flex w-full flex-1 items-center justify-center md:my-4">
          <div className="glasses-float relative w-[92%] max-w-[680px]">
            <div aria-hidden="true" className="glasses-shadow absolute -bottom-6 left-1/2 h-6 w-3/4 rounded-full" />
            <img
              src={sunglasses}
              alt="ENDURO white sports sunglasses with photochromic lens"
              width={1100}
              height={830}
              decoding="async"
              className="glasses-in relative w-full drop-shadow-2xl"
            />
            <div aria-hidden="true" className="lens-tint pointer-events-none absolute inset-0" style={{ maskImage: `url(${sunglasses})`, WebkitMaskImage: `url(${sunglasses})` }} />
            <div aria-hidden="true" className="lens-glint pointer-events-none absolute inset-0" style={{ maskImage: `url(${sunglasses})`, WebkitMaskImage: `url(${sunglasses})` }} />
          </div>
        </div>

        <div className="fade-up mb-12 flex flex-col items-center gap-5 md:mb-16">
          <p className="max-w-xs text-base text-desert-ink/85 md:text-lg">Discover eyewear designed for riders.</p>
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
