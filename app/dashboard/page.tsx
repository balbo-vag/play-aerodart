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
}

interface Friendship {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: "pending" | "accepted";
  friendProfile?: Profile;
}

export default function DashboardPage() {
  const [myProfile, setMyProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Modals & Sliders
  const [showFriendsModal, setShowFriendsModal] = useState(false);
  const [showNewGameModal, setShowNewGameModal] = useState(false);

  // Friends System States
  const [activeFriendTab, setActiveFriendTab] = useState<"list" | "requests" | "search">("list");
  const [friends, setFriends] = useState<Friendship[]>([]);
  const [pendingRequests, setPendingRequests] = useState<Friendship[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Profile[]>([]);

  // Match Configuration States
  const [selectedMode, setSelectedMode] = useState<"X01" | "BOBS_27" | "CRICKET" | "AROUND_THE_CLOCK">("X01");
  const [x01Score, setX01Score] = useState<301 | 501 | 701>(501);
  const [inRule, setInRule] = useState<"straight" | "double" | "master">("straight");
  const [outRule, setOutRule] = useState<"straight" | "double" | "master">("double");
  const [setsToWin, setSetsToWin] = useState(1);
  const [legsToWin, setLegsToWin] = useState(3);
  const [opponentType, setOpponentType] = useState<"local" | "bot" | "friend">("bot");
  const [botLevel, setBotLevel] = useState<"easy" | "medium" | "hard" | "pro">("medium");

  useEffect(() => {
    async function loadUserData() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      }

      const userId = session.user.id;
      const { data } = await supabase.from("profiles").select("id, username").eq("id", userId).single();

      const currentProfile = {
        id: userId,
        username: data?.username || session.user.user_metadata?.username || "Spieler",
      };

      setMyProfile(currentProfile);
      await fetchFriendships(userId);
      setLoading(false);
    }

    loadUserData();
  }, [router]);

  async function fetchFriendships(userId: string) {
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
  }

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

  const acceptRequest = async (id: string) => {
    await supabase.from("friendships").update({ status: "accepted" }).eq("id", id);
    if (myProfile) fetchFriendships(myProfile.id);
  };

  const deleteFriendship = async (id: string) => {
    await supabase.from("friendships").delete().eq("id", id);
    if (myProfile) fetchFriendships(myProfile.id);
  };

  const startMatch = () => {
    const gameConfig = {
      mode: selectedMode,
      x01Score,
      inRule,
      outRule,
      setsToWin,
      legsToWin,
      opponentType,
      botLevel,
    };
    
    // Konfiguration im LocalStorage speichern & zum Scorer navigieren
    localStorage.setItem("aerodart_active_match", JSON.stringify(gameConfig));
    router.push("/dashboard/game");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center font-sans">
        <p className="text-xs text-slate-400 uppercase tracking-widest font-mono">Lade AeroDart...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col">
      {/* Navigation */}
      <header className="border-b border-slate-800/80 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
            <img src="/logo.png" alt="AeroDart Logo" className="h-9 w-auto object-contain" />
          </div>

          <div className="flex items-center gap-3">
            {/* Freundesliste-Button */}
            <button
              onClick={() => setShowFriendsModal(true)}
              className="relative p-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-full transition-all"
              title="Freundesliste"
            >
              👥
              {pendingRequests.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-emerald-500 text-slate-950 text-[10px] w-4 h-4 rounded-full font-bold flex items-center justify-center">
                  {pendingRequests.length}
                </span>
              )}
            </button>

            {/* Profil-Button */}
            <button
              onClick={() => router.push("/dashboard/profile")}
              className="flex items-center gap-2 bg-slate-900 border border-slate-800 hover:border-emerald-500/50 rounded-full px-3.5 py-1.5 transition-all group"
            >
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-mono font-medium text-slate-200 group-hover:text-emerald-400 transition-colors">
                @{myProfile?.username}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <section className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-900/90 to-emerald-950/40 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl">
          <div className="relative z-10 max-w-2xl space-y-4">
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white">
              WILLKOMMEN ZURÜCK, <span className="text-emerald-400 uppercase">@{myProfile?.username}</span>!
            </h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              Starte ein lokales Spiel am Board, spiele gegen Trainings-Bots oder verwalte deine Matches.
            </p>

            <div className="pt-2 flex flex-wrap gap-4">
              <button
                onClick={() => setShowNewGameModal(true)}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-6 py-3.5 rounded-xl transition-all text-sm uppercase tracking-wider shadow-lg shadow-emerald-500/20 active:scale-95"
              >
                🎯 Neues Spiel Starten
              </button>
            </div>
          </div>
        </section>

        {/* Stats Grid */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-sm">
            <p className="text-xs text-slate-400 uppercase font-medium tracking-wider">3-Dart Average</p>
            <p className="text-2xl font-black text-white mt-1 font-mono">0.00</p>
          </div>
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-sm">
            <p className="text-xs text-slate-400 uppercase font-medium tracking-wider">Checkout Quote</p>
            <p className="text-2xl font-black text-emerald-400 mt-1 font-mono">0.0%</p>
          </div>
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-sm">
            <p className="text-xs text-slate-400 uppercase font-medium tracking-wider">180er Treffer</p>
            <p className="text-2xl font-black text-amber-400 mt-1 font-mono">0</p>
          </div>
          <div className="bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-sm">
            <p className="text-xs text-slate-400 uppercase font-medium tracking-wider">Spiele Gewonnen</p>
            <p className="text-2xl font-black text-white mt-1 font-mono">0</p>
          </div>
        </section>
      </main>

      {/* MODAL: FREUNDESLISTE */}
      {showFriendsModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-6">
            <div className="flex justify-between items-center pb-4 border-b border-slate-800">
              <h2 className="text-lg font-bold text-white uppercase tracking-wider">Freundesliste</h2>
              <button onClick={() => setShowFriendsModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            <div className="flex gap-2 border-b border-slate-800 pb-2">
              <button
                onClick={() => setActiveFriendTab("list")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase ${activeFriendTab === "list" ? "bg-emerald-500 text-slate-950" : "text-slate-400"}`}
              >
                Freunde ({friends.length})
              </button>
              <button
                onClick={() => setActiveFriendTab("requests")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase ${activeFriendTab === "requests" ? "bg-emerald-500 text-slate-950" : "text-slate-400"}`}
              >
                Anfragen ({pendingRequests.length})
              </button>
              <button
                onClick={() => setActiveFriendTab("search")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase ${activeFriendTab === "search" ? "bg-emerald-500 text-slate-950" : "text-slate-400"}`}
              >
                Suchen
              </button>
            </div>

            {activeFriendTab === "list" && (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {friends.length === 0 ? <p className="text-xs text-slate-500">Keine Freunde vorhanden.</p> : friends.map(f => (
                  <div key={f.id} className="bg-slate-950 p-3 rounded-xl flex justify-between items-center">
                    <span className="font-mono text-sm">@{f.friendProfile?.username}</span>
                    <button onClick={() => deleteFriendship(f.id)} className="text-xs text-slate-500 hover:text-red-400">Entfernen</button>
                  </div>
                ))}
              </div>
            )}

            {activeFriendTab === "requests" && (
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {pendingRequests.map(req => (
                  <div key={req.id} className="bg-slate-950 p-3 rounded-xl flex justify-between items-center">
                    <span className="font-mono text-sm">@{req.friendProfile?.username}</span>
                    {req.receiver_id === myProfile?.id ? (
                      <div className="flex gap-2">
                        <button onClick={() => acceptRequest(req.id)} className="bg-emerald-500 text-slate-950 px-2 py-1 rounded text-xs font-bold">Annehmen</button>
                        <button onClick={() => deleteFriendship(req.id)} className="bg-slate-800 text-slate-300 px-2 py-1 rounded text-xs font-bold">Ablehnen</button>
                      </div>
                    ) : <span className="text-xs text-slate-500">Angefragt...</span>}
                  </div>
                ))}
              </div>
            )}

            {activeFriendTab === "search" && (
              <div className="space-y-4">
                <form onSubmit={handleSearch} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Username..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm font-mono text-white focus:outline-none"
                  />
                  <button type="submit" className="bg-emerald-500 text-slate-950 px-4 rounded-xl text-xs font-bold">Suchen</button>
                </form>
                <div className="space-y-2">
                  {searchResults.map(u => (
                    <div key={u.id} className="bg-slate-950 p-3 rounded-xl flex justify-between items-center">
                      <span className="font-mono text-sm">@{u.username}</span>
                      <button onClick={() => sendFriendRequest(u.id)} className="bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-xs px-3 py-1.5 rounded-lg font-bold">Anfragen</button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: NEUES SPIEL STARTEN */}
      {showNewGameModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 md:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-4 border-b border-slate-800">
              <h2 className="text-xl font-bold text-white uppercase tracking-wider">Neues Match Konfigurieren</h2>
              <button onClick={() => setShowNewGameModal(false)} className="text-slate-400 hover:text-white">✕</button>
            </div>

            {/* 1. Spielmodus */}
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-wider text-slate-400 font-medium">Spielmodus</label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {[
                  { id: "X01", label: "X01 Klassisch" },
                  { id: "BOBS_27", label: "Bob's 27" },
                  { id: "CRICKET", label: "Cricket" },
                  { id: "AROUND_THE_CLOCK", label: "Around The Clock" },
                ].map((mode) => (
                  <button
                    key={mode.id}
                    onClick={() => setSelectedMode(mode.id as any)}
                    className={`p-3 rounded-xl border text-xs font-bold transition-all ${
                      selectedMode === mode.id
                        ? "bg-emerald-500 border-emerald-400 text-slate-950"
                        : "bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700"
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Optionale Regeln für X01 */}
            {selectedMode === "X01" && (
              <div className="space-y-4 pt-2 border-t border-slate-800/80">
                {/* Startpunkte */}
                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-wider text-slate-400 font-medium">Startpunkte</label>
                  <div className="flex gap-2">
                    {[301, 501, 701].map((pts) => (
                      <button
                        key={pts}
                        onClick={() => setX01Score(pts as any)}
                        className={`flex-1 py-2 rounded-xl border text-xs font-mono font-bold transition-all ${
                          x01Score === pts ? "bg-emerald-500/10 border-emerald-500 text-emerald-400" : "bg-slate-950 border-slate-800 text-slate-400"
                        }`}
                      >
                        {pts}
                      </button>
                    ))}
                  </div>
                </div>

                {/* In / Out Mode */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs uppercase tracking-wider text-slate-400 font-medium">In Mode</label>
                    <select
                      value={inRule}
                      onChange={(e) => setInRule(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                    >
                      <option value="straight">Straight In</option>
                      <option value="double">Double In</option>
                      <option value="master">Master In</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs uppercase tracking-wider text-slate-400 font-medium">Out Mode</label>
                    <select
                      value={outRule}
                      onChange={(e) => setOutRule(e.target.value as any)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                    >
                      <option value="double">Double Out</option>
                      <option value="straight">Straight Out</option>
                      <option value="master">Master Out</option>
                    </select>
                  </div>
                </div>

                {/* Legs & Sets */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs uppercase tracking-wider text-slate-400 font-medium">First to Legs</label>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={legsToWin}
                      onChange={(e) => setLegsToWin(parseInt(e.target.value) || 1)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs uppercase tracking-wider text-slate-400 font-medium">First to Sets</label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={setsToWin}
                      onChange={(e) => setSetsToWin(parseInt(e.target.value) || 1)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-mono text-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Gegner Auswahl */}
            <div className="space-y-2 pt-2 border-t border-slate-800/80">
              <label className="text-xs uppercase tracking-wider text-slate-400 font-medium">Gegner</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "bot", label: "🤖 Bot / KI" },
                  { id: "local", label: "🎯 Lokal (Passing)" },
                  { id: "friend", label: "👥 Freund Online" },
                ].map((op) => (
                  <button
                    key={op.id}
                    onClick={() => setOpponentType(op.id as any)}
                    className={`p-2.5 rounded-xl border text-xs font-bold transition-all ${
                      opponentType === op.id ? "bg-emerald-500/10 border-emerald-500 text-emerald-400" : "bg-slate-950 border-slate-800 text-slate-400"
                    }`}
                  >
                    {op.label}
                  </button>
                ))}
              </div>

              {/* Bot Stärke */}
              {opponentType === "bot" && (
                <div className="pt-2 space-y-2">
                  <label className="text-xs uppercase tracking-wider text-slate-400 font-medium">Bot Stärke</label>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { id: "easy", label: "Anfänger (~35 Avg)" },
                      { id: "medium", label: "Fortgeschritten (~55 Avg)" },
                      { id: "hard", label: "Pro (~75 Avg)" },
                      { id: "pro", label: "Meister (~95 Avg)" },
                    ].map((lvl) => (
                      <button
                        key={lvl.id}
                        onClick={() => setBotLevel(lvl.id as any)}
                        className={`p-2 rounded-xl border text-[11px] font-bold text-center transition-all ${
                          botLevel === lvl.id ? "bg-slate-800 border-emerald-500 text-white" : "bg-slate-950 border-slate-800 text-slate-500"
                        }`}
                      >
                        {lvl.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Match Start Button */}
            <button
              onClick={startMatch}
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold py-4 rounded-xl transition-all text-sm uppercase tracking-wider shadow-lg shadow-emerald-500/20 active:scale-98"
            >
              🚀 Match Jetzt Starten
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
