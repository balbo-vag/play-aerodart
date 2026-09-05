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
  const [showFriendsModal, setShowFriendsModal] = useState(false);
  const [activeFriendTab, setActiveFriendTab] = useState<"list" | "requests" | "search">("list");
  const [friends, setFriends] = useState<Friendship[]>([]);
  const [pendingRequests, setPendingRequests] = useState<Friendship[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Profile[]>([]);

  const router = useRouter();

  useEffect(() => {
    let isMounted = true;

    async function loadUserData() {
      try {
        // Fallback Timeout: Falls Supabase hängt, löse nach 2,5s ab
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

        // Setze das Profil direkt aus Session-Daten für blitzschnellen Aufbau
        setMyProfile({
          id: userId,
          username: defaultUsername,
        });

        setLoading(false);

        // Profil aus Datenbank & Freundesliste asynchron im Hintergrund laden
        supabase
          .from("profiles")
          .select("id, username")
          .eq("id", userId)
          .maybeSingle()
          .then(({ data }) => {
            if (isMounted && data?.username) {
              setMyProfile((prev) => (prev ? { ...prev, username: data.username } : null));
            }
          });

        fetchFriendships(userId);
      } catch (err) {
        console.error("Fehler beim Laden des Dashboards:", err);
        if (isMounted) setLoading(false);
      }
    }

    loadUserData();

    return () => {
      isMounted = false;
    };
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
      console.error("Fehler beim Laden der Freundschaften:", e);
    }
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

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center font-sans">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-slate-400 uppercase tracking-widest font-mono">Lade AeroDart...</p>
        </div>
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
            {/* Freundesliste Button */}
            <button
              onClick={() => setShowFriendsModal(true)}
              className="relative p-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-full transition-all text-sm"
              title="Freundesliste"
            >
              👥
              {pendingRequests.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-emerald-500 text-slate-950 text-[10px] w-4 h-4 rounded-full font-bold flex items-center justify-center">
                  {pendingRequests.length}
                </span>
              )}
            </button>

            {/* Profil Button */}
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
              Wähle aus über 8 verschiedenen Spielmodi, passe die Regeln nach deinen Wünschen an und leg los.
            </p>

            <div className="pt-2 flex flex-wrap gap-4">
              <button
                onClick={() => router.push("/dashboard/new-game")}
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

      {/* Friends Modal */}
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
                {pendingRequests.length === 0 ? <p className="text-xs text-slate-500">Keine offenen Anfragen.</p> : pendingRequests.map(req => (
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
    </div>
  );
}
