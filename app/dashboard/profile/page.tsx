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
  email?: string;
  createdAt?: string;
}

interface Friendship {
  id: string;
  sender_id: string;
  receiver_id: string;
  status: "pending" | "accepted";
  friendProfile?: Profile;
}

export default function ProfilePage() {
  const [activeTab, setActiveTab] = useState<"overview" | "friends" | "search">("overview");
  const [myProfile, setMyProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Freunde & Anfragen
  const [friends, setFriends] = useState<Friendship[]>([]);
  const [pendingRequests, setPendingRequests] = useState<Friendship[]>([]);

  // Suche
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Profile[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchMessage, setSearchMessage] = useState("");

  const router = useRouter();

  useEffect(() => {
    loadUserData();
  }, []);

  async function loadUserData() {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      router.push("/login");
      return;
    }

    const userId = session.user.id;

    // 1. Mein Profil laden
    const { data: prof } = await supabase
      .from("profiles")
      .select("id, username")
      .eq("id", userId)
      .single();

    setMyProfile({
      id: userId,
      username: prof?.username || session.user.user_metadata?.username || "Spieler",
      email: session.user.email,
      createdAt: new Date(session.user.created_at).toLocaleDateString("de-DE"),
    });

    // 2. Freundschaften laden
    await fetchFriendships(userId);
    setLoading(false);
  }

  async function fetchFriendships(currentUserId: string) {
    const { data, error } = await supabase
      .from("friendships")
      .select("*")
      .or(`sender_id.eq.${currentUserId},receiver_id.eq.${currentUserId}`);

    if (error || !data) return;

    // IDs aller Freunde / Anfrager sammeln
    const otherUserIds = data.map(f => f.sender_id === currentUserId ? f.receiver_id : f.sender_id);

    if (otherUserIds.length === 0) {
      setFriends([]);
      setPendingRequests([]);
      return;
    }

    const { data: profiles } = await supabase
      .from("profiles")
      .select("id, username")
      .in("id", otherUserIds);

    const profileMap = new Map(profiles?.map(p => [p.id, p]));

    const accepted: Friendship[] = [];
    const pending: Friendship[] = [];

    data.forEach(item => {
      const friendId = item.sender_id === currentUserId ? item.receiver_id : item.sender_id;
      const formatted: Friendship = {
        ...item,
        friendProfile: profileMap.get(friendId) || { id: friendId, username: "Unbekannt" },
      };

      if (item.status === "accepted") {
        accepted.push(formatted);
      } else if (item.status === "pending") {
        pending.push(formatted);
      }
    });

    setFriends(accepted);
    setPendingRequests(pending);
  }

  // Suche nach Usern
  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearchLoading(true);
    setSearchMessage("");

    const { data, error } = await supabase
      .from("profiles")
      .select("id, username")
      .ilike("username", `%${searchQuery.trim().toLowerCase()}%`)
      .neq("id", myProfile?.id)
      .limit(5);

    setSearchLoading(false);

    if (error || !data || data.length === 0) {
      setSearchResults([]);
      setSearchMessage("Keine Spieler gefunden.");
    } else {
      setSearchResults(data);
    }
  };

  // Freundschaftsanfrage senden
  const sendFriendRequest = async (receiverId: string) => {
    if (!myProfile) return;

    const { error } = await supabase.from("friendships").insert({
      sender_id: myProfile.id,
      receiver_id: receiverId,
      status: "pending",
    });

    if (error) {
      alert("Anfrage konnte nicht gesendet werden (evtl. existiert sie bereits).");
    } else {
      alert("Freundschaftsanfrage gesendet!");
      fetchFriendships(myProfile.id);
    }
  };

  // Anfrage annehmen
  const acceptRequest = async (friendshipId: string) => {
    const { error } = await supabase
      .from("friendships")
      .update({ status: "accepted" })
      .eq("id", friendshipId);

    if (!error && myProfile) {
      fetchFriendships(myProfile.id);
    }
  };

  // Anfrage/Freund löschen
  const deleteFriendship = async (friendshipId: string) => {
    const { error } = await supabase
      .from("friendships")
      .delete()
      .eq("id", friendshipId);

    if (!error && myProfile) {
      fetchFriendships(myProfile.id);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center font-sans">
        <p className="text-xs text-slate-400 uppercase tracking-widest font-mono">Lade Profil & Freunde...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800/80 bg-slate-900/50 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
            <img src="/logo.png" alt="AeroDart Logo" className="h-9 w-auto object-contain" />
          </div>

          <button
            onClick={() => router.push("/dashboard")}
            className="text-xs text-slate-400 hover:text-white transition-colors uppercase tracking-wider font-semibold"
          >
            ← Zurück zum Dashboard
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-8 space-y-6">
        
        {/* Profile Card Header */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl">
          <div className="flex flex-col md:flex-row items-center gap-6 pb-6 border-b border-slate-800">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-slate-950 text-3xl font-black shadow-lg shadow-emerald-500/20 font-mono">
              {myProfile?.username.charAt(0).toUpperCase()}
            </div>
            <div className="text-center md:text-left space-y-1">
              <h1 className="text-2xl font-bold text-white font-mono">@{myProfile?.username}</h1>
              <p className="text-xs text-slate-400">Mitglied seit {myProfile?.createdAt}</p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex gap-2 mt-6 border-b border-slate-800 pb-2">
            <button
              onClick={() => setActiveTab("overview")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all ${
                activeTab === "overview" ? "bg-emerald-500 text-slate-950" : "text-slate-400 hover:text-white"
              }`}
            >
              Übersicht
            </button>
            <button
              onClick={() => setActiveTab("friends")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all flex items-center gap-2 ${
                activeTab === "friends" ? "bg-emerald-500 text-slate-950" : "text-slate-400 hover:text-white"
              }`}
            >
              Freunde ({friends.length})
              {pendingRequests.length > 0 && (
                <span className="bg-amber-500 text-slate-950 text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                  {pendingRequests.length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("search")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all ${
                activeTab === "search" ? "bg-emerald-500 text-slate-950" : "text-slate-400 hover:text-white"
              }`}
            >
              Spieler Suchen
            </button>
          </div>

          {/* TAB 1: ÜBERSICHT */}
          {activeTab === "overview" && (
            <div className="pt-6 space-y-4">
              <h3 className="text-xs uppercase tracking-wider text-slate-400 font-medium">Account Details</h3>
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                  <p className="text-[10px] text-slate-500 uppercase font-medium">Nutzername</p>
                  <p className="text-sm font-mono text-white mt-1">@{myProfile?.username}</p>
                </div>

                <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
                  <p className="text-[10px] text-slate-500 uppercase font-medium">E-Mail Adresse</p>
                  <p className="text-sm font-mono text-white mt-1">{myProfile?.email}</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: FREUNDESLISTE & ANFRAGEN */}
          {activeTab === "friends" && (
            <div className="pt-6 space-y-6">
              {/* Offene Anfragen */}
              {pendingRequests.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs uppercase tracking-wider text-amber-400 font-medium">Offene Anfragen</h3>
                  <div className="space-y-2">
                    {pendingRequests.map(req => {
                      const isIncoming = req.receiver_id === myProfile?.id;
                      return (
                        <div key={req.id} className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
                          <span className="font-mono text-sm text-white">@{req.friendProfile?.username}</span>
                          {isIncoming ? (
                            <div className="flex gap-2">
                              <button
                                onClick={() => acceptRequest(req.id)}
                                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-3 py-1.5 rounded-lg text-xs uppercase"
                              >
                                Annehmen
                              </button>
                              <button
                                onClick={() => deleteFriendship(req.id)}
                                className="bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold px-3 py-1.5 rounded-lg text-xs uppercase"
                              >
                                Ablehnen
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-slate-500 italic">Angefragt...</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Freundesliste */}
              <div className="space-y-3">
                <h3 className="text-xs uppercase tracking-wider text-slate-400 font-medium">Meine Freunde</h3>
                {friends.length === 0 ? (
                  <p className="text-xs text-slate-500 italic">Du hast noch keine Freunde hinzugefügt.</p>
                ) : (
                  <div className="space-y-2">
                    {friends.map(f => (
                      <div key={f.id} className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
                        <span className="font-mono text-sm text-white">@{f.friendProfile?.username}</span>
                        <button
                          onClick={() => deleteFriendship(f.id)}
                          className="text-xs text-slate-500 hover:text-red-400 transition-colors uppercase"
                        >
                          Entfernen
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: SPIELER SUCHEN */}
          {activeTab === "search" && (
            <div className="pt-6 space-y-4">
              <form onSubmit={handleSearch} className="flex gap-2">
                <input
                  type="text"
                  placeholder="Nutzername suchen..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white text-sm font-mono focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  disabled={searchLoading}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-6 rounded-xl text-xs uppercase tracking-wider disabled:opacity-50"
                >
                  {searchLoading ? "Sucht..." : "Suchen"}
                </button>
              </form>

              {searchMessage && <p className="text-xs text-slate-400">{searchMessage}</p>}

              <div className="space-y-2 pt-2">
                {searchResults.map(user => (
                  <div key={user.id} className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
                    <span className="font-mono text-sm text-white">@{user.username}</span>
                    <button
                      onClick={() => sendFriendRequest(user.id)}
                      className="bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-white font-semibold px-4 py-2 rounded-xl text-xs uppercase transition-all"
                    >
                      Anfragen
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
