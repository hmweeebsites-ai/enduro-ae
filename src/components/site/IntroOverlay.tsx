import { useEffect, useState } from "react";

const KEY = "enduro-intro-seen";
const PARTICLES = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 37) % 100, top: 30 + ((i * 53) % 50), size: 2 + (i % 3), delay: (i % 7) * 0.18,
}));

export function IntroOverlay() {
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem(KEY)) return;
    sessionStorage.setItem(KEY, "1");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setShow(true);
    const a = setTimeout(() => setLeaving(true), 2300);
    const b = setTimeout(() => setShow(false), 3000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  if (!show) return null;
  const skip = () => { setLeaving(true); setTimeout(() => setShow(false), 500); };
  return (
    <div role="dialog" aria-label="ENDURO.AE intro" className={`fixed inset-0 z-[100] overflow-hidden bg-charcoal transition-opacity duration-700 ${leaving ? "opacity-0" : "opacity-100"}`}>
      <div aria-hidden="true" className="intro-glow absolute left-1/2 top-1/2 h-[80vmin] w-[80vmin] -ml-[40vmin] -mt-[40vmin] rounded-full" />
      {PARTICLES.map((p, i) => (
        <span key={i} aria-hidden="true" className="intro-particle absolute" style={{ left: `${p.left}%`, top: `${p.top}%`, width: p.size, height: p.size, animationDelay: `${p.delay}s` }} />
      ))}
      <div className="relative flex h-full flex-col items-center justify-center text-center">
        <p className="intro-logo font-display text-6xl tracking-wide text-ink-foreground md:text-8xl">
          <span className="relative">ENDURO<span className="text-gold">.AE</span>
            <span aria-hidden="true" className="intro-shine absolute inset-0 text-transparent">ENDURO.AE</span>
          </span>
        </p>
        <p className="fade-up eyebrow mt-6 text-gold" style={{ animationDelay: ".6s" }}>Born to ride.</p>
      </div>
      <button onClick={skip} className="eyebrow absolute right-5 top-5 rounded-full border border-gold/50 px-4 py-2 text-gold">Skip intro</button>
    </div>
  );
}
