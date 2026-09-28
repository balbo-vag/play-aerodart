"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import UserProfileModal from "@/components/UserProfileModal";

export default function StatsPage() {
  const router = useRouter();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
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
          onClick={() => router.push("/dashboard/new-game")} 
          className="text-xs font-semibold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-4 py-2.5 rounded-2xl hover:bg-cyan-500/20 transition-all shadow-[0_0_20px_rgba(34,211,238,0.15)] backdrop-blur-xl cursor-pointer"
        >
          + Neues Spiel
        </button>
      </header>

      {/* 🚀 Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-10 space-y-6 relative z-10">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight">Statistiken (X501)</h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">Detaillierte Einblicke in deine Match-Historie.</p>
        </div>

        {!isUnlocked ? (
          <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-10 text-center space-y-6 shadow-2xl">
            <div className="w-16 h-16 rounded-3xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center mx-auto text-2xl text-cyan-400 shadow-lg">
              🔒
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-black text-white uppercase tracking-wider">Sperre aktiv</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                Detaillierte Auswertungen, Trefferbilder & Verlaufsdiagramme stehen erst nach <strong className="text-cyan-400">10 gespielten X501 Matches</strong> bereit.
              </p>
            </div>
            <div className="max-w-xs mx-auto bg-black/40 border border-white/[0.08] p-4 rounded-2xl space-y-2 shadow-inner">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Fortschritt</span>
                <strong className="text-cyan-300">{completedMatchesCount} / 10 Matches</strong>
              </div>
              <div className="w-full bg-white/[0.05] h-2 rounded-full overflow-hidden border border-white/[0.08]">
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
              <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] p-6 rounded-3xl shadow-xl text-center space-y-2">
                <span className="text-xs uppercase text-cyan-300 font-bold tracking-wide">Gesamt Average</span>
                <p className="text-5xl font-black font-mono text-white tracking-tighter">{overallAvg}</p>
              </div>
              <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] p-6 rounded-3xl shadow-xl text-center space-y-2">
                <span className="text-xs uppercase text-cyan-300 font-bold tracking-wide">Beendete X501 Matches</span>
                <p className="text-5xl font-black font-mono text-white tracking-tighter">{completedMatchesCount}</p>
              </div>
              <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] p-6 rounded-3xl shadow-xl text-center space-y-2">
                <span className="text-xs uppercase text-cyan-300 font-bold tracking-wide">Geworfene Darts</span>
                <p className="text-5xl font-black font-mono text-white tracking-tighter">{statsData.totalDarts}</p>
              </div>
            </div>

            <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] p-6 rounded-3xl shadow-xl space-y-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-300">High Scores (X501)</h3>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="bg-black/40 p-4 rounded-2xl border border-white/[0.08]">
                  <span className="text-xs text-slate-400 block mb-1">180er</span>
                  <strong className="text-2xl font-mono text-cyan-300">{statsData.s180}</strong>
                </div>
                <div className="bg-black/40 p-4 rounded-2xl border border-white/[0.08]">
                  <span className="text-xs text-slate-400 block mb-1">140+</span>
                  <strong className="text-2xl font-mono text-white">{statsData.s140}</strong>
                </div>
                <div className="bg-black/40 p-4 rounded-2xl border border-white/[0.08]">
                  <span className="text-xs text-slate-400 block mb-1">100+</span>
                  <strong className="text-2xl font-mono text-white">{statsData.s100}</strong>
                </div>
              </div>
            </div>
          </div>
        )}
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