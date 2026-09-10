"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

export default function X01SetupPage() {
  const router = useRouter();
  
  const [startScore, setStartScore] = useState<number | string>(501);
  const [customScore, setCustomScore] = useState<string>("");
  const [checkoutMode, setCheckoutMode] = useState<"Double Out" | "Single Out" | "Master Out">("Double Out");
  const [inMode, setInMode] = useState<"Straight In" | "Double In" | "Master In">("Straight In");
  
  const [gameModeType, setGameModeType] = useState<"local" | "bot">("local");
  const [botDifficulty, setBotDifficulty] = useState<number>(50); // Average 20-100
  
  // Match Mode: Legs vs Sets
  const [matchModeType, setMatchModeType] = useState<"legs" | "sets">("legs");
  const [targetLegsOrSets, setTargetLegsOrSets] = useState<number>(3); // First to X
  const [matchType, setMatchType] = useState<"firstTo" | "bestOf">("firstTo");

  // Bull Modus & Bull Off
  const [bullMode, setBullMode] = useState<"25/50" | "50/50">("25/50");
  const [bullOff, setBullOff] = useState<boolean>(true);

  // Spieler (bis zu 8)
  const [players, setPlayers] = useState<string[]>(["Spieler 1", "Spieler 2"]);
  const [newPlayerName, setNewPlayerName] = useState<string>("");

  const addPlayer = () => {
    if (!newPlayerName.trim() || players.length >= 8) return;
    if (gameModeType === "bot" && players.length >= 7) return;
    setPlayers([...players, newPlayerName.trim()]);
    setNewPlayerName("");
  };

  const removePlayer = (index: number) => {
    if (players.length <= 1) return;
    setPlayers(players.filter((_, i) => i !== index));
  };

  const startGame = () => {
    const finalScore = startScore === "custom" ? parseInt(customScore, 10) || 501 : Number(startScore);
    let finalPlayers = [...players];

    if (gameModeType === "bot") {
      finalPlayers.push(`Bot (${botDifficulty} Avg)`);
    }

    const initialScores: { [key: string]: number } = {};
    finalPlayers.forEach((p) => {
      initialScores[p] = finalScore;
    });

    const randomLobbyId = Math.random().toString(36).substring(2, 10) + Date.now().toString(36);

    const newMatchObj = {
      matchId: randomLobbyId,
      date: new Date().toLocaleDateString() + " " + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      startScore: finalScore,
      checkoutMode,
      inMode,
      bullMode,
      bullOff,
      matchModeType,
      targetLegsOrSets,
      matchType,
      gameType: gameModeType,
      botDifficulty,
      players: finalPlayers,
      scores: initialScores,
      legsWon: Object.fromEntries(finalPlayers.map(p => [p, 0])),
      setsWon: Object.fromEntries(finalPlayers.map(p => [p, 0])),
      winner: null
    };

    const existingHistory = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    localStorage.setItem("aerodart_match_history", JSON.stringify([newMatchObj, ...existingHistory]));

    router.push(`/dashboard/new-game/x01/${randomLobbyId}`);
  };

  return (
    <div className="min-h-screen bg-[#0f0b0e] text-slate-100 font-sans pb-32">
      <header className="px-6 py-4 flex items-center justify-between border-b border-rose-900/30 bg-[#0f0b0e]/90 sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center cursor-pointer py-1" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 md:h-12 w-auto object-contain" />
        </div>
        <button
          onClick={() => router.push("/dashboard/new-game")}
          className="text-xs font-mono font-bold text-slate-300 hover:text-rose-400 bg-slate-900 border border-slate-700 px-3 py-2 rounded-xl transition-all"
        >
          ← MODI WÄHLEN
        </button>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-8 space-y-6">
        <div>
          <span className="text-[10px] font-mono font-bold tracking-widest text-rose-500 uppercase">Profi Setup</span>
          <h1 className="text-2xl md:text-3xl font-black uppercase tracking-wider text-white">X01 Match Konfiguration</h1>
          <p className="text-xs text-slate-400 mt-1">Konfiguriere bis zu 8 Spieler, Modus, Regeln und Bot-Stärke.</p>
        </div>

        <div className="bg-[#181116] border border-rose-950/80 rounded-3xl p-6 md:p-8 shadow-2xl space-y-6">
          
          {/* GEGNER TYP */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Gegner-Modus</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setGameModeType("local")}
                className={`py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider transition-all ${
                  gameModeType === "local" ? "bg-rose-600 text-white shadow-lg shadow-rose-950 ring-2 ring-rose-400/50" : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
                }`}
              >
                👥 Lokal (Multiplayer)
              </button>
              <button
                onClick={() => setGameModeType("bot")}
                className={`py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider transition-all ${
                  gameModeType === "bot" ? "bg-rose-600 text-white shadow-lg shadow-rose-950 ring-2 ring-rose-400/50" : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
                }`}
              >
                🤖 Gegen Bot spielen
              </button>
            </div>
          </div>

          {gameModeType === "bot" && (
            <div className="space-y-2 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
              <div className="flex justify-between text-xs font-bold">
                <span className="text-slate-300">Bot Stärke (Average):</span>
                <span className="text-rose-400 font-mono text-sm">{botDifficulty} Ø</span>
              </div>
              <input
                type="range"
                min="20"
                max="100"
                value={botDifficulty}
                onChange={(e) => setBotDifficulty(Number(e.target.value))}
                className="w-full accent-rose-600 cursor-pointer"
              />
            </div>
          )}

          {/* START SCORE */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Start-Score</label>
            <div className="grid grid-cols-3 md:grid-cols-6 gap-2">
              {[170, 301, 501, 701, 901].map((score) => (
                <button
                  key={score}
                  onClick={() => { setStartScore(score); setCustomScore(""); }}
                  className={`py-3 rounded-2xl font-black text-xs transition-all ${
                    startScore === score ? "bg-rose-600 text-white shadow-md ring-2 ring-rose-400/50" : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  {score}
                </button>
              ))}
              <button
                onClick={() => setStartScore("custom")}
                className={`py-3 rounded-2xl font-black text-xs transition-all ${
                  startScore === "custom" ? "bg-rose-600 text-white shadow-md ring-2 ring-rose-400/50" : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
                }`}
              >
                Individuell
              </button>
            </div>
            {startScore === "custom" && (
              <input
                type="number"
                placeholder="z.B. 401"
                value={customScore}
                onChange={(e) => setCustomScore(e.target.value)}
                className="w-full mt-2 bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-rose-500"
              />
            )}
          </div>

          {/* IN / OUT MODUS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300">In-Modus</label>
              <div className="grid grid-cols-3 gap-1">
                {(["Straight In", "Double In", "Master In"] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setInMode(m)}
                    className={`py-2 px-1 rounded-xl font-bold text-[10px] transition-all ${
                      inMode === m ? "bg-rose-600 text-white" : "bg-slate-900 border border-slate-800 text-slate-400"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Checkout (Out-Modus)</label>
              <div className="grid grid-cols-3 gap-1">
                {(["Double Out", "Single Out", "Master Out"] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setCheckoutMode(m)}
                    className={`py-2 px-1 rounded-xl font-bold text-[10px] transition-all ${
                      checkoutMode === m ? "bg-rose-600 text-white" : "bg-slate-900 border border-slate-800 text-slate-400"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* MATCH MODE & BULL SETTINGS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-rose-950/50">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Match-Modus</label>
              <div className="flex gap-2">
                <select
                  value={matchModeType}
                  onChange={(e) => setMatchModeType(e.target.value as any)}
                  className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="legs">Legs</option>
                  <option value="sets">Sets</option>
                </select>
                <select
                  value={matchType}
                  onChange={(e) => setMatchType(e.target.value as any)}
                  className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                >
                  <option value="firstTo">First to</option>
                  <option value="bestOf">Best of</option>
                </select>
                <input
                  type="number"
                  min="1"
                  max="11"
                  value={targetLegsOrSets}
                  onChange={(e) => setTargetLegsOrSets(Number(e.target.value))}
                  className="w-16 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-center text-white"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Bull-Modus & Ausgleich</label>
              <div className="flex gap-2">
                <button
                  onClick={() => setBullMode(bullMode === "25/50" ? "50/50" : "25/50")}
                  className="flex-1 py-2 bg-slate-900 border border-slate-800 rounded-xl text-xs font-bold text-slate-300"
                >
                  Bull: {bullMode}
                </button>
                <button
                  onClick={() => setBullOff(!bullOff)}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                    bullOff ? "bg-rose-600/20 border border-rose-500 text-rose-300" : "bg-slate-900 border border-slate-800 text-slate-500"
                  }`}
                >
                  Bull-Off: {bullOff ? "An" : "Aus"}
                </button>
              </div>
            </div>
          </div>

          {/* SPIELER VERWALTEN (Bis zu 8) */}
          <div className="space-y-3 pt-2 border-t border-rose-950/50">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300">Spieler (Max. 8)</label>
              <span className="text-[10px] font-mono text-slate-500">{players.length}/8 Spieler</span>
            </div>
            
            {players.length < 8 && (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newPlayerName}
                  onChange={(e) => setNewPlayerName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addPlayer()}
                  placeholder="Spielername..."
                  className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-rose-500"
                />
                <button
                  onClick={addPlayer}
                  className="bg-rose-600 hover:bg-rose-500 text-white font-black px-4 py-2.5 rounded-xl text-sm transition-all"
                >
                  +
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {players.map((p, idx) => (
                <div key={idx} className="flex items-center justify-between bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl">
                  <span className="text-xs font-bold text-white">🎯 {p}</span>
                  {players.length > 1 && (
                    <button onClick={() => removePlayer(idx)} className="text-rose-500 text-[10px] font-bold hover:text-rose-400">
                      Entfernen
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={startGame}
            className="w-full py-4 bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white font-black uppercase tracking-wider rounded-2xl shadow-xl shadow-rose-950/60 transition-all text-sm mt-4"
          >
            Match erstellen & Lobby starten 🚀
          </button>

        </div>
      </main>

      <BottomNav />
    </div>
  );
}
