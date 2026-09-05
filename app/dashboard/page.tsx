"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { getRankByElo } from "@/lib/ranks";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface Profile {
  id: string;
  username: string;
  avatarUrl?: string | null;
  elo: number;
  gamesPlayed: number;
  avg3Dart: number | null;
  winRate: number | null;
  checkoutPct: number | null;
}

export default function DashboardPage() {
  const [myProfile, setMyProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    let isMounted = true;

    async function loadUserData() {
      try {
        const timeout = new Promise((resolve) => setTimeout(resolve, 2500));
        const sessionPromise = supabase.auth.getSession();
        const result: any = await Promise.race([sessionPromise, timeout]);

        if (!isMounted) return;
        const session = result?.data?.session;

        if (!session) {
          router.push("/login");
          return;
        }

        const userId = session.user.id;
        const defaultUsername = session.user.user_metadata?.username || session.user.email?.split("@")[0] || "Spieler";

        setMyProfile({
          id: userId,
          username: defaultUsername,
          avatarUrl: null,
          elo: 1000,
          gamesPlayed: 0,
          avg3Dart: null,
          winRate: null,
          checkoutPct: null,
        });

        setLoading(false);

        // Profil inklusive ELO und Games Played abfragen
        supabase
          .from("profiles")
          .select("id, username, avatar_url, elo, games_played, avg_3dart, win_rate, checkout_pct")
          .eq("id", userId)
          .maybeSingle()
          .then(({ data }) => {
            if (isMounted && data) {
              setMyProfile({
                id: userId,
                username: data.username || defaultUsername,
                avatarUrl: data.avatar_url || null,
                elo: data.elo || 1000,
                gamesPlayed: data.games_played || 0,
                avg3Dart: data.avg_3dart ?? null,
                winRate: data.win_rate ?? null,
                checkoutPct: data.checkout_pct ?? null,
              });
            }
          });
      } catch (err) {
        console.error(err);
        if (isMounted) setLoading(false);
      }
    }

    loadUserData();
    return () => { isMounted = false; };
  }, [router]);

  const currentRank = getRankByElo(myProfile?.elo || 1000, myProfile?.gamesPlayed || 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0708] text-slate-100 flex items-center justify-center font-sans">
        <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-28">
      {/* HEADER */}
      <header className="px-4 py-3 flex items-center justify-between border-b border-rose-950/40 bg-[#0a0708]/85 sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-8 w-auto object-contain" />
        </div>
      </header>

      {/* HAUPTINHALT */}
      <main className="max-w-md mx-auto px-4 py-5 space-y-5">
        {/* PROFIL CARD MIT DYNAMISCHEM ELO RANG */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#160c10] via-[#0f0a0d] to-[#0d1410] border border-rose-900/40 rounded-2xl p-4 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-500 to-emerald-500 p-[2px] shadow-lg shadow-rose-500/20">
                <div className="w-full h-full bg-slate-950 rounded-[14px] overflow-hidden flex items-center justify-center">
                  {myProfile?.avatarUrl ? (
                    <img src={myProfile.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xl font-black text-rose-500 font-mono">
                      {myProfile?.username.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <h2 className="font-extrabold text-white uppercase tracking-wider text-sm">{myProfile?.username}</h2>
                <p className="text-[10px] font-mono font-semibold text-emerald-400 mt-0.5">
                  {myProfile?.gamesPlayed || 0} Matches gespielt
                </p>
              </div>
            </div>

            {/* BERECHNETER RANG BADGE */}
            <span className={`bg-slate-950 border border-slate-800 text-[10px] font-mono font-extrabold px-2.5 py-1.5 rounded-xl shadow-inner ${currentRank.color}`}>
              {currentRank.badge} {currentRank.name}
            </span>
          </div>
        </div>
      </main>

      {/* BOTTOM NAVIGATION */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#120a0e]/90 border border-rose-900/50 backdrop-blur-md rounded-2xl px-6 py-2.5 flex items-center gap-8 shadow-2xl z-30">
        <button onClick={() => router.push("/dashboard")} className="flex flex-col items-center text-rose-500 text-[10px] font-extrabold">
          <span className="text-base">🏠</span>
          <span>Home</span>
        </button>
        <button onClick={() => router.push("/dashboard/new-game")} className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px]">
          <span className="text-base">🎯</span>
          <span>Spielen</span>
        </button>
        <button onClick={() => router.push("/dashboard/leaderboard")} className="flex flex-col items-center text-slate-400 hover:text-rose-400 text-[10px]">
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
