"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import { motion } from "framer-motion";
import { useUserPrefs, botDelayMs } from "@/lib/userPrefs";
import { playSound } from "@/lib/sound";
import Celebration, { useCelebration } from "@/components/Celebration";

const BOBS_TARGETS = [
  { id: 1, label: "Double 1", value: 2 },
  { id: 2, label: "Double 2", value: 4 },
  { id: 3, label: "Double 3", value: 6 },
  { id: 4, label: "Double 4", value: 8 },
  { id: 5, label: "Double 5", value: 10 },
  { id: 6, label: "Double 6", value: 12 },
  { id: 7, label: "Double 7", value: 14 },
  { id: 8, label: "Double 8", value: 16 },
  { id: 9, label: "Double 9", value: 18 },
  { id: 10, label: "Double 10", value: 20 },
  { id: 11, label: "Double 11", value: 22 },
  { id: 12, label: "Double 12", value: 24 },
  { id: 13, label: "Double 13", value: 26 },
  { id: 14, label: "Double 14", value: 28 },
  { id: 15, label: "Double 15", value: 30 },
  { id: 16, label: "Double 16", value: 32 },
  { id: 17, label: "Double 17", value: 34 },
  { id: 18, label: "Double 18", value: 36 },
  { id: 19, label: "Double 19", value: 38 },
  { id: 20, label: "Double 20", value: 40 },
  { id: 25, label: "Double Bull", value: 50 },
];

