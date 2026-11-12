import { useEffect, useState } from "react";
import horseRiderHero from "@/assets/enduro-horse-rider-hero.jpg.asset.json";

const KEY = "enduro-intro-seen";

export function IntroOverlay() {
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem(KEY)) return;
    sessionStorage.setItem(KEY, "1");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setShow(true);
    const a = setTimeout(() => setLeaving(true), 2400);
    const b = setTimeout(() => setShow(false), 3100);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  if (!show) return null;
  const skip = () => { setLeaving(true); setTimeout(() => setShow(false), 500); };
  return (
    <div className={`fixed inset-0 z-[100] bg-ink transition-opacity duration-700 ${leaving ? "opacity-0" : "opacity-100"}`} role="dialog" aria-label="ENDURO.AE intro">
      <img src={horseRiderHero.url} alt="" className="hero-fade-in absolute inset-0 h-full w-full object-cover object-[50%_40%]" />
      <div className="absolute inset-0 bg-hero-fade" />
      <div className="relative flex h-full flex-col items-center justify-end pb-24 text-center text-ink-foreground">
        <p className="eyebrow fade-up">ENDURO.AE</p>
        <p className="fade-up mt-3 font-display text-6xl uppercase md:text-8xl">Born to ride.</p>
      </div>
      <button onClick={skip} className="eyebrow absolute right-5 top-5 border border-ink-foreground/50 px-4 py-2 text-ink-foreground">Skip intro</button>
    </div>
  );
}
