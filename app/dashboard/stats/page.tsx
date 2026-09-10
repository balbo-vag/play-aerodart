"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";

export default function StatsPage() {
  const router = useRouter();
  const [completedMatchesCount, setCompletedMatchesCount] = useState(0);
  const [statsData, setStatsData] = useState({
    totalDarts: 0,
    totalPoints: 0,
    s180: 0,
    s140: 0,
    s100: 0,
  });

  useEffect(() => {
    const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    let matchesCount = 0;
    let dSum = 0;
    let pSum = 0;
    let c180 = 0;
    let c140 = 0;
    let c100 = 0;

    history.forEach((m: any) => {
      if (m.status === "completed" && m.startScore === 501 && m.totalDartsMatch) {
        matchesCount++;
        Object.keys(m.totalDartsMatch).forEach((p) => {
          dSum += m.totalDartsMatch[p] || 0;
          pSum += m.totalPointsMatch[p] || 0;
          if (m.statsHigh && m.statsHigh[p]) {
            c180 += m.statsHigh[p].s180 || 0;
            c140 += m.statsHigh[p].s140 || 0;
            c100 += m.statsHigh[p].s100 || 0;
          }
        });
      }
    });

    setCompletedMatchesCount(matchesCount);
    setStatsData({ totalDarts: dSum, totalPoints: pSum, s180: c180, s140: c140, s100: c100 });
  }, []);

  const overallAvg = statsData.totalDarts > 0 ? ((statsData.totalPoints / statsData.totalDarts) * 3).toFixed(2) : "0.00";
  const isUnlocked = completedMatchesCount >= 10;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950/40 to-slate-900 text-slate-100 font-sans pb-32">
      <Sidebar />

      <header className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-slate-950/60 sticky top-0 z-40 backdrop-blur-xl">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 w-auto object-contain drop-shadow-[0_0_10px_rgba(168,85,247,0.4)]" />
        </div>
        <button onClick={() => router.push("/dashboard/new-game")} className="text-xs font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-3.5 py-2 rounded-2xl hover:bg-cyan-500/20 transition-all shadow-lg">
          + Neues Spiel
        </button>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-3xl font-black text-white tracking-wide">Statistiken (X501)</h1>
          <p className="text-xs text-slate-400 mt-1">Detaillierte Einblicke in deine Match-Historie.</p>
        </div>

        {!isUnlocked ? (
          <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-3xl p-10 text-center space-y-6 shadow-2xl">
            <div className="w-16 h-16 rounded-3xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mx-auto text-2xl text-cyan-400 shadow-lg">
              🔒
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-black text-white uppercase tracking-wider">Sperre aktiv</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Detaillierte Auswertungen, Trefferbilder & Verlaufsdiagramme stehen erst nach <strong className="text-cyan-400">10 gespielten X501 Matches</strong> bereit.
              </p>
            </div>
            <div className="max-w-xs mx-auto bg-black/40 border border-white/10 p-4 rounded-2xl space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-400">Fortschritt</span>
                <strong className="text-cyan-300">{completedMatchesCount} / 10 Matches</strong>
              </div>
              <div className="w-full bg-white/5 h-2 rounded-full overflow-hidden border border-white/10">
                <div
                  className="bg-gradient-to-r from-cyan-500 to-blue-600 h-full transition-all duration-500"
                  style={{ width: `${Math.min(100, (completedMatchesCount / 10) * 100)}%` }}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 p-6 rounded-3xl shadow-xl text-center space-y-2">
                <span className="text-xs font-mono uppercase text-cyan-300 font-bold">Gesamt Average</span>
                <p className="text-5xl font-black font-mono text-white tracking-tighter">{overallAvg}</p>
              </div>
              <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 p-6 rounded-3xl shadow-xl text-center space-y-2">
                <span className="text-xs font-mono uppercase text-cyan-300 font-bold">Beendete X501 Matches</span>
                <p className="text-5xl font-black font-mono text-white tracking-tighter">{completedMatchesCount}</p>
              </div>
              <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 p-6 rounded-3xl shadow-xl text-center space-y-2">
                <span className="text-xs font-mono uppercase text-cyan-300 font-bold">Geworfene Darts</span>
                <p className="text-5xl font-black font-mono text-white tracking-tighter">{statsData.totalDarts}</p>
              </div>
            </div>

            <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 p-6 rounded-3xl shadow-xl space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-300 font-mono">High Scores (X501)</h3>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-black/30 p-4 rounded-2xl border border-white/5">
                  <span className="text-xs font-mono text-slate-400 block">180er</span>
                  <strong className="text-2xl font-mono text-cyan-300">{statsData.s180}</strong>
                </div>
                <div className="bg-black/30 p-4 rounded-2xl border border-white/5">
                  <span className="text-xs font-mono text-slate-400 block">140+</span>
                  <strong className="text-2xl font-mono text-white">{statsData.s140}</strong>
                </div>
                <div className="bg-black/30 p-4 rounded-2xl border border-white/5">
                  <span className="text-xs font-mono text-slate-400 block">100+</span>
                  <strong className="text-2xl font-mono text-white">{statsData.s100}</strong>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
