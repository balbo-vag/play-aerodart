"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

export default function LeaderboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"list" | "ranks">("list");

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

      <main className="max-w-4xl mx-auto px-4 md:px-8 py-8 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <h1 className="text-xl md:text-2xl font-black uppercase text-white tracking-wider">Rangliste & ELO</h1>
          
          <div className="flex bg-slate-900 border border-slate-800 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab("list")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === "list" ? "bg-rose-600 text-white shadow" : "text-slate-400 hover:text-white"}`}
            >
              🏆 Bestenliste
            </button>
            <button
              onClick={() => setActiveTab("ranks")}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${activeTab === "ranks" ? "bg-rose-600 text-white shadow" : "text-slate-400 hover:text-white"}`}
            >
              📊 Rangstufen
            </button>
          </div>
        </div>

        <div className="bg-[#120a0e] border border-rose-950/80 rounded-2xl p-8 text-center shadow-xl">
          <p className="text-xs text-slate-400">Noch keine qualifizierten Spieler vorhanden (mind. 10 Spiele erforderlich).</p>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
