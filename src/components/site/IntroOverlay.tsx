import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

const KEY = "enduro-intro-seen";

export function IntroOverlay() {
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem(KEY)) return;
    sessionStorage.setItem(KEY, "1");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setShow(true);
    const a = setTimeout(() => setLeaving(true), 1600);
    const b = setTimeout(() => setShow(false), 2200);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  if (!show) return null;
  const skip = () => { setLeaving(true); setTimeout(() => setShow(false), 500); };
  return (
    <div className={`fixed inset-0 z-[100] bg-ink transition-opacity duration-500 ${leaving ? "pointer-events-none opacity-0" : "opacity-100"}`} role="dialog" aria-label="ENDURO.AE intro">
      <div className="relative flex h-full flex-col items-center justify-center px-6 text-center text-ink-foreground">
        <p className="intro-logo font-display text-5xl sm:text-7xl md:text-8xl">ENDURO.AE</p>
        <span aria-hidden="true" className="intro-rule mt-6 h-px w-20 bg-sand" />
        <p className="fade-up mt-6 text-xs font-semibold uppercase tracking-[0.3em] text-sand">Born to ride.</p>
      </div>
      <Button variant="ghost" onClick={skip} className="eyebrow absolute right-5 top-5 border border-ink-foreground/50 text-ink-foreground">Skip intro</Button>
    </div>
  );
}
