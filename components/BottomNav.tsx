"use client";

import React from "react";
import { useRouter, usePathname } from "next/navigation";

export default function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#120a0e]/95 border border-rose-900/50 backdrop-blur-md rounded-2xl px-6 py-2.5 flex items-center gap-8 md:gap-12 shadow-2xl z-50">
      <button 
        onClick={() => router.push("/dashboard")} 
        className={`flex flex-col items-center text-[10px] md:text-xs font-extrabold transition-colors ${
          pathname === "/dashboard" ? "text-rose-500" : "text-slate-400 hover:text-slate-200"
        }`}
      >
        <span>🏠</span>
        <span>Home</span>
      </button>

      <button 
        onClick={() => router.push("/dashboard/new-game")} 
        className={`flex flex-col items-center text-[10px] md:text-xs font-semibold transition-colors ${
          pathname.startsWith("/dashboard/new-game") ? "text-emerald-400" : "text-slate-400 hover:text-emerald-400"
        }`}
      >
        <span>🎯</span>
        <span>Spielen</span>
      </button>

      <button 
        onClick={() => router.push("/dashboard/leaderboard")} 
        className={`flex flex-col items-center text-[10px] md:text-xs font-semibold transition-colors ${
          pathname.startsWith("/dashboard/leaderboard") ? "text-rose-500" : "text-slate-400 hover:text-rose-400"
        }`}
      >
        <span>🏆</span>
        <span>Ranking</span>
      </button>

      <button 
        onClick={() => router.push("/dashboard/stats")} 
        className={`flex flex-col items-center text-[10px] md:text-xs font-semibold transition-colors ${
          pathname.startsWith("/dashboard/stats") ? "text-rose-500" : "text-slate-400 hover:text-rose-400"
        }`}
      >
        <span>📊</span>
        <span>Stats</span>
      </button>
    </div>
  );
}
