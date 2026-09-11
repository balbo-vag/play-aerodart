"use client";

import React from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";

export default function TournamentsPage() {
  const router = useRouter();

  const allTournaments = [
    { id: "1", title: "Daytime Frenzy", tag: "Avg 0-40", status: "Starting in 38s", players: "8/32", format: "501 • First to 3 Legs", modes: ["Single In", "Double Out", "Bull Off"] },
    { id: "2", title: "Daytime Frenzy", tag: "Registration opens in", status: "3m 38s", players: "Max 32", format: "501 • First to 3 Legs", modes: ["Single In", "Double Out", "Bull Off"] },
    { id: "3", title: "Lunchtime Launch", tag: "Registration opens in", status: "9m 38s", players: "Max 32", format: "501 • First to 2 Legs", modes: ["Single In", "Double Out", "Bull Off"] },
    { id: "4", title: "Pro Night Championship", tag: "Avg 80+", status: "Tomorrow, 20:00", players: "16/64", format: "501 • Best of 7 Legs", modes: ["Straight Out", "Double Out", "Bull Off"] },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950/40 to-slate-900 text-slate-100 font-sans pb-32">
      <Sidebar />
      
      <header className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-slate-950/60 sticky top-0 z-40 backdrop-blur-xl">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 w-auto object-contain drop-shadow-[0_0_10px_rgba(168,85,247,0.4)]" />
        </div>
        <button onClick={() => router.push("/dashboard")} className="text-xs font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-3.5 py-2 rounded-2xl hover:bg-cyan-500/20 transition-all shadow-lg">
          ← Home
        </button>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-3xl font-black text-white tracking-wide">Aktuelle Turniere</h1>
          <p className="text-xs text-slate-400 mt-1">Tritt Live-Turnieren bei, messe dich mit anderen Spielern und gewinne Trophäen.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {allTournaments.map((t) => (
            <div key={t.id} className="bg-[#12141c] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-4 hover:border-cyan-400/40 transition-all">
              <div className="flex items-center justify-between text-xs">
                <span className="bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 px-3 py-1 rounded-full font-mono text-[10px]">
                  {t.tag}
                </span>
                <span className="text-slate-400 font-mono text-[10px] bg-black/30 px-3 py-1 rounded-full border border-white/5">
                  {t.status}
                </span>
              </div>

              <div>
                <h3 className="text-lg font-bold text-white">{t.title}</h3>
                <p className="text-xs text-slate-400 mt-1">{t.format}</p>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-white/5">
                {t.modes.map((m, idx) => (
                  <span key={idx} className="text-[10px] font-mono bg-black/40 text-slate-300 border border-white/5 px-3 py-1 rounded-lg">
                    {m}
                  </span>
                ))}
              </div>

              <button className="w-full mt-2 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all">
                Anmelden / Beitreten
              </button>
            </div>
          ))}
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
