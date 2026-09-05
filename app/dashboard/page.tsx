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
  avatarUrl?: string | null;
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
  friendProfile?: { id: string; username: string; avatarUrl?: string | null };
}

export default function DashboardPage() {
  const [myProfile, setMyProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Modals & Menüs
  const [showSidebar, setShowSidebar] = useState(false);
  const [showFriendsModal, setShowFriendsModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  // Freunde & Anfragen
  const [friends, setFriends] = useState<Friendship[]>([]);
  const [pendingRequests, setPendingRequests] = useState<Friendship[]>([]);
  const [activeFriendTab, setActiveFriendTab] = useState<"list" | "requests" | "search">("list");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<{ id: string; username: string; avatarUrl?: string | null }[]>([]);

  // Einstellungen State
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selectedLanguage, setSelectedLanguage] = useState("de");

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
          gamesPlayed: 0,
          avg3Dart: null,
          winRate: null,
          checkoutPct: null,
        });

        setLoading(false);

        // Profil-Daten aus Supabase laden
        supabase
          .from("profiles")
          .select("id, username, avatar_url, games_played, avg_3dart, win_rate, checkout_pct")
          .eq("id", userId)
          .maybeSingle()
          .then(({ data }) => {
            if (isMounted && data) {
              setMyProfile({
                id: userId,
                username: data.username || defaultUsername,
                avatarUrl: data.avatar_url || null,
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

      const { data: profiles } = await supabase.from("profiles").select("id, username, avatar_url").in("id", otherUserIds);
      const profileMap = new Map(profiles?.map((p) => [p.id, p]));

      const accepted: Friendship[] = [];
      const pending: Friendship[] = [];

      data.forEach((item) => {
        const friendId = item.sender_id === userId ? item.receiver_id : item.sender_id;
        const p = profileMap.get(friendId);
        const formatted = {
          ...item,
          friendProfile: {
            id: friendId,
            username: p?.username || "Unbekannt",
            avatarUrl: p?.avatar_url || null,
          },
        };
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

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !myProfile) return;

    try {
      const fileExt = file.name.split(".").pop();
      const filePath = `${myProfile.id}-${Math.random()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("avatars").getPublicUrl(filePath);
      const publicUrl = data.publicUrl;

      await supabase.from("profiles").update({ avatar_url: publicUrl }).eq("id", myProfile.id);

      setMyProfile((prev) => (prev ? { ...prev, avatarUrl: publicUrl } : null));
    } catch (err) {
      alert("Fehler beim Hochladen des Profilbilds.");
    }
  };

  const hasMinMatches = (myProfile?.gamesPlayed || 0) >= 10;

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0708] text-slate-100 flex items-center justify-center font-sans">
        <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-28 selection:bg-rose-600 selection:text-white">
      {/* HEADER */}
      <header className="px-4 py-3.5 flex items-center justify-between border-b border-rose-950/40 bg-[#0a0708]/85 sticky top-0 z-40 backdrop-blur-md">
        <button
          onClick={() => setShowSidebar(true)}
          className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-300 hover:text-rose-400 hover:border-rose-500/40 transition-all active:scale-95"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="flex items-center gap-2 cursor-pointer" onClick={() => router.push("/dashboard")}>
          <span className="font-black tracking-widest text-lg bg-gradient-to-r from-rose-500 via-red-400 to-emerald-400 bg-clip-text text-transparent font-mono">
            AERODART
          </span>
        </div>

        {/* RECHTE ICONS (Nur Freunde Button) */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowFriendsModal(true)}
            className="relative p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-300 hover:text-rose-400 hover:border-rose-500/40 transition-all active:scale-95"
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
        {/* PROFIL & STATS CARD */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#160c10] via-[#0f0a0d] to-[#0d1410] border border-rose-900/40 rounded-2xl p-4 shadow-xl shadow-rose-950/20 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Klickbarer Avatar Upload */}
              <label className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-rose-500 to-emerald-500 p-[2px] shadow-lg shadow-rose-500/20 cursor-pointer group">
                <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                <div className="w-full h-full bg-slate-950 rounded-[14px] overflow-hidden flex items-center justify-center relative">
                  {myProfile?.avatarUrl ? (
                    <img src={myProfile.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xl font-black text-rose-500 font-mono">
                      {myProfile?.username.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div className="absolute inset-0 bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-[10px] text-white font-bold uppercase">Ändern</span>
                  </div>
                </div>
              </label>

              <div>
                <h2 className="font-extrabold text-white uppercase tracking-wider text-sm">{myProfile?.username}</h2>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] font-mono font-semibold text-emerald-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Online
                  </span>
                  <span className="text-slate-600">•</span>
                  <span className="text-[10px] font-mono font-semibold text-slate-400">
                    {myProfile?.gamesPlayed || 0} Matches
                  </span>
                </div>
              </div>
            </div>

            <span className="bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[10px] font-mono font-bold px-2.5 py-1 rounded-lg">
              Ungewertet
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
              <p className="text-sm font-extrabold font-mono mt-1 text-rose-400">
                {hasMinMatches && myProfile?.winRate !== null ? `${myProfile?.winRate}%` : "—"}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">Checkout</p>
              <p className="text-sm font-extrabold font-mono mt-1 text-emerald-300">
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

        {/* SPIELMODI BUTTONS */}
        <div
          onClick={() => router.push("/dashboard/new-game")}
          className="relative overflow-hidden rounded-2xl border border-rose-500/30 bg-gradient-to-r from-rose-950/60 via-slate-900 to-slate-950 p-5 cursor-pointer group shadow-xl hover:border-rose-500/60 transition-all hover:scale-[1.01]"
        >
          <div className="relative z-10 space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[10px] font-bold">
              <span>🎯</span> Schnelles Spiel
            </div>
            <h3 className="text-2xl font-black text-white tracking-wider uppercase pt-1">JETZT SPIELEN</h3>
            <p className="text-xs text-slate-400">Local, Bot oder mit Freunden am Board</p>
          </div>
        </div>

        <div
          onClick={() => router.push("/dashboard/online")}
          className="relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-950 p-5 cursor-pointer group shadow-xl hover:border-emerald-500/60 transition-all hover:scale-[1.01]"
        >
          <div className="relative z-10 space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Online Lobby
            </div>
            <h3 className="text-2xl font-black text-white tracking-wider uppercase pt-1">GEGNER SUCHEN</h3>
            <p className="text-xs text-slate-400">Matchmaking nach Skill & Spielstärke</p>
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
              className="bg-[#170e13] p-4 rounded-2xl border border-rose-900/30 space-y-2 cursor-pointer hover:border-rose-500/40 transition-all"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl overflow-hidden bg-slate-900 border border-rose-500/30 flex items-center justify-center font-bold text-rose-500 text-base font-mono">
                  {myProfile?.avatarUrl ? (
                    <img src={myProfile.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    myProfile?.username.charAt(0).toUpperCase()
                  )}
                </div>
                <div>
                  <p className="font-extrabold text-white text-xs uppercase">{myProfile?.username}</p>
                  <p className="text-[10px] text-emerald-400 font-mono">Profil bearbeiten ›</p>
                </div>
              </div>
            </div>

            <div className="space-y-1 flex-1 text-xs font-semibold">
              <button
                onClick={() => { setShowSidebar(false); router.push("/dashboard/profile"); }}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-900 text-slate-300 hover:text-rose-400 transition-colors"
              >
                <span className="flex items-center gap-3">👤 Profil & Konto</span>
                <span>›</span>
              </button>

              <button
                onClick={() => { setShowSidebar(false); router.push("/dashboard/setup"); }}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-900 text-slate-300 hover:text-emerald-400 transition-colors"
              >
                <span className="flex items-center gap-3">🎯 Board-Kamera Setup</span>
                <span>›</span>
              </button>

              <button
                onClick={() => { setShowSidebar(false); setShowSettingsModal(true); }}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-900 text-slate-300 hover:text-rose-400 transition-colors"
              >
                <span className="flex items-center gap-3">⚙️ Einstellungen</span>
                <span>›</span>
              </button>

              <hr className="border-slate-800/80 my-3" />

              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-rose-500/10 text-rose-400 transition-colors"
              >
                <span className="flex items-center gap-3">🚪 Abmelden</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EINSTELLUNGEN MODAL MIT SPRACHAUSWAHL */}
      {showSettingsModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#120a0e] border border-rose-900/40 rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <h3 className="font-extrabold text-white text-xs uppercase tracking-wider">Einstellungen</h3>
              <button onClick={() => setShowSettingsModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-xs font-medium text-slate-200">Sound-Effekte</span>
                <button
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className={`w-11 h-6 flex items-center rounded-full p-1 transition-all ${
                    soundEnabled ? "bg-emerald-500 justify-end" : "bg-slate-800 justify-start"
                  }`}
                >
                  <div className="w-4 h-4 rounded-full bg-slate-950 shadow-md" />
                </button>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-400">Sprache / Language</label>
                <select
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none font-mono"
                >
                  <option value="de">🇩🇪 Deutsch</option>
                  <option value="en">🇬🇧 English</option>
                  <option value="nl">🇳🇱 Nederlands</option>
                  <option value="es">🇪🇸 Español</option>
                  <option value="fr">🇫🇷 Français</option>
                </select>
              </div>
            </div>

            <button
              onClick={() => setShowSettingsModal(false)}
              className="w-full bg-rose-600 hover:bg-rose-500 text-white py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all mt-4"
            >
              Speichern
            </button>
          </div>
        </div>
      )}

      {/* FLOATING BOTTOM BAR (Saubere Verlinkung zu /dashboard/stats) */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#120a0e]/90 border border-rose-900/50 backdrop-blur-md rounded-2xl px-6 py-2.5 flex items-center gap-8 shadow-2xl z-30">
        <button onClick={() => router.push("/dashboard")} className="flex flex-col items-center text-rose-500 text-[10px] font-extrabold">
          <span className="text-base">🏠</span>
          <span>Home</span>
        </button>

        <button onClick={() => router.push("/dashboard/new-game")} className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px] font-medium">
          <span className="text-base">🎯</span>
          <span>Spielen</span>
        </button>

        <button onClick={() => router.push("/dashboard/online")} className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px] font-medium">
          <span className="text-base">🌐</span>
          <span>Online</span>
        </button>

        <button onClick={() => router.push("/dashboard/stats")} className="flex flex-col items-center text-slate-400 hover:text-rose-400 text-[10px] font-medium">
          <span className="text-base">📊</span>
          <span>Stats</span>
        </button>
      </div>
    </div>
  );
}
