"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

export default function MatchesHistoryPage() {
  const router = useRouter();
  const [matches, setMatches] = useState<any[]>([]);

  useEffect(() => {
    try {
      const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
      setMatches(history);
    } catch (e) {
      console.error(e);
    }
  }, []);

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-28">
      <header className="px-6 py-4 flex items-center justify-between border-b border-rose-950/40 bg-[#0a0708]/85 sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center cursor-pointer py-1" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 md:h-12 w-auto object-contain" />
        </div>
        <button
          onClick={() => router.push("/dashboard/new-game/x01/new")}
          className="text-xs font-mono font-bold text-rose-400 bg-rose-500/10 border border-rose-500/20 px-3 py-2 rounded-xl"
        >
          + Neues Spiel
        </button>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-2xl font-black uppercase text-white tracking-wider">Match-History</h1>
          <p className="text-xs text-slate-400 mt-1">Alle absolvierten Spiele, Lobbys und Statistiken im Überblick.</p>
        </div>

        {matches.length === 0 ? (
          <div className="bg-[#120a0e] border border-rose-950/80 rounded-3xl p-10 text-center space-y-4">
            <span className="text-5xl">📜</span>
            <h2 className="text-lg font-bold text-white">Noch keine Spiele aufgezeichnet</h2>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Sobald du ein X01-Match startest oder beendest, wird es automatisch hier hinterlegt.
            </p>
            <button
              onClick={() => router.push("/dashboard/new-game/x01/new")}
              className="px-6 py-3 bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all"
            >
              Erstes Spiel starten 🎯
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {matches.map((match, idx) => (
              <div
                key={match.matchId || idx}
                onClick={() => router.push(`/dashboard/new-game/x01/${match.matchId}`)}
                className="bg-[#120a0e] border border-rose-950/80 hover:border-rose-500/60 rounded-2xl p-5 flex items-center justify-between cursor-pointer transition-all shadow-md group"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">🎯</span>
                    <span className="font-bold text-white uppercase text-sm tracking-wide">X01 ({match.startScore || "501"})</span>
                    <span className="text-[10px] font-mono bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-slate-400">
                      ID: {match.matchId?.substring(0, 8)}...
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 font-mono">Datum: {match.date}</p>
                </div>

                <div className="text-right">
                  <p className="text-[10px] font-bold uppercase text-slate-500">Status / Gewinner</p>
                  <p className={`font-black text-xs uppercase group-hover:scale-105 transition-transform ${match.winner ? "text-amber-400" : "text-rose-400"}`}>
                    {match.winner ? `${match.winner} 👑` : "Läuft aktiv ⏳"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
