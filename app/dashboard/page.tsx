"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { getRankByElo } from "../../lib/ranks";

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

const TRANSLATIONS: Record<string, Record<string, string>> = {
  de: {
    online: "Online",
    matches: "Matches",
    avg: "3-Dart Avg",
    winRate: "Win Rate",
    checkout: "Checkout",
    statsLock: "🔒 Statistiken werden erst nach 10 gespielten Matches freigeschaltet.",
    quickPlay: "Schnelles Spiel",
    playNow: "JETZT SPIELEN",
    playDesc: "Local, Bot oder mit Freunden am Board",
    onlineLobby: "Online Lobby",
    findOpponent: "GEGNER SUCHEN",
    onlineDesc: "Matchmaking nach Skill & Spielstärke",
    profile: "Profil & Konto",
    cameraSetup: "Board-Kamera Setup",
    settings: "Einstellungen",
    logout: "Abmelden",
    friends: "Freundesliste",
  },
};

export default function DashboardPage() {
  const [myProfile, setMyProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [showSidebar, setShowSidebar] = useState(false);
  const router = useRouter();
  const t = TRANSLATIONS.de;

  useEffect(() => {
    let isMounted = true;

    async function loadUserData() {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session) {
          router.push("/login");
          return;
        }

        const userId = session.user.id;
        const fallbackName = session.user.user_metadata?.username || session.user.email?.split("@")[0] || "Spieler";

        let { data } = await supabase
          .from("profiles")
          .select("id, username, avatar_url, elo, games_played, avg_3dart, win_rate, checkout_pct")
          .eq("id", userId)
          .maybeSingle();

        if (!data) {
          const { data: inserted } = await supabase
            .from("profiles")
            .insert({ id: userId, username: fallbackName, elo: 1000, games_played: 0 })
            .select()
            .single();
          data = inserted;
        }

        if (isMounted) {
          setMyProfile({
            id: userId,
            username: data?.username || fallbackName,
            avatarUrl: data?.avatar_url || null,
            elo: data?.elo || 1000,
            gamesPlayed: data?.games_played || 0,
            avg3Dart: data?.avg_3dart ?? null,
            winRate: data?.win_rate ?? null,
            checkoutPct: data?.checkout_pct ?? null,
          });
          setLoading(false);
        }
      } catch (err) {
        console.error("Dashboard Load Error:", err);
        if (isMounted) setLoading(false);
      }
    }

    loadUserData();
    return () => { isMounted = false; };
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0708] text-slate-100 flex items-center justify-center font-sans">
        <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const hasMinMatches = (myProfile?.gamesPlayed || 0) >= 10;
  const currentRank = getRankByElo(myProfile?.elo || 1000, myProfile?.gamesPlayed || 0);

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-28 selection:bg-rose-600 selection:text-white">
      <header className="px-4 py-3 flex items-center justify-between border-b border-rose-950/40 bg-[#0a0708]/85 sticky top-0 z-40 backdrop-blur-md">
        <button
          onClick={() => setShowSidebar(true)}
          className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-300 hover:text-rose-400"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-8 w-auto object-contain" />
        </div>

        <button
          onClick={() => router.push("/dashboard/friends")}
          className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-300 hover:text-rose-400"
        >
          👥
        </button>
      </header>

      <main className="max-w-md mx-auto px-4 py-5 space-y-5">
        {/* PROFIL & STATISTIKEN KARTE */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#160c10] via-[#0f0a0d] to-[#0d1410] border border-rose-900/40 rounded-2xl p-4 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-500 to-emerald-500 p-[2px] shadow-lg">
                <div className="w-full h-full bg-slate-950 rounded-[14px] overflow-hidden flex items-center justify-center">
                  {myProfile?.avatarUrl ? (
                    <img src={myProfile.avatarUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xl font-black text-rose-500 font-mono">
                      {myProfile?.username?.charAt(0).toUpperCase()}
                    </span>
                  )}
                </div>
              </div>

              <div>
                <h2 className="font-extrabold text-white uppercase tracking-wider text-sm">
                  {myProfile?.username || "Spieler"}
                </h2>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] font-mono font-semibold text-emerald-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    {t.online}
                  </span>
                  <span className="text-slate-600">•</span>
                  <span className="text-[10px] font-mono font-semibold text-slate-400">
                    {myProfile?.gamesPlayed || 0} {t.matches}
                  </span>
                </div>
              </div>
            </div>

            <span className={`bg-slate-950 border border-slate-800 text-[10px] font-mono font-extrabold px-2.5 py-1.5 rounded-xl shadow-inner ${currentRank.color}`}>
              {currentRank.badge} {currentRank.name}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-rose-950/60">
            <div className="bg-slate-950/60 border border-slate-800/60 rounded-xl p-2.5 text-center">
              <p className="text-[9px] text-slate-400 font-semibold uppercase">{t.avg}</p>
              <p className="text-sm font-mono font-black text-white mt-0.5">
                {hasMinMatches && myProfile?.avg3Dart != null ? myProfile.avg3Dart.toFixed(1) : "—"}
              </p>
            </div>
            <div className="bg-slate-950/60 border border-slate-800/60 rounded-xl p-2.5 text-center">
              <p className="text-[9px] text-slate-400 font-semibold uppercase">{t.winRate}</p>
              <p className="text-sm font-mono font-black text-white mt-0.5">
                {hasMinMatches && myProfile?.winRate != null ? `${myProfile.winRate.toFixed(0)}%` : "—"}
              </p>
            </div>
            <div className="bg-slate-950/60 border border-slate-800/60 rounded-xl p-2.5 text-center">
              <p className="text-[9px] text-slate-400 font-semibold uppercase">{t.checkout}</p>
              <p className="text-sm font-mono font-black text-white mt-0.5">
                {hasMinMatches && myProfile?.checkoutPct != null ? `${myProfile.checkoutPct.toFixed(0)}%` : "—"}
              </p>
            </div>
          </div>

          {!hasMinMatches && (
            <p className="text-[10px] text-amber-400/90 font-medium text-center bg-amber-500/10 border border-amber-500/20 py-1.5 px-3 rounded-xl">
              {t.statsLock}
            </p>
          )}
        </div>

        {/* SPIELEN BUTTON */}
        <div
          onClick={() => router.push("/dashboard/new-game")}
          className="relative overflow-hidden rounded-2xl border border-rose-500/30 bg-gradient-to-r from-rose-950/60 via-slate-900 to-slate-950 p-5 cursor-pointer group shadow-xl hover:border-rose-500/60 transition-all"
        >
          <div className="relative z-10 space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[10px] font-bold">
              <span>🎯</span> {t.quickPlay}
            </div>
            <h3 className="text-2xl font-black text-white tracking-wider uppercase pt-1">{t.playNow}</h3>
            <p className="text-xs text-slate-400">{t.playDesc}</p>
          </div>
        </div>
      </main>

      {/* SIDEBAR */}
      {showSidebar && (
        <div className="fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowSidebar(false)} />
          <div className="relative w-80 max-w-[80%] bg-[#0f090c] border-r border-rose-950/50 h-full p-4 flex flex-col space-y-5 z-10 overflow-y-auto">
            <div
              onClick={() => { setShowSidebar(false); router.push("/dashboard/profile"); }}
              className="bg-[#170e13] p-4 rounded-2xl border border-rose-900/30 space-y-2 cursor-pointer hover:border-rose-500/40"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-900 border border-rose-500/30 flex items-center justify-center font-bold text-rose-500 font-mono">
                  {myProfile?.avatarUrl ? (
                    <img src={myProfile.avatarUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    myProfile?.username?.charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <p className="font-extrabold text-white text-xs uppercase">{myProfile?.username || "Spieler"}</p>
                  <p className="text-[10px] text-emerald-400 font-mono">{t.profile} ›</p>
                </div>
              </div>
            </div>

            <div className="space-y-1 flex-1 text-xs font-semibold">
              <button
                onClick={() => { setShowSidebar(false); router.push("/dashboard/profile"); }}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-900 text-slate-300"
              >
                <span>👤 {t.profile}</span><span>›</span>
              </button>
              <button
                onClick={() => { setShowSidebar(false); router.push("/dashboard/setup"); }}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-900 text-slate-300"
              >
                <span>🎯 {t.cameraSetup}</span><span>›</span>
              </button>
              <button
                onClick={() => { setShowSidebar(false); router.push("/dashboard/settings"); }}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-900 text-slate-300"
              >
                <span>⚙️ {t.settings}</span><span>›</span>
              </button>
              <hr className="border-slate-800/80 my-3" />
              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-rose-500/10 text-rose-400"
              >
                <span>🚪 {t.logout}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM NAVIGATION */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#120a0e]/90 border border-rose-900/50 backdrop-blur-md rounded-2xl px-6 py-2.5 flex items-center gap-8 shadow-2xl z-30">
        <button onClick={() => router.push("/dashboard")} className="flex flex-col items-center text-rose-500 text-[10px] font-extrabold">
          <span>🏠</span><span>Home</span>
        </button>
        <button onClick={() => router.push("/dashboard/new-game")} className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px]">
          <span>🎯</span><span>Spielen</span>
        </button>
        <button onClick={() => router.push("/dashboard/leaderboard")} className="flex flex-col items-center text-slate-400 hover:text-rose-400 text-[10px]">
          <span>🏆</span><span>Ranking</span>
        </button>
        <button onClick={() => router.push("/dashboard/stats")} className="flex flex-col items-center text-slate-400 hover:text-rose-400 text-[10px]">
          <span>📊</span><span>Stats</span>
        </button>
      </div>
    </div>
  );
}
