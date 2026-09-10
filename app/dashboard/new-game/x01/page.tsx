"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

export default function X01ConfigPage() {
  const router = useRouter();
  const [startScore, setStartScore] = useState<number>(501);
  const [checkoutMode, setCheckoutMode] = useState<string>("Double Out");
  const [players, setPlayers] = useState<string[]>(["Spieler 1", "Spieler 2"]);
  const [newPlayerName, setNewPlayerName] = useState<string>("");
  const [botDifficulty, setBotDifficulty] = useState<number>(60);

  const addPlayer = () => {
    if (newPlayerName.trim()) {
      setPlayers([...players, newPlayerName.trim()]);
      setNewPlayerName("");
    }
  };

  const addBot = () => {
    const botName = `Bot (AVG ${botDifficulty})`;
    setPlayers([...players, botName]);
  };

  const removePlayer = (index: number) => {
    if (players.length > 1) {
      setPlayers(players.filter((_, i) => i !== index));
    }
  };

  const startGame = () => {
    const matchId = Math.random().toString(36).substring(2, 9);
    const matchData = {
      matchId,
      gameType: "X01",
      startScore,
      checkoutMode,
      players,
      botDifficulty,
      scores: players.reduce((acc: any, p) => {
        acc[p] = startScore;
        return acc;
      }, {}),
      createdAt: new Date().toISOString(),
    };

    const existingHistory = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    localStorage.setItem("aerodart_match_history", JSON.stringify([matchData, ...existingHistory]));

    router.push(`/dashboard/new-game/x01/${matchId}`);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 font-sans pb-32">
      <header className="px-6 py-4 flex items-center justify-between border-b border-slate-800 bg-slate-900/90 sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 w-auto object-contain" />
        </div>
        <button onClick={() => router.push("/dashboard/matches")} className="text-xs font-mono font-bold text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-xl">
          📜 Matches
        </button>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        <div className="bg-slate-800/90 border border-slate-700/80 rounded-3xl p-6 shadow-xl space-y-6">
          
          <div>
            <h1 className="text-2xl font-black text-white">X01 Match Konfigurator</h1>
            <p className="text-xs text-slate-400 mt-1">Stelle dein Leg individuell zusammen.</p>
          </div>

          {/* Start Score */}
          <div className="space-y-2">
            <label className="text-xs font-mono uppercase text-slate-400 font-bold block">Start Score</label>
            <div className="grid grid-cols-4 gap-2">
              {[301, 501, 701, 1001].map((score) => (
                <button
                  key={score}
                  onClick={() => setStartScore(score)}
                  className={`py-3 rounded-2xl font-black text-sm transition-all border ${
                    startScore === score
                      ? "bg-rose-600 border-rose-500 text-white shadow-lg shadow-rose-950/50"
                      : "bg-slate-900/60 border-slate-700 text-slate-300 hover:bg-slate-700/50"
                  }`}
                >
                  {score}
                </button>
              ))}
            </div>
          </div>

          {/* Checkout Mode */}
          <div className="space-y-2">
            <label className="text-xs font-mono uppercase text-slate-400 font-bold block">Checkout Modus</label>
            <div className="grid grid-cols-3 gap-2">
              {["Straight Out", "Double Out", "Master Out"].map((mode) => (
                <button
                  key={mode}
                  onClick={() => setCheckoutMode(mode)}
                  className={`py-3 rounded-2xl font-bold text-xs transition-all border ${
                    checkoutMode === mode
                      ? "bg-rose-600 border-rose-500 text-white shadow-lg shadow-rose-950/50"
                      : "bg-slate-900/60 border-slate-700 text-slate-300 hover:bg-slate-700/50"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Spieler & Bots */}
          <div className="space-y-3 pt-2 border-t border-slate-700/60">
            <label className="text-xs font-mono uppercase text-slate-400 font-bold block">Spieler & Bots hinzufügen</label>
            
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Spielername eingeben..."
                value={newPlayerName}
                onChange={(e) => setNewPlayerName(e.target.value)}
                className="flex-1 bg-slate-900/80 border border-slate-700 rounded-2xl px-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-rose-500"
              />
              <button onClick={addPlayer} className="bg-slate-700 hover:bg-slate-600 text-white px-5 py-3 rounded-2xl font-bold text-xs transition-all">
                Hinzufügen
              </button>
            </div>

            {/* Bot Add Panel (20 - 120 AVG) */}
            <div className="bg-slate-900/50 p-4 rounded-2xl border border-slate-700/60 space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="font-mono text-slate-300">Bot Stärke (AVG): <strong className="text-rose-400">{botDifficulty}</strong></span>
                <span className="text-[10px] text-slate-500 font-mono">20 - 120</span>
              </div>
              <input
                type="range"
                min="20"
                max="120"
                step="1"
                value={botDifficulty}
                onChange={(e) => setBotDifficulty(Number(e.target.value))}
                className="w-full accent-rose-500 cursor-pointer"
              />
              <button onClick={addBot} className="w-full py-2.5 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 rounded-xl font-bold text-xs transition-all">
                🤖 Bot hinzufügen ({botDifficulty} AVG)
              </button>
            </div>

            {/* Spielerliste */}
            <div className="space-y-2 pt-1">
              {players.map((player, index) => (
                <div key={index} className="flex items-center justify-between bg-slate-900/80 border border-slate-700 px-4 py-3 rounded-2xl">
                  <span className="font-bold text-sm text-white">{player}</span>
                  {players.length > 1 && (
                    <button onClick={() => removePlayer(index)} className="text-rose-400 hover:text-rose-300 text-xs font-mono font-bold">
                      Entfernen
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={startGame}
            className="w-full py-4 bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white font-black text-sm uppercase tracking-wider rounded-2xl shadow-xl transition-all"
          >
            Match starten 🎯
          </button>

        </div>
      </main>

      <BottomNav />
    </div>
  );
}
