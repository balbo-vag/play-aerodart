"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import UserProfileModal from "@/components/UserProfileModal";
import { supabase } from "@/lib/supabase";
import { fetchPlayerDetails, formatPlayTime, getTierInfo } from "@/lib/playerStats";
import type { PlayerDetails } from "@/lib/playerStats";
import { INVITE_TTL_MS, PRESENCE_META, canInvite, fetchPresenceMap, getPresence } from "@/lib/presence";
import { fetchUserPrefs } from "@/lib/userPrefs";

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
  const [notice, setNotice] = useState<{ tone: "ok" | "warn"; text: string } | null>(null);
  const [invitedIds, setInvitedIds] = useState<Record<string, boolean>>({});

  // Admin / Manager: sieht zusätzlich alle registrierten Spieler
  const [isStaff, setIsStaff] = useState(false);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [allUsersLoading, setAllUsersLoading] = useState(false);
  const [allQuery, setAllQuery] = useState("");
  const [allLimit, setAllLimit] = useState(30);

  useEffect(() => {
    async function initUser() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      }
      const uid = session.user.id;
      setCurrentUserId(uid);
      checkStaff(uid);
      fetchIncomingRequests(uid);
      fetchFriends(uid);
    }
    initUser();
  }, [router]);

  // Freundes-Status (Online / Abwesend / Offline ...) alle 30 Sekunden aktualisieren
  useEffect(() => {
    if (!currentUserId) return;
    const timer = setInterval(() => fetchFriends(currentUserId), 30000);
    return () => clearInterval(timer);
  }, [currentUserId]);

  // Admin-/Manager-Rolle prüfen (is_admin im Profil oder Rolle über get_user_roles)
  async function checkStaff(uid: string) {
    let staff = ROLE_MAPPING[uid] === "manager";
    try {
      const { data: me } = await supabase.from("profiles").select("is_admin").eq("id", uid).maybeSingle();
      if (me?.is_admin) staff = true;
      const { data: roles } = await supabase.rpc("get_user_roles", { target_user_id: uid });
      if (Array.isArray(roles) && (roles.includes("admin") || roles.includes("manager"))) staff = true;
    } catch {
      /* ohne Rollen-Infos bleibt es bei der normalen Ansicht */
    }
    setIsStaff(staff);
    if (staff) loadAllUsers();
  }

  async function loadAllUsers() {
    setAllUsersLoading(true);
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .order("username", { ascending: true })
      .limit(2000);
    setAllUsers(data || []);
    setAllUsersLoading(false);
  }

  function showNotice(tone: "ok" | "warn", text: string) {
    setNotice({ tone, text });
    setTimeout(() => setNotice(null), 4000);
  }

  // Spieleinladung an einen Freund senden (nur Online oder Abwesend)
  async function inviteFriend(friend: any) {
    if (!currentUserId || !friend?.id) return;

    if (!canInvite(getPresence(friend))) {
      showNotice("warn", `${friend.username || "Dieser Spieler"} ist gerade nicht erreichbar.`);
      return;
    }

    const { data: open } = await supabase
      .from("game_invites")
      .select("id")
      .eq("sender_id", currentUserId)
      .eq("receiver_id", friend.id)
      .eq("status", "pending")
      .gte("created_at", new Date(Date.now() - INVITE_TTL_MS).toISOString())
      .limit(1);

    if (open && open.length > 0) {
      showNotice("warn", "Du hast diesem Spieler bereits eine Einladung geschickt.");
      return;
    }

    const prefs = await fetchUserPrefs(currentUserId);
    const { error } = await supabase.from("game_invites").insert({
      sender_id: currentUserId,
      receiver_id: friend.id,
      game_mode: "x01",
      config: {
        startScore: prefs.defaultStartScore,
        checkout: prefs.defaultCheckout,
        legMode: prefs.defaultLegMode,
        targetLegs: prefs.defaultTargetLegs,
      },
      status: "pending",
    });

    if (error) {
      showNotice("warn", "Einladung konnte nicht gesendet werden: " + error.message);
      return;
    }

    setInvitedIds((prev) => ({ ...prev, [friend.id]: true }));
    setTimeout(() => {
      setInvitedIds((prev) => {
        const next = { ...prev };
        delete next[friend.id];
        return next;
      });
    }, 60000);
    showNotice("ok", `Einladung an ${friend.username || "den Spieler"} gesendet!`);
  }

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

    // Status kommt aus user_presence (nur für Freunde lesbar)
    const presenceMap = await fetchPresenceMap(
      enrichedFriends.map((f) => f.profiles?.id).filter(Boolean) as string[]
    );
    setFriendsList(
      enrichedFriends
        .filter((f) => f.profiles !== null)
        .map((f) => ({
          ...f,
          profiles: { ...f.profiles, ...(presenceMap.get(f.profiles.id) || { status: "offline", last_seen: null }) },
        }))
    );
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
    let badgeStyle = "bg-cyan-400/10 ring-cyan-300/25 text-cyan-200";

    if (role === "manager") {
      label = "Manager";
      badgeStyle = "bg-purple-400/10 ring-purple-300/25 text-purple-200";
    } else if (role === "influencer") {
      label = "Influencer";
      badgeStyle = "bg-pink-400/10 ring-pink-300/25 text-pink-200";
    } else if (role === "entwickler" || role === "developer") {
      label = "Entwickler";
      badgeStyle = "bg-amber-400/10 ring-amber-300/25 text-amber-200";
    }

    return (
      <span className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ring-1 ring-inset ${badgeStyle}`}>
        {label}
      </span>
    );
  }

  const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070f]";

  return (
    <div className="min-h-screen bg-[#05070f] text-slate-100 font-sans pb-36 lg:pl-64 relative overflow-hidden selection:bg-cyan-300 selection:text-slate-950">
      
      {/* Hintergrund: feines Raster + weicher Glow */}
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_70%_55%_at_50%_0%,black,transparent)]"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute -top-40 left-1/3 h-[520px] w-[520px] rounded-full bg-indigo-600/20 blur-[160px]" aria-hidden="true" />

      {/* Seitenleiste */}
      <Sidebar onOpenProfile={() => setIsProfileOpen(true)} />

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#05070f]/70 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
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
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-6 py-10 space-y-6 relative z-10">
        
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-semibold text-white tracking-tight">
            Spieler finden & Freunde 👥
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">Verwalte deine Anfragen und vernetze dich mit anderen Dartern.</p>
        </div>

        {notice && (
          <div
            role="status"
            className={`rounded-2xl px-4 py-3 text-sm ring-1 ring-inset ${
              notice.tone === "ok"
                ? "bg-emerald-400/10 text-emerald-200 ring-emerald-300/25"
                : "bg-amber-400/10 text-amber-200 ring-amber-300/25"
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* EINGEHENDE ANFRAGEN SEKTION */}
        <section className="rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl space-y-4">
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cyan-400/10 ring-1 ring-inset ring-cyan-300/20 text-sm">📬</span>
            Eingehende Freundschaftsanfragen ({incomingRequests.length})
          </h3>

          {incomingRequests.length === 0 ? (
            <p className="text-sm text-slate-500">Keine offenen Anfragen vorhanden.</p>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {incomingRequests.map((req) => {
                const sender = req.profiles;
                return (
                  <div key={req.id} className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between transition-colors hover:bg-white/[0.05]">
                    <div className="flex items-center gap-4">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400/25 to-indigo-500/25 ring-1 ring-inset ring-white/10 font-semibold text-cyan-100 uppercase">
                        {sender?.username ? sender.username.substring(0, 2) : "DA"}
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-white">{sender?.username || "Unbekannter Nutzer"}</span>
                          {renderRoleBadge(sender)}
                        </div>
                        <div className="text-xs text-slate-400">ELO: <span className="text-cyan-300 font-semibold tabular-nums">{sender?.elo ?? 1000}</span></div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => acceptRequest(req.id)}
                        className={`rounded-full bg-white px-5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300 cursor-pointer ${focusRing}`}
                      >
                        Annehmen
                      </button>
                      <button 
                        onClick={() => declineRequest(req.id)}
                        className={`rounded-full bg-rose-400/10 px-5 py-2 text-xs font-semibold text-rose-200 ring-1 ring-inset ring-rose-300/25 transition-colors hover:bg-rose-400/20 cursor-pointer ${focusRing}`}
                      >
                        Ablehnen
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* FREUNDESLISTE SEKTION */}
        <section className="rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl space-y-4">
          <h3 className="text-base font-semibold text-white flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-400/10 ring-1 ring-inset ring-indigo-300/20 text-sm">🛡️</span>
            Deine Freundesliste ({friendsList.length})
          </h3>

          {friendsList.length === 0 ? (
            <p className="text-sm text-slate-500">Noch keine Freunde hinzugefügt. Suche unten nach Spielern!</p>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {friendsList.map((item) => {
                const friend = item.profiles;
                const presence = getPresence(friend);
                const presenceMeta = PRESENCE_META[presence];
                const invitable = canInvite(presence);
                const alreadyInvited = Boolean(invitedIds[friend?.id]);
                return (
                  <div key={item.friendshipId} className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between transition-colors hover:bg-white/[0.05]">
                    <div 
                      className="group flex items-center gap-4 cursor-pointer flex-1"
                      onClick={() => { setSelectedUser(friend); setIsModalOpen(true); }}
                    >
                      <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-400/25 to-purple-500/25 ring-1 ring-inset ring-white/10 font-semibold text-indigo-100 uppercase">
                        {friend?.username ? friend.username.substring(0, 2) : "DA"}
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-[3px] border-[#0a0e1a] ${presenceMeta.dot}`}
                          aria-hidden="true"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-white transition-colors group-hover:text-cyan-300">{friend?.username || "Unbekannter Nutzer"}</span>
                          {renderRoleBadge(friend)}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                          <span>ELO: <span className="text-indigo-300 font-semibold tabular-nums">{friend?.elo ?? 1000}</span></span>
                          <span className={`inline-flex items-center gap-1.5 font-medium ${presenceMeta.text}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${presenceMeta.dot}`} aria-hidden="true" />
                            {presenceMeta.label}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => inviteFriend(friend)}
                        disabled={!invitable || alreadyInvited}
                        title={
                          invitable
                            ? "Zu einem Spiel einladen"
                            : "Einladen ist nur möglich, wenn der Spieler Online oder Abwesend ist"
                        }
                        className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${focusRing} ${
                          invitable && !alreadyInvited
                            ? "cursor-pointer bg-gradient-to-r from-cyan-300 to-indigo-300 text-slate-950 hover:from-cyan-200 hover:to-indigo-200"
                            : "cursor-not-allowed bg-white/[0.04] text-slate-600 ring-1 ring-inset ring-white/[0.06]"
                        }`}
                      >
                        {alreadyInvited ? "Eingeladen ✓" : "🎯 Einladen"}
                      </button>
                      <button 
                        onClick={() => { setSelectedUser(friend); setIsModalOpen(true); }}
                        className={`rounded-full bg-white/[0.06] px-4 py-2 text-xs font-semibold text-white ring-1 ring-inset ring-white/10 transition-colors hover:bg-white/[0.12] cursor-pointer ${focusRing}`}
                      >
                        Profil
                      </button>
                      <button 
                        onClick={() => removeFriend(item.friendshipId)}
                        className={`rounded-full bg-rose-400/10 px-4 py-2 text-xs font-semibold text-rose-200 ring-1 ring-inset ring-rose-300/25 transition-colors hover:bg-rose-400/20 cursor-pointer ${focusRing}`}
                      >
                        Entfernen
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Suchfeld Box */}
        <div className="rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-4 backdrop-blur-2xl">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <input 
              type="text"
              placeholder="Nach Username suchen..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="flex-1 rounded-full border border-white/[0.08] bg-white/[0.04] px-6 py-3.5 text-sm font-medium text-white placeholder-slate-500 transition-colors focus:border-cyan-300/60 focus:bg-white/[0.06] focus:outline-none focus:ring-2 focus:ring-cyan-300/30"
            />
            <button 
              type="submit" 
              className={`flex items-center justify-center gap-2 rounded-full bg-white px-8 py-3.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 cursor-pointer ${focusRing}`}
            >
              <span>🔍</span> Suchen
            </button>
          </form>
        </div>

        {/* Suchergebnisse Sektion */}
        <section className="rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl space-y-4">
          <h3 className="text-base font-semibold text-white">Suchergebnisse</h3>

          {searchResults.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/[0.08] py-10 text-center text-sm text-slate-500">
              Keine Spieler gefunden. Starte eine Suche oben!
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {searchResults.map((user) => (
                <div 
                  key={user.id}
                  onClick={() => { setSelectedUser(user); setIsModalOpen(true); }}
                  className="group flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 transition-colors hover:border-cyan-300/30 hover:bg-white/[0.05]"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400/25 to-indigo-500/25 ring-1 ring-inset ring-white/10 font-semibold text-cyan-100 uppercase">
                      {user.username ? user.username.substring(0, 2) : "DA"}
                    </div>
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-white transition-colors group-hover:text-cyan-300">{user.username}</span>
                        {renderRoleBadge(user)}
                      </div>
                      <div className="text-xs text-slate-400">ELO: <span className="text-white font-semibold tabular-nums">{user.elo ?? 1000}</span></div>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-cyan-400/10 px-3.5 py-1.5 text-xs font-medium text-cyan-200 ring-1 ring-inset ring-cyan-300/20 transition-colors group-hover:bg-cyan-400/20">
                    Profil ansehen →
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Admin / Manager: alle registrierten Spieler */}
        {isStaff && (
          <section className="space-y-4 rounded-[2rem] border border-amber-300/20 bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl" aria-label="Alle Spieler">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-white">Alle Spieler</h3>
                <p className="text-xs text-slate-400">
                  Nur für Admins und Manager sichtbar · {allUsersLoading ? "lädt…" : `${allUsers.length} registriert`}
                </p>
              </div>
              <input
                type="text"
                value={allQuery}
                onChange={(e) => { setAllQuery(e.target.value); setAllLimit(30); }}
                placeholder="Spieler filtern..."
                aria-label="Alle Spieler filtern"
                className="w-full rounded-full border border-white/[0.08] bg-white/[0.04] px-5 py-2.5 text-sm text-white placeholder-slate-500 transition-colors focus:border-cyan-300/60 focus:outline-none focus:ring-2 focus:ring-cyan-300/30 sm:w-64"
              />
            </div>

            {(() => {
              const q = allQuery.trim().toLowerCase();
              const filtered = q ? allUsers.filter((u) => (u.username || "").toLowerCase().includes(q)) : allUsers;
              if (!allUsersLoading && filtered.length === 0) {
                return <div className="rounded-2xl border border-dashed border-white/[0.08] py-8 text-center text-sm text-slate-500">Keine Spieler gefunden.</div>;
              }
              return (
                <>
                  <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    {filtered.slice(0, allLimit).map((u) => {
                      const t = getTierInfo(u.elo ?? 1000).tier;
                      return (
                        <button
                          type="button"
                          key={u.id}
                          onClick={() => { setSelectedUser(u); setIsModalOpen(true); }}
                          className={`group flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3.5 text-left transition-colors hover:border-cyan-300/30 hover:bg-white/[0.05] ${focusRing}`}
                        >
                          <span className="flex min-w-0 items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400/25 to-indigo-500/25 text-sm font-semibold uppercase text-cyan-100 ring-1 ring-inset ring-white/10">
                              {u.username ? u.username.substring(0, 2) : "DA"}
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-sm font-semibold text-white group-hover:text-cyan-300">{u.username || "Unbekannt"}</span>
                              <span className="block text-xs text-slate-400">
                                <span style={{ color: `rgb(${t.rgb})` }}>{t.name}</span> · ELO <span className="tabular-nums text-white">{u.elo ?? 1000}</span>
                              </span>
                            </span>
                          </span>
                          <span className="shrink-0 text-xs font-medium text-cyan-200">Stats →</span>
                        </button>
                      );
                    })}
                  </div>
                  {filtered.length > allLimit && (
                    <button
                      type="button"
                      onClick={() => setAllLimit((n) => n + 30)}
                      className={`mx-auto block cursor-pointer rounded-full bg-white/[0.06] px-6 py-2.5 text-xs font-semibold text-slate-200 ring-1 ring-inset ring-white/10 transition-colors hover:bg-white/[0.12] ${focusRing}`}
                    >
                      Mehr anzeigen ({filtered.length - allLimit} weitere)
                    </button>
                  )}
                </>
              );
            })()}
          </section>
        )}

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
          isStaff={isStaff}
          isFriendUser={selectedUser.id === currentUserId || isFriend(selectedUser.id)}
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

function Tile({ label, value, tone = "text-white" }: { label: string; value: React.ReactNode; tone?: string }) {
  return (
    <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-3.5 text-center">
      <span className="mb-1 block text-xs text-slate-400">{label}</span>
      <strong className={`text-xl font-semibold tabular-nums ${tone}`}>{value}</strong>
    </div>
  );
}

function UserProfileModalCustom({ user, isOpen, onClose, currentUserId, renderRoleBadge, isStaff, isFriendUser }: { user: any, isOpen: boolean, onClose: () => void, currentUserId: string | null, renderRoleBadge: (user: any) => React.ReactNode, isStaff: boolean, isFriendUser: boolean }) {
  const [details, setDetails] = useState<PlayerDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || !isOpen) return;
    let cancelled = false;
    setLoading(true);
    fetchPlayerDetails(user.id)
      .then((d) => { if (!cancelled) setDetails(d); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [user, isOpen]);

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

  const p = details?.profile || user;
  const elo: number = p?.elo ?? user.elo ?? 1000;
  const memberSince: string = p?.created_at || user.created_at || "";
  const { tier, next, progress, missing } = getTierInfo(elo);
  const showExtended = isStaff || isFriendUser;
  const num = (v: any, d = 0) => (v === null || v === undefined || v === "" ? "–" : Number(v).toFixed(d));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#05070f]/80 p-4 backdrop-blur-md" role="dialog" aria-modal="true">
      <div className="relative my-auto w-full max-w-lg space-y-6 rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/90 p-7 text-white shadow-2xl shadow-black/60 backdrop-blur-2xl">
        
        {/* Schließen-Button */}
        <button 
          type="button"
          onClick={onClose} 
          aria-label="Schließen"
          className="absolute top-5 right-5 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.06] text-slate-400 ring-1 ring-inset ring-white/10 transition-colors hover:bg-white/[0.12] hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
        >
          ✕
        </button>

        <div className="flex items-center gap-4 pr-10">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-cyan-300 to-indigo-500 text-2xl font-semibold text-slate-950 uppercase">
            {user.username ? user.username.substring(0, 2) : "DA"}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-semibold text-white">{user.username}</h2>
              {renderRoleBadge(user)}
              {isStaff && (
                <span className="rounded-full bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200 ring-1 ring-inset ring-amber-300/25">Admin-Ansicht</span>
              )}
            </div>
            <p className="text-xs text-slate-400">
              Member seit: {memberSince ? new Date(memberSince).toLocaleDateString("de-DE", { day: '2-digit', month: '2-digit', year: 'numeric' }) : "Unbekannt"}
            </p>
          </div>
        </div>

        {/* Rang + exakte ELO */}
        <div className="rounded-3xl border border-white/[0.06] bg-white/[0.03] p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="grid h-12 w-12 place-items-center rounded-2xl text-2xl"
                style={{ background: `rgba(${tier.rgb},.14)`, boxShadow: `inset 0 0 0 1px rgba(${tier.rgb},.3)` }}
                aria-hidden="true"
              >
                {tier.icon}
              </div>
              <div>
                <p className="text-xs text-slate-400">Aktueller Rang</p>
                <p className="text-lg font-semibold" style={{ color: `rgb(${tier.rgb})` }}>{tier.name}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-400">ELO</p>
              <p className="text-2xl font-semibold tabular-nums text-cyan-300">{elo}</p>
            </div>
          </div>
          <div className="mt-3.5">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.08]" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} aria-label="Fortschritt zum nächsten Rang">
              <div className="h-full rounded-full" style={{ width: `${progress}%`, background: `rgb(${tier.rgb})` }} />
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              {next ? `Noch ${missing} ELO bis ${next.name}` : "Höchster Rang erreicht"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <Tile label="Matches" value={loading ? "..." : details?.matchesTotal ?? 0} />
          <Tile label="Siege" value={loading ? "..." : details?.wins ?? 0} tone="text-emerald-300" />
          <Tile label="Niederlagen" value={loading ? "..." : details?.losses ?? 0} tone="text-rose-300" />
          <Tile label="Average" value={num(p?.average, 1)} tone="text-cyan-300" />
          <Tile label="180er" value={num(p?.scores_180s)} tone="text-amber-300" />
          <Tile label="Checkout" value={p?.checkout_rate === null || p?.checkout_rate === undefined ? "–" : `${Number(p.checkout_rate).toFixed(1)}%`} />
        </div>

        {showExtended && (
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-300">Erweiterte Statistiken</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Tile label="Spielzeit" value={loading ? "..." : <span className="text-base">{formatPlayTime(details?.playSeconds || 0)}</span>} />
              <Tile label="140+" value={num(p?.scores_140plus)} />
              <Tile label="100+" value={num(p?.scores_100plus)} />
              <Tile label="60+" value={num(p?.scores_60plus)} />
            </div>

            <div className="rounded-3xl border border-white/[0.06] bg-white/[0.03] p-4">
              <h4 className="mb-2 text-xs font-semibold text-slate-400">Letzte Matches</h4>
              {loading ? (
                <p className="text-xs text-slate-500">Lade…</p>
              ) : !details || details.recent.length === 0 ? (
                <p className="text-xs text-slate-500">Noch keine beendeten Matches.</p>
              ) : (
                <ul className="divide-y divide-white/[0.06]">
                  {details.recent.map((m) => (
                    <li key={m.id} className="flex items-center justify-between gap-3 py-2 text-xs">
                      <span className="font-medium text-slate-200">{m.mode}</span>
                      <span className="text-slate-500">{new Date(m.date).toLocaleDateString("de-DE")}</span>
                      <span className={`rounded-full px-2.5 py-0.5 font-semibold ring-1 ring-inset ${m.won ? "bg-emerald-400/10 text-emerald-200 ring-emerald-300/25" : "bg-white/[0.04] text-slate-400 ring-white/10"}`}>
                        {m.won ? "Sieg" : "Niederlage"}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {isStaff && (
              <p className="break-all text-[11px] text-slate-600">
                User-ID: {user.id} · Spiele (Profil): {num(p?.games_played)}
              </p>
            )}
          </div>
        )}

        {!isFriendUser && (
          <div className="flex gap-3 pt-2">
            <button 
              type="button"
              onClick={() => sendFriendRequest(user.id)}
              className="flex-1 rounded-full bg-white py-3.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0e1a]"
            >
              Anfrage senden
            </button>
            <button 
              type="button"
              onClick={() => alert("Blockieren-Funktion folgt")}
              className="rounded-full bg-rose-400/10 px-6 py-3.5 text-sm font-semibold text-rose-200 ring-1 ring-inset ring-rose-300/25 transition-colors hover:bg-rose-400/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300/70"
            >
              Blockieren
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
