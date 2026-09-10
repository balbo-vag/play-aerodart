"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

export default function X01SetupPage() {
  const router = useRouter();
  
  // Konfigurationstates
  const [startScore, setStartScore] = useState<number>(501);
  const [checkoutMode, setCheckoutMode] = useState<"Double Out" | "Single Out" | "Master Out">("Double Out");
  const [gameModeType, setGameModeType] = useState<"local" | "bot">("local");
  const [botDifficulty, setBotDifficulty] = useState<string>("Medium (Average ~50)");
  
  // Features / Extras Toggles
  const [showCheckoutGuide, setShowCheckoutGuide] = useState<boolean>(true);
  const [showAverages, setShowAverages] = useState<boolean>(true);

  // Spieler-Verwaltung
  const [players, setPlayers] = useState<string[]>(["Spieler 1"]);
  const [newPlayerName, setNewPlayerName] = useState<string>("");

  const addPlayer = () => {
    if (!newPlayerName.trim()) return;
    if (gameModeType === "bot" && players.length >= 1) return;
    setPlayers([...players, newPlayerName.trim()]);
    setNewPlayerName("");
  };

  const removePlayer = (index: number) => {
    if (players.length <= 1) return;
    setPlayers(players.filter((_, i) => i !== index));
  };

  const handleGameModeSwitch = (type: "local" | "bot") => {
    setGameModeType(type);
    if (type === "bot") {
      setPlayers(["Spieler 1"]);
    }
  };

  // ERSTELLT DIE MATCH-ID UND STARTET DAS SPIEL
  const startGame = () => {
    let finalPlayers = [...players];

    if (gameModeType === "bot") {
      const botName = `Bot (${botDifficulty.split(" ")[0]})`;
      finalPlayers.push(botName);
    }

    const initialScores: { [key: string]: number } = {};
    finalPlayers.forEach((p) => {
      initialScores[p] = startScore;
    });

    // Eindeutige Match-ID generieren
    const randomLobbyId = Math.random().toString(36).substring(2, 10) + Date.now().toString(36);

    const newMatchObj = {
      matchId: randomLobbyId,
      date: new Date().toLocaleDateString() + " " + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      startScore,
      checkoutMode,
      gameType: gameModeType,
      botDifficulty: gameModeType === "bot" ? botDifficulty : null,
      showCheckoutGuide,
      showAverages,
      players: finalPlayers,
      scores: initialScores,
      winner: null
    };

    // In localStorage speichern, damit die Match-Ansicht darauf zugreifen kann
    const existingHistory = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    localStorage.setItem("aerodart_match_history", JSON.stringify([newMatchObj, ...existingHistory]));

    // Weiterleitung in die dynamische Match-Lobby mit der ID
    router.push(`/dashboard/new-game/x01/${randomLobbyId}`);
  };

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-32">
      {/* HEADER */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-rose-950/40 bg-[#0a0708]/85 sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center cursor-pointer py-1" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 md:h-12 w-auto object-contain" />
        </div>
        <button
          onClick={() => router.push("/dashboard/new-game")}
          className="text-xs font-mono font-bold text-slate-400 hover:text-rose-400 bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl transition-all"
        >
          ← MODI WÄHLEN
        </button>
      </header>

      {/* MAIN CONTAINER */}
      <main className="max-w-xl mx-auto px-4 py-8 space-y-6">
        <div className="space-y-1">
          <span className="text-[10px] font-mono font-bold tracking-widest text-rose-500 uppercase">Pro Setup</span>
          <h1 className="text-2xl md:text-3xl font-black uppercase tracking-wider text-white">X01 Match Konfiguration</h1>
          <p className="text-xs text-slate-400">Lege Regeln, Gegner und Features fest, bevor die Lobby erstellt wird.</p>
        </div>

        <div className="bg-[#120a0e] border border-rose-950/80 rounded-3xl p-6 shadow-2xl space-y-6">
          
          {/* 1. GEGNER MODUS */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Gegner-Modus</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleGameModeSwitch("local")}
                className={`py-3 rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                  gameModeType === "local"
                    ? "bg-rose-600 text-white shadow-lg shadow-rose-950/50 ring-2 ring-rose-400/50"
                    : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
                }`}
              >
                👥 Lokal (Multiplayer)
              </button>
              <button
                onClick={() => handleGameModeSwitch("bot")}
                className={`py-3 rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${
                  gameModeType === "bot"
                    ? "bg-rose-600 text-white shadow-lg shadow-rose-950/50 ring-2 ring-rose-400/50"
                    : "bg-slate-900 border border-slate-800 text-slate-400 hover:text-white"
                }`}
              >
                🤖 Gegen Bot spielen
              </button>
            </div>
          </div>

          {/* BOT LEVEL AUSWAHL */}
          {gameModeType === "bot" && (
            <div className="space-y-2 animate-fadeIn">
              <label className="text-xs font-bold uppercase tracking-wider text-amber-400">Bot Schwierigkeit</label>
              <select
                value={botDifficulty}
                onChange={(e) => setBotDifficulty(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-2xl px-4 py-3 text-xs font-bold text-white focus:outline-none focus:border-rose-500"
              >
                <option>Anfänger (Average ~35)</option>
                <option>Medium (Average ~50)</option>
                <option>Fortgeschritten (Average ~65)</option>
                <option>Profi (Average ~80+)</option>
              </select>
            </div>
          )}

          {/* 2. START SCORE */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Start-Score</label>
            <div className="grid grid-cols-4 gap-2">
              {[181, 301, 501, 701].map((score) => (
                <button
                  key={score}
                  onClick={() => setStartScore(score)}
                  className={`py-3 rounded-2xl font-black text-sm transition-all ${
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

          {/* 3. CHECKOUT MODUS */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Checkout-Modus</label>
            <div className="grid grid-cols-3 gap-2">
              {(["Double Out", "Single Out", "Master Out"] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setCheckoutMode(mode)}
                  className={`py-2.5 px-1 rounded-2xl font-bold text-[11px] transition-all ${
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

          {/* 4. SPIELER HINZUFÜGEN */}
          {gameModeType === "local" && (
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Spieler verwalten</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newPlayerName}
                  onChange={(e) => setNewPlayerName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addPlayer()}
                  placeholder="Spielername eingeben..."
                  className="flex-1 bg-slate-900 border border-slate-800 rounded-2xl px-4 py-3 text-xs text-white focus:outline-none focus:border-rose-500"
                />
                <button
                  onClick={addPlayer}
                  className="bg-rose-600 hover:bg-rose-500 text-white font-black px-5 py-3 rounded-2xl text-sm transition-all shadow-md"
                >
                  +
                </button>
              </div>

              <div className="space-y-2 pt-1">
                {players.map((p, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-slate-900/70 border border-slate-800 px-4 py-2.5 rounded-2xl">
                    <span className="text-xs font-bold text-white flex items-center gap-2">
                      <span className="text-rose-400 font-mono">P{idx + 1}</span> {p}
                    </span>
                    {players.length > 1 && (
                      <button onClick={() => removePlayer(idx)} className="text-rose-500 text-[11px] font-bold hover:text-rose-400">
                        Entfernen
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. ZUSATZ-FEATURES (Toggles) */}
          <div className="space-y-3 pt-2 border-t border-rose-950/50">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Zusatz-Features</label>
            
            <div className="flex items-center justify-between bg-slate-900/50 border border-slate-800/80 px-4 py-3 rounded-2xl">
              <div>
                <p className="text-xs font-bold text-white">Checkout-Weg anzeigen</p>
                <p className="text-[10px] text-slate-400">Empfiehlt direkte Finishes bei Restpunkten ≤ 170</p>
              </div>
              <input
                type="checkbox"
                checked={showCheckoutGuide}
                onChange={(e) => setShowCheckoutGuide(e.target.checked)}
                className="w-4 h-4 accent-rose-600 cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between bg-slate-900/50 border border-slate-800/80 px-4 py-3 rounded-2xl">
              <div>
                <p className="text-xs font-bold text-white">Live-Averages berechnen</p>
                <p className="text-[10px] text-slate-400">Zeigt 3-Dart-Average und Statistiken an</p>
              </div>
              <input
                type="checkbox"
                checked={showAverages}
                onChange={(e) => setShowAverages(e.target.checked)}
                className="w-4 h-4 accent-rose-600 cursor-pointer"
              />
            </div>
          </div>

          {/* START BUTTON (ERZEUGT MATCH-ID & LEITET WEITER) */}
          <button
            onClick={startGame}
            className="w-full py-4 bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 text-white font-black uppercase tracking-wider rounded-2xl shadow-xl shadow-rose-950/60 transition-all text-xs mt-4"
          >
            Spiel starten & Lobby erstellen 🚀
          </button>

        </div>
      </main>

      <BottomNav />
    </div>
  );
}
