"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase";

// Exakte Reihenfolge nach den Bob's 27 Regeln: D1 bis D20, danach Double Bull (25er Ring als Double = 50)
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

  const [matchData, setMatchData] = useState<any>(null);
  const [scores, setScores] = useState<{ [key: string]: number }>({});
  const [currentTargetIndex, setCurrentTargetIndex] = useState<number>(0);
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);
  const [winner, setWinner] = useState<string | null>(null);

  // Historie/Tracking pro Spieler (z. B. Treffer-Statistiken pro Runde)
  const [roundHistory, setRoundHistory] = useState<{ [player: string]: number[] }>({});
  
  // Status für beendete Spieler (falls Score <= 0 und hartes Ende konfiguriert)
  const [eliminatedPlayers, setEliminatedPlayers] = useState<{ [player: string]: boolean }>({});

  useEffect(() => {
    if (matchId) {
      const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
      const match = history.find((m: any) => m.matchId === matchId);
      if (match) {
        setMatchData(match);
        const initialScores: { [key: string]: number } = {};
        match.players.forEach((p: string) => {
          initialScores[p] = 27; // Jeder startet mit 27 Punkten
        });
        setScores(match.scores || initialScores);

        if (match.winner || match.status === "completed") {
          setWinner(match.winner);
        }
      }
    }
  }, [matchId]);

  const currentTarget = BOBS_TARGETS[currentTargetIndex];
  const currentPlayer = matchData?.players[activePlayerIndex];
  const isBotActive = currentPlayer?.includes("Bot");

  // Bot-Logik für Bob's 27 (simuliert realistische Treffer basierend auf dem Bot-AVG)
  useEffect(() => {
    if (matchData && !winner && isBotActive) {
      const timer = setTimeout(() => {
        simulateBotThrow();
      }, 1400);
      return () => clearTimeout(timer);
    }
  }, [matchData, activePlayerIndex, winner, currentTargetIndex]);

  const simulateBotThrow = () => {
    if (!matchData) return;
    let avg = 60;
    const matchAvg = currentPlayer.match(/\d+/);
    if (matchAvg) avg = Number(matchAvg[0]);

    // Wahrscheinlichkeit für Treffer anhand der Bot-Stärke & Schwierigkeit des Ziels (hohe Doppel sind schwerer)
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
    if (winner || !matchData) return;

    const currentScore = scores[currentPlayer] ?? 27;
    let pointsChange = 0;

    if (hits > 0) {
      pointsChange = hits * currentTarget.value;
    } else {
      // 0 Treffer: Doppelter Wert des Ziels wird subtrahiert
      pointsChange = -currentTarget.value;
    }

    const newScore = currentScore + pointsChange;
    const updatedScores = { ...scores, [currentPlayer]: newScore };
    setScores(updatedScores);

    // Prüfen ob Spieler eliminiert ist (Score <= 0 und kein Weiterspielen gewünscht)
    let newEliminated = { ...eliminatedPlayers };
    if (newScore <= 0) {
      newEliminated[currentPlayer] = true;
      setEliminatedPlayers(newEliminated);
    }

    // Nächsten Spieler ermitteln
    let nextIndex = (activePlayerIndex + 1) % matchData.players.length;

    // Überspringe bereits eliminierte Spieler, falls gewünscht
    let loops = 0;
    while (newEliminated[matchData.players[nextIndex]] && loops < matchData.players.length) {
      nextIndex = (nextIndex + 1) % matchData.players.length;
      loops++;
    }

    // Wenn wir wieder beim ersten Spieler sind, ist die Runde für dieses Ziel vorbei -> Nächstes Ziel
    if (nextIndex === 0) {
      if (currentTargetIndex + 1 >= BOBS_TARGETS.length) {
        // Spielende nach Bullseye erreicht!
        finalizeMatch(updatedScores);
        return;
      } else {
        setCurrentTargetIndex((prev) => prev + 1);
      }
    }

    setActivePlayerIndex(nextIndex);
  };

  const finalizeMatch = (finalScores: { [key: string]: number }) => {
    // Ermittle den Gewinner (höchster Score nach allen 21 Zielen)
    let bestPlayer = matchData.players[0];
    let maxScore = -99999;

    matchData.players.forEach((p: string) => {
      if ((finalScores[p] || 0) > maxScore) {
        maxScore = finalScores[p];
        bestPlayer = p;
      }
    });

    setWinner(bestPlayer);

    const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    const updated = history.map((m: any) => {
      if (m.matchId === matchId) {
        return {
          ...m,
          status: "completed",
          winner: bestPlayer,
          scores: finalScores,
        };
      }
      return m;
    });
    localStorage.setItem("aerodart_match_history", JSON.stringify(updated));

    // Supabase Aktualisierung falls User eingeloggt
    if (matchData.userId) {
      supabase
        .from("matches")
        .update({ status: "completed", winner: bestPlayer })
        .eq("match_id", matchId)
        .then();
    }
  };

  if (!matchData) {
    return (
      <div className="h-screen bg-[#030408] text-slate-100 flex items-center justify-center font-mono">
        <span className="w-4 h-4 rounded-full bg-cyan-400 animate-ping mr-3" /> Lade Bob's 27 Training...
      </div>
    );
  }

  return (
    <div className="h-screen w-screen bg-[#030408] text-slate-100 font-sans flex flex-col justify-between overflow-hidden relative selection:bg-cyan-500 selection:text-black">
      
      {/* Background Blobs */}
      <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] bg-cyan-600/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[140px] pointer-events-none" />

      {/* Header */}
      <header className="px-6 py-3 flex items-center justify-between border-b border-white/[0.08] bg-[#030408]/80 backdrop-blur-3xl shrink-0 z-20">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <div className="relative w-28 h-7">
            <Image src="/logo.png" alt="AeroDart Logo" fill className="object-contain object-left" priority />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 text-xs font-mono font-bold px-4 py-1.5 rounded-full uppercase">
            BOB'S 27 • Ziel: <strong className="text-white">{currentTarget.label}</strong> ({currentTargetIndex + 1}/21)
          </span>
        </div>

        <button onClick={() => router.push("/dashboard")} className="text-xs font-semibold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-3 py-1.5 rounded-xl hover:bg-cyan-500/20 cursor-pointer">
          ✕ Beenden
        </button>
      </header>

      {/* Gewinner-Modal / Screen */}
      {winner ? (
        <main className="flex-1 max-w-xl w-full mx-auto p-6 flex flex-col items-center justify-center space-y-6 text-center z-10">
          <div className="text-6xl animate-bounce">🏆</div>
          <h1 className="text-3xl font-black text-white tracking-tight">Training beendet!</h1>
          <p className="text-sm text-cyan-300 font-bold">Gewinner: {winner}</p>

          <div className="w-full bg-white/[0.03] border border-white/10 rounded-3xl p-5 space-y-3 backdrop-blur-xl">
            <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 border-b border-white/10 pb-2">Endergebnisse</h3>
            {matchData.players.map((p: string) => (
              <div key={p} className="flex justify-between items-center text-sm font-mono">
                <span className="text-slate-200">{p}</span>
                <span className="text-cyan-400 font-bold">{scores[p] ?? 27} Punkte</span>
              </div>
            ))}
          </div>

          <button onClick={() => router.push("/dashboard")} className="w-full py-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black rounded-2xl uppercase tracking-wider text-xs transition-all shadow-lg cursor-pointer">
            Zurück zum Dashboard ➔
          </button>
        </main>
      ) : (
        <main className="flex-1 grid grid-cols-12 gap-6 p-6 max-w-6xl mx-auto w-full items-center z-10 overflow-hidden">
          
          {/* Linke Spalte: Spieler-Karten & Live Stand */}
          <div className="col-span-12 lg:col-span-6 flex flex-col gap-3 justify-center h-full">
            <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400 mb-1">Spielerstand</h2>
            <div className={`grid gap-3 ${matchData.players.length > 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {matchData.players.main || matchData.players.map((player: string, idx: number) => {
                const isActive = activePlayerIndex === idx;
                const isEliminated = eliminatedPlayers[player];
                return (
                  <div
                    key={player}
                    className={`p-5 rounded-3xl border flex flex-col justify-between backdrop-blur-2xl transition-all duration-300 ${
                      isActive
                        ? "bg-cyan-950/30 border-cyan-400 ring-2 ring-cyan-500/30 shadow-[0_0_40px_rgba(34,211,238,0.15)]"
                        : "bg-white/[0.02] border-white/[0.08] opacity-70"
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                      <span className="font-extrabold text-sm text-white uppercase tracking-wider flex items-center gap-2">
                        {player} {isActive && <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />}
                      </span>
                      {isEliminated && (
                        <span className="text-[10px] bg-rose-500/20 text-rose-300 border border-rose-500/40 px-2 py-0.5 rounded-md font-mono">Bust / Out</span>
                      )}
                    </div>
                    <div className="flex items-baseline justify-between py-2">
                      <span className="text-xs font-mono text-slate-400">Score:</span>
                      <span className="text-6xl font-black font-mono tracking-tighter text-white">
                        {scores[player] ?? 27}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Rechte Spalte: Eingabefeld für Treffer (0 bis 3 Darts) */}
          <div className="col-span-12 lg:col-span-6 bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between h-[420px] shadow-2xl relative">
            
            {isBotActive && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-20 rounded-3xl flex flex-col items-center justify-center space-y-3">
                <span className="text-5xl animate-bounce">🤖</span>
                <p className="text-sm font-mono font-bold text-cyan-300">{currentPlayer} wirft auf {currentTarget.label}...</p>
              </div>
            )}

            <div className="space-y-2 text-center">
              <span className="text-[10px] font-mono text-cyan-400 uppercase tracking-widest bg-cyan-500/10 px-3 py-1 rounded-full border border-cyan-500/20">
                Aktuelles Ziel
              </span>
              <h2 className="text-2xl font-black text-white">{currentTarget.label}</h2>
              <p className="text-xs text-slate-400">
                Wert pro Treffer: <strong className="text-white">+{currentTarget.value}</strong> | Bei 0 Treffern: <strong className="text-rose-400">-{currentTarget.value}</strong>
              </p>
            </div>

            <div className="space-y-3">
              <label className="text-xs font-mono font-bold text-slate-300 uppercase tracking-widest block text-center">
                Wie viele Darts wurden im Doppel getroffen? (0 - 3)
              </label>

              <div className="grid grid-cols-4 gap-3">
                {[0, 1, 2, 3].map((hits) => (
                  <motion.button
                    key={hits}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => processThrow(hits)}
                    className={`py-5 rounded-2xl font-mono font-black text-xl border transition-all cursor-pointer ${
                      hits === 0
                        ? "bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500/20"
                        : "bg-cyan-500/10 border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/20 shadow-[0_0_20px_rgba(34,211,238,0.1)]"
                    }`}
                  >
                    {hits}
                  </motion.button>
                ))}
              </div>
            </div>

            <div className="text-center pt-2 border-t border-white/[0.06]">
              <p className="text-[11px] text-slate-500 font-mono">
                Am Zug: <strong className="text-slate-300">{currentPlayer}</strong>
              </p>
            </div>

          </div>

        </main>
      )}
    </div>
  );
}