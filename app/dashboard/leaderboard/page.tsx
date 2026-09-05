"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { getRankByElo, RANKS } from "@/lib/ranks";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface LeaderboardUser {
  id: string;
  username: string;
  avatarUrl?: string | null;
  elo: number;
  gamesPlayed: number;
  avg3Dart: number;
}

export default function LeaderboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"ranking" | "overview">("ranking");
  const [leaderboard, setLeaderboard] = useState<LeaderboardUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadLeaderboard() {
      const { data } = await supabase
        .from("profiles")
        .select("id, username, avatar_url, elo, games_played, avg_3dart")
        .gte("games_played", 10) // Nur gewertete Spieler mit mind. 10 Spielen
        .order("elo", { ascending: false })
        .limit(50);

      if (data) {
        setLeaderboard(
          data.map((d) => ({
            id: d.id,
            username: d.username || "Spieler",
            avatarUrl: d.avatar_url || null,
            elo: d.elo || 1000,
            gamesPlayed: d.games_played || 0,
            avg3Dart: d.avg_3dart || 0,
          }))
        );
      }
      setLoading(false);
    }

    loadLeaderboard();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0708] text-slate-100 flex items-center justify-center font-sans">
        <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans p-4 sm:p-6 pb-28">
      {/* HEADER */}
      <header className="max-w-md mx-auto flex items-center justify-between pb-4 border-b border-rose-950/40">
        <h1 className="text-xl font-black text-white uppercase tracking-wider">Rangliste & ELO</h1>
        <button onClick={() => router.push("/dashboard")} className="text-xs text-rose-500 hover:text-rose-400 uppercase font-extrabold">
          ← Home
        </button>
      </header>

      {/* TABS */}
      <main className="max-w-md mx-auto pt-4 space-y-4">
        <div className="flex gap-1 bg-slate-950 p-1 rounded-2xl border border-slate-800">
          <button
            onClick={() => setActiveTab("ranking")}
            className={`flex-1 py-2 rounded-xl text-xs font-extrabold uppercase transition-all ${
              activeTab === "ranking" ? "bg-gradient-to-r from-rose-600 to-emerald-600 text-white shadow-lg" : "text-slate-400"
            }`}
          >
            🏆 Bestenliste
          </button>
          <button
            onClick={() => setActiveTab("overview")}
            className={`flex-1 py-2 rounded-xl text-xs font-extrabold uppercase transition-all ${
              activeTab === "overview" ? "bg-gradient-to-r from-rose-600 to-emerald-600 text-white shadow-lg" : "text-slate-400"
            }`}
          >
            📊 Rangstufen
          </button>
        </div>

        {/* TAB 1: BESTENLISTE */}
        {activeTab === "ranking" && (
          <div className="space-y-2">
            {leaderboard.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">Noch keine qualifizierten Spieler vorhanden.</p>
            ) : (
              leaderboard.map((user, index) => {
                const rank = getRankByElo(user.elo, user.gamesPlayed);
                return (
                  <div
                    key={user.id}
                    className="bg-[#120a0e] border border-rose-900/30 rounded-2xl p-3.5 flex items-center justify-between shadow-xl"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-black text-xs text-rose-500 w-5">#{index + 1}</span>
                      <div className="w-9 h-9 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center font-mono font-bold text-xs text-rose-400">
                        {user.avatarUrl ? (
                          <img src={user.avatarUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          user.username.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div>
                        <p className="font-extrabold text-xs text-white uppercase">{user.username}</p>
                        <p className={`text-[10px] font-mono font-bold ${rank.color}`}>
                          {rank.badge} {rank.name}
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="font-mono font-black text-sm text-emerald-400">{user.elo} ELO</p>
                      <p className="text-[10px] text-slate-500 font-mono">{user.gamesPlayed} Matches</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 2: RANGÜBERSICHT */}
        {activeTab === "overview" && (
          <div className="space-y-3">
            <div className="bg-[#120a0e] border border-rose-900/40 rounded-2xl p-4 text-xs text-slate-400 leading-relaxed">
              Spiele mindestens <strong className="text-white">10 Matches</strong>, um deinen ersten ELO-Rang freizuschalten. Gewinne Matches, um ELO-Punkte zu sammeln und höhere Ränge zu erreichen.
            </div>

            <div className="space-y-2">
              {RANKS.map((r, i) => (
                <div key={i} className="bg-[#120a0e] border border-slate-800/80 rounded-2xl p-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{r.badge}</span>
                    <div>
                      <p className={`font-extrabold text-xs ${r.color} uppercase`}>{r.name}</p>
                      <p className="text-[10px] text-slate-500 font-mono">
                        {r.minElo} - {r.maxElo === 9999 ? "∞" : r.maxElo} ELO
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* BOTTOM BAR */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#120a0e]/90 border border-rose-900/50 backdrop-blur-md rounded-2xl px-6 py-2.5 flex items-center gap-8 shadow-2xl z-30">
        <button onClick={() => router.push("/dashboard")} className="flex flex-col items-center text-slate-400 hover:text-rose-500 text-[10px]">
          <span className="text-base">🏠</span>
          <span>Home</span>
        </button>
        <button onClick={() => router.push("/dashboard/new-game")} className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px]">
          <span className="text-base">🎯</span>
          <span>Spielen</span>
        </button>
        <button onClick={() => router.push("/dashboard/leaderboard")} className="flex flex-col items-center text-rose-500 text-[10px] font-extrabold">
          <span className="text-base">🏆</span>
          <span>Ranking</span>
        </button>
        <button onClick={() => router.push("/dashboard/stats")} className="flex flex-col items-center text-slate-400 hover:text-rose-400 text-[10px]">
          <span className="text-base">📊</span>
          <span>Stats</span>
        </button>
      </div>
    </div>
  );
}
