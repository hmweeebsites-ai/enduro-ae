import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import logoAsset from "@/assets/enduro-original-logo-complete.png.asset.json";

const KEY = "enduro-intro-seen";

export function IntroOverlay() {
  const [show, setShow] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    if (sessionStorage.getItem(KEY)) return;
    sessionStorage.setItem(KEY, "1");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setShow(true);
    const a = setTimeout(() => setLeaving(true), 2300);
    const b = setTimeout(() => setShow(false), 2900);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  if (!show) return null;
  const skip = () => { setLeaving(true); setTimeout(() => setShow(false), 500); };
  return (
    <div className={`intro-stage fixed inset-0 z-[100] overflow-hidden bg-ink transition-opacity duration-500 ${leaving ? "pointer-events-none opacity-0" : "opacity-100"}`} role="dialog" aria-label="ENDURO.AE intro">
      <div aria-hidden="true" className="intro-light pointer-events-none absolute inset-0" />
      <div className="relative flex h-full flex-col items-center justify-center gap-6 px-6 text-center text-ink-foreground">
        <img src={logoAsset.url} alt="Original ENDURO.AE horse and rider logo" width={587} height={587} fetchPriority="high" decoding="async" className="intro-logo h-auto w-[min(72vw,46svh)] max-w-[400px] object-contain" />
        <p className="intro-welcome font-display text-3xl uppercase leading-none text-ink-foreground sm:text-5xl" aria-label="Welcome to Enduro">
          {"WELCOME TO ENDURO".split(" ").map((w, i) => (
            <span key={i} className="intro-word" style={{ animationDelay: `${0.35 + i * 0.16}s` }}>{w}</span>
          ))}
        </p>
        <p className="intro-name text-lg font-medium uppercase tracking-[0.3em] text-sand sm:text-xl">ENDURO.AE</p>
      </div>
      <Button variant="ghost" onClick={skip} className="eyebrow absolute right-5 top-5 border border-ink-foreground/50 text-ink-foreground">Skip intro</Button>
    </div>
  );
}
