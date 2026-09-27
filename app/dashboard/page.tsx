"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

export default function DashboardPage() {
  const router = useRouter();
  const [matches, setMatches] = useState<any[]>([]);

  useEffect(() => {
    const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    setMatches(history);
  }, []);

  const activeMatch = matches.find((m: any) => m.status === "active");

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950/40 to-slate-900 text-slate-100 font-sans pb-32">
      <header className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-slate-950/60 sticky top-0 z-40 backdrop-blur-xl">
        <div className="flex items-center cursor-pointer py-1" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 md:h-12 w-auto object-contain drop-shadow-[0_0_10px_rgba(168,85,247,0.4)]" />
        </div>
        <button onClick={() => router.push("/dashboard/matches")} className="text-xs font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-3.5 py-2 rounded-2xl hover:bg-cyan-500/25 transition-all shadow-lg">
          📜 Historie
        </button>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-8">
        
        {activeMatch && (
          <div className="bg-gradient-to-r from-cyan-950/60 to-indigo-950/60 border border-cyan-500/40 rounded-3xl p-6 backdrop-blur-2xl shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[10px] font-mono font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                Laufendes Match
              </span>
              <h3 className="text-xl font-black text-white mt-2 uppercase tracking-wide">
                X01 ({activeMatch.startScore}) • {activeMatch.checkoutMode}
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Spieler: {activeMatch.players.join(", ")}
              </p>
            </div>
            <button
              onClick={() => router.push(`/dashboard/new-game/x01/${activeMatch.matchId}`)}
              className="w-full sm:w-auto px-6 py-3.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-widest rounded-2xl shadow-lg transition-all cursor-pointer"
            >
              Fortsetzen ➔
            </button>
          </div>
        )}

        <div className="text-center space-y-3 py-6">
          <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white">
            Wähle dein <span className="text-cyan-400 drop-shadow-[0_0_20px_rgba(34,211,238,0.5)]">Abenteuer</span>
          </h1>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Starte ein neues Match oder verwalte deine Einstellungen und Statistiken.
          </p>
        </div>

        {/* Ersetzter Spiel Starten Button mit dem GitHub-Bild */}
        <div className="flex justify-center">
          <div 
            onClick={() => router.push("/dashboard/new-game")}
            className="cursor-pointer transition-transform hover:scale-105 active:scale-95 duration-200"
          >
            <img 
              src="https://raw.githubusercontent.com/DeinGitHubAccount/DeinRepo/main/Button_Spiel_Starten.png" 
              alt="Spiel starten" 
              className="h-24 md:h-32 w-auto object-contain drop-shadow-[0_0_25px_rgba(168,85,247,0.4)]"
              onError={(e) => {
                // Fallback falls der direkte GitHub-Link angepasst werden muss
                console.error("Bild konnte nicht geladen werden", e);
              }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div 
            onClick={() => router.push("/dashboard/matches")}
            className="bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 rounded-3xl p-6 backdrop-blur-xl transition-all cursor-pointer shadow-xl flex items-center justify-between group"
          >
            <div>
              <span className="text-2xl mb-2 block">📊</span>
              <h3 className="text-lg font-bold text-white uppercase group-hover:text-cyan-400 transition-colors">Match-Historie</h3>
              <p className="text-xs text-slate-400 mt-1">Sehe alle vergangenen Spiele und Averages ein.</p>
            </div>
            <span className="text-slate-600 group-hover:text-cyan-400 transition-colors text-xl">➔</span>
          </div>

          <div 
            onClick={() => router.push("/dashboard/training")}
            className="bg-white/[0.03] hover:bg-white/[0.06] border border-white/10 rounded-3xl p-6 backdrop-blur-xl transition-all cursor-pointer shadow-xl flex items-center justify-between group"
          >
            <div>
              <span className="text-2xl mb-2 block">🎯</span>
              <h3 className="text-lg font-bold text-white uppercase group-hover:text-cyan-400 transition-colors">Training</h3>
              <p className="text-xs text-slate-400 mt-1">Trainiere Checkout-Wege, Scoring und Doppel.</p>
            </div>
            <span className="text-slate-600 group-hover:text-cyan-400 transition-colors text-xl">➔</span>
          </div>
        </div>

      </main>

      <BottomNav />
    </div>
  );
}