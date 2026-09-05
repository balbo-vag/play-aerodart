"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";

interface Player {
  id: string;
  name: string;
  score: number;
  legs: number;
  sets: number;
  dartsThrown: number;
  totalPoints: number;
  isBot?: boolean;
  botLevel?: string;
}

interface DartInput {
  value: number;
  multiplier: 1 | 2 | 3;
}

export default function GameScorerPage() {
  const router = useRouter();

  const [matchConfig, setMatchConfig] = useState<any>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);
  const [currentTurnDarts, setCurrentTurnDarts] = useState<DartInput[]>([]);
  const [inputMultiplier, setInputMultiplier] = useState<1 | 2 | 3>(1);
  const [announcement, setAnnouncement] = useState<string>("");
  const [isBotThinking, setIsBotThinking] = useState(false);

  useEffect(() => {
    const savedConfig = localStorage.getItem("aerodart_active_match");
    if (!savedConfig) {
      router.push("/dashboard/new-game");
      return;
    }

    const config = JSON.parse(savedConfig);
    setMatchConfig(config);

    const startScore = config.x01Score || 501;
    const initialPlayers: Player[] = [
      { id: "1", name: "Du", score: startScore, legs: 0, sets: 0, dartsThrown: 0, totalPoints: 0, isBot: false },
    ];

    if (config.opponentType === "bot") {
      initialPlayers.push({
        id: "2",
        name: `Bot (${config.botLevel || "Medium"})`,
        score: startScore,
        legs: 0,
        sets: 0,
        dartsThrown: 0,
        totalPoints: 0,
        isBot: true,
        botLevel: config.botLevel || "medium",
      });
    } else if (config.opponentType === "local") {
      initialPlayers.push({ id: "2", name: "Spieler 2", score: startScore, legs: 0, sets: 0, dartsThrown: 0, totalPoints: 0, isBot: false });
    }

    setPlayers(initialPlayers);
  }, [router]);

  const activePlayer = players[activePlayerIndex];

  // AUTOMATISCHER BOT-WURF LOGIK
  useEffect(() => {
    if (activePlayer && activePlayer.isBot && !isBotThinking) {
      setIsBotThinking(true);
      setAnnouncement("🤖 Bot überlegt...");

      setTimeout(() => {
        executeBotTurn();
      }, 1400);
    }
  }, [activePlayerIndex, players]);

  // Simuliert die Würfe des Bots basierend auf seiner Stärke
  const executeBotTurn = () => {
    if (!activePlayer) return;

    let targetAvg = 55;
    if (activePlayer.botLevel === "easy") targetAvg = 35;
    if (activePlayer.botLevel === "hard") targetAvg = 75;
    if (activePlayer.botLevel === "pro") targetAvg = 95;

    // Erzeuge Zufallsscore um den Ziel-Average
    const variation = (Math.random() - 0.5) * 30;
    let turnSum = Math.round(targetAvg + variation);

    // Kann nicht mehr werfen als verbleibende Punkte
    if (turnSum > activePlayer.score) {
      turnSum = Math.min(activePlayer.score, 40); // Vorsichtigerer Checkout Versuch
    }

    // Wenn der Bot im Checkout-Bereich ist
    if (activePlayer.score <= 40 && activePlayer.score % 2 === 0) {
      // 40% Chance bei Medium zu checken
      if (Math.random() < 0.5) turnSum = activePlayer.score;
    }

    const isBust = activePlayer.score - turnSum < 0 || activePlayer.score - turnSum === 1;
    const finalTurnSum = isBust ? 0 : turnSum;

    setAnnouncement(`🤖 Bot wirft ${finalTurnSum} Punkte!`);

    setTimeout(() => {
      setIsBotThinking(false);
      if (activePlayer.score - finalTurnSum === 0) {
        setAnnouncement("🤖 BOT HAT DAS LEG GEWONNEN!");
        setTimeout(() => finishLeg(activePlayerIndex), 1500);
      } else {
        nextTurn(finalTurnSum, 3, isBust);
      }
    }, 1200);
  };

  const handleThrow = (val: number) => {
    if (currentTurnDarts.length >= 3 || !activePlayer || activePlayer.isBot) return;

    let mult = inputMultiplier;
    if (val === 25 && mult === 3) mult = 2;

    const newDart: DartInput = { value: val, multiplier: mult };
    const newTurnDarts = [...currentTurnDarts, newDart];
    setCurrentTurnDarts(newTurnDarts);
    setInputMultiplier(1);

    const turnSum = newTurnDarts.reduce((acc, d) => acc + d.value * d.multiplier, 0);
    const remainingScore = activePlayer.score - turnSum;

    let isBust = false;
    if (matchConfig?.mode === "X01") {
      if (remainingScore < 0 || remainingScore === 1) isBust = true;
      else if (remainingScore === 0 && matchConfig?.outRule === "double" && mult !== 2) isBust = true;
    }

    if (isBust) {
      setAnnouncement("BUST / ÜBERWORFEN!");
      setTimeout(() => nextTurn(0, 3, true), 1200);
      return;
    }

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

      {/* SCORE BOARD DISPLAY */}
      <main className="max-w-md w-full mx-auto px-4 py-3 space-y-4 flex-1 flex flex-col justify-center">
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
                    {p.isBot ? "🤖 Bot wirft" : "Am Wurf"}
                  </span>
                )}

                <div className="flex justify-between items-start">
                  <h3 className="font-extrabold text-xs text-white uppercase tracking-wider truncate">{p.name}</h3>
                  <span className="text-[10px] font-mono font-bold text-slate-400">Legs: {p.legs}</span>
                </div>

                <div className="text-center py-2">
                  <span className="text-4xl font-black font-mono text-white tracking-tight">
                    {isActive && !p.isBot ? tempRemainingScore : p.score}
                  </span>
                </div>

                <div className="flex justify-between text-[10px] font-mono text-slate-400 pt-1 border-t border-slate-800/80">
                  <span>3-Dart Avg: <strong className="text-emerald-400">{avg}</strong></span>
                </div>
              </div>
            );
          })}
        </div>

        {/* DARTS ANZEIGE (Für menschlichen Spieler) */}
        {!activePlayer.isBot && (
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
        )}
      </main>

      {/* KEYPAD (Sperrt Tasten während Bot am Wurf ist) */}
      <footer className={`max-w-md w-full mx-auto px-4 space-y-2 ${activePlayer.isBot ? "opacity-30 pointer-events-none" : ""}`}>
        <div className="grid grid-cols-3 gap-2">
          <button
            onClick={() => setInputMultiplier(1)}
            className={`py-2 rounded-xl text-xs font-extrabold uppercase border ${
              inputMultiplier === 1 ? "bg-slate-800 border-slate-600 text-white" : "bg-slate-950 border-slate-850 text-slate-400"
            }`}
          >
            Single
          </button>
          <button
            onClick={() => setInputMultiplier(2)}
            className={`py-2 rounded-xl text-xs font-extrabold uppercase border ${
              inputMultiplier === 2 ? "bg-emerald-500 text-slate-950 font-bold" : "bg-slate-950 border-slate-800 text-emerald-400"
            }`}
          >
            Double (D)
          </button>
          <button
            onClick={() => setInputMultiplier(3)}
            className={`py-2 rounded-xl text-xs font-extrabold uppercase border ${
              inputMultiplier === 3 ? "bg-rose-600 text-white font-bold" : "bg-slate-950 border-slate-800 text-rose-400"
            }`}
          >
            Triple (T)
          </button>
        </div>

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

        <div className="grid grid-cols-3 gap-2 pt-1">
          <button onClick={() => handleThrow(0)} className="bg-slate-950 border border-slate-800 text-slate-400 font-bold py-3 rounded-xl text-xs uppercase">
            0 (Miss)
          </button>
          <button onClick={() => handleThrow(25)} className="bg-slate-900 border border-emerald-500/40 text-emerald-400 font-extrabold py-3 rounded-xl text-xs font-mono uppercase">
            Bull / 25
          </button>
          <button onClick={() => setCurrentTurnDarts((prev) => prev.slice(0, -1))} className="bg-slate-950 border border-rose-900/40 text-rose-400 font-bold py-3 rounded-xl text-xs uppercase">
            ⌫ Undo
          </button>
        </div>
      </footer>
    </div>
  );
}
