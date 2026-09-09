"use client";

import React from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

export default function StatsPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-28">
      <header className="px-6 py-4 flex items-center justify-between border-b border-rose-950/40 bg-[#0a0708]/85 sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center cursor-pointer py-1" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 md:h-12 w-auto object-contain" />
        </div>
        <button
          onClick={() => router.push("/dashboard")}
          className="text-xs font-mono font-bold text-slate-400 hover:text-rose-400 transition-colors bg-slate-900 border border-slate-800 px-3 py-2 rounded-xl"
        >
          ← HOME
        </button>
      </header>

      <main className="max-w-4xl mx-auto px-4 md:px-8 py-10 space-y-6">
        <h1 className="text-xl md:text-2xl font-black uppercase text-white tracking-wider">Statistiken</h1>

        <div className="bg-[#120a0e] border border-rose-950/80 rounded-2xl p-8 text-center space-y-4 shadow-xl">
          <div className="w-12 h-12 mx-auto rounded-full bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
            🔒
          </div>
          <div className="space-y-1">
            <h3 className="font-extrabold text-white text-base uppercase">Sperre aktiv</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Detaillierte Auswertungen, Trefferbilder & Verlaufsdiagramme stehen erst nach 10 gespielten Matches bereit.
            </p>
          </div>
          <div className="inline-block bg-slate-950 border border-slate-800 text-xs font-mono font-bold text-rose-400 px-4 py-2 rounded-xl">
            Fortschritt: 0 / 10 Matches
          </div>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
