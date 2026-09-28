"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import UserProfileModal from "@/components/UserProfileModal";
import { supabase } from "@/lib/supabase";

// 1. ZENTRALES ROLLEN-MAPPING NACH UIDs
const ROLE_MAPPING: Record<string, string> = {
  "8d61f8c0-5a0c-4558-bc89-4ce0af66aecd": "manager",
};

export default function FriendsPage() {
  const router = useRouter();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<any[]>([]);
  const [friendsList, setFriendsList] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    async function initUser() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      }
      const uid = session.user.id;
      setCurrentUserId(uid);
      fetchIncomingRequests(uid);
      fetchFriends(uid);
    }
    initUser();
  }, [router]);

  function getUserRole(user: any) {
    if (!user) return "darter";
    if (user.id && ROLE_MAPPING[user.id]) {
      return ROLE_MAPPING[user.id];
    }
    if (user.role) {
      return user.role.toLowerCase();
    }
    return "darter";
  }

  function isFriend(userId: string) {
    if (!userId || !currentUserId) return false;
    if (userId === currentUserId) return true;
    return friendsList.some((f) => f.profiles?.id === userId);
  }

  async function fetchIncomingRequests(userId: string) {
    const { data: requests, error } = await supabase
      .from("friendships")
      .select("*")
      .eq("receiver_id", userId)
      .eq("status", "pending");

    if (error || !requests) return;

    const enrichedRequests = await Promise.all(
      requests.map(async (req) => {
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", req.sender_id)
          .single();
        return { ...req, profiles: profile };
      })
    );

    setIncomingRequests(enrichedRequests);
  }

  async function fetchFriends(userId: string) {
    const { data: friendships, error } = await supabase
      .from("friendships")
      .select("*")
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
      .eq("status", "accepted");

    if (error || !friendships) return;

    const enrichedFriends = await Promise.all(
      friendships.map(async (fr) => {
        const friendId = fr.sender_id === userId ? fr.receiver_id : fr.sender_id;
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", friendId)
          .single();
        return { friendshipId: fr.id, profiles: profile };
      })
    );

    setFriendsList(enrichedFriends.filter(f => f.profiles !== null));
  }

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!searchTerm.trim()) return;

    const { data } = await supabase
      .from("profiles")
      .select("*")
      .ilike("username", `%${searchTerm}%`)
      .limit(10);

    if (data) setSearchResults(data);
  }

  async function acceptRequest(friendshipId: string) {
    const { error } = await supabase
      .from("friendships")
      .update({ status: "accepted" })
      .eq("id", friendshipId);

    if (error) {
      alert("Fehler beim Annehmen: " + error.message);
    } else {
      if (currentUserId) {
        fetchIncomingRequests(currentUserId);
        fetchFriends(currentUserId);
      }
    }
  }

  async function declineRequest(friendshipId: string) {
    const { error } = await supabase
      .from("friendships")
      .delete()
      .eq("id", friendshipId);

    if (error) {
      alert("Fehler beim Ablehnen: " + error.message);
    } else {
      if (currentUserId) fetchIncomingRequests(currentUserId);
    }
  }

  async function removeFriend(friendshipId: string) {
    if (!confirm("Möchtest du diesen Freund wirklich entfernen?")) return;

    const { error } = await supabase
      .from("friendships")
      .delete()
      .eq("id", friendshipId);

    if (error) {
      alert("Fehler beim Entfernen: " + error.message);
    } else {
      if (currentUserId) fetchFriends(currentUserId);
    }
  }

  function renderRoleBadge(user: any) {
    if (!user || !isFriend(user.id)) return null;

    const role = getUserRole(user);
    if (role === "darter") return null;
    
    let label = "Darter";
    let badgeStyle = "bg-cyan-500/10 border-cyan-500/25 text-cyan-300";

    if (role === "manager") {
      label = "Manager";
      badgeStyle = "bg-purple-500/10 border-purple-500/25 text-purple-300";
    } else if (role === "influencer") {
      label = "Influencer";
      badgeStyle = "bg-pink-500/10 border-pink-500/25 text-pink-300";
    } else if (role === "entwickler" || role === "developer") {
      label = "Entwickler";
      badgeStyle = "bg-amber-500/10 border-amber-500/25 text-amber-300";
    }

    return (
      <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${badgeStyle}`}>
        {label}
      </span>
    );
  }

  return (
    <div className="min-h-screen bg-[#030408] text-slate-100 font-sans pb-36 lg:pl-64 relative overflow-hidden selection:bg-cyan-500 selection:text-black">
      
      {/* 🌊 Liquid Glass Ambient Background Blobs */}
      <div className="absolute -top-32 left-1/4 w-[700px] h-[700px] bg-cyan-600/10 rounded-full blur-[180px] pointer-events-none animate-pulse duration-1000" />
      <div className="absolute top-1/4 right-[-10%] w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[180px] pointer-events-none" />

      {/* Seitenleiste */}
      <Sidebar onOpenProfile={() => setIsProfileOpen(true)} />

      {/* 🌟 Liquid Glass Header */}
      <header className="px-8 py-5 flex items-center justify-between border-b border-white/[0.08] bg-[#030408]/60 sticky top-0 z-40 backdrop-blur-3xl shadow-[0_4px_30px_rgba(0,0,0,0.3)]">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <div className="relative w-36 h-10">
            <Image 
              src="/logo.png" 
              alt="AeroDart Logo" 
              fill 
              className="object-contain object-left" 
              priority 
            />
          </div>
        </div>
      </header>

      {/* 🚀 Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-10 space-y-8 relative z-10">
        
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Spieler finden & <span className="text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.5)]">Freunde</span> 👥
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">Verwalte deine Anfragen und vernetze dich mit anderen Dartern.</p>
        </div>

        {/* EINGEHENDE ANFRAGEN SEKTION */}
        <div className="bg-cyan-950/10 border border-cyan-500/20 rounded-3xl p-6 shadow-2xl space-y-4 backdrop-blur-2xl">
          <h3 className="text-base font-bold text-cyan-300 tracking-wide flex items-center gap-2">
            <span>📬</span> Eingehende Freundschaftsanfragen ({incomingRequests.length})
          </h3>

          {incomingRequests.length === 0 ? (
            <p className="text-xs text-slate-500">Keine offenen Anfragen vorhanden.</p>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {incomingRequests.map((req) => {
                const sender = req.profiles;
                return (
                  <div key={req.id} className="bg-black/40 border border-white/[0.08] p-4 rounded-2xl flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500/20 to-blue-600/20 border border-white/[0.08] flex items-center justify-center font-black text-cyan-300 uppercase shadow-inner">
                        {sender?.username ? sender.username.substring(0, 2) : "DA"}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-white">{sender?.username || "Unbekannter Nutzer"}</span>
                          {renderRoleBadge(sender)}
                        </div>
                        <div className="text-xs text-slate-400">ELO: <span className="text-cyan-400 font-semibold">{sender?.elo ?? 1000}</span></div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => acceptRequest(req.id)}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl transition-all shadow-md cursor-pointer"
                      >
                        Annehmen
                      </button>
                      <button 
                        onClick={() => declineRequest(req.id)}
                        className="px-4 py-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 font-semibold text-xs rounded-xl transition-all cursor-pointer"
                      >
                        Ablehnen
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* FREUNDESLISTE SEKTION */}
        <div className="bg-indigo-950/10 border border-indigo-500/20 rounded-3xl p-6 shadow-2xl space-y-4 backdrop-blur-2xl">
          <h3 className="text-base font-bold text-indigo-300 tracking-wide flex items-center gap-2">
            <span>🛡️</span> Deine Freundesliste ({friendsList.length})
          </h3>

          {friendsList.length === 0 ? (
            <p className="text-xs text-slate-500">Noch keine Freunde hinzugefügt. Suche unten nach Spielern!</p>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {friendsList.map((item) => {
                const friend = item.profiles;
                return (
                  <div key={item.friendshipId} className="bg-black/40 border border-white/[0.08] p-4 rounded-2xl flex items-center justify-between">
                    <div 
                      className="flex items-center gap-4 cursor-pointer flex-1"
                      onClick={() => { setSelectedUser(friend); setIsModalOpen(true); }}
                    >
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500/20 to-purple-600/20 border border-white/[0.08] flex items-center justify-center font-black text-indigo-300 uppercase shadow-inner">
                        {friend?.username ? friend.username.substring(0, 2) : "DA"}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-white hover:text-indigo-300 transition-colors">{friend?.username || "Unbekannter Nutzer"}</span>
                          {renderRoleBadge(friend)}
                        </div>
                        <div className="text-xs text-slate-400">ELO: <span className="text-indigo-400 font-semibold">{friend?.elo ?? 1000}</span></div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => { setSelectedUser(friend); setIsModalOpen(true); }}
                        className="px-3.5 py-2 bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-white font-semibold text-xs rounded-xl transition-all cursor-pointer"
                      >
                        Profil
                      </button>
                      <button 
                        onClick={() => removeFriend(item.friendshipId)}
                        className="px-3.5 py-2 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 font-semibold text-xs rounded-xl transition-all cursor-pointer"
                      >
                        Entfernen
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Suchfeld Box */}
        <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-6 shadow-2xl">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <input 
              type="text"
              placeholder="Nach Username suchen..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 bg-black/40 border border-white/[0.08] px-5 py-3.5 rounded-2xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition-all font-medium text-sm"
            />
            <button 
              type="submit" 
              className="py-3.5 px-8 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-xl shadow-cyan-950/50 transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>🔍</span> Suchen
            </button>
          </form>
        </div>

        {/* Suchergebnisse Sektion */}
        <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-6 shadow-2xl space-y-4">
          <h3 className="text-base font-bold text-white tracking-wide">Suchergebnisse</h3>

          {searchResults.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-xs">
              Keine Spieler gefunden. Starte eine Suche oben!
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {searchResults.map((user) => (
                <div 
                  key={user.id}
                  onClick={() => { setSelectedUser(user); setIsModalOpen(true); }}
                  className="bg-black/40 border border-white/[0.08] p-4 rounded-2xl flex items-center justify-between cursor-pointer hover:border-cyan-400/40 transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500/20 to-blue-600/20 border border-white/[0.08] flex items-center justify-center font-black text-cyan-300 uppercase shadow-inner">
                      {user.username ? user.username.substring(0, 2) : "DA"}
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-white group-hover:text-cyan-300 transition-colors">{user.username}</span>
                        {renderRoleBadge(user)}
                      </div>
                      <div className="text-xs text-slate-400">ELO: <span className="text-white font-semibold">{user.elo ?? 1000}</span></div>
                    </div>
                  </div>
                  <span className="text-xs text-cyan-300 font-semibold bg-cyan-500/10 border border-cyan-500/20 px-3 py-1.5 rounded-xl">
                    Profil ansehen →
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

      </main>

      {/* Profil Pop-up Modal */}
      {isModalOpen && selectedUser && (
        <UserProfileModalCustom 
          user={selectedUser}
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedUser(null);
          }}
          currentUserId={currentUserId}
          renderRoleBadge={renderRoleBadge}
        />
      )}

      {/* Eigenes Profil Modal für Sidebar */}
      <UserProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />

      {/* BottomNav nur auf Mobile anzeigen */}
      <div className="lg:hidden">
        <BottomNav />
      </div>
    </div>
  );
}

function UserProfileModalCustom({ user, isOpen, onClose, currentUserId, renderRoleBadge }: { user: any, isOpen: boolean, onClose: () => void, currentUserId: string | null, renderRoleBadge: (user: any) => React.ReactNode }) {
  const [stats, setStats] = useState({ totalMatches: 0, wins: 0, losses: 0 });
  const [realElo, setRealElo] = useState<number>(user.elo ?? 1000);
  const [memberSince, setMemberSince] = useState<string>(user.created_at || "");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user && isOpen) {
      fetchFreshUserData(user.id);
      fetchUserStats(user.id);
    }
  }, [user, isOpen]);

  async function fetchFreshUserData(userId: string) {
    const { data } = await supabase
      .from("profiles")
      .select("elo, role, created_at")
      .eq("id", userId)
      .single();

    if (data) {
      setRealElo(data.elo ?? 1000);
      if (data.created_at) {
        setMemberSince(data.created_at);
      }
    }
  }

  async function fetchUserStats(userId: string) {
    setLoading(true);
    const { data } = await supabase
      .from("matches")
      .select("*")
      .or(`player_id.eq.${userId},opponent_id.eq.${userId}`);

    if (data) {
      const total = data.length;
      const wins = data.filter((m: any) => m.winner_id === userId).length;
      setStats({ totalMatches: total, wins, losses: total - wins });
    }
    setLoading(false);
  }

  async function sendFriendRequest(targetId: string) {
    if (!currentUserId) {
      alert("Du musst eingeloggt sein!");
      return;
    }
    if (currentUserId === targetId) {
      alert("Du kannst dir nicht selbst eine Freundschaftsanfrage senden!");
      return;
    }

    const { data: existing } = await supabase
      .from("friendships")
      .select("*")
      .or(`and(sender_id.eq.${currentUserId},receiver_id.eq.${targetId}),and(sender_id.eq.${targetId},receiver_id.eq.${currentUserId})`)
      .maybeSingle();

    if (existing) {
      alert(`Es existiert bereits eine Verbindung (Status: ${existing.status})`);
      return;
    }

    const { error } = await supabase
      .from("friendships")
      .insert([{ sender_id: currentUserId, receiver_id: targetId, status: "pending" }]);
    
    if (error) {
      alert("Fehler beim Senden: " + error.message);
    } else {
      alert("Freundschaftsanfrage erfolgreich gesendet!");
      onClose();
    }
  }

  if (!isOpen || !user) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <div className="w-full max-w-md bg-[#090b10] border border-white/[0.08] text-white rounded-3xl p-6 shadow-2xl relative space-y-6 backdrop-blur-3xl">
        
        {/* Sauberer Schließen-Button */}
        <button 
          type="button"
          onClick={onClose} 
          className="absolute top-5 right-5 text-slate-400 hover:text-white bg-white/[0.05] hover:bg-white/[0.1] p-2 rounded-xl transition-all cursor-pointer z-20"
        >
          ✕
        </button>

        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-2xl font-black text-white shadow-lg uppercase">
            {user.username ? user.username.substring(0, 2) : "DA"}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-white">{user.username}</h2>
              {renderRoleBadge(user)}
            </div>
            <p className="text-xs text-slate-400">
              Member seit: {memberSince ? new Date(memberSince).toLocaleDateString("de-DE", { day: '2-digit', month: '2-digit', year: 'numeric' }) : "Unbekannt"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="bg-black/40 border border-white/[0.08] p-3.5 rounded-2xl text-center">
            <span className="text-[10px] text-slate-400 block mb-1">ELO</span>
            <strong className="text-lg font-black text-cyan-400">{realElo}</strong>
          </div>
          <div className="bg-black/40 border border-white/[0.08] p-3.5 rounded-2xl text-center">
            <span className="text-[10px] text-slate-400 block mb-1">Matches</span>
            <strong className="text-lg font-black text-white">{loading ? "..." : stats.totalMatches}</strong>
          </div>
          <div className="bg-black/40 border border-white/[0.08] p-3.5 rounded-2xl text-center">
            <span className="text-[10px] text-slate-400 block mb-1">Siege</span>
            <strong className="text-lg font-black text-emerald-400">{loading ? "..." : stats.wins}</strong>
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <button 
            type="button"
            onClick={() => sendFriendRequest(user.id)}
            className="flex-1 py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-xl shadow-cyan-950/50 transition-all cursor-pointer"
          >
            Anfrage senden
          </button>
          <button 
            type="button"
            onClick={() => alert("Blockieren-Funktion folgt")}
            className="px-5 py-3.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 text-rose-300 font-bold text-xs uppercase tracking-wider rounded-2xl transition-all cursor-pointer"
          >
            Blockieren
          </button>
        </div>

      </div>
    </div>
  );
}