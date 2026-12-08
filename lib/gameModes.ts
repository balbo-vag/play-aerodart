/* ------------------------------------------------------------------ */
/*  SPIELMODI - AERODART                                               */
/*  Namen, Regeln und Konfigurationen der neuen Modi:                  */
/*  Around the Clock, Halve-It, High Score, Shanghai                   */
/* ------------------------------------------------------------------ */

export type NewModeId = "atc" | "halve" | "highscore" | "shanghai";

export const NEW_MODE_IDS: NewModeId[] = ["atc", "halve", "highscore", "shanghai"];

export function isNewMode(mode: any): mode is NewModeId {
  return NEW_MODE_IDS.includes(mode);
}

/** Pfad-Segment unter /dashboard/new-game/<segment>/<matchId> */
export const MODE_ROUTE: Record<NewModeId, string> = {
  atc: "atc",
  halve: "halve",
  highscore: "highscore",
  shanghai: "shanghai",
};

export const MODE_TITLE: Record<NewModeId, string> = {
  atc: "Around the Clock",
  halve: "Halve-It",
  highscore: "High Score",
  shanghai: "Shanghai",
};

/* ---------- Konfigurationen ---------- */

export interface AtcConfig {
  order: "asc" | "desc";
  bull: boolean;
  skip: boolean;
}

export interface HalveTarget {
  kind: "number" | "double" | "triple" | "bull";
  n: number;
  label: string;
}

export interface HalveConfig {
  variant: "classic" | "random";
  penalty: "halve" | "minus50";
  targets: HalveTarget[];
}

export interface HighScoreConfig {
  rounds: number;
  scoring: "all" | "triple" | "double";
}

export interface ShanghaiConfig {
  rounds: 7 | 20;
}

export const DEFAULT_ATC: AtcConfig = { order: "asc", bull: false, skip: false };
export const DEFAULT_HIGH: HighScoreConfig = { rounds: 10, scoring: "all" };
export const DEFAULT_SHANGHAI: ShanghaiConfig = { rounds: 20 };

/* ---------- Halve-It Ziele ---------- */

function targetLabel(kind: HalveTarget["kind"], n: number): string {
  if (kind === "bull") return "Bull";
  if (kind === "double") return `Double ${n}`;
  if (kind === "triple") return `Triple ${n}`;
  return String(n);
}

export function makeHalveTargets(variant: "classic" | "random"): HalveTarget[] {
  if (variant === "classic") {
    const t: HalveTarget[] = [20, 19, 18, 17, 16, 15].map((n) => ({ kind: "number" as const, n, label: String(n) }));
    t.push({ kind: "double", n: 14, label: "Double 14" });
    t.push({ kind: "triple", n: 13, label: "Triple 13" });
    t.push({ kind: "bull", n: 25, label: "Bull" });
    return t;
  }
  // Random: 9 verschiedene Ziele aus Zahlen, Doppeln, Tripeln und Bull
  const pool: HalveTarget[] = [];
  for (let n = 1; n <= 20; n++) {
    pool.push({ kind: "number", n, label: targetLabel("number", n) });
    pool.push({ kind: "double", n, label: targetLabel("double", n) });
    pool.push({ kind: "triple", n, label: targetLabel("triple", n) });
  }
  pool.push({ kind: "bull", n: 25, label: "Bull" });
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 9);
}

/* ---------- Regeltexte ---------- */

export const MODE_RULES: Record<NewModeId, string[]> = {
  atc: [
    "Treffe die Zahlen nacheinander. Jeder beginnt bei der ersten Zahl.",
    "Pro Aufnahme wirfst du drei Darts. Single, Double und Triple zählen jeweils als ein gültiger Schritt.",
    "Triffst du dein Ziel, geht es mit dem nächsten Dart sofort auf die nächste Zahl. Ein Fehlwurf bringt dich nicht weiter.",
    "Es werden keine Punkte gezählt. Wer zuerst sein letztes Ziel trifft, gewinnt sofort.",
    "Optional: Bull als letztes Ziel, und Double/Triple lassen Zahlen überspringen (Double = zwei Schritte, Triple = drei).",
  ],
  halve: [
    "In jeder Runde gibt es ein festes Ziel. Nur Treffer darauf zählen (Single, Double und Triple mit ihrem Wert).",
    "Triffst du mit allen drei Darts nicht, wird dein gesamter Punktestand halbiert und abgerundet.",
    "Classic: 20, 19, 18, 17, 16, 15, Double 14, Triple 13, Bull (Außenbull 25, Bullseye 50).",
    "Nach der letzten Runde gewinnt der höchste Punktestand.",
    "Variante „−50“: Statt zu halbieren, werden bei einer Fehlrunde 50 Punkte abgezogen (nicht unter 0).",
  ],
  highscore: [
    "Alle starten bei 0 und werfen eine festgelegte Anzahl von Runden mit je drei Darts.",
    "Single, Double und Triple zählen mit ihrem Wert. Es gibt kein Checkout und kein Bust.",
    "Nach der letzten Runde gewinnt die höchste Gesamtpunktzahl.",
    "Varianten: Nur Triple oder nur Double zählen, alles andere wird gestrichen.",
  ],
  shanghai: [
    "In Runde 1 ist die 1 das Ziel, in Runde 2 die 2 und so weiter. Alle werfen drei Darts auf dieselbe Zahl.",
    "Nur Treffer auf die Zielzahl zählen: Single einfach, Double doppelt, Triple dreifach.",
    "Single, Double und Triple derselben Zahl in einer Aufnahme ergeben ein Shanghai und gewinnen sofort.",
    "Ohne Shanghai gewinnt nach der letzten Runde die höchste Punktzahl. Es gibt eine kurze Variante mit nur 7 Runden.",
  ],
};

/* ---------- Anzeigename für Match-Listen ---------- */

export function getModeLabel(match: any): string {
  const mode = match?.mode || match?.gameType;
  if (isNewMode(mode)) {
    const cfg = match?.modeConfig || {};
    if (mode === "highscore") return `High Score (${cfg.rounds ?? DEFAULT_HIGH.rounds} Runden)`;
    if (mode === "shanghai") return `Shanghai (${cfg.rounds ?? DEFAULT_SHANGHAI.rounds} Runden)`;
    return MODE_TITLE[mode];
  }
  if (mode === "bob" || mode === "bobs27") return "Bob's 27";
  if (mode === "cricket") return "Cricket";
  if (match?.startScore) return `X01 (${match.startScore})`;
  return "Match";
}
