"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

export default function X01SetupPage() {
  const router = useRouter();
  const [startScore, setStartScore] = useState<number>(501);
  const [checkoutMode, setCheckoutMode] = useState<"Double Out" | "Single Out" | "Master Out">("Double Out");
  const [players, setPlayers] = useState<string[]>(["Spieler 1"]);
  const [newPlayerName, setNewPlayerName] = useState<string>("");

  const addPlayer = () => {
    if (!newPlayerName.trim()) return;
    setPlayers([...players, newPlayerName.trim()]);
    setNewPlayerName("");
  };

  const removePlayer = (index: number) => {
    if (players.length <= 1) return;
    setPlayers(players.filter((_, i) => i !== index));
  };

  const startGame = () => {
    const initialScores: { [key: string]: number } = {};
    players.forEach((p) => {
      initialScores[p] = startScore;
    });

    // Hier wird JETZT (beim Klick auf Start) die Match-ID generiert!
    const randomLobbyId = Math.random().toString(36).substring(2, 10) + Date.now().toString(36);

    const newMatchObj = {
      matchId: randomLobbyId,
      date: new Date().toLocaleDateString() + " " + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      startScore,
      checkoutMode,
      players,
      scores: initialScores,
      winner: null
    };

    // In localStorage speichern
    const existingHistory = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    localStorage.setItem("aerodart_match_history", JSON.stringify([newMatchObj, ...existingHistory]));

    // Weiterleitung in die aktive Match-Lobby mit genau dieser ID
    router.push(`/dashboard/new-game/x01/${randomLobbyId}`);
  };

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-28">
      <header className="px-6 py-4 flex items-center justify-between border-b border-rose-950/40 bg-[#0a0708]/85 sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center cursor-pointer py-1" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 md:h-12 w-auto object-contain" />
        </div>
        <button
          onClick={() => router.push("/dashboard/new-game")}
          className="text-xs font-mono font-bold text-slate-400 hover:text-rose-400 bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl"
        >
          ← SPIELMODI
        </button>
      </header>

      <main className="max-w-lg mx-auto px-4 py-8 space-y-6">
        <div className="bg-[#120a0e] border border-rose-950/80 rounded-3xl p-6 shadow-xl space-y-6">
          <div>
            <h1 className="text-xl font-black uppercase tracking-wider text-white">X01 - Spielkonfiguration</h1>
            <p className="text-xs text-slate-400 mt-1">Lege die Regeln fest und füge Spieler hinzu. Die Lobby wird beim Start erstellt.</p>
          </div>
          
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase text-slate-400">Start-Score</label>
            <div className="grid grid-cols-3 gap-2">
              {[301, 501, 701].map((score) => (
                <button
                  key={score}
                  onClick={() => setStartScore(score)}
                  className={`py-3 rounded-xl font-black text-sm transition-all ${
                    startScore === score
                      ? "bg-rose-600 text-white shadow-lg shadow-rose-900/40 ring-2 ring-rose-400/50"
                      : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  {score}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase text-slate-400">Checkout-Modus</label>
            <div className="grid grid-cols-3 gap-2">
              {(["Double Out", "Single Out", "Master Out"] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setCheckoutMode(mode)}
                  className={`py-2 px-1 rounded-xl font-bold text-[11px] transition-all ${
                    checkoutMode === mode
                      ? "bg-rose-600 text-white shadow-md"
                      : "bg-slate-900 border border-slate-800 text-slate-400"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-xs font-bold uppercase text-slate-400">Spieler hinzufügen</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newPlayerName}
                onChange={(e) => setNewPlayerName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addPlayer()}
                placeholder="Spielername..."
                className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-rose-500"
              />
              <button
                onClick={addPlayer}
                className="bg-rose-600 hover:bg-rose-500 text-white font-bold px-4 py-2.5 rounded-xl text-sm transition-all"
              >
                +
              </button>
            </div>

            <div className="space-y-2 pt-2">
              {players.map((p, idx) => (
                <div key={idx} className="flex items-center justify-between bg-slate-900/60 border border-slate-800/80 px-4 py-2.5 rounded-xl">
                  <span className="text-sm font-medium text-white">🎯 {p}</span>
                  {players.length > 1 && (
                    <button onClick={() => removePlayer(idx)} className="text-rose-500 text-xs font-bold hover:text-rose-400">
                      Entfernen
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={startGame}
            className="w-full py-4 bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white font-black uppercase tracking-wider rounded-2xl shadow-xl shadow-rose-950/50 transition-all text-sm mt-4"
          >
            Spiel starten & Lobby erstellen 🚀
          </button>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
