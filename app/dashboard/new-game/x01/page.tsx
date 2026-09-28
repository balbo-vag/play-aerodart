"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import UserProfileModal from "@/components/UserProfileModal";
import { supabase } from "@/lib/supabase";

export default function X01ConfigPage() {
  const router = useRouter();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [startScore, setStartScore] = useState<number>(501);
  const [checkoutMode, setCheckoutMode] = useState<string>("Double Out");
  
  const [matchModeType, setMatchModeType] = useState<string>("First to");
  const [targetLegs, setTargetLegs] = useState<number>(3);
  const [targetSets, setTargetSets] = useState<number>(1);
  const [manualFinish, setManualFinish] = useState<boolean>(false);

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
    const userId = session?.user?.id || null;

    // Generiert eine echte, einzigartige UUID für Supabase
    const matchId = crypto.randomUUID();
    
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

    const insertPayload: any = {
      id: matchId,
      match_data: matchData,
    };

    if (userId) {
      insertPayload.user_id = userId;
    }

    const { error } = await supabase.from("matches").insert([insertPayload]);

    if (error) {
      console.error("Fehler beim Speichern in Supabase:", error.message);
      alert("Fehler beim Starten des Matches in der Datenbank: " + error.message);
      return;
    }

    const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    localStorage.setItem("aerodart_match_history", JSON.stringify([matchData, ...history]));

    router.push(`/dashboard/new-game/x01/${matchId}`);
  };

  return (
    <div className="min-h-screen bg-[#030408] text-slate-100 font-sans pb-36 lg:pl-64 relative overflow-hidden selection:bg-cyan-500 selection:text-black">
      
      {/* 🌊 Liquid Glass Ambient Background Blobs */}
      <div className="absolute -top-32 left-1/4 w-[700px] h-[700px] bg-cyan-600/10 rounded-full blur-[180px] pointer-events-none animate-pulse duration-1000" />
      <div className="absolute top-1/4 right-[-10%] w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[180px] pointer-events-none" />

      {/* Seitenleiste */}
      <Sidebar onOpenProfile={() => setIsProfileOpen(true)} />

      {/* 🌟 Liquid Glass Header */}
      <header className="px-8 py-5 flex items-center justify-between border-b border-white/[0.08] bg-[#030408]/60 sticky top-0 z-40 backdrop-blur-3xl shadow-[0_4px_30px_rgba(0,0,0,0.3)]">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <div className="relative w-36 h-10">
            <Image 
              src="/logo.png" 
              alt="AeroDart Logo" 
              fill 
              className="object-contain object-left" 
              priority 
            />
          </div>
        </div>
        <button 
          onClick={() => router.push("/dashboard/matches")} 
          className="text-xs font-semibold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-4 py-2.5 rounded-2xl hover:bg-cyan-500/20 transition-all shadow-[0_0_20px_rgba(34,211,238,0.15)] backdrop-blur-xl cursor-pointer"
        >
          📜 Matches
        </button>
      </header>

      {/* 🚀 Main Content */}
      <main className="max-w-2xl mx-auto px-6 py-10 space-y-6 relative z-10">
        <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-8 shadow-2xl space-y-6">
          
          <div>
            <h1 className="text-2xl font-black text-white tracking-tight">X01 Match Konfigurator</h1>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">Konfiguriere Legs, Sets und Bot-Stärken für die Datenbank.</p>
          </div>

          <div className="space-y-2.5">
            <label className="text-xs uppercase text-cyan-300 font-bold tracking-wider block">Start Score</label>
            <div className="grid grid-cols-4 gap-2.5">
              {[301, 501, 701, 1001].map((score) => (
                <button
                  key={score}
                  onClick={() => setStartScore(score)}
                  className={`py-3.5 rounded-2xl font-black text-sm transition-all border cursor-pointer ${
                    startScore === score
                      ? "bg-gradient-to-r from-cyan-500 to-blue-600 border-cyan-400 text-white shadow-lg shadow-cyan-950/50 ring-2 ring-cyan-400/30"
                      : "bg-white/[0.03] border-white/[0.08] text-slate-300 hover:bg-white/[0.06]"
                  }`}
                >
                  {score}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            <label className="text-xs uppercase text-cyan-300 font-bold tracking-wider block">Checkout Modus</label>
            <div className="grid grid-cols-3 gap-2.5">
              {["Straight Out", "Double Out", "Master Out"].map((mode) => (
                <button
                  key={mode}
                  onClick={() => setCheckoutMode(mode)}
                  className={`py-3.5 rounded-2xl font-bold text-xs transition-all border cursor-pointer ${
                    checkoutMode === mode
                      ? "bg-gradient-to-r from-cyan-500 to-blue-600 border-cyan-400 text-white shadow-lg shadow-cyan-950/50 ring-2 ring-cyan-400/30"
                      : "bg-white/[0.03] border-white/[0.08] text-slate-300 hover:bg-white/[0.06]"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/[0.06]">
            <div className="space-y-2.5">
              <label className="text-xs uppercase text-cyan-300 font-bold tracking-wider block">Modus</label>
              <div className="grid grid-cols-2 gap-2.5">
                {["First to", "Best of"].map((m) => (
                  <button
                    key={m}
                    onClick={() => setMatchModeType(m)}
                    className={`py-3 rounded-xl font-bold text-xs border transition-all cursor-pointer ${
                      matchModeType === m
                        ? "bg-cyan-500/20 border-cyan-400 text-cyan-200"
                        : "bg-white/[0.03] border-white/[0.08] text-slate-400 hover:bg-white/[0.06]"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="text-xs uppercase text-cyan-300 font-bold tracking-wider block">Ziel-Legs: <strong className="text-white">{targetLegs}</strong></label>
              <div className="flex items-center gap-2">
                {[1, 3, 5, 7].map((l) => (
                  <button
                    key={l}
                    onClick={() => setTargetLegs(l)}
                    className={`flex-1 py-3 rounded-xl font-bold text-xs border transition-all cursor-pointer ${
                      targetLegs === l
                        ? "bg-cyan-500/20 border-cyan-400 text-cyan-200"
                        : "bg-white/[0.03] border-white/[0.08] text-slate-400 hover:bg-white/[0.06]"
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-black/30 p-4 rounded-2xl border border-white/[0.08] flex items-center justify-between">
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

          <div className="space-y-3 pt-2 border-t border-white/[0.06]">
            <label className="text-xs uppercase text-cyan-300 font-bold tracking-wider block">Spieler & Bots hinzufügen</label>
            
            <div className="flex gap-2.5">
              <input
                type="text"
                placeholder="Spielername eingeben..."
                value={newPlayerName}
                onChange={(e) => setNewPlayerName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') addPlayer(); }}
                className="flex-1 bg-black/40 border border-white/[0.08] rounded-2xl px-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition-all"
              />
              <button onClick={addPlayer} className="bg-white/[0.05] hover:bg-white/[0.1] text-white px-5 py-3 rounded-2xl font-bold text-xs transition-all border border-white/[0.08] cursor-pointer">
                Hinzufügen
              </button>
            </div>

            <div className="bg-black/30 p-4 rounded-2xl border border-white/[0.08] space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-300">Bot Stärke (AVG): <strong className="text-cyan-400">{botDifficulty}</strong></span>
                <span className="text-[10px] text-slate-500">20 - 120</span>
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

            <div className="space-y-2 pt-1">
              {players.length === 0 ? (
                <div className="text-center py-4 text-xs text-slate-500 border border-dashed border-white/[0.08] rounded-2xl">
                  Noch keine Spieler hinzugefügt.
                </div>
              ) : (
                players.map((player, index) => (
                  <div key={index} className="flex items-center justify-between bg-black/40 border border-white/[0.08] px-4 py-3 rounded-2xl">
                    <span className="font-bold text-sm text-white">{player}</span>
                    <button onClick={() => removePlayer(index)} className="text-rose-400 hover:text-rose-300 text-xs font-bold cursor-pointer">
                      Entfernen
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <button
            onClick={startGame}
            className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black text-sm uppercase tracking-wider rounded-2xl shadow-xl shadow-cyan-950/50 transition-all cursor-pointer"
          >
            Match in Datenbank speichern & starten 🎯
          </button>

        </div>
      </main>

      {/* Profil Modal */}
      <UserProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />

      {/* BottomNav nur auf Mobile anzeigen */}
      <div className="lg:hidden">
        <BottomNav />
      </div>
    </div>
  );
}