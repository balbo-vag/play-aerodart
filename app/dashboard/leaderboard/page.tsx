"use client";

import React from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

export default function DashboardPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950/40 to-slate-900 text-slate-100 font-sans pb-32">
      <header className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-slate-950/60 sticky top-0 z-40 backdrop-blur-xl">
        <div className="flex items-center cursor-pointer">
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 w-auto object-contain drop-shadow-[0_0_10px_rgba(168,85,247,0.4)]" />
        </div>
        <button onClick={() => router.push("/dashboard/matches")} className="text-xs font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-3.5 py-2 rounded-2xl hover:bg-cyan-500/20 transition-all shadow-lg">
          📜 Matches
        </button>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-3xl p-8 shadow-2xl flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="space-y-2 text-center sm:text-left">
            <h1 className="text-3xl font-black text-white tracking-wide">Willkommen bei AeroDart 🎯</h1>
            <p className="text-xs text-slate-400">Bereit für dein nächstes professionelles Leg im modernen Glass-Style?</p>
          </div>
          <button
            onClick={() => router.push("/dashboard/new-game")}
            className="px-8 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-xl shadow-cyan-950/50 transition-all"
          >
            Neues Spiel starten
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div onClick={() => router.push("/dashboard/stats")} className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 hover:border-cyan-400/50 p-6 rounded-3xl cursor-pointer transition-all shadow-xl space-y-2">
            <span className="text-2xl">📊</span>
            <h3 className="font-bold text-white text-base">Statistiken</h3>
            <p className="text-xs text-slate-400">Analysiere deine X501 Averages und Highscores.</p>
          </div>
          <div onClick={() => router.push("/dashboard/matches")} className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 hover:border-cyan-400/50 p-6 rounded-3xl cursor-pointer transition-all shadow-xl space-y-2">
            <span className="text-2xl">📜</span>
            <h3 className="font-bold text-white text-base">Match Historie</h3>
            <p className="text-xs text-slate-400">Verwalte laufende und abgeschlossene Spiele.</p>
          </div>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
