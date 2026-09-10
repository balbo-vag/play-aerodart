"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import BottomNav from "@/components/BottomNav";

export default function X01MatchPage() {
  const router = useRouter();
  const params = useParams();
  const matchId = params?.matchId as string;

  const [startScore, setStartScore] = useState<number>(501);
  const [players, setPlayers] = useState<string[]>([]);
  const [scores, setScores] = useState<{ [key: string]: number }>({});
  const [currentTurnInput, setCurrentTurnInput] = useState<string>("");
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);
  const [winner, setWinner] = useState<string | null>(null);

  // Match aus localStorage laden anhand der matchId in der URL
  useEffect(() => {
    if (matchId) {
      const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
      const existingMatch = history.find((m: any) => m.matchId === matchId);
      if (existingMatch) {
        setStartScore(existingMatch.startScore || 501);
        setPlayers(existingMatch.players || []);
        setScores(existingMatch.scores || {});
        setWinner(existingMatch.winner || null);
      }
    }
  }, [matchId]);

  const handleKeyPad = (val: string) => {
    if (winner) return;
    if (val === "DEL") {
      setCurrentTurnInput((prev) => prev.slice(0, -1));
    } else if (val === "ENTER") {
      submitScore();
    } else {
      if (currentTurnInput.length >= 3) return;
      setCurrentTurnInput((prev) => prev + val);
    }
  };

  const submitScore = () => {
    if (!currentTurnInput || winner || players.length === 0) return;
    const points = parseInt(currentTurnInput, 10);
    if (isNaN(points) || points > 180 || points < 0) {
      alert("Bitte gib einen gültigen Wert zwischen 0 und 180 ein.");
      setCurrentTurnInput("");
      return;
    }

    const currentPlayer = players[activePlayerIndex];
    const currentScore = scores[currentPlayer];
    const newScore = currentScore - points;

    let isValidCheckout = true;
    if (newScore < 0 || newScore === 1) {
      isValidCheckout = false;
    }

    let updatedScores = { ...scores };
    let matchWon = false;

    if (newScore === 0 && isValidCheckout) {
      updatedScores[currentPlayer] = 0;
      setWinner(currentPlayer);
      matchWon = true;
    } else if (isValidCheckout) {
      updatedScores[currentPlayer] = newScore;
    }

    setScores(updatedScores);
    setCurrentTurnInput("");

    // In localStorage aktualisieren
    const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    const updatedHistory = history.map((m: any) => {
      if (m.matchId === matchId) {
        return {
          ...m,
          scores: updatedScores,
          winner: matchWon ? currentPlayer : null
        };
      }
      return m;
    });
    localStorage.setItem("aerodart_match_history", JSON.stringify(updatedHistory));

    if (!matchWon) {
      setActivePlayerIndex((prev) => (prev + 1) % players.length);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-28">
      <header className="px-6 py-4 flex items-center justify-between border-b border-rose-950/40 bg-[#0a0708]/85 sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center cursor-pointer py-1" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 md:h-12 w-auto object-contain" />
        </div>
        <button
          onClick={() => router.push("/dashboard/matches")}
          className="text-xs font-mono font-bold text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-xl"
        >
          📜 Matches
        </button>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {/* STATS AVAILABLE - Farbiger Rahmen */}
        <div className="relative p-[2px] rounded-3xl bg-gradient-to-r from-amber-500 via-rose-500 to-purple-600 shadow-xl">
          <div className="bg-[#120a0e] rounded-[22px] p-5 flex flex-col md:flex-row items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                  Stats Available
                </span>
                <span className="text-xs font-mono text-slate-400">Lobby: {matchId ? matchId.substring(0, 8) : ""}</span>
              </div>
              <h2 className="text-xl font-black text-white mt-1 uppercase">X01 ({startScore})</h2>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => router.push("/dashboard/new-game/x01")}
                className="px-4 py-2 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 font-bold text-xs rounded-xl transition-all"
              >
                + Neues Setup
              </button>
            </div>
          </div>
        </div>

        {/* Scoreboard Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {players.map((player, idx) => {
            const isActive = activePlayerIndex === idx && !winner;
            return (
              <div
                key={player}
                className={`p-6 rounded-3xl border transition-all flex flex-col justify-between ${
                  isActive
                    ? "bg-rose-950/20 border-rose-500 shadow-lg shadow-rose-950/30 ring-1 ring-rose-500/50"
                    : "bg-[#120a0e] border-rose-950/80 opacity-80"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-300 uppercase tracking-wide truncate max-w-[150px]">
                    {player} {isActive && " 👈"}
                  </span>
                  <span className="text-[10px] font-mono text-slate-500">P{idx + 1}</span>
                </div>

                <div className="my-6 text-center">
                  <span className="text-5xl font-black font-mono tracking-tighter text-white">
                    {scores[player] !== undefined ? scores[player] : startScore}
                  </span>
                </div>

                {winner === player && (
                  <div className="bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold text-center py-2 rounded-xl text-xs uppercase tracking-wider animate-bounce">
                    Gewinner! 👑
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Keypad & Input Area */}
        {!winner ? (
          <div className="bg-[#120a0e] border border-rose-950/80 rounded-3xl p-6 max-w-md mx-auto space-y-4 shadow-xl">
            <div className="text-center space-y-1">
              <p className="text-xs text-slate-400 uppercase font-mono">Aktueller Wurf von</p>
              <p className="text-lg font-black text-rose-400 uppercase">{players[activePlayerIndex]}</p>
              <div className="h-12 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-center text-2xl font-black font-mono text-white tracking-widest mt-2">
                {currentTurnInput || "0"}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9", "DEL", "0", "ENTER"].map((btn) => (
                <button
                  key={btn}
                  onClick={() => handleKeyPad(btn)}
                  className={`py-3.5 rounded-xl font-black text-sm transition-all ${
                    btn === "ENTER"
                      ? "bg-rose-600 hover:bg-rose-500 text-white col-span-1 shadow-lg shadow-rose-950/50"
                      : btn === "DEL"
                      ? "bg-slate-900 border border-slate-800 text-rose-400 hover:bg-slate-800"
                      : "bg-slate-900 border border-slate-800 text-white hover:bg-slate-800"
                  }`}
                >
                  {btn}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-[#120a0e] border border-amber-500/50 rounded-3xl p-8 text-center space-y-4 max-w-md mx-auto">
            <span className="text-4xl">🏆</span>
            <h3 className="text-xl font-black text-white uppercase">Match beendet!</h3>
            <p className="text-xs text-slate-400">Gewinner des Matches ist <span className="text-amber-400 font-bold">{winner}</span>.</p>
            <button
              onClick={() => router.push("/dashboard/new-game/x01")}
              className="w-full py-3.5 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all"
            >
              Neues Spiel konfigurieren 🎯
            </button>
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
