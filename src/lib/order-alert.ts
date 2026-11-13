// Original synthesized notification chime (no third-party audio).
const KEY = "enduro-order-alert";
export type AlertPrefs = { enabled: boolean; volume: number };
export function loadPrefs(): AlertPrefs {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) || "");
    return { enabled: p.enabled !== false, volume: Math.min(1, Math.max(0, Number(p.volume ?? 0.8))) };
  } catch {
    return { enabled: true, volume: 0.8 };
  }
}
export function savePrefs(p: AlertPrefs) {
  localStorage.setItem(KEY, JSON.stringify(p));
}
let ctx: AudioContext | null = null;
export function playChime(volume: number) {
  if (volume <= 0) return;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  const t0 = ctx.currentTime;
  const master = ctx.createGain();
  master.gain.value = volume;
  master.connect(ctx.destination);
  // Quick bubbly "pop" up-sweep followed by two bright bell notes.
  const note = (start: number, f1: number, f2: number, dur: number, type: OscillatorType, peak: number) => {
    const o = ctx!.createOscillator();
    const g = ctx!.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f1, t0 + start);
    o.frequency.exponentialRampToValueAtTime(f2, t0 + start + dur * 0.35);
    g.gain.setValueAtTime(0.0001, t0 + start);
    g.gain.exponentialRampToValueAtTime(peak, t0 + start + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + start + dur);
    o.connect(g).connect(master);
    o.start(t0 + start);
    o.stop(t0 + start + dur + 0.02);
  };
  note(0, 420, 1100, 0.09, "sine", 0.9);
  note(0.1, 1318, 1318, 0.22, "triangle", 0.8);
  note(0.1, 2636, 2636, 0.16, "sine", 0.25);
  note(0.22, 1760, 1760, 0.35, "triangle", 0.9);
  note(0.22, 3520, 3520, 0.22, "sine", 0.25);
}
