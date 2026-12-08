/* ------------------------------------------------------------------ */
/*  SPIELMODI - AERODART                                               */
/*  Namen, Regeln und Konfigurationen der neuen Modi:                  */
/*  Around the Clock, Halve-It, High Score, Shanghai                   */
/* ------------------------------------------------------------------ */

export type NewModeId =
  | "atc"
  | "halve"
  | "highscore"
  | "shanghai"
  | "killer"
  | "countup"
  | "tictactoe"
  | "pressure"
  | "bullgroup";

export const NEW_MODE_IDS: NewModeId[] = [
  "atc",
  "halve",
  "highscore",
  "shanghai",
  "killer",
  "countup",
  "tictactoe",
  "pressure",
  "bullgroup",
];

export function isNewMode(mode: any): mode is NewModeId {
  return NEW_MODE_IDS.includes(mode);
}

/** Pfad-Segment unter /dashboard/new-game/<segment>/<matchId> */
export const MODE_ROUTE: Record<NewModeId, string> = {
  atc: "atc",
  halve: "halve",
  highscore: "highscore",
  shanghai: "shanghai",
  killer: "killer",
  countup: "countup",
  tictactoe: "tictactoe",
  pressure: "pressure",
  bullgroup: "bullgroup",
};

export const MODE_TITLE: Record<NewModeId, string> = {
  atc: "Around the Clock",
  halve: "Halve-It",
  highscore: "High Score",
  shanghai: "Shanghai",
  killer: "Killer",
  countup: "Count Up",
  tictactoe: "Tic-Tac-Toe",
  pressure: "Pressure Round",
  bullgroup: "Bull Grouping",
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

export interface KillerConfig {
  lives: 3 | 5;
}

export interface CountUpConfig {
  end: "rounds" | "target";
  rounds: number;
  target: number;
}

export interface TicTacToeConfig {
  claim: "any" | "double";
}

export interface PressureConfig {
  rounds: 5 | 7 | 10;
}

export interface BullGroupConfig {
  rounds: 5 | 10 | 15;
}

/** Spieleranzahl pro Modus (min/max). Nicht genannte Modi: 1 bis 8. */
export const MODE_PLAYERS: Partial<Record<NewModeId, { min: number; max: number }>> = {
  killer: { min: 2, max: 8 },
  tictactoe: { min: 2, max: 2 },
};

export const DEFAULT_ATC: AtcConfig = { order: "asc", bull: false, skip: false };
export const DEFAULT_HIGH: HighScoreConfig = { rounds: 10, scoring: "all" };
export const DEFAULT_SHANGHAI: ShanghaiConfig = { rounds: 20 };
export const DEFAULT_KILLER: KillerConfig = { lives: 3 };
export const DEFAULT_COUNTUP: CountUpConfig = { end: "rounds", rounds: 8, target: 300 };
export const DEFAULT_TTT: TicTacToeConfig = { claim: "any" };
export const DEFAULT_PRESSURE: PressureConfig = { rounds: 7 };
export const DEFAULT_BULLGROUP: BullGroupConfig = { rounds: 10 };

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
  killer: [
    "Jeder Spieler bekommt eine eigene Zahl. Die Zahl steht beim Spieler und bleibt das ganze Spiel gleich.",
    "Zuerst musst du dein eigenes Double treffen, um Killer zu werden.",
    "Als Killer nimmst du Gegnern Leben, indem du deren Double triffst. Jeder Treffer kostet ein Leben.",
    "Wer kein Leben mehr hat, scheidet aus. Der letzte verbliebene Spieler gewinnt sofort.",
    "Es zählen nur Doubles. Single und Triple bringen nichts.",
  ],
  countup: [
    "Alle starten bei 0. Jeder Dart zählt mit seinem vollen Wert (Single, Double, Triple, Bull 25 und Bullseye 50).",
    "Es gibt kein Checkout und kein Bust. Du sammelst einfach Punkte.",
    "Variante Runden: Nach der gewählten Rundenzahl gewinnt die höchste Punktzahl.",
    "Variante Ziel-Score: Das Spiel endet nach der Runde, in der jemand das Ziel erreicht. Alle haben gleich viele Aufnahmen, es gewinnt die höchste Punktzahl.",
  ],
  tictactoe: [
    "Das 3x3-Feld hat neun zufällige Zahlen. Spieler 1 spielt X, Spieler 2 spielt O.",
    "Triffst du die Zahl eines freien Feldes, gehört es dir. Besetzte Felder bleiben besetzt.",
    "Bei der Variante „Double“ musst du das Feld mit einem Double oder Triple treffen.",
    "Wer zuerst drei Felder in einer Reihe, Spalte oder Diagonale hat, gewinnt. Sind alle Felder besetzt oder 12 Runden vorbei, endet es unentschieden.",
    "Dieser Modus wird mit genau 2 Spielern gespielt (ein Bot ist möglich).",
  ],
  pressure: [
    "Vor jedem Dart zeigt das Spiel ein zufälliges Ziel (1 bis 20 oder Bull). Nach jedem Wurf wechselt es.",
    "Triffst du das Ziel, bekommst du den Multiplikator als Punkte (Single 1, Double 2, Triple 3).",
    "Triffst du mehrfach hintereinander, gibt es Serienbonus: +1 ab dem zweiten Treffer, bis maximal +3.",
    "Ein Fehlwurf setzt die Serie zurück. Nach der letzten Runde gewinnt die höchste Punktzahl.",
  ],
  bullgroup: [
    "Alle Darts gehen nur auf das Bull. Es zählen keine anderen Felder.",
    "Außenbull (25) bringt 1 Punkt, Bullseye (50) bringt 2 Punkte.",
    "Gespielt wird eine feste Rundenzahl mit je drei Darts. Es gewinnt die höchste Punktzahl.",
    "Die Trefferquote wird im Spiel mit angezeigt.",
  ],
};

/* ---------- Anzeigename für Match-Listen ---------- */

export function getModeLabel(match: any): string {
  const mode = match?.mode || match?.gameType;
  if (isNewMode(mode)) {
    const cfg = match?.modeConfig || {};
    if (mode === "highscore") return `High Score (${cfg.rounds ?? DEFAULT_HIGH.rounds} Runden)`;
    if (mode === "shanghai") return `Shanghai (${cfg.rounds ?? DEFAULT_SHANGHAI.rounds} Runden)`;
    if (mode === "countup") {
      return cfg.end === "target" ? `Count Up (Ziel ${cfg.target ?? DEFAULT_COUNTUP.target})` : `Count Up (${cfg.rounds ?? DEFAULT_COUNTUP.rounds} Runden)`;
    }
    if (mode === "pressure") return `Pressure Round (${cfg.rounds ?? DEFAULT_PRESSURE.rounds} Runden)`;
    if (mode === "bullgroup") return `Bull Grouping (${cfg.rounds ?? DEFAULT_BULLGROUP.rounds} Runden)`;
    return MODE_TITLE[mode];
  }
  if (mode === "bob" || mode === "bobs27") return "Bob's 27";
  if (mode === "cricket") return "Cricket";
  if (match?.startScore) return `X01 (${match.startScore})`;
  return "Match";
}
