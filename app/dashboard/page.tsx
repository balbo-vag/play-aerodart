"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface Profile {
  id: string;
  username: string;
  gamesPlayed: number;
  avg3Dart: number | null;
  winRate: number | null;
  checkoutPct: number | null;
}

interface Friendship {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: "pending" | "accepted";
  friendProfile?: { id: string; username: string };
}

export default function DashboardPage() {
  const [myProfile, setMyProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Menü & Modal States
  const [showSidebar, setShowSidebar] = useState(false);
  const [showFriendsModal, setShowFriendsModal] = useState(false);

  // Freunde & Anfragen
  const [friends, setFriends] = useState<Friendship[]>([]);
  const [pendingRequests, setPendingRequests] = useState<Friendship[]>([]);
  const [activeFriendTab, setActiveFriendTab] = useState<"list" | "requests" | "search">("list");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<{ id: string; username: string }[]>([]);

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

        // Keine erfundenen Stats – Platzhalter bis real aus der Datenbank geladen wird
        setMyProfile({
          id: userId,
          username: defaultUsername,
          gamesPlayed: 0,
          avg3Dart: null,
          winRate: null,
          checkoutPct: null,
        });

        setLoading(false);

        // Profil aus DB abfragen (Echte Matches/Stats auslesen falls vorhanden)
        supabase
          .from("profiles")
          .select("id, username, games_played, avg_3dart, win_rate, checkout_pct")
          .eq("id", userId)
          .maybeSingle()
          .then(({ data }) => {
            if (isMounted && data) {
              setMyProfile({
                id: userId,
                username: data.username || defaultUsername,
                gamesPlayed: data.games_played || 0,
                avg3Dart: data.avg_3dart ?? null,
                winRate: data.win_rate ?? null,
                checkoutPct: data.checkout_pct ?? null,
              });
            }
          });

        fetchFriendships(userId);
      } catch (err) {
        console.error("Dashboard Load Error:", err);
        if (isMounted) setLoading(false);
      }
    }

    loadUserData();
    return () => { isMounted = false; };
  }, [router]);

  async function fetchFriendships(userId: string) {
    try {
      const { data } = await supabase
        .from("friendships")
        .select("*")
        .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`);

      if (!data) return;

      const otherUserIds = data.map((f) => (f.sender_id === userId ? f.receiver_id : f.sender_id));
      if (otherUserIds.length === 0) return;

      const { data: profiles } = await supabase.from("profiles").select("id, username").in("id", otherUserIds);
      const profileMap = new Map(profiles?.map((p) => [p.id, p]));

      const accepted: Friendship[] = [];
      const pending: Friendship[] = [];

      data.forEach((item) => {
        const friendId = item.sender_id === userId ? item.receiver_id : item.sender_id;
        const formatted = { ...item, friendProfile: profileMap.get(friendId) || { id: friendId, username: "Unbekannt" } };
        if (item.status === "accepted") accepted.push(formatted);
        else if (item.status === "pending") pending.push(formatted);
      });

      setFriends(accepted);
      setPendingRequests(pending);
    } catch (e) {
      console.error(e);
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    const { data } = await supabase
      .from("profiles")
      .select("id, username")
      .ilike("username", `%${searchQuery.trim().toLowerCase()}%`)
      .neq("id", myProfile?.id)
      .limit(5);

    setSearchResults(data || []);
  };

  const sendFriendRequest = async (receiverId: string) => {
    if (!myProfile) return;
    await supabase.from("friendships").insert({ sender_id: myProfile.id, receiver_id: receiverId, status: "pending" });
    fetchFriendships(myProfile.id);
  };

  const hasMinMatches = (myProfile?.gamesPlayed || 0) >= 10;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070b12] text-slate-100 flex items-center justify-center font-sans">
        <div className="w-8 h-8 border-2 border-emerald-400 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070b12] text-slate-100 font-sans pb-28 selection:bg-emerald-500 selection:text-slate-950">
      {/* NAVIGATION / HEADER */}
      <header className="px-4 py-3.5 flex items-center justify-between border-b border-blue-900/30 bg-[#070b12]/80 sticky top-0 z-40 backdrop-blur-md">
        <button
          onClick={() => setShowSidebar(true)}
          className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-300 hover:text-emerald-400 hover:border-emerald-500/40 transition-all"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        {/* LOGO (Smaragdgrün / Saphirblau Akkord) */}
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => router.push("/dashboard")}>
          <span className="font-black tracking-widest text-lg bg-gradient-to-r from-emerald-400 via-teal-300 to-blue-500 bg-clip-text text-transparent font-mono">
            AERODART
          </span>
        </div>

        {/* RECHTE ICONS */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFriendsModal(true)}
            className="relative p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-300 hover:text-emerald-400 hover:border-emerald-500/40 transition-all"
          >
            👥
            {pendingRequests.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-emerald-500 text-slate-950 text-[10px] w-4 h-4 rounded-full font-extrabold flex items-center justify-center">
                {pendingRequests.length}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* HAUPTINHALT */}
      <main className="max-w-md mx-auto px-4 py-5 space-y-5">

        {/* PROFIL- & STATS-CARD (Smaragd/Saphir Optik) */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#0e1726] via-[#0b1320] to-[#081826] border border-blue-900/40 rounded-2xl p-4 shadow-xl shadow-blue-950/20 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-blue-600 p-[1px] shadow-lg shadow-emerald-500/10">
                <div className="w-full h-full bg-slate-950 rounded-[11px] flex items-center justify-center text-lg font-black text-emerald-400 font-mono">
                  {myProfile?.username.charAt(0).toUpperCase()}
                </div>
              </div>
              <div>
                <h2 className="font-extrabold text-white uppercase tracking-wider text-sm">{myProfile?.username}</h2>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] font-mono font-semibold text-slate-400">
                    {myProfile?.gamesPlayed || 0} Matches gespielt
                  </span>
                </div>
              </div>
            </div>

            <span className="bg-blue-500/10 border border-blue-500/30 text-blue-400 text-[10px] font-mono font-bold px-2.5 py-1 rounded-lg">
              Rang: Ungewertet
            </span>
          </div>

          {/* STATS BEREICH */}
          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800/80 text-center">
            <div className="border-r border-slate-800/80 pr-2">
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">3-Dart Avg</p>
              <p className="text-sm font-extrabold font-mono mt-1 text-emerald-400">
                {hasMinMatches && myProfile?.avg3Dart !== null ? myProfile?.avg3Dart : "—"}
              </p>
            </div>
            <div className="border-r border-slate-800/80 pr-2">
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Win Rate</p>
              <p className="text-sm font-extrabold font-mono mt-1 text-blue-400">
                {hasMinMatches && myProfile?.winRate !== null ? `${myProfile?.winRate}%` : "—"}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Checkout</p>
              <p className="text-sm font-extrabold font-mono mt-1 text-teal-300">
                {hasMinMatches && myProfile?.checkoutPct !== null ? `${myProfile?.checkoutPct}%` : "—"}
              </p>
            </div>
          </div>

          {!hasMinMatches && (
            <p className="text-[10px] text-center text-slate-500 font-mono pt-1">
              🔒 Statistiken werden erst nach 10 gespielten Matches freigeschaltet.
            </p>
          )}
        </div>

        {/* SPIELMODI CARDS (Smaragd & Saphir Akzente) */}
        
        {/* LOKALES SPIEL / SPIELEN */}
        <div
          onClick={() => router.push("/dashboard/new-game")}
          className="relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-950 p-5 cursor-pointer group shadow-xl hover:border-emerald-500/60 transition-all hover:scale-[1.01]"
        >
          <div className="relative z-10 space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold">
              <span>🎯</span> Schnelles Spiel
            </div>
            <h3 className="text-2xl font-black text-white tracking-wider uppercase pt-1">JETZT SPIELEN</h3>
            <p className="text-xs text-slate-400">Local, Bot oder mit Freunden am Board</p>
          </div>
          <div className="absolute right-3 bottom-2 text-6xl opacity-10 group-hover:opacity-20 group-hover:scale-110 transition-all">
            🎯
          </div>
        </div>

        {/* ONLINE MATCHMAKING */}
        <div
          onClick={() => router.push("/dashboard/new-game")}
          className="relative overflow-hidden rounded-2xl border border-blue-500/30 bg-gradient-to-r from-blue-950/60 via-slate-900 to-slate-950 p-5 cursor-pointer group shadow-xl hover:border-blue-500/60 transition-all hover:scale-[1.01]"
        >
          <div className="relative z-10 space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/30 text-blue-400 text-[10px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" /> Online Lobby
            </div>
            <h3 className="text-2xl font-black text-white tracking-wider uppercase pt-1">GEGNER SUCHEN</h3>
            <p className="text-xs text-slate-400">Matchmaking nach Skill & Spielstärke</p>
          </div>
          <div className="absolute right-3 bottom-2 text-6xl opacity-10 group-hover:opacity-20 group-hover:scale-110 transition-all">
            ⚔️
          </div>
        </div>

      </main>

      {/* SLIDE-OUT SIDEBAR (Smaragd/Saphir Details) */}
      {showSidebar && (
        <div className="fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setShowSidebar(false)} />

          <div className="relative w-80 max-w-[80%] bg-[#080d1a] border-r border-blue-900/40 h-full p-4 flex flex-col space-y-5 z-10 overflow-y-auto">
            {/* User Header */}
            <div className="bg-[#0e1626] p-4 rounded-2xl border border-blue-900/30 space-y-2">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-blue-600 flex items-center justify-center font-bold text-slate-950 text-base font-mono">
                  {myProfile?.username.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-extrabold text-white text-xs uppercase">{myProfile?.username}</p>
                  <p className="text-[10px] text-emerald-400 font-mono">AeroDart Member</p>
                </div>
              </div>
            </div>

            {/* Menüpunkte */}
            <div className="space-y-1 flex-1 text-xs font-medium">
              <button onClick={() => { setShowSidebar(false); router.push("/dashboard/profile"); }} className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-900 text-slate-300 hover:text-emerald-400 transition-colors">
                <span className="flex items-center gap-3">👤 Profil & Konto</span>
                <span>›</span>
              </button>
              <button className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-900 text-slate-300 hover:text-emerald-400 transition-colors">
                <span className="flex items-center gap-3">🎯 Board-Kamera Setup</span>
                <span>›</span>
              </button>
              <button className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-900 text-slate-300 hover:text-emerald-400 transition-colors">
                <span className="flex items-center gap-3">⚙️ Einstellungen</span>
                <span>›</span>
              </button>

              <hr className="border-slate-800 my-3" />

              <button onClick={handleLogout} className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-red-500/10 text-red-400 transition-colors">
                <span className="flex items-center gap-3">🚪 Abmelden</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING BOTTOM NAVIGATION BAR (Smaragd & Saphir Style) */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#0c1322]/90 border border-blue-900/50 backdrop-blur-md rounded-2xl px-6 py-2.5 flex items-center gap-8 shadow-2xl z-30">
        <button onClick={() => router.push("/dashboard")} className="flex flex-col items-center text-emerald-400 text-[10px] font-extrabold">
          <span className="text-base">🏠</span>
          <span>Home</span>
        </button>
        <button onClick={() => router.push("/dashboard/new-game")} className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px] font-medium transition-colors">
          <span className="text-base">🎯</span>
          <span>Spielen</span>
        </button>
        <button className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px] font-medium transition-colors">
          <span className="text-base">🌐</span>
          <span>Online</span>
        </button>
        <button className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px] font-medium transition-colors">
          <span className="text-base">📊</span>
          <span>Stats</span>
        </button>
      </div>

      {/* FREUNDESLISTE MODAL */}
      {showFriendsModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0b1220] border border-blue-900/40 rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <h3 className="font-extrabold text-white text-xs uppercase tracking-wider">Freundesliste</h3>
              <button onClick={() => setShowFriendsModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="flex gap-1 bg-slate-950 p-1 rounded-xl">
              <button
                onClick={() => setActiveFriendTab("list")}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition-all ${activeFriendTab === "list" ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950" : "text-slate-400"}`}
              >
                Freunde ({friends.length})
              </button>
              <button
                onClick={() => setActiveFriendTab("requests")}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition-all ${activeFriendTab === "requests" ? "bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950" : "text-slate-400"}`}
              >
                Anfragen ({pendingRequests.length})
              </button>
            </div>

            {activeFriendTab === "list" && (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {friends.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-4">Keine Freunde vorhanden.</p>
                ) : (
                  friends.map((f) => (
                    <div key={f.id} className="bg-slate-950 p-2.5 rounded-xl flex justify-between items-center border border-slate-800/50">
                      <span className="font-mono text-xs text-slate-200">@{f.friendProfile?.username}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
