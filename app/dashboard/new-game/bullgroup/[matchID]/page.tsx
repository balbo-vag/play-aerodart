"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import DartPad from "@/components/DartPad";
import Celebration, { useCelebration } from "@/components/Celebration";
import { useUserPrefs, botDelayMs } from "@/lib/userPrefs";
import { playSound } from "@/lib/sound";
import { syncProfileStats } from "@/lib/playerStats";
import { fetchRemoteMatch, pushRemoteMatch, readLocalMatch, writeLocalMatch } from "@/lib/matchSave";
import { MODE_RULES, MODE_TITLE } from "@/lib/gameModes";
import type { NewModeId } from "@/lib/gameModes";
import {
  DRAW,
  applyThrow,
  atcSequence,
  botThrow,
  createState,
  currentTarget,
  summarize,
  throwLabel,
  totalRounds,
} from "@/lib/dartEngine";
import type { GameState, Throw } from "@/lib/dartEngine";

/* ------------------------------------------------------------------ */
/*  BULLGROUP PAGE - AERODART                                               */
/*  Gemeinsame Spielseite für Around the Clock, Halve-It, High Score   */
/*  und Shanghai.                                                      */
/* ------------------------------------------------------------------ */

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70";

const mode: NewModeId = "bullgroup";

export default function BullGroupingPage() {
  const router = useRouter();
  const params = useParams();
  // Funktioniert mit [matchId], [matchID] oder jedem anderen Ordnernamen
  const rawId = params ? (params as any).matchId ?? (params as any).matchID ?? (params as any).id ?? Object.values(params)[0] : "";
  const matchId = (Array.isArray(rawId) ? rawId[0] : rawId) as string;

  const { prefs } = useUserPrefs();
  const [celebration, celebrate] = useCelebration();

  const [state, setState] = useState<GameState | null>(null);
  const [history, setHistory] = useState<GameState[]>([]);
  const [notFound, setNotFound] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);

  const stateRef = useRef<GameState | null>(null);
  const matchRef = useRef<any>(null);
  const savedFinal = useRef(false);

  /* ---------- Match laden ---------- */
  useEffect(() => {
    let cancelled = false;
    async function load() {
      let match = readLocalMatch(matchId);
      if (!match) match = await fetchRemoteMatch(matchId);
      if (cancelled) return;
      if (!match) {
        setNotFound(true);
        return;
      }
      matchRef.current = match;
      const players: string[] = Array.isArray(match.players) && match.players.length > 0 ? match.players : ["Spieler"];
      const restored: GameState | null =
        match.gameState && match.gameState.mode === mode && Array.isArray(match.gameState.players) ? match.gameState : null;
      const initial = restored || createState(mode, players, match.modeConfig);
      stateRef.current = initial;
      savedFinal.current = initial.finished;
      setState(initial);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [matchId, mode]);

  /* ---------- Speichern ---------- */
  const persist = (next: GameState, remote: boolean) => {
    const base = matchRef.current || { matchId, players: next.players, mode };
    const merged = {
      ...base,
      matchId,
      mode,
      gameType: mode,
      rated: false,
      ...summarize(next),
      gameState: next,
      ...(next.finished ? { completedAt: base.completedAt || new Date().toISOString() } : {}),
    };
    matchRef.current = merged;
    writeLocalMatch(merged);
    if (remote) {
      pushRemoteMatch(merged).then(() => {
        if (next.finished && !savedFinal.current && merged.userId) {
          savedFinal.current = true;
          syncProfileStats(merged.userId).catch(() => {});
        }
      });
    }
  };

  /* ---------- Wurf ---------- */
  const doThrow = (t: Throw) => {
    const prev = stateRef.current;
    if (!prev || prev.finished) return;
    const next = applyThrow(prev, t);

    // Sounds und Effekte
    if (t.base === 0) playSound("miss");
    else if (t.mult === 3) playSound("triple");
    else if (t.mult === 2) playSound("double");
    else playSound("dart");

    const lastVisit = next.visitLog[next.visitLog.length - 1];
    const visitDone = next.visitLog.length > prev.visitLog.length;
    if (visitDone && lastVisit) {
      if (next.mode === "highscore" || next.mode === "countup") {
        if (lastVisit.points >= 180) {
          playSound("oneEighty");
          celebrate("oneEighty");
        } else if (lastVisit.points >= 140) playSound("score140");
        else if (lastVisit.points >= 100) playSound("score100");
        else if (lastVisit.points >= 60) playSound("score60");
      }
      if (next.mode === "halve" && lastVisit.points === 0) playSound("bust");
    }
    if (
      (next.mode === "killer" || next.mode === "tictactoe" || next.mode === "pressure") &&
      next.message &&
      next.message !== prev.message
    ) {
      playSound(next.message.includes("ausgeschieden") ? "bust" : "double");
    }
    if (next.finished && !prev.finished) {
      playSound("matchWin");
      if (next.winner !== DRAW) celebrate("confetti");
    }

    stateRef.current = next;
    setHistory((h) => [...h.slice(-40), prev]);
    setState(next);
    persist(next, next.visit.length === 0 || next.finished);
  };

  const undo = () => {
    const cur = stateRef.current;
    if (!cur || cur.finished || history.length === 0) return;
    const prev = history[history.length - 1];
    stateRef.current = prev;
    setHistory((h) => h.slice(0, -1));
    setState(prev);
    persist(prev, false);
  };

  /* ---------- Bots ---------- */
  useEffect(() => {
    if (!state || state.finished) return;
    const player = state.players[state.active];
    if (!player?.includes("Bot")) return;
    const m = player.match(/\d+/);
    const avg = m ? Number(m[0]) : 60;
    const timer = setTimeout(() => {
      const cur = stateRef.current;
      if (cur && !cur.finished) doThrow(botThrow(cur, avg));
    }, botDelayMs(state.visit.length === 0 ? 900 : 650, prefs.botSpeed));
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, prefs.botSpeed]);

  /* ---------- Zustände ohne Match ---------- */
  if (notFound) {
    return (
      <div role="alert" className="flex h-screen flex-col items-center justify-center gap-4 bg-[#05070f] text-slate-300">
        <p className="text-lg font-semibold text-white">Match nicht gefunden</p>
        <button
          type="button"
          onClick={() => router.push("/dashboard/new-game")}
          className={`cursor-pointer rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 ${FOCUS}`}
        >
          Neues Spiel starten
        </button>
      </div>
    );
  }

  if (!state) {
    return (
      <div role="status" className="flex h-screen items-center justify-center bg-[#05070f] text-slate-300">
        <span>Lade Match...</span>
      </div>
    );
  }

  /* ---------- Anzeige-Werte ---------- */
  const activePlayer = state.players[state.active];
  const isBotActive = activePlayer?.includes("Bot");
  const target = currentTarget(state);
  const rounds = totalRounds(state);
  const roundText =
    rounds === Infinity ? `Runde ${state.round + 1}` : `Runde ${Math.min(state.round + 1, rounds)}/${rounds}`;
  const seq = state.mode === "atc" ? atcSequence(state.config) : [];
  const ex = state.extra || {};
  const showPts = !["atc", "killer", "tictactoe"].includes(state.mode);
  const unitShort = state.mode === "killer" ? "Leben" : state.mode === "tictactoe" ? "Felder" : "Pkt.";
  const lastHistory = history[history.length - 1];
  const canUndo =
    history.length > 0 && !state.finished && !lastHistory?.players[lastHistory.active]?.includes("Bot");

  const standings = [...state.players].sort((a, b) =>
    state.mode === "atc"
      ? (state.progress[b] || 0) - (state.progress[a] || 0)
      : (state.scores[b] || 0) - (state.scores[a] || 0)
  );

  const lastVisitOf = (p: string) => [...state.visitLog].reverse().find((v) => v.player === p);

  const valueText = (p: string) =>
    state.mode === "atc" ? `${Math.min(state.progress[p] || 0, seq.length)}/${seq.length}` : String(state.scores[p] || 0);

  const valueCaption =
    state.mode === "atc" ? "Ziele erreicht" : state.mode === "killer" ? "Leben" : state.mode === "tictactoe" ? "Felder" : "Punkte";

  return (
    <div className="relative flex h-screen w-screen select-none flex-col overflow-hidden bg-[#05070f] font-sans text-white antialiased selection:bg-cyan-300 selection:text-slate-950">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 h-[28rem] w-[44rem] -translate-x-1/2 rounded-full bg-indigo-500/15 blur-[120px]" />
      <Celebration event={celebration} />

      {/* Header */}
      <header className="relative z-20 flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] bg-[#05070f]/70 px-4 py-3 backdrop-blur-2xl sm:px-6">
        <div className="flex cursor-pointer items-center" onClick={() => router.push("/dashboard")}>
          <div className="relative h-7 w-28">
            <Image src="/logo.png" alt="AeroDart Logo" fill className="object-contain object-left" priority />
          </div>
        </div>

        <span role="status" className="rounded-full bg-cyan-400/10 px-4 py-1.5 text-xs font-semibold tabular-nums text-cyan-200 ring-1 ring-inset ring-cyan-300/25">
          {MODE_TITLE[mode]} · {roundText}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRulesOpen(true)}
            className={`cursor-pointer rounded-full bg-white/[0.06] px-4 py-1.5 text-xs font-semibold text-slate-200 ring-1 ring-inset ring-white/10 transition-colors hover:bg-white/[0.12] ${FOCUS}`}
          >
            Regeln
          </button>
          <button
            type="button"
            onClick={() => router.push("/dashboard")}
            className={`cursor-pointer rounded-full bg-rose-500/10 px-4 py-1.5 text-xs font-semibold text-rose-200 ring-1 ring-inset ring-rose-300/25 transition-colors hover:bg-rose-500/20 ${FOCUS}`}
          >
            ✕ Beenden
          </button>
        </div>
      </header>

      <main className="relative z-10 grid min-h-0 flex-1 grid-cols-12 gap-5 overflow-y-auto p-4 sm:p-6">
        {/* Spielerstände */}
        <section aria-label="Spielstand" className="col-span-12 flex flex-col gap-3 lg:col-span-7">
          {state.mode === "tictactoe" && Array.isArray(ex.cells) && (
            <div className="rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/70 p-5 backdrop-blur-2xl">
              <div role="grid" aria-label="Tic-Tac-Toe Feld" className="mx-auto grid max-w-xs grid-cols-3 gap-2">
                {ex.cells.map((n: number, i: number) => {
                  const o = ex.owner[i];
                  const mark = o === null ? "" : state.players.indexOf(o) === 0 ? "X" : "O";
                  return (
                    <div
                      key={i}
                      role="gridcell"
                      className={`grid aspect-square place-items-center rounded-2xl text-2xl font-black tabular-nums ring-1 ring-inset ${
                        o === null
                          ? "bg-white/[0.04] text-slate-300 ring-white/10"
                          : mark === "X"
                          ? "bg-cyan-400/15 text-cyan-200 ring-cyan-300/40"
                          : "bg-amber-400/15 text-amber-200 ring-amber-300/40"
                      }`}
                    >
                      {o === null ? (
                        n
                      ) : (
                        <span className="text-center leading-none">
                          {mark}
                          <span className="mt-1 block text-[10px] font-medium opacity-60">{n}</span>
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          {state.players.map((p, idx) => {
            const isActive = idx === state.active && !state.finished;
            const lv = lastVisitOf(p);
            return (
              <div
                key={p}
                className={`rounded-[2rem] border p-5 backdrop-blur-2xl transition-all ${
                  isActive
                    ? "border-cyan-300/50 bg-cyan-400/[0.07] shadow-[0_0_40px_rgba(34,211,238,0.12)] ring-1 ring-cyan-300/30"
                    : "border-white/[0.08] bg-[#0a0e1a]/70 opacity-75"
                }`}
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {isActive && <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-cyan-300" />}
                      <span className="truncate text-sm font-bold text-slate-100">{p}</span>
                      {state.mode === "tictactoe" && (
                        <span className="rounded-full bg-white/[0.08] px-2 py-0.5 text-[11px] font-bold text-slate-200 ring-1 ring-inset ring-white/10">
                          {idx === 0 ? "X" : "O"}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 truncate text-xs tabular-nums text-slate-400">
                      {lv
                        ? `Letzte Aufnahme: ${lv.darts.map(throwLabel).join(" · ")}${showPts ? ` (${lv.points})` : ""}`
                        : "Noch nichts geworfen"}
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-5xl font-black tabular-nums tracking-tighter text-white">{valueText(p)}</div>
                    <div className="text-[11px] font-medium text-slate-500">{valueCaption}</div>
                  </div>
                </div>

                {state.mode === "atc" && (
                  <div className="mt-4 flex flex-wrap gap-1" aria-label={`Fortschritt von ${p}`}>
                    {seq.map((n, i) => {
                      const pos = state.progress[p] || 0;
                      const done = i < pos;
                      const cur = i === pos;
                      return (
                        <span
                          key={`${n}-${i}`}
                          className={`grid h-7 min-w-7 place-items-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums ring-1 ring-inset ${
                            done
                              ? "bg-emerald-400/15 text-emerald-200 ring-emerald-300/30"
                              : cur
                              ? "bg-cyan-300 text-slate-950 ring-cyan-200"
                              : "bg-white/[0.04] text-slate-500 ring-white/10"
                          }`}
                        >
                          {n === 25 ? "B" : n}
                        </span>
                      );
                    })}
                  </div>
                )}

                {state.mode === "killer" && (
                  <div className="mt-4 flex flex-wrap items-center gap-2 text-xs font-semibold">
                    <span className="rounded-full bg-white/[0.06] px-3 py-1 tabular-nums text-slate-200 ring-1 ring-inset ring-white/10">
                      Double {ex.numbers?.[p]}
                    </span>
                    {(ex.lives?.[p] ?? 0) <= 0 ? (
                      <span className="rounded-full bg-rose-500/15 px-3 py-1 text-rose-200 ring-1 ring-inset ring-rose-300/30">Ausgeschieden</span>
                    ) : ex.killer?.[p] ? (
                      <span className="rounded-full bg-amber-400/15 px-3 py-1 text-amber-200 ring-1 ring-inset ring-amber-300/30">Killer</span>
                    ) : (
                      <span className="text-slate-500">noch kein Killer</span>
                    )}
                    <span aria-label={`${ex.lives?.[p] ?? 0} Leben`} className="ml-auto tracking-widest text-rose-300">
                      {"♥".repeat(Math.max(0, ex.lives?.[p] ?? 0))}
                    </span>
                  </div>
                )}

                {state.mode === "bullgroup" && (
                  <p className="mt-3 text-xs tabular-nums text-slate-400">
                    Treffer: {ex.hits?.[p] || 0}/{state.dartsThrown[p] || 0}
                    {(state.dartsThrown[p] || 0) > 0 ? ` (${Math.round(((ex.hits?.[p] || 0) / (state.dartsThrown[p] || 1)) * 100)}%)` : ""}
                  </p>
                )}

                {state.mode === "pressure" && (
                  <p className="mt-3 text-xs tabular-nums text-slate-400">Serie: {ex.streak?.[p] || 0}</p>
                )}
              </div>
            );
          })}

          {state.visitLog.length > 0 && (
            <div className="rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/70 p-5 backdrop-blur-2xl">
              <h3 className="mb-2 text-xs font-semibold text-slate-400">Letzte Aufnahmen</h3>
              <ul className="max-h-40 space-y-1.5 overflow-y-auto text-xs tabular-nums">
                {[...state.visitLog]
                  .reverse()
                  .slice(0, 8)
                  .map((v, i) => (
                    <li key={i} className="flex items-center justify-between gap-3 text-slate-300">
                      <span className="w-24 shrink-0 truncate font-medium text-slate-200">{v.player}</span>
                      <span className="flex-1 truncate text-slate-400">{v.darts.map(throwLabel).join(" · ")}</span>
                      {v.note ? (
                        <span className="shrink-0 font-semibold text-amber-300">{v.note}</span>
                      ) : showPts ? (
                        <span className="shrink-0 font-semibold text-cyan-300">+{v.points}</span>
                      ) : null}
                    </li>
                  ))}
              </ul>
            </div>
          )}
        </section>

        {/* Eingabe */}
        <section aria-label="Eingabe" className="col-span-12 flex flex-col gap-4 rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-5 backdrop-blur-2xl lg:col-span-5">
          <div className="text-center">
            <p className="text-xs font-medium text-slate-400">{state.mode === "highscore" || state.mode === "countup" ? "Wertung" : "Ziel"}</p>
            <p aria-live="polite" className="mt-1 text-5xl font-black tracking-tight text-cyan-300">
              {target?.label}
            </p>
            {state.mode === "halve" && (
              <p className="mt-1 text-xs text-slate-500">
                {state.config.penalty === "minus50" ? "Fehlrunde: −50 Punkte" : "Fehlrunde: Punktestand wird halbiert"}
              </p>
            )}
            {state.mode === "tictactoe" && (
              <p className="mt-1 text-xs text-slate-500">
                {state.config.claim === "double" ? "Felder besetzt du mit Double oder Triple" : "Jeder Treffer auf ein freies Feld besetzt es"}
              </p>
            )}
            {state.mode === "bullgroup" && (
              <p className="mt-1 text-xs text-slate-500">Bull = 1 Punkt, Bullseye = 2 Punkte</p>
            )}
            {state.mode === "pressure" && (
              <p className="mt-1 text-xs text-slate-500">Das Ziel wechselt nach jedem Dart</p>
            )}
            {state.mode === "killer" && (
              <p className="mt-1 text-xs text-slate-500">
                {ex.killer?.[activePlayer]
                  ? `Gegner: ${state.players
                      .filter((q) => q !== activePlayer && (ex.lives?.[q] ?? 0) > 0)
                      .map((q) => `D${ex.numbers?.[q]}`)
                      .join(" · ")}`
                  : "Triff dein Double, um Killer zu werden"}
              </p>
            )}
          </div>

          <div>
            <p className="mb-2 text-center text-xs font-medium text-slate-400">
              {isBotActive ? `${activePlayer} wirft...` : `${activePlayer} ist dran`}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map((i) => {
                const t = state.visit[i];
                const isCur = i === state.visit.length && !state.finished;
                return (
                  <div
                    key={i}
                    className={`flex h-11 items-center justify-between rounded-2xl px-3.5 text-sm font-black tabular-nums ring-1 ring-inset ${
                      isCur ? "bg-cyan-400/10 text-cyan-200 ring-cyan-300/50" : "bg-white/[0.04] text-white ring-white/10"
                    }`}
                  >
                    <span className="text-[10px] font-medium text-slate-500">D{i + 1}</span>
                    <span>{t ? throwLabel(t) : "–"}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {state.message && (
            <div role="status" className="rounded-2xl bg-amber-400/10 px-4 py-2 text-center text-sm font-semibold text-amber-200 ring-1 ring-inset ring-amber-300/25">
              {state.message}
            </div>
          )}

          <DartPad onThrow={doThrow} onUndo={undo} canUndo={canUndo} disabled={isBotActive || state.finished} />
        </section>
      </main>

      {/* Regeln */}
      <AnimatePresence>
        {rulesOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-label="Regeln"
            onClick={() => setRulesOpen(false)}
            className="absolute inset-0 z-40 flex items-center justify-center bg-[#05070f]/85 p-4 backdrop-blur-md"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md space-y-4 rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/95 p-7 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setRulesOpen(false)}
                aria-label="Schließen"
                className={`absolute right-5 top-5 grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-white/[0.06] text-slate-400 ring-1 ring-inset ring-white/10 transition-colors hover:bg-white/[0.12] hover:text-white ${FOCUS}`}
              >
                ✕
              </button>
              <h2 className="pr-10 text-xl font-bold text-white">{MODE_TITLE[mode]}</h2>
              <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-300 marker:text-cyan-400/70">
                {MODE_RULES[mode].map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Ergebnis */}
      {state.finished && (
        <div role="dialog" aria-modal="true" aria-label="Spiel beendet" className="absolute inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#05070f]/90 p-4 backdrop-blur-md">
          <div className="w-full max-w-md space-y-5 rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/95 p-7 text-center shadow-2xl">
            <span className="text-sm font-semibold text-cyan-300">{MODE_TITLE[mode]} beendet</span>
            <h2 className="text-3xl font-black tracking-tight text-white">
              {state.winner === DRAW ? "Unentschieden" : <>Sieger: <span className="text-cyan-300">{state.winner}</span></>}
            </h2>
            {state.shanghai && <p className="text-sm font-semibold text-amber-300">Sofortsieg durch Shanghai!</p>}

            <ul className="space-y-2 text-left">
              {standings.map((p, i) => (
                <li key={p} className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-4 py-3 text-sm ring-1 ring-inset ring-white/[0.06]">
                  <span className="flex items-center gap-3">
                    <span className="w-5 text-xs font-bold tabular-nums text-slate-500">{i + 1}.</span>
                    <span className="font-semibold text-white">{p}</span>
                  </span>
                  <span className="font-bold tabular-nums text-cyan-300">
                    {state.mode === "atc" ? `${Math.min(state.progress[p] || 0, seq.length)}/${seq.length}` : `${state.scores[p] || 0} ${unitShort}`}
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => router.push("/dashboard")}
                className={`w-full cursor-pointer rounded-full bg-white py-3.5 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-300 ${FOCUS}`}
              >
                Zurück zum Dashboard
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => router.push("/dashboard/new-game")}
                  className={`cursor-pointer rounded-full bg-white/[0.06] py-3 text-sm font-semibold text-slate-200 ring-1 ring-inset ring-white/10 transition-colors hover:bg-white/[0.12] ${FOCUS}`}
                >
                  Neues Spiel
                </button>
                <button
                  type="button"
                  onClick={() => router.push(`/dashboard/matches/${matchId}`)}
                  className={`cursor-pointer rounded-full bg-white/[0.06] py-3 text-sm font-semibold text-slate-200 ring-1 ring-inset ring-white/10 transition-colors hover:bg-white/[0.12] ${FOCUS}`}
                >
                  Match-Details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
