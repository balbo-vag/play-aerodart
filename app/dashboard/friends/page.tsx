"use client";

import React from "react";
import { useRouter } from "next/navigation";

export default function FriendsPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-28">
      <header className="px-4 py-3.5 flex items-center justify-between border-b border-rose-950/40 bg-[#0a0708]/85 sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-8 w-auto object-contain" />
        </div>
        <button onClick={() => router.push("/dashboard")} className="text-xs text-rose-500 font-extrabold uppercase">
          ← Zurück
        </button>
      </header>

      <main className="max-w-md mx-auto px-4 py-8 space-y-6">
        <div className="bg-[#120a0e] border border-rose-900/40 rounded-3xl p-6 shadow-2xl text-center space-y-4">
          <div className="text-4xl">👥</div>
          <h1 className="text-xl font-black text-white uppercase font-mono">Freundesliste</h1>
          <p className="text-xs text-slate-400">
            Hier kannst du bald andere Spieler hinzufügen, Einladungen annehmen und gegen Freunde spielen.
          </p>
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 text-xs text-slate-500 font-mono">
            Demnächst verfügbar...
          </div>
        </div>
      </main>

      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#120a0e]/90 border border-rose-900/50 backdrop-blur-md rounded-2xl px-6 py-2.5 flex items-center gap-8 shadow-2xl z-30">
        <button onClick={() => router.push("/dashboard")} className="flex flex-col items-center text-slate-400 hover:text-rose-500 text-[10px]">
          <span>🏠</span><span>Home</span>
        </button>
        <button onClick={() => router.push("/dashboard/new-game")} className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px]">
          <span>🎯</span><span>Spielen</span>
        </button>
        <button onClick={() => router.push("/dashboard/leaderboard")} className="flex flex-col items-center text-slate-400 hover:text-rose-400 text-[10px]">
          <span>🏆</span><span>Ranking</span>
        </button>
        <button onClick={() => router.push("/dashboard/stats")} className="flex flex-col items-center text-slate-400 hover:text-rose-400 text-[10px]">
          <span>📊</span><span>Stats</span>
        </button>
      </div>
    </div>
  );
}
