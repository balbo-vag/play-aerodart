"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function StatsPage() {
  const [gamesPlayed, setGamesPlayed] = useState(0);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    async function loadStats() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("games_played")
        .eq("id", session.user.id)
        .maybeSingle();

      setGamesPlayed(data?.games_played || 0);
      setLoading(false);
    }
    loadStats();
  }, [router]);

  const hasMinMatches = gamesPlayed >= 10;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0708] text-slate-100 flex items-center justify-center font-sans">
        <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans p-6 pb-28">
      <header className="flex items-center justify-between pb-6 border-b border-rose-950/40">
        <h1 className="text-xl font-black text-white uppercase tracking-wider">Statistiken</h1>
        <button onClick={() => router.push("/dashboard")} className="text-xs text-slate-400 hover:text-white uppercase font-bold">
          ← Home
        </button>
      </header>

      <main className="max-w-md mx-auto pt-6 space-y-6">
        {!hasMinMatches ? (
          <div className="bg-[#120a0e] border border-rose-900/40 rounded-2xl p-6 text-center space-y-3">
            <span className="text-3xl">🔒</span>
            <h2 className="text-base font-bold text-white uppercase">Sperre Aktiv</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Detaillierte Auswertungen, Trefferbilder & Verlaufsdiagramme stehen erst nach <span className="text-emerald-400 font-mono font-bold">10 gespielten Matches</span> bereit.
            </p>
            <div className="pt-2">
              <span className="bg-slate-900 text-rose-400 border border-rose-500/30 text-xs font-mono font-bold px-3 py-1.5 rounded-xl">
                Fortschritt: {gamesPlayed} / 10 Matches
              </span>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
              <p className="text-xs text-slate-400">3-Dart Average</p>
              <p className="text-2xl font-mono font-black text-emerald-400 mt-1">0.00</p>
            </div>
          </div>
        )}
      </main>

      {/* FLOATING BOTTOM BAR */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#120a0e]/90 border border-rose-900/50 backdrop-blur-md rounded-2xl px-6 py-2.5 flex items-center gap-8 shadow-2xl z-30">
        <button onClick={() => router.push("/dashboard")} className="flex flex-col items-center text-slate-400 hover:text-rose-500 text-[10px]">
          <span className="text-base">🏠</span>
          <span>Home</span>
        </button>
        <button onClick={() => router.push("/dashboard/new-game")} className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px]">
          <span className="text-base">🎯</span>
          <span>Spielen</span>
        </button>
        <button onClick={() => router.push("/dashboard/online")} className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px]">
          <span className="text-base">🌐</span>
          <span>Online</span>
        </button>
        <button onClick={() => router.push("/dashboard/stats")} className="flex flex-col items-center text-rose-500 text-[10px] font-extrabold">
          <span className="text-base">📊</span>
          <span>Stats</span>
        </button>
      </div>
    </div>
  );
}
