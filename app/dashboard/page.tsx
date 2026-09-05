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
  avatarUrl?: string;
  avg3Dart?: number;
  winRate?: number;
  checkoutPct?: number;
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

  // Menü & Modal-States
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

        setMyProfile({
          id: userId,
          username: defaultUsername,
          avg3Dart: 47.6,
          winRate: 65.0,
          checkoutPct: 17.0,
        });

        setLoading(false);

        // Profil-Daten aus DB im Hintergrund laden
        supabase
          .from("profiles")
          .select("id, username, avatar_url")
          .eq("id", userId)
          .maybeSingle()
          .then(({ data }) => {
            if (isMounted && data) {
              setMyProfile((prev) =>
                prev ? { ...prev, username: data.username || prev.username, avatarUrl: data.avatar_url } : null
              );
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

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0e14] text-slate-100 flex items-center justify-center font-sans">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0e17] text-slate-100 font-sans pb-24">
      {/* HEADER */}
      <header className="px-4 py-3 flex items-center justify-between border-b border-slate-800/50 bg-[#0b0e17]/90 sticky top-0 z-40 backdrop-blur-md">
        <button
          onClick={() => setShowSidebar(true)}
          className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        {/* LOGO */}
        <div className="flex items-center gap-2">
          <span className="font-black tracking-widest text-lg text-white font-mono">AERODART</span>
        </div>

        {/* TOP RIGHT ICONS */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFriendsModal(true)}
            className="relative p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white"
          >
            👥
            {pendingRequests.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-emerald-500 text-slate-950 text-[10px] w-4 h-4 rounded-full font-bold flex items-center justify-center">
                {pendingRequests.length}
              </span>
            )}
          </button>
          <button className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white">
            🔔
          </button>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="max-w-md mx-auto px-4 py-4 space-y-4">
        
        {/* STATS CARD (Autodarts Style) */}
        <div className="bg-gradient-to-br from-[#121824] to-[#0d121c] border border-slate-800/80 rounded-2xl p-4 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-xl font-bold font-mono">
                {myProfile?.username.charAt(0).toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-extrabold text-white uppercase tracking-wider text-sm">{myProfile?.username}</h2>
                  <span className="text-xs">🇩🇪</span>
                </div>
                <span className="bg-emerald-500/20 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-md border border-emerald-500/30 inline-block mt-0.5">
                  45+
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800/60 text-center">
            <div className="border-r border-slate-800/80 pr-2">
              <p className="text-[10px] text-slate-400 font-medium">3-Dart Avg</p>
              <p className="text-base font-extrabold text-white font-mono mt-0.5">{myProfile?.avg3Dart}</p>
            </div>
            <div className="border-r border-slate-800/80 pr-2">
              <p className="text-[10px] text-slate-400 font-medium">Win Rate</p>
              <p className="text-base font-extrabold text-white font-mono mt-0.5">{myProfile?.winRate}%</p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-medium">Checkout %</p>
              <p className="text-base font-extrabold text-white font-mono mt-0.5">{myProfile?.checkoutPct}%</p>
            </div>
          </div>
        </div>

        {/* PROMO BANNER */}
        <div className="bg-slate-900/90 border border-slate-800 hover:border-amber-500/50 transition-all rounded-xl p-3 flex items-center justify-between cursor-pointer">
          <div className="flex items-center gap-3">
            <span className="text-amber-400 text-lg">⚡</span>
            <div>
              <p className="text-xs font-bold text-white">Upgrade auf AeroDart Pro</p>
              <p className="text-[10px] text-slate-400">Ab 4,99 € pro Monat</p>
            </div>
          </div>
          <span className="text-slate-400 text-xs">›</span>
        </div>

        {/* HERO GAME CARDS */}
        <div
          onClick={() => router.push("/dashboard/new-game")}
          className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-r from-blue-900/60 to-slate-900 p-6 cursor-pointer group shadow-2xl transition-all hover:scale-[1.01]"
        >
          <div className="relative z-10 space-y-1">
            <h3 className="text-2xl font-black text-white tracking-wider uppercase">PLAY NOW</h3>
            <p className="text-xs text-slate-300">Solo, vs a friend or vs a bot</p>
          </div>
          <div className="absolute right-[-20px] bottom-[-20px] text-7xl opacity-20 pointer-events-none group-hover:scale-110 transition-transform">🎯</div>
        </div>

        <div
          onClick={() => router.push("/dashboard/new-game")}
          className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-r from-teal-900/60 to-slate-900 p-6 cursor-pointer group shadow-2xl transition-all hover:scale-[1.01]"
        >
          <div className="relative z-10 space-y-2">
            <span className="bg-black/60 text-emerald-400 text-[10px] font-bold px-2.5 py-1 rounded-full border border-emerald-500/30">
              • 4,145 Players Online
            </span>
            <h3 className="text-2xl font-black text-white tracking-wider uppercase pt-1">FIND AN OPPONENT</h3>
            <p className="text-xs text-slate-300">Matched by skill level</p>
          </div>
          <div className="absolute right-[-20px] bottom-[-20px] text-7xl opacity-20 pointer-events-none group-hover:scale-110 transition-transform">⚔️</div>
        </div>

      </main>

      {/* AUTODARTS SLIDE-IN SIDEBAR */}
      {showSidebar && (
        <div className="fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowSidebar(false)} />

          <div className="relative w-80 max-w-[80%] bg-[#0d111a] border-r border-slate-800/80 h-full p-4 flex flex-col space-y-4 z-10 overflow-y-auto">
            {/* User Mini Header */}
            <div className="bg-[#131926] p-4 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center font-bold text-lg font-mono">
                  {myProfile?.username.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="font-bold text-white text-xs uppercase">{myProfile?.username}</p>
                  <p className="text-[10px] text-slate-400">Basic Member</p>
                </div>
              </div>
            </div>

            {/* Nav Menu Items */}
            <div className="space-y-1 flex-1 text-xs font-semibold">
              <button onClick={() => { setShowSidebar(false); router.push("/dashboard/profile"); }} className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-900 text-slate-300 hover:text-white">
                <span className="flex items-center gap-3">👤 Account</span>
                <span>›</span>
              </button>
              <button className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-900 text-slate-300 hover:text-white">
                <span className="flex items-center gap-3">🎯 Devices / Board Setup</span>
                <span>›</span>
              </button>
              <button className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-900 text-slate-300 hover:text-white">
                <span className="flex items-center gap-3">⚙️ Settings</span>
                <span>›</span>
              </button>
              <button className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-900 text-slate-300 hover:text-white">
                <span className="flex items-center gap-3">📄 Legal</span>
                <span>›</span>
              </button>

              <hr className="border-slate-800 my-2" />

              <button onClick={handleLogout} className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-red-500/10 text-red-400">
                <span className="flex items-center gap-3">🚪 Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING BOTTOM BAR (Autodarts Style) */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#121824]/90 border border-slate-800 backdrop-blur-md rounded-2xl px-6 py-2.5 flex items-center gap-8 shadow-2xl z-30">
        <button onClick={() => router.push("/dashboard")} className="flex flex-col items-center text-emerald-400 text-[10px] font-bold">
          <span className="text-base">🏠</span>
          <span>Home</span>
        </button>
        <button onClick={() => router.push("/dashboard/new-game")} className="flex flex-col items-center text-slate-400 hover:text-white text-[10px]">
          <span className="text-base">🎯</span>
          <span>Play</span>
        </button>
        <button className="flex flex-col items-center text-slate-400 hover:text-white text-[10px]">
          <span className="text-base">🌐</span>
          <span>Online</span>
        </button>
        <button className="flex flex-col items-center text-slate-400 hover:text-white text-[10px]">
          <span className="text-base">📊</span>
          <span>Stats</span>
        </button>
      </div>

      {/* FRIENDS OVERLAY MODAL */}
      {showFriendsModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#121824] border border-slate-800 rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <h3 className="font-bold text-white text-sm uppercase tracking-wider">Freundesliste</h3>
              <button onClick={() => setShowFriendsModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="flex gap-1 bg-slate-950 p-1 rounded-xl">
              <button
                onClick={() => setActiveFriendTab("list")}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold ${activeFriendTab === "list" ? "bg-emerald-500 text-slate-950" : "text-slate-400"}`}
              >
                Freunde ({friends.length})
              </button>
              <button
                onClick={() => setActiveFriendTab("requests")}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold ${activeFriendTab === "requests" ? "bg-emerald-500 text-slate-950" : "text-slate-400"}`}
              >
                Anfragen ({pendingRequests.length})
              </button>
            </div>

            {activeFriendTab === "list" && (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {friends.length === 0 ? <p className="text-xs text-slate-500 text-center py-4">Keine Freunde vorhanden.</p> : friends.map(f => (
                  <div key={f.id} className="bg-slate-950 p-2.5 rounded-xl flex justify-between items-center">
                    <span className="font-mono text-xs">@{f.friendProfile?.username}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
