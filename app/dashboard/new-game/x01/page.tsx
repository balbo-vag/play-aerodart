"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import { supabase } from "@/lib/supabase";

export default function X01ConfigPage() {
  const router = useRouter();
  const [startScore, setStartScore] = useState<number>(501);
  const [checkoutMode, setCheckoutMode] = useState<string>("Double Out");
  
  // Neue Konfigurationsoptionen
  const [matchModeType, setMatchModeType] = useState<string>("First to"); // "First to" oder "Best of"
  const [targetLegs, setTargetLegs] = useState<number>(3);
  const [targetSets, setTargetSets] = useState<number>(1);
  const [manualFinish, setManualFinish] = useState<boolean>(false);

  // FIX: Startet standardmäßig leer, keine voreingestellten Spieler 1 & 2 mehr!
  const [players, setPlayers] = useState<string[]>([]);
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
    setPlayers(players.filter((_, i) => i !== index));
  };

  const startGame = async () => {
    if (players.length === 0) {
      alert("Bitte füge mindestens einen Spieler oder Bot hinzu!");
      return;
    }

    const { data: { session } } = await supabase.auth.getSession();
    if (!session || !session.user) {
      router.push("/login");
      return;
    }

    const matchId = Math.random().toString(36).substring(2, 9);
    const matchData = {
      matchId,
      gameType: "X01",
      startScore,
      checkoutMode,
      matchModeType,
      targetLegs,
      targetSets,
      manualFinish,
      players,
      botDifficulty,
      scores: players.reduce((acc: any, p) => {
        acc[p] = startScore;
        return acc;
      }, {}),
      status: "active",
      createdAt: new Date().toISOString(),
    };

    // In Supabase speichern (user_id wird automatisch zugeordnet)
    const { error } = await supabase.from("matches").insert([
      {
        id: matchId,
        user_id: session.user.id,
        match_data: matchData,
      },
    ]);

    if (error) {
      console.error("Fehler beim Erstellen des Matches in Supabase:", error.message);
      alert("Fehler beim Starten des Matches. Bitte versuche es erneut.");
      return;
    }

    router.push(`/dashboard/new-game/x01/${matchId}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950/40 to-slate-900 text-slate-100 font-sans pb-32">
      <header className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-slate-950/60 sticky top-0 z-40 backdrop-blur-xl">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 w-auto object-contain drop-shadow-[0_0_10px_rgba(168,85,247,0.4)]" />
        </div>
        <button onClick={() => router.push("/dashboard/matches")} className="text-xs font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-3.5 py-2 rounded-2xl hover:bg-cyan-500/20 transition-all shadow-lg cursor-pointer">
          📜 Matches
        </button>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-6">
        <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-3xl p-6 shadow-2xl space-y-6">
          
          <div>
            <h1 className="text-2xl font-black text-white tracking-wide">X01 Match Konfigurator</h1>
            <p className="text-xs text-slate-400 mt-1">Konfiguriere Legs, Sets und Bot-Stärken im modernen Glass-Look.</p>
          </div>

          {/* Start Score */}
          <div className="space-y-2">
            <label className="text-xs font-mono uppercase text-cyan-300 font-bold tracking-wider block">Start Score</label>
            <div className="grid grid-cols-4 gap-2">
              {[301, 501, 701, 1001].map((score) => {
                if (score === 501) {
                  return (
                    <button
                      key={score}
                      onClick={() => setStartScore(score)}
                      className={`relative py-4 rounded-2xl font-black text-sm transition-all border cursor-pointer ${
                        startScore === score
                          ? "bg-gradient-to-r from-cyan-500 to-blue-600 border-cyan-400 text-white shadow-lg shadow-cyan-950/50 ring-2 ring-cyan-400/30"
                          : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      {score}
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-2 bg-slate-950 border border-dashed border-cyan-400/80 rounded-md">
                        <span className="text-[8px] font-mono font-bold text-cyan-300 tracking-tighter uppercase whitespace-nowrap">
                          STATS AVAILABLE
                        </span>
                      </div>
                    </button>
                  );
                }
                return (
                  <button
                    key={score}
                    onClick={() => setStartScore(score)}
                    className={`py-3.5 rounded-2xl font-black text-sm transition-all border cursor-pointer ${
                      startScore === score
                        ? "bg-gradient-to-r from-cyan-500 to-blue-600 border-cyan-400 text-white shadow-lg shadow-cyan-950/50 ring-2 ring-cyan-400/30"
                        : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {score}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Checkout Mode */}
          <div className="space-y-2">
            <label className="text-xs font-mono uppercase text-cyan-300 font-bold tracking-wider block">Checkout Modus</label>
            <div className="grid grid-cols-3 gap-2">
              {["Straight Out", "Double Out", "Master Out"].map((mode) => (
                <button
                  key={mode}
                  onClick={() => setCheckoutMode(mode)}
                  className={`py-3.5 rounded-2xl font-bold text-xs transition-all border cursor-pointer ${
                    checkoutMode === mode
                      ? "bg-gradient-to-r from-cyan-500 to-blue-600 border-cyan-400 text-white shadow-lg shadow-cyan-950/50 ring-2 ring-cyan-400/30"
                      : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Legs & Sets Einstellungen */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase text-cyan-300 font-bold tracking-wider block">Modus</label>
              <div className="grid grid-cols-2 gap-2">
                {["First to", "Best of"].map((m) => (
                  <button
                    key={m}
                    onClick={() => setMatchModeType(m)}
                    className={`py-2.5 rounded-xl font-bold text-xs border transition-all cursor-pointer ${
                      matchModeType === m
                        ? "bg-cyan-500/20 border-cyan-400 text-cyan-200"
                        : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-mono uppercase text-cyan-300 font-bold tracking-wider block">Ziel-Legs: <strong className="text-white">{targetLegs}</strong></label>
              <div className="flex items-center gap-2">
                {[1, 3, 5, 7].map((l) => (
                  <button
                    key={l}
                    onClick={() => setTargetLegs(l)}
                    className={`flex-1 py-2.5 rounded-xl font-mono font-bold text-xs border transition-all cursor-pointer ${
                      targetLegs === l
                        ? "bg-cyan-500/20 border-cyan-400 text-cyan-200"
                        : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Manuelles Finish Option */}
          <div className="bg-black/30 p-4 rounded-2xl border border-white/10 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-white block">Manuelles Match-Ende per Finish-Button</span>
              <span className="text-[10px] text-slate-400">Match läuft so lange weiter, bis nach dem letzten Leg manuell gedrückt wird.</span>
            </div>
            <input
              type="checkbox"
              checked={manualFinish}
              onChange={(e) => setManualFinish(e.target.checked)}
              className="w-5 h-5 accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* Spieler & Bots */}
          <div className="space-y-3 pt-2 border-t border-white/10">
            <label className="text-xs font-mono uppercase text-cyan-300 font-bold tracking-wider block">Spieler & Bots hinzufügen</label>
            
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Spielername eingeben..."
                value={newPlayerName}
                onChange={(e) => setNewPlayerName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') addPlayer(); }}
                className="flex-1 bg-black/40 border border-white/10 rounded-2xl px-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition-all"
              />
              <button onClick={addPlayer} className="bg-white/10 hover:bg-white/20 text-white px-5 py-3 rounded-2xl font-bold text-xs transition-all border border-white/10 cursor-pointer">
                Hinzufügen
              </button>
            </div>

            {/* Bot Stärke */}
            <div className="bg-black/30 p-4 rounded-2xl border border-white/10 space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="font-mono text-slate-300">Bot Stärke (AVG): <strong className="text-cyan-400">{botDifficulty}</strong></span>
                <span className="text-[10px] text-slate-500 font-mono">20 - 120</span>
              </div>
              <input
                type="range"
                min="20"
                max="120"
                step="1"
                value={botDifficulty}
                onChange={(e) => setBotDifficulty(Number(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
              <button onClick={addBot} className="w-full py-3 bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 rounded-xl font-bold text-xs transition-all shadow-md cursor-pointer">
                🤖 Bot hinzufügen ({botDifficulty} AVG)
              </button>
            </div>

            {/* Spielerliste (jetzt leer zu Beginn) */}
            <div className="space-y-2 pt-1">
              {players.length === 0 ? (
                <div className="text-center py-4 text-xs font-mono text-slate-500 border border-dashed border-white/10 rounded-2xl">
                  Noch keine Spieler hinzugefügt.
                </div>
              ) : (
                players.map((player, index) => (
                  <div key={index} className="flex items-center justify-between bg-black/40 border border-white/10 px-4 py-3 rounded-2xl">
                    <span className="font-bold text-sm text-white">{player}</span>
                    <button onClick={() => removePlayer(index)} className="text-rose-400 hover:text-rose-300 text-xs font-mono font-bold cursor-pointer">
                      Entfernen
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <button
            onClick={startGame}
            className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black text-sm uppercase tracking-widest rounded-2xl shadow-xl shadow-cyan-950/50 transition-all cursor-pointer"
          >
            Match starten 🎯
          </button>

        </div>
      </main>

      <BottomNav />
    </div>
  );
}
