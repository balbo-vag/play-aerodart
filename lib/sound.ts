/* ------------------------------------------------------------------ */
/*  SOUND - AERODART                                                   */
/*  Alle Töne werden per Web Audio erzeugt - keine Dateien nötig.      */
/*  Lautstärke und An/Aus kommen aus den Einstellungen (Cache).        */
/* ------------------------------------------------------------------ */

import { readCachedPrefs } from "@/lib/userPrefs";

export type SoundName =
  | "click"
  | "dart"
  | "double"
  | "triple"
  | "miss"
  | "mark"
  | "close"
  | "bust"
  | "score60"
  | "score100"
  | "score140"
  | "oneEighty"
  | "legWin"
  | "matchWin"
  | "invite";

interface Tone {
  f: number; // Frequenz in Hz
  at: number; // Startzeit (Sekunden ab jetzt)
  d: number; // Dauer
  type?: OscillatorType;
  g?: number; // relative Lautstärke 0..1
  to?: number; // Ziel-Frequenz (Slide)
}

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  try {
    if (!ctx) {
      const Ctor = window.AudioContext || (window as any).webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function play(tones: Tone[], volume: number) {
  const c = getCtx();
  if (!c) return;
  const master = c.createGain();
  master.gain.value = Math.min(1, Math.max(0, volume)) * 0.5;
  master.connect(c.destination);

  const now = c.currentTime;
  tones.forEach((t) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = t.type || "sine";
    const start = now + t.at;
    osc.frequency.setValueAtTime(t.f, start);
    if (t.to) osc.frequency.exponentialRampToValueAtTime(t.to, start + t.d);

    const peak = t.g ?? 0.6;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + t.d);

    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + t.d + 0.05);
  });
}

// Notenfrequenzen
const N = {
  C4: 261.63, E4: 329.63, G4: 392.0,
  C5: 523.25, E5: 659.25, G5: 783.99, A5: 880.0, C6: 1046.5, E6: 1318.5, G6: 1568.0,
};

const SOUNDS: Record<SoundName, Tone[]> = {
  click: [{ f: 900, at: 0, d: 0.04, type: "triangle", g: 0.3 }],
  dart: [
    { f: 190, to: 70, at: 0, d: 0.12, type: "triangle", g: 0.7 },
    { f: 1400, at: 0, d: 0.025, type: "square", g: 0.12 },
  ],
  double: [
    { f: 190, to: 70, at: 0, d: 0.12, type: "triangle", g: 0.6 },
    { f: N.A5, at: 0.05, d: 0.12, type: "sine", g: 0.35 },
  ],
  triple: [
    { f: 190, to: 70, at: 0, d: 0.12, type: "triangle", g: 0.6 },
    { f: N.E5, at: 0.05, d: 0.09, type: "sine", g: 0.35 },
    { f: N.A5, at: 0.12, d: 0.14, type: "sine", g: 0.4 },
  ],
  miss: [{ f: 220, to: 110, at: 0, d: 0.22, type: "sine", g: 0.45 }],
  mark: [{ f: 620, at: 0, d: 0.09, type: "triangle", g: 0.45 }],
  close: [
    { f: 620, at: 0, d: 0.09, type: "triangle", g: 0.45 },
    { f: 930, at: 0.09, d: 0.16, type: "triangle", g: 0.5 },
  ],
  bust: [
    { f: 170, to: 60, at: 0, d: 0.3, type: "sawtooth", g: 0.45 },
    { f: 150, to: 50, at: 0.28, d: 0.4, type: "sawtooth", g: 0.45 },
  ],
  score60: [
    { f: N.C5, at: 0, d: 0.1, g: 0.4 },
    { f: N.E5, at: 0.09, d: 0.16, g: 0.45 },
  ],
  score100: [
    { f: N.C5, at: 0, d: 0.1, g: 0.4 },
    { f: N.E5, at: 0.09, d: 0.1, g: 0.45 },
    { f: N.G5, at: 0.18, d: 0.22, g: 0.5 },
  ],
  score140: [
    { f: N.C5, at: 0, d: 0.09, g: 0.4 },
    { f: N.E5, at: 0.08, d: 0.09, g: 0.45 },
    { f: N.G5, at: 0.16, d: 0.09, g: 0.5 },
    { f: N.C6, at: 0.24, d: 0.3, g: 0.55 },
  ],
  oneEighty: [
    { f: N.C5, at: 0, d: 0.12, type: "triangle", g: 0.55 },
    { f: N.E5, at: 0.1, d: 0.12, type: "triangle", g: 0.55 },
    { f: N.G5, at: 0.2, d: 0.12, type: "triangle", g: 0.55 },
    { f: N.C6, at: 0.3, d: 0.18, type: "triangle", g: 0.6 },
    { f: N.E6, at: 0.45, d: 0.18, type: "triangle", g: 0.6 },
    { f: N.C6, at: 0.62, d: 0.9, type: "triangle", g: 0.5 },
    { f: N.E6, at: 0.62, d: 0.9, type: "triangle", g: 0.4 },
    { f: N.G6, at: 0.62, d: 0.9, type: "triangle", g: 0.4 },
  ],
  legWin: [
    { f: N.C5, at: 0, d: 0.14, g: 0.5 },
    { f: N.E5, at: 0.13, d: 0.14, g: 0.5 },
    { f: N.G5, at: 0.26, d: 0.14, g: 0.5 },
    { f: N.C6, at: 0.39, d: 0.45, g: 0.55 },
  ],
  matchWin: [
    { f: N.C5, at: 0, d: 0.16, type: "triangle", g: 0.55 },
    { f: N.E5, at: 0.15, d: 0.16, type: "triangle", g: 0.55 },
    { f: N.G5, at: 0.3, d: 0.16, type: "triangle", g: 0.55 },
    { f: N.C6, at: 0.45, d: 0.2, type: "triangle", g: 0.6 },
    { f: N.G5, at: 0.68, d: 0.14, type: "triangle", g: 0.5 },
    { f: N.C6, at: 0.82, d: 0.14, type: "triangle", g: 0.55 },
    { f: N.E6, at: 0.96, d: 0.9, type: "triangle", g: 0.6 },
    { f: N.C6, at: 0.96, d: 0.9, type: "triangle", g: 0.4 },
    { f: N.G5, at: 0.96, d: 0.9, type: "triangle", g: 0.4 },
  ],
  invite: [
    { f: 880, at: 0, d: 0.14, g: 0.5 },
    { f: 1175, at: 0.16, d: 0.28, g: 0.55 },
  ],
};

/**
 * Spielt einen Sound ab. Beachtet automatisch die Einstellungen
 * (Soundeffekte an/aus, Lautstärke). `force` ignoriert "aus" und `volume`
 * überschreibt die Lautstärke (beides für den Test in den Einstellungen).
 */
export function playSound(name: SoundName, opts?: { force?: boolean; volume?: number }) {
  const prefs = readCachedPrefs();
  if (!prefs.soundEnabled && !opts?.force) return;
  const tones = SOUNDS[name];
  if (!tones) return;
  play(tones, (opts?.volume ?? prefs.volume) / 100);
}