export default function Bobs27MatchPage() {
  const router = useRouter();
  const params = useParams();
  const matchId = params?.matchId as string;

  // 1. Match-Daten direkt aus dem localStorage laden (inkl. der im Konfigurator gewählten Spieler)
  const [matchData, setMatchData] = useState(() => {
    if (typeof window === "undefined") return { players: ["Tim"], matchId: matchId || "default" };
    const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    let match = history.find((m: any) => m.matchId === matchId);
    
    if (!match) {
      match = {
        matchId: matchId || "default",
        players: ["Tim"],
        status: "active",
        gameType: "bobs27",
        rated: false,
      };
      history.push(match);
      localStorage.setItem("aerodart_match_history", JSON.stringify(history));
    } else {
      match.gameType = "bobs27";
      match.rated = false;
    }
    return match;
  });

  // 2. Spieler-Array absichern: Nimmt exakt die Spieler, die übergeben wurden
  const players = matchData?.players && matchData.players.length > 0 ? matchData.players : ["Tim"];

  const [scores, setScores] = useState<{ [key: string]: number }>(() => {
    if (matchData?.scores) return matchData.scores;
    const initial: { [key: string]: number } = {};
    players.forEach((p: string) => {
      initial[p] = 27; // Bob's 27 Startscore
    });
    return initial;
  });

  const [currentTargetIndex, setCurrentTargetIndex] = useState<number>(0);
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);
  const [winner, setWinner] = useState<string | null>(matchData?.winner || null);
  const [eliminatedPlayers, setEliminatedPlayers] = useState<{ [player: string]: boolean }>({});

  const currentTarget = BOBS_TARGETS[currentTargetIndex];
  const currentPlayer = players[activePlayerIndex] || players[0];
  const isBotActive = currentPlayer?.includes("Bot");

  // Persönliche Einstellungen (Sound, Effekte, Bot-Tempo)
  const { prefs } = useUserPrefs();
  const [celebration, celebrate] = useCelebration();

  useEffect(() => {
    if (!winner && isBotActive) {
      const timer = setTimeout(() => {
        simulateBotThrow();
      }, botDelayMs(1400, prefs.botSpeed));
      return () => clearTimeout(timer);
    }
  }, [activePlayerIndex, winner, currentTargetIndex]);

  const simulateBotThrow = () => {
    let avg = 60;
    const matchAvg = currentPlayer.match(/\d+/);
    if (matchAvg) avg = Number(matchAvg[0]);

    const difficultyFactor = 1 - currentTargetIndex * 0.015;
    const hitProbability = Math.max(0.05, (avg / 120) * difficultyFactor);

    let hits = 0;
    for (let i = 0; i < 3; i++) {
      if (Math.random() < hitProbability) {
        hits++;
      }
    }

    processThrow(hits);
  };

  const processThrow = (hits: number) => {
    if (winner) return;

    const currentScore = scores[currentPlayer] ?? 27;
    let pointsChange = 0;

    if (hits > 0) {
      pointsChange = hits * currentTarget.value;
    } else {
      pointsChange = -currentTarget.value; // 0 Treffer: Doppelter Wert wird abgezogen
    }

    const newScore = currentScore + pointsChange;

    if (newScore <= 0) playSound("bust");
    else if (hits === 0) playSound("miss");
    else if (hits === 1) playSound("mark");
    else if (hits === 2) playSound("close");
    else playSound("score100");
    const updatedScores = { ...scores, [currentPlayer]: newScore };
    setScores(updatedScores);

    let newEliminated = { ...eliminatedPlayers };
    if (newScore <= 0) {
      newEliminated[currentPlayer] = true;
      setEliminatedPlayers(newEliminated);
    }

    let nextIndex = (activePlayerIndex + 1) % players.length;

    let loops = 0;
    while (newEliminated[players[nextIndex]] && loops < players.length) {
      nextIndex = (nextIndex + 1) % players.length;
      loops++;
    }

    if (nextIndex === 0) {
      if (currentTargetIndex + 1 >= BOBS_TARGETS.length) {
        finalizeMatch(updatedScores);
        return;
      } else {
        setCurrentTargetIndex((prev) => prev + 1);
      }
    }

    setActivePlayerIndex(nextIndex);
  };

  const finalizeMatch = (finalScores: { [key: string]: number }) => {
    let bestPlayer = players[0];
    let maxScore = -99999;

    players.forEach((p: string) => {
      if ((finalScores[p] || 0) > maxScore) {
        maxScore = finalScores[p];
        bestPlayer = p;
      }
    });

    setWinner(bestPlayer);
    playSound("matchWin");
    celebrate("confetti");

    const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    const updated = history.map((m: any) => {
      if (m.matchId === matchId) {
        return {
          ...m,
          status: "completed",
          winner: bestPlayer,
          scores: finalScores,
          gameType: "bobs27",
          rated: false,
        };
      }
      return m;
    });
    localStorage.setItem("aerodart_match_history", JSON.stringify(updated));
  };

  return (
    <div className="relative flex h-screen w-screen flex-col justify-between overflow-hidden bg-[#05070f] font-sans text-slate-100 antialiased selection:bg-cyan-300 selection:text-slate-950">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 h-[28rem] w-[44rem] -translate-x-1/2 rounded-full bg-indigo-500/15 blur-[120px]" />
      <Celebration event={celebration} />
      <header className="relative z-20 flex shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#05070f]/70 px-6 py-3 backdrop-blur-2xl">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <div className="relative w-28 h-7">
            <Image src="/logo.png" alt="AeroDart Logo" fill className="object-contain object-left" priority />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span role="status" className="rounded-full bg-cyan-400/10 px-4 py-1.5 text-xs font-semibold tabular-nums text-cyan-200 ring-1 ring-inset ring-cyan-300/25">
            BOB'S 27 • Ziel: <strong className="text-white">{currentTarget.label}</strong> ({currentTargetIndex + 1}/21)
          </span>
        </div>

        <button onClick={() => router.push("/dashboard")} className="cursor-pointer rounded-full bg-rose-500/10 px-4 py-1.5 text-xs font-semibold text-rose-200 ring-1 ring-inset ring-rose-300/25 transition-colors hover:bg-rose-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70">
          ✕ Beenden
        </button>
      </header>

      {winner ? (
        <main className="flex-1 max-w-xl w-full mx-auto p-6 flex flex-col items-center justify-center space-y-6 text-center z-10">
          <div className="text-6xl animate-bounce">🏆</div>
          <h1 className="text-3xl font-black text-white tracking-tight">Training beendet!</h1>
          <p className="text-sm text-cyan-300 font-bold">Gewinner: {winner}</p>

          <div className="w-full space-y-3 rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-5 backdrop-blur-2xl">
            <h3 className="border-b border-white/[0.08] pb-2 text-sm font-semibold text-slate-400">Endergebnisse</h3>
            {players.map((p: string) => (
              <div key={p} className="flex items-center justify-between text-sm tabular-nums">
                <span className="text-slate-200">{p}</span>
                <span className="font-bold text-cyan-300">{scores[p] ?? 27} Punkte</span>
              </div>
            ))}
          </div>

          <button onClick={() => router.push("/dashboard")} className="w-full cursor-pointer rounded-full bg-white py-4 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70">
            Zurück zum Dashboard ➔
          </button>
        </main>
      ) : (
        <main className="flex-1 grid grid-cols-12 gap-6 p-6 max-w-6xl mx-auto w-full items-center z-10 overflow-hidden">
          {/* Spielerübersicht links: Zeigt alle Spieler (Tim, Bot 60 etc.) */}
          <div className="col-span-12 lg:col-span-6 flex flex-col gap-3 justify-center h-full">
            <h2 className="mb-1 text-sm font-semibold text-slate-400">Spielerstand</h2>
            <div className={`grid gap-3 ${players.length > 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {players.map((player: string, idx: number) => {
                const isActive = activePlayerIndex === idx;
                const isEliminated = eliminatedPlayers[player];
                return (
                  <div
                    key={player}
                    className={`flex flex-col justify-between rounded-[2rem] border p-5 backdrop-blur-2xl transition-all duration-300 ${
                      isActive
                        ? "border-cyan-300/50 bg-cyan-400/[0.07] shadow-[0_0_40px_rgba(34,211,238,0.12)] ring-1 ring-cyan-300/30"
                        : "border-white/[0.08] bg-[#0a0e1a]/70 opacity-70"
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                      <span className="flex items-center gap-2 text-sm font-bold text-white">
                        {player} {isActive && <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />}
                      </span>
                      {isEliminated && (
                        <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-rose-200 ring-1 ring-inset ring-rose-300/30">Bust / Out</span>
                      )}
                    </div>
                    <div className="flex items-baseline justify-between py-2">
                      <span className="text-xs font-medium text-slate-400">Score:</span>
                      <span className="text-6xl font-black tabular-nums tracking-tighter text-white">
                        {scores[player] ?? 27}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Eingabefeld rechts */}
          <div className="relative col-span-12 flex h-[420px] flex-col justify-between rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-6 shadow-2xl backdrop-blur-2xl lg:col-span-6">
            {isBotActive && (
              <div role="status" className="absolute inset-0 z-20 flex flex-col items-center justify-center space-y-3 rounded-[2rem] bg-[#05070f]/70 backdrop-blur-sm">
                <span className="text-5xl animate-bounce">🤖</span>
                <p className="text-sm font-semibold text-cyan-200">{currentPlayer} wirft auf {currentTarget.label}...</p>
              </div>
            )}

            <div className="space-y-2 text-center">
              <span className="rounded-full bg-cyan-400/10 px-3 py-1 text-xs font-semibold text-cyan-200 ring-1 ring-inset ring-cyan-300/25">
                Aktuelles Ziel
              </span>
              <h2 className="text-2xl font-black text-white">{currentTarget.label}</h2>
              <p className="text-xs text-slate-400">
                Wert pro Treffer: <strong className="text-white">+{currentTarget.value}</strong> | Bei 0 Treffern: <strong className="text-rose-400">-{currentTarget.value}</strong>
              </p>
            </div>

            <div className="space-y-3">
              <label className="block text-center text-sm font-medium text-slate-300">
                Wie viele Darts wurden im Doppel getroffen? (0 - 3)
              </label>

              <div className="grid grid-cols-4 gap-3">
                {[0, 1, 2, 3].map((hits) => (
                  <motion.button
                    key={hits}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => processThrow(hits)}
                    aria-label={`${hits} Treffer`} className={`cursor-pointer rounded-2xl py-5 text-xl font-black tabular-nums ring-1 ring-inset transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 ${
                      hits === 0
                        ? "bg-rose-500/10 text-rose-200 ring-rose-300/25 hover:bg-rose-500/20"
                        : "bg-cyan-400/10 text-cyan-200 ring-cyan-300/25 hover:bg-cyan-400/20"
                    }`}
                  >
                    {hits}
                  </motion.button>
                ))}
              </div>
            </div>

            <div className="border-t border-white/[0.06] pt-2 text-center">
              <p className="text-xs text-slate-500">
                Am Zug: <strong className="text-slate-300">{currentPlayer}</strong>
              </p>
            </div>
          </div>
        </main>
      )}
    </div>
  );
}