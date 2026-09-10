"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

export default function MatchesPage() {
  const router = useRouter();
  const [matches, setMatches] = useState<any[]>([]);

  useEffect(() => {
    loadMatches();
  }, []);

  const loadMatches = () => {
    const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    setMatches(history);
  };

  const deleteMatch = (matchId: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Verhindert, dass sich das Match beim Klick auf den Löschen-Button öffnet
    
    if (confirm("Möchtest du dieses Match wirklich unwiderruflich löschen?")) {
      const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
      const updatedMatches = history.filter((m: any) => m.matchId !== matchId);
      
      localStorage.setItem("aerodart_match_history", JSON.stringify(updatedMatches));
      setMatches(updatedMatches);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950/40 to-slate-900 text-slate-100 font-sans pb-32">
      <header className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-slate-950/60 sticky top-0 z-40 backdrop-blur-xl">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 w-auto object-contain drop-shadow-[0_0_10px_rgba(168,85,247,0.4)]" />
        </div>
        <button onClick={() => router.push("/dashboard/new-game")} className="text-xs font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-3.5 py-2 rounded-2xl hover:bg-cyan-500/20 transition-all shadow-lg">
          + Neues Spiel
        </button>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        <h1 className="text-2xl font-black text-white tracking-wide mb-4">Alle Matches & Historie</h1>

        {matches.length === 0 ? (
          <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-3xl p-10 text-center space-y-4 shadow-2xl">
            <span className="text-4xl">📜</span>
            <p className="text-slate-400 text-sm">Keine Matches vorhanden.</p>
            <button
              onClick={() => router.push("/dashboard/new-game")}
              className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg"
            >
              Jetzt Spiel starten
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {matches.map((match) => {
              const isCompleted = match.status === "completed";
              return (
                <div
                  key={match.matchId}
                  onClick={() => router.push(`/dashboard/new-game/x01/${match.matchId}`)}
                  className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 hover:border-cyan-400/50 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 cursor-pointer transition-all shadow-xl group"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full uppercase border ${
                        isCompleted
                          ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                          : "bg-cyan-500/20 text-cyan-300 border-cyan-500/30"
                      }`}>
                        {match.gameType} ({match.startScore}) {isCompleted ? "• Beendet" : "• Läuft"}
                      </span>
                      {match.startScore === 501 && (
                        <span className="text-[9px] font-mono bg-amber-500/10 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-md">
                          STATS COUNTED
                        </span>
                      )}
                      <span className="text-[10px] font-mono text-slate-400">
                        {new Date(match.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="font-bold text-base text-white group-hover:text-cyan-300 transition-colors">
                      {match.players?.join(" vs. ")}
                    </h3>
                    {isCompleted && match.winner && (
                      <p className="text-xs text-amber-400 font-bold mt-1">Gewinner: {match.winner}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                    <button
                      type="button"
                      onClick={(e) => deleteMatch(match.matchId, e)}
                      className="bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 px-4 py-2 rounded-xl text-xs font-mono font-bold transition-all z-10"
                    >
                      🗑️ Löschen
                    </button>
                    <span className="text-xs font-bold text-cyan-300 font-mono bg-cyan-500/10 border border-cyan-500/20 px-4 py-2 rounded-xl group-hover:bg-cyan-500/20">
                      {isCompleted ? "Details →" : "Fortsetzen →"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
