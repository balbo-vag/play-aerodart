"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import UserProfileModal from "@/components/UserProfileModal";

export default function MatchesPage() {
  const router = useRouter();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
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
        <h1 className="text-3xl font-black text-white tracking-tight">Alle Matches & Historie</h1>

        {matches.length === 0 ? (
          <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-12 text-center space-y-4 shadow-2xl">
            <span className="text-4xl">📜</span>
            <p className="text-slate-400 text-sm">Keine Matches vorhanden.</p>
            <button
              onClick={() => router.push("/dashboard/new-game")}
              className="px-6 py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs uppercase tracking-wider rounded-2xl shadow-xl shadow-cyan-950/50 transition-all cursor-pointer"
            >
              Jetzt Spiel starten
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            {matches.map((match) => {
              const isCompleted = match.status === "completed";
              return (
                <div
                  key={match.matchId}
                  onClick={() => router.push(`/dashboard/new-game/x01/${match.matchId}`)}
                  className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] hover:border-cyan-400/40 rounded-3xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 cursor-pointer transition-all shadow-xl group hover:bg-white/[0.05]"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className={`text-[10px] font-bold px-3 py-1 rounded-full uppercase border tracking-wide ${
                        isCompleted
                          ? "bg-emerald-500/10 text-emerald-300 border-emerald-500/20"
                          : "bg-cyan-500/10 text-cyan-300 border-cyan-500/20"
                      }`}>
                        {match.gameType} ({match.startScore}) {isCompleted ? "• Beendet" : "• Läuft"}
                      </span>
                      {match.startScore === 501 && (
                        <span className="text-[10px] bg-amber-500/10 text-amber-300 border border-amber-500/20 px-2.5 py-0.5 rounded-xl font-medium">
                          STATS COUNTED
                        </span>
                      )}
                      <span className="text-xs text-slate-400">
                        {new Date(match.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="font-bold text-base text-white group-hover:text-cyan-300 transition-colors tracking-tight">
                      {match.players?.join(" vs. ")}
                    </h3>
                    {isCompleted && match.winner && (
                      <p className="text-xs text-amber-400 font-semibold mt-1">Gewinner: {match.winner}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                    <button
                      type="button"
                      onClick={(e) => deleteMatch(match.matchId, e)}
                      className="bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-400 px-4 py-2.5 rounded-2xl text-xs font-semibold transition-all z-10 cursor-pointer"
                    >
                      🗑️ Löschen
                    </button>
                    <span className="text-xs font-semibold text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 px-4 py-2.5 rounded-2xl group-hover:bg-cyan-500/20 transition-all">
                      {isCompleted ? "Details →" : "Fortsetzen →"}
                    </span>
                  </div>
                </div>
              );
            })}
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