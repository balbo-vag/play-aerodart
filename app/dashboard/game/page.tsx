"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

interface Player {
  id: string;
  name: string;
  score: number;
  legs: number;
  sets: number;
  dartsThrown: number;
  totalPoints: number;
}

interface DartInput {
  value: number; // 0 bis 20 oder 25
  multiplier: 1 | 2 | 3;
}

export default function GameScorerPage() {
  const router = useRouter();

  // Match Config aus LocalStorage laden
  const [matchConfig, setMatchConfig] = useState<any>(null);
  
  // Game State
  const [players, setPlayers] = useState<Player[]>([]);
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);
  const [currentTurnDarts, setCurrentTurnDarts] = useState<DartInput[]>([]);
  const [inputMultiplier, setInputMultiplier] = useState<1 | 2 | 3>(1);
  const [announcement, setAnnouncement] = useState<string>("");

  useEffect(() => {
    const savedConfig = localStorage.getItem("aerodart_active_match");
    if (!savedConfig) {
      router.push("/dashboard/new-game");
      return;
    }

    const config = JSON.parse(savedConfig);
    setMatchConfig(config);

    // Initialisiere Spieler
    const startScore = config.x01Score || 501;
    const initialPlayers: Player[] = [
      { id: "1", name: "Du", score: startScore, legs: 0, sets: 0, dartsThrown: 0, totalPoints: 0 },
    ];

    if (config.opponentType === "bot") {
      initialPlayers.push({ id: "2", name: `Bot (${config.botLevel || "Medium"})`, score: startScore, legs: 0, sets: 0, dartsThrown: 0, totalPoints: 0 });
    } else if (config.opponentType === "local") {
      initialPlayers.push({ id: "2", name: "Spieler 2", score: startScore, legs: 0, sets: 0, dartsThrown: 0, totalPoints: 0 });
    }

    setPlayers(initialPlayers);
  }, [router]);

  const activePlayer = players[activePlayerIndex];

  // Checkout Hilfe (Top Wege für X01)
  const getCheckoutPath = (rest: number, outRule: string) => {
    if (rest > 170 || rest < 2 || rest === 169 || rest === 168 || rest === 166 || rest === 165 || rest === 163 || rest === 162 || rest === 159) {
      return null;
    }
    const checkouts: Record<number, string> = {
      170: "T20 • T20 • BULL",
      167: "T20 • T19 • BULL",
      164: "T20 • T18 • BULL",
      161: "T20 • T17 • BULL",
      160: "T20 • T20 • D20",
      120: "T20 • 20 • D20",
      100: "T20 • D20",
      80: "T20 • D10",
      60: "20 • D20",
      40: "D20",
      32: "D16",
      16: "D8",
    };
    return checkouts[rest] || (rest % 2 === 0 ? `20 / D${rest / 2}` : `1 / D${(rest - 1) / 2}`);
  };

  // Darts werfen / eingeben
  const handleThrow = (val: number) => {
    if (currentTurnDarts.length >= 3 || !activePlayer) return;

    // Special Case: Bull / Bullseye
    let mult = inputMultiplier;
    if (val === 25 && mult === 3) mult = 2; // Kein Triple Bull

    const newDart: DartInput = { value: val, multiplier: mult };
    const dartScore = val * mult;
    const newTurnDarts = [...currentTurnDarts, newDart];
    setCurrentTurnDarts(newTurnDarts);
    setInputMultiplier(1); // Reset Multiplier

    // Berechne Zwischenstand der Aufnahme
    const turnSum = newTurnDarts.reduce((acc, d) => acc + d.value * d.multiplier, 0);
    const remainingScore = activePlayer.score - turnSum;

    // Überworfen / Bust Prüfung bei X01
    const outRule = matchConfig?.outRule || "double";
    let isBust = false;

    if (matchConfig?.mode === "X01") {
      if (remainingScore < 0) isBust = true;
      else if (remainingScore === 1 && outRule === "double") isBust = true;
      else if (remainingScore === 0) {
        if (outRule === "double" && mult !== 2) isBust = true;
      }
    }

    if (isBust) {
      setAnnouncement("BUST / ÜBERWORFEN!");
      setTimeout(() => nextTurn(0, 3, true), 1200);
      return;
    }

    // Wenn 3 Darts geworfen oder Leg beendet
    if (remainingScore === 0) {
      setAnnouncement("LEG GEWONNEN! 🎯");
      setTimeout(() => finishLeg(activePlayerIndex), 1500);
    } else if (newTurnDarts.length === 3) {
      setTimeout(() => nextTurn(turnSum, 3, false), 600);
    }
  };

  const nextTurn = (addedPoints: number, dartsCount: number, isBust: boolean) => {
    setAnnouncement("");
    setCurrentTurnDarts([]);

    setPlayers((prev) =>
      prev.map((p, idx) => {
        if (idx !== activePlayerIndex) return p;
        const newScore = isBust ? p.score : p.score - addedPoints;
        return {
          ...p,
          score: newScore,
          dartsThrown: p.dartsThrown + dartsCount,
          totalPoints: p.totalPoints + (isBust ? 0 : addedPoints),
        };
      })
    );

    // Wechsel zum nächsten Spieler
    const nextIdx = (activePlayerIndex + 1) % players.length;
    setActivePlayerIndex(nextIdx);
  };

  const finishLeg = (winnerIndex: number) => {
    setAnnouncement("");
    setCurrentTurnDarts([]);
    const startScore = matchConfig?.x01Score || 501;

    setPlayers((prev) =>
      prev.map((p, idx) => ({
        ...p,
        score: startScore,
        legs: idx === winnerIndex ? p.legs + 1 : p.legs,
      }))
    );
    setActivePlayerIndex(0);
  };

  const undoLastDart = () => {
    if (currentTurnDarts.length > 0) {
      setCurrentTurnDarts((prev) => prev.slice(0, -1));
    }
  };

  if (!matchConfig || !activePlayer) {
    return (
      <div className="min-h-screen bg-[#0a0708] text-slate-100 flex items-center justify-center font-sans">
        <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const turnSum = currentTurnDarts.reduce((sum, d) => sum + d.value * d.multiplier, 0);
  const tempRemainingScore = activePlayer.score - turnSum;

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans flex flex-col justify-between pb-6 select-none">
      {/* HEADER BAR */}
      <header className="px-4 py-3 border-b border-rose-950/40 bg-[#0a0708]/90 flex items-center justify-between sticky top-0 z-40 backdrop-blur-md">
        <button
          onClick={() => router.push("/dashboard")}
          className="text-xs text-rose-500 hover:text-rose-400 font-extrabold uppercase tracking-wider"
        >
          ✕ Match Verlassen
        </button>

        <div className="text-center">
          <span className="text-[10px] font-mono font-bold text-emerald-400 uppercase tracking-widest bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
            {matchConfig.mode} ({matchConfig.x01Score || ""})
          </span>
        </div>

        <button onClick={() => setCurrentTurnDarts([])} className="text-xs text-slate-400 hover:text-white uppercase font-bold">
          Reset Turn
        </button>
      </header>

      {/* ANNOUNCEMENT BANNER */}
      {announcement && (
        <div className="bg-rose-600 text-white font-black text-center py-2 text-sm uppercase tracking-widest animate-bounce">
          {announcement}
        </div>
      )}

      {/* MATCH BOARD SCORE DISPLAY */}
      <main className="max-w-md w-full mx-auto px-4 py-3 space-y-4 flex-1 flex flex-col justify-center">
        {/* PLAYER CARDS */}
        <div className="grid grid-cols-2 gap-3">
          {players.map((p, idx) => {
            const isActive = idx === activePlayerIndex;
            const avg = p.dartsThrown > 0 ? ((p.totalPoints / p.dartsThrown) * 3).toFixed(1) : "0.0";

            return (
              <div
                key={p.id}
                className={`relative rounded-2xl p-4 border transition-all duration-300 ${
                  isActive
                    ? "bg-gradient-to-br from-[#1a0f14] to-[#0e1612] border-rose-500 shadow-lg shadow-rose-500/20 scale-[1.02]"
                    : "bg-[#120a0e]/60 border-slate-800/80 opacity-60"
                }`}
              >
                {isActive && (
                  <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-emerald-500 text-slate-950 text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                    Am Wurf
                  </span>
                )}

                <div className="flex justify-between items-start">
                  <h3 className="font-extrabold text-xs text-white uppercase tracking-wider truncate">{p.name}</h3>
                  <span className="text-[10px] font-mono font-bold text-slate-400">Legs: {p.legs}</span>
                </div>

                {/* GROSSE RESTPUNKTE-ANZEIGE */}
                <div className="text-center py-2">
                  <span className="text-4xl font-black font-mono text-white tracking-tight">
                    {isActive ? tempRemainingScore : p.score}
                  </span>
                </div>

                <div className="flex justify-between text-[10px] font-mono text-slate-400 pt-1 border-t border-slate-800/80">
                  <span>3-Dart Avg: <strong className="text-emerald-400">{avg}</strong></span>
                </div>
              </div>
            );
          })}
        </div>

        {/* CURRENT TURN DARTS DISPLAY */}
        <div className="bg-[#120a0e] border border-rose-900/30 rounded-2xl p-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-slate-400 font-bold uppercase">Darts:</span>
            <div className="flex gap-2">
              {[0, 1, 2].map((i) => {
                const dart = currentTurnDarts[i];
                return (
                  <div
                    key={i}
                    className="w-10 h-10 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center font-mono font-black text-xs text-emerald-400"
                  >
                    {dart ? `${dart.multiplier === 3 ? "T" : dart.multiplier === 2 ? "D" : ""}${dart.value}` : "—"}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="text-right">
            <p className="text-[10px] text-slate-400 uppercase font-semibold">Summe</p>
            <p className="text-xl font-black font-mono text-rose-500">{turnSum}</p>
          </div>
        </div>

        {/* CHECKOUT PROMPT */}
        {tempRemainingScore <= 170 && tempRemainingScore >= 2 && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-2.5 text-center">
            <p className="text-[10px] uppercase font-mono font-bold text-emerald-400">
              Checkout Wege: <span className="text-white font-extrabold">{getCheckoutPath(tempRemainingScore, matchConfig.outRule) || "Kein Checkout"}</span>
            </p>
          </div>
        )}
      </main>

      {/* SCORER KEYPAD (Nummern-Pad für Dart-Eingabe) */}
      <footer className="max-w-md w-full mx-auto px-4 space-y-2">
        {/* MULTIPLIER TOGGLES */}
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => setInputMultiplier(1)}
            className={`py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider border transition-all ${
              inputMultiplier === 1
                ? "bg-slate-800 border-slate-600 text-white"
                : "bg-slate-950 border-slate-850 text-slate-400"
            }`}
          >
            Single
          </button>
          <button
            onClick={() => setInputMultiplier(2)}
            className={`py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider border transition-all ${
              inputMultiplier === 2
                ? "bg-emerald-500 border-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20"
                : "bg-slate-950 border-slate-800 text-emerald-400"
            }`}
          >
            Double (D)
          </button>
          <button
            onClick={() => setInputMultiplier(3)}
            className={`py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider border transition-all ${
              inputMultiplier === 3
                ? "bg-rose-600 border-rose-500 text-white shadow-lg shadow-rose-600/20"
                : "bg-slate-950 border-slate-800 text-rose-400"
            }`}
          >
            Triple (T)
          </button>
        </div>

        {/* NUMBERS GRID (1 bis 20 + BULL) */}
        <div className="grid grid-cols-5 gap-1.5">
          {Array.from({ length: 20 }, (_, i) => i + 1).map((num) => (
            <button
              key={num}
              onClick={() => handleThrow(num)}
              className="bg-[#120a0e] hover:bg-rose-600 hover:text-white border border-slate-800 rounded-xl py-3 text-sm font-black font-mono text-slate-200 transition-all active:scale-95"
            >
              {num}
            </button>
          ))}
        </div>

        {/* SPECIAL BUTTONS (0 / Miss, 25 / Bull, Undo) */}
        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            onClick={() => handleThrow(0)}
            className="bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-400 font-bold py-3 rounded-xl text-xs uppercase"
          >
            0 (Miss)
          </button>
          <button
            onClick={() => handleThrow(25)}
            className="bg-slate-900 border border-emerald-500/40 text-emerald-400 font-extrabold py-3 rounded-xl text-xs font-mono uppercase"
          >
            Bull / 25
          </button>
          <button
            onClick={undoLastDart}
            className="bg-slate-950 border border-rose-900/40 text-rose-400 font-bold py-3 rounded-xl text-xs uppercase"
          >
            ⌫ Undo
          </button>
        </div>
      </footer>
    </div>
  );
}
