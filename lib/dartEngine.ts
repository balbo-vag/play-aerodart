/* ------------------------------------------------------------------ */
/*  DART ENGINE - AERODART                                             */
/*  Reine Regel-Logik (ohne React) für Around the Clock, Halve-It,     */
/*  High Score und Shanghai. Jeder Dart wird einzeln eingegeben.       */
/* ------------------------------------------------------------------ */

import type { AtcConfig, HalveConfig, HalveTarget, HighScoreConfig, NewModeId, ShanghaiConfig } from "@/lib/gameModes";
import { DEFAULT_ATC, DEFAULT_HIGH, DEFAULT_SHANGHAI, makeHalveTargets } from "@/lib/gameModes";

/** base: 0 = Fehlwurf, 1-20 = Zahl, 25 = Bull. mult: 1 Single, 2 Double, 3 Triple. */
export interface Throw {
  base: number;
  mult: 1 | 2 | 3;
}

export interface VisitRecord {
  player: string;
  round: number;
  darts: Throw[];
  points: number;
  note?: string;
}

export interface GameState {
  mode: NewModeId;
  players: string[];
  config: any;
  scores: { [player: string]: number };
  /** Around the Clock: Position in der Zielfolge */
  progress: { [player: string]: number };
  active: number;
  round: number;
  visit: Throw[];
  visitLog: VisitRecord[];
  dartsThrown: { [player: string]: number };
  winner: string | null;
  shanghai: string | null;
  finished: boolean;
  message: string | null;
}

export const DRAW = "Unentschieden";

/* ---------- Hilfen ---------- */

export function throwValue(t: Throw): number {
  return t.base === 0 ? 0 : t.base * t.mult;
}

export function throwLabel(t: Throw): string {
  if (t.base === 0) return "Miss";
  if (t.base === 25) return t.mult === 2 ? "Bullseye" : "Bull";
  return `${t.mult === 3 ? "T" : t.mult === 2 ? "D" : "S"}${t.base}`;
}

export function atcSequence(cfg: AtcConfig): number[] {
  const nums = Array.from({ length: 20 }, (_, i) => (cfg.order === "desc" ? 20 - i : i + 1));
  return cfg.bull ? [...nums, 25] : nums;
}

export function totalRounds(state: GameState): number {
  if (state.mode === "halve") return (state.config as HalveConfig).targets.length;
  if (state.mode === "highscore") return (state.config as HighScoreConfig).rounds;
  if (state.mode === "shanghai") return (state.config as ShanghaiConfig).rounds;
  return Infinity;
}

export interface TargetInfo {
  label: string;
  base: number; // Zielzahl (25 = Bull, 0 = beliebig)
  want: 0 | 2 | 3; // geforderter Ring (0 = beliebig)
}

/** Aktuelles Ziel des aktiven Spielers (für Anzeige und Bots). */
export function currentTarget(state: GameState): TargetInfo | null {
  const player = state.players[state.active];
  if (state.mode === "atc") {
    const seq = atcSequence(state.config as AtcConfig);
    const idx = Math.min(state.progress[player] || 0, seq.length - 1);
    const base = seq[idx];
    return { label: base === 25 ? "Bull" : String(base), base, want: 0 };
  }
  if (state.mode === "halve") {
    const targets = (state.config as HalveConfig).targets;
    const t: HalveTarget | undefined = targets[Math.min(state.round, targets.length - 1)];
    if (!t) return null;
    return { label: t.label, base: t.n, want: t.kind === "double" ? 2 : t.kind === "triple" ? 3 : 0 };
  }
  if (state.mode === "shanghai") {
    const n = Math.min(state.round + 1, 20);
    return { label: String(n), base: n, want: 0 };
  }
  const scoring = (state.config as HighScoreConfig).scoring;
  return { label: scoring === "triple" ? "Nur Triple" : scoring === "double" ? "Nur Double" : "Alles zählt", base: 0, want: 0 };
}

/* ---------- Start ---------- */

export function defaultConfig(mode: NewModeId): any {
  if (mode === "atc") return { ...DEFAULT_ATC };
  if (mode === "halve") return { variant: "classic", penalty: "halve", targets: makeHalveTargets("classic") };
  if (mode === "highscore") return { ...DEFAULT_HIGH };
  return { ...DEFAULT_SHANGHAI };
}

export function createState(mode: NewModeId, players: string[], config?: any): GameState {
  const cfg = { ...defaultConfig(mode), ...(config || {}) };
  if (mode === "halve" && (!Array.isArray(cfg.targets) || cfg.targets.length === 0)) {
    cfg.targets = makeHalveTargets(cfg.variant === "random" ? "random" : "classic");
  }
  const scores: { [p: string]: number } = {};
  const progress: { [p: string]: number } = {};
  const dartsThrown: { [p: string]: number } = {};
  players.forEach((p) => {
    scores[p] = 0;
    progress[p] = 0;
    dartsThrown[p] = 0;
  });
  return {
    mode,
    players,
    config: cfg,
    scores,
    progress,
    active: 0,
    round: 0,
    visit: [],
    visitLog: [],
    dartsThrown,
    winner: null,
    shanghai: null,
    finished: false,
    message: null,
  };
}

/* ---------- Wurf anwenden ---------- */

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v));
}

