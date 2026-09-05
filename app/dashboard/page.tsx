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

interface Friendship {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: "pending" | "accepted";
  friendProfile?: { id: string; username: string; avatarUrl?: string | null };
}

const TRANSLATIONS: Record<string, Record<string, string>> = {
  de: {
    online: "Online",
    matches: "Matches",
    unranked: "Ungewertet",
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
    sound: "Sound-Effekte",
    language: "Sprache / Language",
    save: "Speichern",
    friends: "Freundesliste",
    requests: "Anfragen",
    search: "Suchen",
  },
  en: {
    online: "Online",
    matches: "Matches",
    unranked: "Unranked",
    avg: "3-Dart Avg",
    winRate: "Win Rate",
    checkout: "Checkout",
    statsLock: "🔒 Statistics unlock after 10 played matches.",
    quickPlay: "Quick Play",
    playNow: "PLAY NOW",
    playDesc: "Local, Bot or with friends on the board",
    onlineLobby: "Online Lobby",
    findOpponent: "FIND OPPONENT",
    onlineDesc: "Matchmaking based on skill level",
    profile: "Profile & Account",
    cameraSetup: "Board Camera Setup",
    settings: "Settings",
    logout: "Logout",
    sound: "Sound Effects",
    language: "Language",
    save: "Save",
    friends: "Friends",
    requests: "Requests",
    search: "Search",
  },
  nl: {
    online: "Online",
    matches: "Wedstrijden",
    unranked: "Geen rang",
    avg: "3-Dart Gem.",
    winRate: "Winstpercentage",
    checkout: "Checkout",
    statsLock: "🔒 Statistieken worden ontgrendeld na 10 gespeelde wedstrijden.",
    quickPlay: "Snel Spel",
    playNow: "NU SPELEN",
    playDesc: "Lokaal, Bot of met vrienden",
    onlineLobby: "Online Lobby",
    findOpponent: "ZOEK TEGENSTANDER",
    onlineDesc: "Matchmaking op basis van vaardigheid",
    profile: "Profiel & Account",
    cameraSetup: "Bord Camera Setup",
    settings: "Instellingen",
    logout: "Uitloggen",
    sound: "Geluidseffecten",
    language: "Taal / Language",
    save: "Opslaan",
    friends: "Vrienden",
    requests: "Verzoeken",
    search: "Zoeken",
  },
};

