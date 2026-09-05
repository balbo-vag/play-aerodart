"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface FriendUser {
  id: string;
  username: string;
  avatar_url?: string | null;
  status?: string;
}

export default function FriendsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"friends" | "requests" | "search">("friends");
  
  const [friends, setFriends] = useState<FriendUser[]>([]);
  const [requests, setRequests] = useState<{ friendshipId: string; user: FriendUser }[]>([]);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<FriendUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      }
      setCurrentUserId(session.user.id);
      await loadData(session.user.id);
      setLoading(false);
    }
    init();
  }, [router]);

  async function loadData(userId: string) {
    // 1. Freunde laden (status = 'accepted')
    const { data: rawFriends } = await supabase
      .from("friendships")
      .select("*")
      .eq("status", "accepted")
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`);

    if (rawFriends) {
      const friendIds = rawFriends.map((f) => (f.sender_id === userId ? f.receiver_id : f.sender_id));
      if (friendIds.length > 0) {
        const { data: profilesData } = await supabase
          .from("profiles")
          .select("id, username, avatar_url, status")
          .in("id", friendIds);
        setFriends(profilesData || []);
      } else {
        setFriends([]);
      }
    }

    // 2. Anfragen laden (status = 'pending', receiver_id = ich)
    const { data: rawRequests } = await supabase
      .from("friendships")
      .select("id, sender_id")
      .eq("status", "pending")
      .eq("receiver_id", userId);

    if (rawRequests && rawRequests.length > 0) {
      const senderIds = rawRequests.map((r) => r.sender_id);
      const { data: sendersProfiles } = await supabase
        .from("profiles")
        .select("id, username, avatar_url, status")
        .in("id", senderIds);

      const formattedRequests = rawRequests.map((req) => {
        const userProf = sendersProfiles?.find((p) => p.id === req.sender_id);
        return {
          friendshipId: req.id,
          user: userProf || { id: req.sender_id, username: "Unbekannt", avatar_url: null },
        };
      });
      setRequests(formattedRequests);
    } else {
      setRequests([]);
    }
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!searchQuery.trim() || !currentUserId) return;

    const { data } = await supabase
      .from("profiles")
      .select("id, username, avatar_url, status")
      .ilike("username", `%${searchQuery.trim()}%`)
      .neq("id", currentUserId)
      .limit(10);

    setSearchResults(data || []);
  }

  async function sendFriendRequest(targetUserId: string) {
    if (!currentUserId) return;

    // Prüfen ob bereits eine Anfrage existiert
    const { data: existing } = await supabase
      .from("friendships")
      .select("*")
      .or(`and(sender_id.eq.${currentUserId},receiver_id.eq.${targetUserId}),and(sender_id.eq.${targetUserId},receiver_id.eq.${currentUserId})`)
      .maybeSingle();

    if (existing) {
      alert("Es besteht bereits eine Verbindung oder eine offene Anfrage!");
      return;
    }

    // Prüfen ob Zielperson Anfragen erlaubt
    const { data: targetProfile } = await supabase
      .from("profiles")
      .select("accepts_friend_requests")
      .eq("id", targetUserId)
      .single();

    if (targetProfile && targetProfile.accepts_friend_requests === false) {
      alert("Dieser Spieler akzeptiert aktuell keine Freundschaftsanfragen.");
      return;
    }

    const { error } = await supabase.from("friendships").insert({
      sender_id: currentUserId,
      receiver_id: targetUserId,
      status: "pending",
    });

    if (error) {
      alert("Fehler beim Senden der Anfrage: " + error.message);
    } else {
      alert("Freundschaftsanfrage erfolgreich gesendet!");
    }
  }

  async function acceptRequest(friendshipId: string) {
    const { error } = await supabase
      .from("friendships")
      .update({ status: "accepted" })
      .eq("id", friendshipId);

    if (!error && currentUserId) {
      await loadData(currentUserId);
      alert("Anfrage angenommen!");
    }
  }

  async function removeFriendOrRequest(friendshipId: string) {
    const { error } = await supabase.from("friendships").delete().eq("id", friendshipId);
    if (!error && currentUserId) {
      await loadData(currentUserId);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0708] text-slate-100 flex items-center justify-center font-sans">
        <div className="w-8 h-8 border-2 border-rose-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0708] text-slate-100 font-sans pb-28">
      <header className="px-4 py-3.5 flex items-center justify-between border-b border-rose-950/40 bg-[#0a0708]/85 sticky top-0 z-40 backdrop-blur-md">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-8 w-auto object-contain" />
        </div>
        <button onClick={() => router.push("/dashboard")} className="text-xs text-rose-500 font-extrabold uppercase">
          ← Zurück
        </button>
      </header>

      <main className="max-w-md mx-auto px-4 py-6 space-y-5">
        <div className="flex bg-slate-950 p-1 rounded-2xl border border-slate-800">
          <button
            onClick={() => setActiveTab("friends")}
            className={`flex-1 py-2 text-xs font-bold rounded-xl uppercase transition-all ${
              activeTab === "friends" ? "bg-rose-600 text-white shadow-lg" : "text-slate-400 hover:text-white"
            }`}
          >
            Freunde ({friends.length})
          </button>
          <button
            onClick={() => setActiveTab("requests")}
            className={`flex-1 py-2 text-xs font-bold rounded-xl uppercase transition-all relative ${
              activeTab === "requests" ? "bg-rose-600 text-white shadow-lg" : "text-slate-400 hover:text-white"
            }`}
          >
            Anfragen {requests.length > 0 && <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-emerald-400" />}
          </button>
          <button
            onClick={() => setActiveTab("search")}
            className={`flex-1 py-2 text-xs font-bold rounded-xl uppercase transition-all ${
              activeTab === "search" ? "bg-rose-600 text-white shadow-lg" : "text-slate-400 hover:text-white"
            }`}
          >
            Suchen
          </button>
        </div>

        {/* TAB 1: FREUNDE */}
        {activeTab === "friends" && (
          <div className="space-y-3">
            {friends.length === 0 ? (
              <div className="bg-[#120a0e] border border-rose-900/30 rounded-2xl p-8 text-center text-slate-400 text-xs">
                Noch keine Freunde hinzugefügt. Suche über den Reiter „Suchen“ nach Spielern!
              </div>
            ) : (
              friends.map((friend) => (
                <div key={friend.id} className="bg-[#120a0e] border border-rose-900/30 rounded-2xl p-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 overflow-hidden border border-slate-800 flex items-center justify-center font-mono font-bold text-rose-500">
                      {friend.avatar_url ? (
                        <img src={friend.avatar_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        friend.username.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div>
                      <p className="font-extrabold text-white text-xs uppercase">@{friend.username}</p>
                      <p className="text-[10px] text-emerald-400 font-mono flex items-center gap-1 mt-0.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        Online
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={async () => {
                      const { data } = await supabase
                        .from("friendships")
                        .select("id")
                        .or(`and(sender_id.eq.${currentUserId},receiver_id.eq.${friend.id}),and(sender_id.eq.${friend.id},receiver_id.eq.${currentUserId})`)
                        .single();
                      if (data) removeFriendOrRequest(data.id);
                    }}
                    className="text-[10px] bg-slate-900 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 border border-slate-800 px-3 py-1.5 rounded-xl uppercase font-bold"
                  >
                    Entfernen
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 2: ANFRAGEN */}
        {activeTab === "requests" && (
          <div className="space-y-3">
            {requests.length === 0 ? (
              <div className="bg-[#120a0e] border border-rose-900/30 rounded-2xl p-8 text-center text-slate-400 text-xs">
                Keine offenen Freundschaftsanfragen.
              </div>
            ) : (
              requests.map((req) => (
                <div key={req.friendshipId} className="bg-[#120a0e] border border-rose-900/30 rounded-2xl p-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 overflow-hidden border border-slate-800 flex items-center justify-center font-mono font-bold text-rose-500">
                      {req.user.avatar_url ? (
                        <img src={req.user.avatar_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        req.user.username.charAt(0).toUpperCase()
                      )}
                    </div>
                    <div>
                      <p className="font-extrabold text-white text-xs uppercase">@{req.user.username}</p>
                      <p className="text-[10px] text-slate-400 font-mono">Möchte dein Freund sein</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => acceptRequest(req.friendshipId)}
                      className="bg-emerald-500 text-slate-950 font-bold text-[10px] px-3 py-1.5 rounded-xl uppercase"
                    >
                      Annehmen
                    </button>
                    <button
                      onClick={() => removeFriendOrRequest(req.friendshipId)}
                      className="bg-slate-900 text-rose-400 font-bold text-[10px] px-3 py-1.5 rounded-xl uppercase border border-slate-800"
                    >
                      Ablehnen
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: SUCHEN */}
        {activeTab === "search" && (
          <div className="space-y-4">
            <form onSubmit={handleSearch} className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Spielername eingeben..."
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs font-mono text-white focus:outline-none focus:border-rose-500"
              />
              <button type="submit" className="bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl uppercase">
                Suchen
              </button>
            </form>

            <div className="space-y-3">
              {searchResults.map((user) => (
                <div key={user.id} className="bg-[#120a0e] border border-rose-900/30 rounded-2xl p-3 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 overflow-hidden border border-slate-800 flex items-center justify-center font-mono font-bold text-rose-500">
                      {user.avatar_url ? (
                        <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
                      ) : (
                        user.username.charAt(0).toUpperCase()
                      )}
                    </div>
                    <p className="font-extrabold text-white text-xs uppercase">@{user.username}</p>
                  </div>
                  <button
                    onClick={() => sendFriendRequest(user.id)}
                    className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500 hover:text-slate-950 text-[10px] font-bold px-3 py-1.5 rounded-xl uppercase transition-all"
                  >
                    + Hinzufügen
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-[#120a0e]/90 border border-rose-900/50 backdrop-blur-md rounded-2xl px-6 py-2.5 flex items-center gap-8 shadow-2xl z-30">
        <button onClick={() => router.push("/dashboard")} className="flex flex-col items-center text-slate-400 hover:text-rose-500 text-[10px]">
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