function visitPoints(state: GameState, darts: Throw[]): number {
  if (state.mode === "highscore") {
    const scoring = (state.config as HighScoreConfig).scoring;
    return darts.reduce((sum, t) => {
      if (scoring === "triple" && t.mult !== 3) return sum;
      if (scoring === "double" && t.mult !== 2) return sum;
      return sum + throwValue(t);
    }, 0);
  }
  if (state.mode === "shanghai") {
    const n = state.round + 1;
    return darts.reduce((sum, t) => sum + (t.base === n ? throwValue(t) : 0), 0);
  }
  if (state.mode === "halve") {
    const target = (state.config as HalveConfig).targets[state.round];
    return darts.reduce((sum, t) => {
      if (!target || t.base === 0) return sum;
      if (target.kind === "bull") return sum + (t.base === 25 ? throwValue(t) : 0);
      if (t.base !== target.n) return sum;
      if (target.kind === "double" && t.mult !== 2) return sum;
      if (target.kind === "triple" && t.mult !== 3) return sum;
      return sum + throwValue(t);
    }, 0);
  }
  return 0;
}

function finishByScore(s: GameState) {
  const max = Math.max(...s.players.map((p) => s.scores[p] || 0));
  const top = s.players.filter((p) => (s.scores[p] || 0) === max);
  s.winner = top.length === 1 ? top[0] : DRAW;
  s.finished = true;
}

function advance(s: GameState) {
  s.active += 1;
  if (s.active >= s.players.length) {
    s.active = 0;
    s.round += 1;
    if (s.round >= totalRounds(s)) finishByScore(s);
  }
}

function completeVisit(s: GameState) {
  const player = s.players[s.active];
  const darts = s.visit;
  let points = visitPoints(s, darts);
  let note: string | undefined;

  if (s.mode === "halve") {
    const cfg = s.config as HalveConfig;
    const before = s.scores[player] || 0;
    if (points === 0) {
      const after = cfg.penalty === "minus50" ? Math.max(0, before - 50) : Math.floor(before / 2);
      s.scores[player] = after;
      note = cfg.penalty === "minus50" ? `Fehlrunde: ${before} → ${after}` : `Halbiert: ${before} → ${after}`;
    } else {
      s.scores[player] = before + points;
    }
  } else if (s.mode === "highscore" || s.mode === "shanghai") {
    s.scores[player] = (s.scores[player] || 0) + points;
  }

  if (s.mode === "shanghai") {
    const n = s.round + 1;
    const has = (m: number) => darts.some((t) => t.base === n && t.mult === m);
    if (has(1) && has(2) && has(3)) {
      s.shanghai = player;
      s.winner = player;
      s.finished = true;
      note = "SHANGHAI!";
    }
  }

  s.visitLog.push({ player, round: s.round, darts: clone(darts), points, note });
  s.visit = [];
  s.message = note || null;

  if (!s.finished) advance(s);
}

export function applyThrow(prev: GameState, t: Throw): GameState {
  if (prev.finished) return prev;
  const s = clone(prev);
  s.message = null;
  const player = s.players[s.active];
  s.visit.push(t);
  s.dartsThrown[player] = (s.dartsThrown[player] || 0) + 1;

  if (s.mode === "atc") {
    const cfg = s.config as AtcConfig;
    const seq = atcSequence(cfg);
    const pos = s.progress[player] || 0;
    if (t.base !== 0 && t.base === seq[pos]) {
      const isLast = pos === seq.length - 1;
      const step = cfg.skip && seq[pos] !== 25 ? t.mult : 1;
      if (isLast || pos + 1 >= seq.length) {
        s.progress[player] = seq.length;
        s.winner = player;
        s.finished = true;
        s.visitLog.push({ player, round: s.round, darts: clone(s.visit), points: 0, note: "Letztes Ziel getroffen" });
        s.visit = [];
        return s;
      }
      // Sprung endet am letzten Ziel: dieses muss noch getroffen werden
      s.progress[player] = Math.min(pos + step, seq.length - 1);
    }
  }

  if (s.visit.length >= 3) completeVisit(s);
  return s;
}

/* ---------- Bots ---------- */

function rnd() {
  return Math.random();
}

export function botThrow(state: GameState, avg: number): Throw {
  const skill = Math.min(1, Math.max(0.1, avg / 100));
  const pSeg = 0.18 + 0.5 * skill; // Chance, das Zielsegment zu treffen
  const target = currentTarget(state);

  const miss = (): Throw => {
    if (rnd() < 0.2) return { base: 0, mult: 1 };
    return { base: 1 + Math.floor(rnd() * 20), mult: 1 };
  };

  // High Score: Bot zielt immer auf die 20
  if (state.mode === "highscore") {
    const scoring = (state.config as HighScoreConfig).scoring;
    const wantMult = scoring === "double" ? 2 : 3;
    if (rnd() < pSeg * (wantMult === 2 ? 0.45 : 0.4)) return { base: 20, mult: wantMult };
    if (scoring === "all" && rnd() < pSeg * 0.6) return { base: 20, mult: 1 };
    return miss();
  }

  if (!target) return miss();

  if (target.base === 25) {
    if (rnd() < pSeg * 0.5) return { base: 25, mult: rnd() < 0.3 ? 2 : 1 };
    return miss();
  }

  if (target.want) {
    if (rnd() < pSeg * (target.want === 2 ? 0.45 : 0.4)) return { base: target.base, mult: target.want };
    if (rnd() < pSeg * 0.4) return { base: target.base, mult: 1 };
    return miss();
  }

  if (rnd() < pSeg) {
    const r = rnd();
    return { base: target.base, mult: r < 0.75 ? 1 : r < 0.9 ? 2 : 3 };
  }
  return miss();
}

/** Zusammenfassung zum Speichern im Match. */
export function summarize(state: GameState) {
  return {
    status: state.finished ? "completed" : "active",
    winner: state.winner,
    scores: state.scores,
    dartsThrown: state.dartsThrown,
    progress: state.progress,
    shanghai: state.shanghai,
    visitLog: state.visitLog.slice(-60),
  };
}
