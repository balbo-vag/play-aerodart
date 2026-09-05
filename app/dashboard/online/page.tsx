"use client";

import React from "react";
import { useRouter } from "next/navigation";

export default function OnlineLobbyPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans p-6 pb-28">
      <header className="flex items-center justify-between pb-6 border-b border-rose-950/40">
        <h1 className="text-xl font-black text-white uppercase tracking-wider">Online Lobby</h1>
        <button onClick={() => router.push("/dashboard")} className="text-xs text-slate-400 hover:text-white uppercase font-bold">
          ← Home
        </button>
      </header>

      <main className="max-w-md mx-auto pt-6 space-y-6">
        <div className="bg-[#120a0e] border border-rose-950/40 rounded-2xl p-6 text-center space-y-4 shadow-xl">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400 text-xl font-bold">
            ⚔️
          </div>
          <h2 className="text-lg font-bold text-white uppercase tracking-wider">Matchmaking</h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Suche nach Online-Gegnern basierend auf deiner Spielstärke.
          </p>

          <button
            onClick={() => alert("Lobby-Suche gestartet...")}
            className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black py-3.5 rounded-xl uppercase tracking-wider text-xs shadow-lg shadow-emerald-500/20 transition-all"
          >
            Match Suchen
          </button>
        </div>
      </main>

      {/* FLOATING BOTTOM BAR */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#120a0e]/90 border border-rose-900/50 backdrop-blur-md rounded-2xl px-6 py-2.5 flex items-center gap-8 shadow-2xl z-30">
        <button onClick={() => router.push("/dashboard")} className="flex flex-col items-center text-slate-400 hover:text-rose-500 text-[10px]">
          <span className="text-base">🏠</span>
          <span>Home</span>
        </button>
        <button onClick={() => router.push("/dashboard/new-game")} className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px]">
          <span className="text-base">🎯</span>
          <span>Spielen</span>
        </button>
        <button onClick={() => router.push("/dashboard/online")} className="flex flex-col items-center text-emerald-400 text-[10px] font-extrabold">
          <span className="text-base">🌐</span>
          <span>Online</span>
        </button>
        <button onClick={() => router.push("/dashboard/stats")} className="flex flex-col items-center text-slate-400 hover:text-rose-400 text-[10px]">
          <span className="text-base">📊</span>
          <span>Stats</span>
        </button>
      </div>
    </div>
  );
}