export default function DashboardPage() {
  const [myProfile, setMyProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const [showSidebar, setShowSidebar] = useState(false);
  const [showFriendsModal, setShowFriendsModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);

  const [friends, setFriends] = useState<Friendship[]>([]);
  const [pendingRequests, setPendingRequests] = useState<Friendship[]>([]);
  const [activeFriendTab, setActiveFriendTab] = useState<"list" | "requests" | "search">("list");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<{ id: string; username: string; avatarUrl?: string | null }[]>([]);

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selectedLanguage, setSelectedLanguage] = useState("de");

  const router = useRouter();
  const t = TRANSLATIONS[selectedLanguage] || TRANSLATIONS.de;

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
        setLoading(false);

        const fetchLatestProfile = async () => {
          const { data } = await supabase
            .from("profiles")
            .select("id, username, avatar_url, elo, games_played, avg_3dart, win_rate, checkout_pct")
            .eq("id", userId)
            .maybeSingle();

          if (isMounted && data) {
            setMyProfile({
              id: userId,
              username: data.username || session.user.user_metadata?.username || "Spieler",
              avatarUrl: data.avatar_url || null,
              elo: data.elo || 1000,
              gamesPlayed: data.games_played || 0,
              avg3Dart: data.avg_3dart ?? null,
              winRate: data.win_rate ?? null,
              checkoutPct: data.checkout_pct ?? null,
            });
          }
        };

        await fetchLatestProfile();
        fetchFriendships(userId);

        // Realtime Listener
        const channel = supabase
          .channel(`profile-updates-${userId}`)
          .on(
            "postgres_changes",
            { event: "UPDATE", schema: "public", table: "profiles", filter: `id=eq.${userId}` },
            (payload) => {
              if (payload.new && isMounted) {
                setMyProfile((prev) =>
                  prev
                    ? {
                        ...prev,
                        username: payload.new.username,
                        avatarUrl: payload.new.avatar_url,
                      }
                    : null
                );
              }
            }
          )
          .subscribe();

        return () => {
          supabase.removeChannel(channel);
        };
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
      if (otherUserIds.length === 0) {
        setFriends([]);
        setPendingRequests([]);
        return;
      }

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
      const fileName = `${myProfile.id}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("avatars").getPublicUrl(fileName);
      const publicUrl = data.publicUrl;

      await supabase.from("profiles").update({ avatar_url: publicUrl }).eq("id", myProfile.id);

      setMyProfile((prev) => (prev ? { ...prev, avatarUrl: publicUrl } : null));
      alert("Profilbild erfolgreich geändert!");
    } catch (err) {
      alert("Fehler beim Hochladen des Bildes.");
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    const { data } = await supabase
      .from("profiles")
      .select("id, username, avatar_url")
      .ilike("username", `%${searchQuery.trim().toLowerCase()}%`)
      .neq("id", myProfile?.id)
      .limit(5);

    setSearchResults((data || []).map((d) => ({ id: d.id, username: d.username, avatarUrl: d.avatar_url })));
  };

  const sendFriendRequest = async (receiverId: string) => {
    if (!myProfile) return;
    await supabase.from("friendships").insert({ sender_id: myProfile.id, receiver_id: receiverId, status: "pending" });
    fetchFriendships(myProfile.id);
  };

  const acceptRequest = async (id: string) => {
    await supabase.from("friendships").update({ status: "accepted" }).eq("id", id);
    if (myProfile) fetchFriendships(myProfile.id);
  };

  const deleteFriendship = async (id: string) => {
    await supabase.from("friendships").delete().eq("id", id);
    if (myProfile) fetchFriendships(myProfile.id);
  };

  const hasMinMatches = (myProfile?.gamesPlayed || 0) >= 10;
  const currentRank = getRankByElo(myProfile?.elo || 1000, myProfile?.gamesPlayed || 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0708] text-slate-100 flex items-center justify-center font-sans">
        <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-28 selection:bg-rose-600 selection:text-white">
      <header className="px-4 py-3 flex items-center justify-between border-b border-rose-950/40 bg-[#0a0708]/85 sticky top-0 z-40 backdrop-blur-md">
        <button
          onClick={() => setShowSidebar(true)}
          className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-300 hover:text-rose-400 hover:border-rose-500/40 transition-all active:scale-95"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-8 w-auto object-contain" />
        </div>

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

      <main className="max-w-md mx-auto px-4 py-5 space-y-5">
        <div className="relative overflow-hidden bg-gradient-to-br from-[#160c10] via-[#0f0a0d] to-[#0d1410] border border-rose-900/40 rounded-2xl p-4 shadow-xl shadow-rose-950/20 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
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
                    <span className="text-[9px] text-white font-bold uppercase">Foto</span>
                  </div>
                </div>
              </label>

              <div>
                <h2 className="font-extrabold text-white uppercase tracking-wider text-sm">{myProfile?.username}</h2>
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

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-800/80 text-center">
            <div className="border-r border-slate-800/80 pr-2">
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">{t.avg}</p>
              <p className="text-sm font-extrabold font-mono mt-1 text-emerald-400">
                {hasMinMatches && myProfile?.avg3Dart !== null ? myProfile?.avg3Dart : "—"}
              </p>
            </div>
            <div className="border-r border-slate-800/80 pr-2">
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">{t.winRate}</p>
              <p className="text-sm font-extrabold font-mono mt-1 text-rose-400">
                {hasMinMatches && myProfile?.winRate !== null ? `${myProfile?.winRate}%` : "—"}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">{t.checkout}</p>
              <p className="text-sm font-extrabold font-mono mt-1 text-emerald-300">
                {hasMinMatches && myProfile?.checkoutPct !== null ? `${myProfile?.checkoutPct}%` : "—"}
              </p>
            </div>
          </div>

          {!hasMinMatches && (
            <p className="text-[10px] text-center text-slate-500 font-mono pt-1">
              {t.statsLock}
            </p>
          )}
        </div>

        <div
          onClick={() => router.push("/dashboard/new-game")}
          className="relative overflow-hidden rounded-2xl border border-rose-500/30 bg-gradient-to-r from-rose-950/60 via-slate-900 to-slate-950 p-5 cursor-pointer group shadow-xl hover:border-rose-500/60 transition-all hover:scale-[1.01]"
        >
          <div className="relative z-10 space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-400 text-[10px] font-bold">
              <span>🎯</span> {t.quickPlay}
            </div>
            <h3 className="text-2xl font-black text-white tracking-wider uppercase pt-1">{t.playNow}</h3>
            <p className="text-xs text-slate-400">{t.playDesc}</p>
          </div>
        </div>

        <div
          onClick={() => router.push("/dashboard/online")}
          className="relative overflow-hidden rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-950 p-5 cursor-pointer group shadow-xl hover:border-emerald-500/60 transition-all hover:scale-[1.01]"
        >
          <div className="relative z-10 space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> {t.onlineLobby}
            </div>
            <h3 className="text-2xl font-black text-white tracking-wider uppercase pt-1">{t.findOpponent}</h3>
            <p className="text-xs text-slate-400">{t.onlineDesc}</p>
          </div>
        </div>
      </main>

      {/* SIDEBAR */}
      {showSidebar && (
        <div className="fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity duration-300" onClick={() => setShowSidebar(false)} />

          <div className="relative w-80 max-w-[80%] bg-[#0f090c] border-r border-rose-950/50 h-full p-4 flex flex-col space-y-5 z-10 overflow-y-auto animate-fadeIn">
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
                  <p className="text-[10px] text-emerald-400 font-mono">{t.profile} ›</p>
                </div>
              </div>
            </div>

            <div className="space-y-1 flex-1 text-xs font-semibold">
              <button
                onClick={() => { setShowSidebar(false); router.push("/dashboard/profile"); }}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-900 text-slate-300 hover:text-rose-400 transition-colors"
              >
                <span className="flex items-center gap-3">👤 {t.profile}</span>
                <span>›</span>
              </button>

              <button
                onClick={() => { setShowSidebar(false); router.push("/dashboard/setup"); }}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-900 text-slate-300 hover:text-emerald-400 transition-colors"
              >
                <span className="flex items-center gap-3">🎯 {t.cameraSetup}</span>
                <span>›</span>
              </button>

              <button
                onClick={() => { setShowSidebar(false); setShowSettingsModal(true); }}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-slate-900 text-slate-300 hover:text-rose-400 transition-colors"
              >
                <span className="flex items-center gap-3">⚙️ {t.settings}</span>
                <span>›</span>
              </button>

              <hr className="border-slate-800/80 my-3" />

              <button
                onClick={handleLogout}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-rose-500/10 text-rose-400 transition-colors"
              >
                <span className="flex items-center gap-3">🚪 {t.logout}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SETTINGS MODAL */}
      {showSettingsModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#120a0e] border border-rose-900/40 rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <h3 className="font-extrabold text-white text-xs uppercase tracking-wider">{t.settings}</h3>
              <button onClick={() => setShowSettingsModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800">
                <span className="text-xs font-medium text-slate-200">{t.sound}</span>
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
                <label className="text-xs font-medium text-slate-400">{t.language}</label>
                <select
                  value={selectedLanguage}
                  onChange={(e) => setSelectedLanguage(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white focus:outline-none font-mono"
                >
                  <option value="de">🇩🇪 Deutsch</option>
                  <option value="en">🇬🇧 English</option>
                  <option value="nl">🇳🇱 Nederlands</option>
                </select>
              </div>
            </div>

            <button
              onClick={() => setShowSettingsModal(false)}
              className="w-full bg-rose-600 hover:bg-rose-500 text-white py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all mt-4"
            >
              {t.save}
            </button>
          </div>
        </div>
      )}

      {/* FRIENDS MODAL */}
      {showFriendsModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#120a0e] border border-rose-900/40 rounded-3xl max-w-sm w-full p-5 space-y-4 shadow-2xl">
            <div className="flex justify-between items-center pb-2 border-b border-slate-800">
              <h3 className="font-extrabold text-white text-xs uppercase tracking-wider">{t.friends}</h3>
              <button onClick={() => setShowFriendsModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="flex gap-1 bg-slate-950 p-1 rounded-xl">
              <button
                onClick={() => setActiveFriendTab("list")}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  activeFriendTab === "list" ? "bg-gradient-to-r from-rose-600 to-emerald-600 text-white" : "text-slate-400"
                }`}
              >
                {t.friends} ({friends.length})
              </button>
              <button
                onClick={() => setActiveFriendTab("requests")}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  activeFriendTab === "requests" ? "bg-gradient-to-r from-rose-600 to-emerald-600 text-white" : "text-slate-400"
                }`}
              >
                {t.requests} ({pendingRequests.length})
              </button>
              <button
                onClick={() => setActiveFriendTab("search")}
                className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  activeFriendTab === "search" ? "bg-gradient-to-r from-rose-600 to-emerald-600 text-white" : "text-slate-400"
                }`}
              >
                {t.search}
              </button>
            </div>

            {activeFriendTab === "list" && (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {friends.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-4">Keine Freunde vorhanden.</p>
                ) : (
                  friends.map((f) => (
                    <div key={f.id} className="bg-slate-950 p-2.5 rounded-xl flex items-center justify-between border border-slate-800/50">
                      <span className="font-mono text-xs text-slate-200">@{f.friendProfile?.username}</span>
                      <button onClick={() => deleteFriendship(f.id)} className="text-[10px] text-rose-500 hover:text-rose-400 uppercase font-bold">
                        Löschen
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeFriendTab === "requests" && (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {pendingRequests.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-4">Keine Anfragen.</p>
                ) : (
                  pendingRequests.map((req) => (
                    <div key={req.id} className="bg-slate-950 p-2.5 rounded-xl flex items-center justify-between border border-slate-800/50">
                      <span className="font-mono text-xs text-slate-200">@{req.friendProfile?.username}</span>
                      {req.receiver_id === myProfile?.id ? (
                        <div className="flex gap-1">
                          <button onClick={() => acceptRequest(req.id)} className="bg-emerald-500 text-slate-950 text-[10px] px-2 py-1 rounded font-bold">
                            ✓
                          </button>
                          <button onClick={() => deleteFriendship(req.id)} className="bg-rose-600 text-white text-[10px] px-2 py-1 rounded font-bold">
                            ✕
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-500 italic">Angefragt...</span>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {activeFriendTab === "search" && (
              <div className="space-y-3">
                <form onSubmit={handleSearch} className="flex gap-1.5">
                  <input
                    type="text"
                    placeholder="User suchen..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none"
                  />
                  <button type="submit" className="bg-emerald-500 text-slate-950 px-3 rounded-xl text-xs font-bold uppercase">
                    Suchen
                  </button>
                </form>
                <div className="space-y-1.5 max-h-36 overflow-y-auto">
                  {searchResults.map((u) => (
                    <div key={u.id} className="bg-slate-950 p-2 rounded-xl flex items-center justify-between">
                      <span className="font-mono text-xs text-slate-200">@{u.username}</span>
                      <button onClick={() => sendFriendRequest(u.id)} className="bg-rose-600 hover:bg-rose-500 text-white text-[10px] px-2.5 py-1 rounded-lg font-bold">
                        + Anfrage
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#120a0e]/90 border border-rose-900/50 backdrop-blur-md rounded-2xl px-6 py-2.5 flex items-center gap-8 shadow-2xl z-30">
        <button onClick={() => router.push("/dashboard")} className="flex flex-col items-center text-rose-500 text-[10px] font-extrabold">
          <span className="text-base">🏠</span>
          <span>Home</span>
        </button>

        <button onClick={() => router.push("/dashboard/new-game")} className="flex flex-col items-center text-slate-400 hover:text-emerald-400 text-[10px] font-medium">
          <span className="text-base">🎯</span>
          <span>Spielen</span>
        </button>

        <button onClick={() => router.push("/dashboard/leaderboard")} className="flex flex-col items-center text-slate-400 hover:text-rose-400 text-[10px] font-medium">
          <span className="text-base">🏆</span>
          <span>Ranking</span>
        </button>

        <button onClick={() => router.push("/dashboard/stats")} className="flex flex-col items-center text-slate-400 hover:text-rose-400 text-[10px] font-medium">
          <span className="text-base">📊</span>
          <span>Stats</span>
        </button>
      </div>
    </div>
  );
}





