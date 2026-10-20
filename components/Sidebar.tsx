/* ------------------------------------------------------------------ */
/*  SIDEBAR - AERODART                                                */
/* ------------------------------------------------------------------ */

"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Image from "next/image";
import { motion } from "framer-motion";
import UserProfileModal from "./UserProfileModal";
import CreateTournamentModal from "./CreateTournamentModal";
import { supabase } from "@/lib/supabase";
import { computePlayerStats, readMatchHistory } from "@/lib/stats";
import { hydrateHistoryFromSupabase } from "@/lib/matchStorage";

interface SidebarProps {
  user?: any;
  onOpenProfile?: () => void;
}

export default function Sidebar({ user, onOpenProfile }: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(user?.id || null);
  const [loading, setLoading] = useState(true);

  // Rollen-States aus der Datenbank
  const [isManager, setIsManager] = useState(false);
  const [isInfluencer, setIsInfluencer] = useState(false);
  const [isEventUser, setIsEventUser] = useState(false);

  const [userData, setUserData] = useState<any>({
    username: "Lade...",
    elo: "-",
    avg: "-",
    checkout: "-",
    totalLegsPlayed: 0,
  });

  useEffect(() => {
    async function fetchUserDataAndRoles() {
      setLoading(true);

      let activeUser = user;
      if (!activeUser) {
        const { data: { session } } = await supabase.auth.getSession();
        activeUser = session?.user;
      }

      if (activeUser) {
        const userId = activeUser.id;
        setCurrentUserId(userId);

        // 1. Profil-Daten laden
        const { data: profile, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", userId)
          .maybeSingle();

        const username =
          profile?.username ||
          activeUser.user_metadata?.username ||
          activeUser.email?.split("@")[0] ||
          "Spieler";

        // 2. Live-Stats aus Match-History holen
        await hydrateHistoryFromSupabase(userId);
        const history = readMatchHistory();
        const computedStats = computePlayerStats(history, username);

        const finalAvg = computedStats.totalDarts > 0 ? computedStats.average.toFixed(2) : (profile?.average ?? "-");
        const finalCheckout = computedStats.checkoutRate !== null ? `${computedStats.checkoutRate.toFixed(1)}%` : (profile?.checkout_rate !== undefined ? `${profile.checkout_rate}%` : "-");

        if (!error && profile) {
          setUserData({
            id: userId,
            username,
            elo: profile.elo ?? profile.elo_rating ?? 1000,
            avg: finalAvg,
            checkout: finalCheckout,
            totalLegsPlayed: computedStats.totalLegsPlayed || 0,
          });
        } else {
          setUserData({
            id: userId,
            username,
            elo: 1000,
            avg: finalAvg,
            checkout: finalCheckout,
            totalLegsPlayed: computedStats.totalLegsPlayed || 0,
          });
        }

        // 3. Datenbank-Rollen abfragen
        const { data: rolesData, error: rolesError } = await supabase
          .rpc("get_user_roles", { target_user_id: userId });

        if (!rolesError && rolesData) {
          const roles = rolesData;
          setIsManager(roles.includes("admin") || roles.includes("manager"));
          setIsInfluencer(roles.includes("influencer"));
          setIsEventUser(roles.includes("event_user"));
        }
      }

      setLoading(false);
    }

    fetchUserDataAndRoles();
  }, [user]);

  const canCreate = isManager || isInfluencer || isEventUser;
  
  const role: "manager" | "influencer" | null | undefined = isManager 
    ? "manager" 
    : isInfluencer 
    ? "influencer" 
    : null;

  const handleProfileClick = () => {
    if (onOpenProfile) {
      onOpenProfile();
    } else {
      setIsProfileOpen(true);
    }
  };

  // Menu Items mit den echten PNG-Icons verknüpft
  const menuItems = [
    { label: "Dashboard", path: "/dashboard", icon: "/home.png" },
    { label: "Neues Spiel", path: "/dashboard/new-game", icon: "/play-logo.png" },
    { label: "Matches", path: "/dashboard/matches", icon: "/matches.png" },
    { label: "Freunde", path: "/dashboard/friends", icon: "/friends.png" },
    { label: "Turniere", path: "/dashboard/tournaments", icon: "/turnier.png" },
    ...(isManager ? [{ label: "Boards", path: "/dashboard/boards", icon: "/boards.png" }] : []),
    { label: "Statistiken", path: "/dashboard/stats", icon: "/statistik.png" },
    { label: "Einstellungen", path: "/dashboard/settings", icon: "/settings.png" },
  ];

  return (
    <>
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 z-50 hidden h-full w-64 select-none flex-col justify-between overflow-hidden border-r border-white/[0.08] bg-[#02030a]/90 p-5 shadow-2xl backdrop-blur-3xl lg:flex">
        <style>{`
          @keyframes sb-ping { 0% { transform: scale(1); opacity: .7 } 100% { transform: scale(2.4); opacity: 0 } }
          @keyframes sb-scan { 0% { transform: translateY(-100%) } 100% { transform: translateY(100vh) } }
          @keyframes sb-glow { 0%,100% { opacity: .5 } 50% { opacity: 1 } }
          .sb-scroll::-webkit-scrollbar { width: 4px }
          .sb-scroll::-webkit-scrollbar-thumb { background: rgba(34,211,238,.25); border-radius: 999px }
          @media (prefers-reduced-motion: reduce) {
            *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important }
          }
        `}</style>

        {/* Ambient Glows */}
        <div className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-cyan-500/15 blur-[90px]" style={{ animation: "sb-glow 5s ease-in-out infinite" }} />
        <div className="pointer-events-none absolute -bottom-28 -left-16 h-64 w-64 rounded-full bg-indigo-600/15 blur-[90px]" style={{ animation: "sb-glow 7s ease-in-out infinite" }} />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-transparent via-cyan-400/[0.04] to-transparent" style={{ animation: "sb-scan 10s linear infinite" }} />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-cyan-400/40 to-transparent" />

        {/* Oberer Bereich */}
        <div className="sb-scroll relative space-y-5 overflow-y-auto pr-1">
          {/* Logo */}
          <div className="flex items-center px-2 py-1">
            <div
              className="relative h-10 w-36 cursor-pointer transition-transform duration-300 hover:scale-105"
              onClick={() => router.push("/dashboard")}
            >
              <Image
                src="/logo.png"
                alt="AeroDart Logo"
                fill
                className="object-contain object-left drop-shadow-[0_0_14px_rgba(34,211,238,0.35)]"
                priority
              />
            </div>
          </div>

          {/* Profil-Card */}
          <motion.div
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleProfileClick}
            className="group relative cursor-pointer overflow-hidden rounded-2xl bg-gradient-to-br from-white/[0.12] via-white/[0.03] to-cyan-400/20 p-px shadow-lg transition-shadow duration-300 hover:shadow-[0_0_35px_rgba(34,211,238,0.2)]"
          >
            <div className="relative rounded-[15px] bg-[#070b14]/95 p-3.5 backdrop-blur-xl">
              <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-cyan-500/10 blur-2xl transition-all duration-500 group-hover:bg-cyan-500/25" />

              <div className="relative flex items-center gap-3">
                <div className="relative shrink-0">
                  <div className="absolute -inset-1 rounded-full bg-gradient-to-tr from-cyan-400 to-indigo-500 opacity-60 blur-sm transition-opacity group-hover:opacity-100" />
                  <div className="relative flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-tr from-cyan-500 to-blue-600 text-xs font-black uppercase text-white shadow-md">
                    {loading ? "..." : userData.username?.[0]?.toUpperCase() || "U"}
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400" style={{ animation: "sb-ping 2s ease-out infinite" }} />
                    <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-[#070b14] bg-emerald-400" />
                  </span>
                </div>

                <div className="flex-1 overflow-hidden">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-base font-black leading-snug text-white transition-colors group-hover:text-cyan-300">
                      {loading ? "Lade..." : userData.username}
                    </span>
                    <span className="flex items-center gap-1 whitespace-nowrap font-mono text-[11px] font-bold text-cyan-400 transition-transform duration-300 group-hover:translate-x-0.5">
                      View ➔
                    </span>
                  </div>
                  <span className="mt-0.5 block text-xs font-semibold leading-none text-emerald-400">
                    Verbunden
                  </span>
                </div>
              </div>

              {/* Quick Stats */}
              <div className="relative mt-3.5 grid grid-cols-3 gap-1.5 border-t border-white/[0.08] pt-3 text-center font-mono">
                <div className="rounded-xl border border-cyan-400/10 bg-black/40 p-1.5 transition-colors group-hover:border-cyan-400/25">
                  <span className="mb-0.5 block text-[9px] font-bold uppercase tracking-wider text-slate-500">ELO</span>
                  <span className="block truncate text-xs font-black tabular-nums text-cyan-300">
                    {loading ? "-" : userData.elo}
                  </span>
                </div>
                <div className="rounded-xl border border-white/5 bg-black/40 p-1.5">
                  <span className="mb-0.5 block text-[9px] font-bold uppercase tracking-wider text-slate-500">3-DART</span>
                  <span className="block truncate text-xs font-black tabular-nums text-white">
                    {loading ? "-" : userData.avg}
                  </span>
                </div>
                <div className="rounded-xl border border-emerald-400/10 bg-black/40 p-1.5">
                  <span className="mb-0.5 block text-[9px] font-bold uppercase tracking-wider text-slate-500">CHECKOUT</span>
                  <span className="block truncate text-xs font-black tabular-nums text-emerald-400">
                    {loading ? "-" : userData.checkout}
                  </span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            <p className="px-3 pb-1 text-[9px] font-semibold uppercase tracking-[0.28em] text-slate-600">
              Navigation
            </p>
            {menuItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <motion.button
                  key={item.path}
                  whileHover={{ x: 3 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => router.push(item.path)}
                  className={`group relative flex w-full cursor-pointer items-center gap-3 rounded-2xl border px-3 py-2.5 text-xs font-medium transition-colors duration-300 ${
                    isActive
                      ? "border-cyan-500/30 font-bold text-cyan-300"
                      : "border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-white"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-2xl bg-gradient-to-r from-cyan-500/20 to-cyan-500/[0.04] shadow-[0_0_25px_rgba(34,211,238,0.15)]"
                    />
                  )}
                  {isActive && (
                    <span className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-cyan-300 shadow-[0_0_12px_#22d3ee]" />
                  )}
                  <span
                    className={`relative grid h-8 w-8 shrink-0 place-items-center rounded-xl border transition-all duration-300 ${
                      isActive
                        ? "border-cyan-400/40 bg-cyan-400/10 shadow-[0_0_15px_rgba(34,211,238,0.3)]"
                        : "border-white/[0.06] bg-white/[0.03] group-hover:border-cyan-400/25 group-hover:bg-cyan-400/[0.06]"
                    }`}
                  >
                    <div className="relative h-4 w-4">
                      <Image
                        src={item.icon}
                        alt={item.label}
                        fill
                        className="object-contain filter brightness-90 transition-all group-hover:brightness-110"
                      />
                    </div>
                  </span>
                  <span className="relative">{item.label}</span>
                  {isActive && (
                    <span className="relative ml-auto h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_#22d3ee]" />
                  )}
                </motion.button>
              );
            })}
          </nav>
        </div>

        {/* Unterer Bereich */}
        <div className="relative mt-auto space-y-3 border-t border-white/[0.08] pt-4">
          {/* 🏆 TURNIER ERSTELLEN */}
          {canCreate && (
            <div className="px-1">
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="group relative flex w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/20 px-3 py-2.5 font-mono text-xs font-bold text-amber-300 shadow-[0_0_15px_rgba(251,191,36,0.15)] transition-all hover:from-amber-500/30 hover:to-orange-500/30 hover:shadow-[0_0_28px_rgba(251,191,36,0.35)] active:scale-[0.98]"
              >
                <span className="relative z-10 flex items-center gap-2">
                  <div className="relative h-4 w-4">
                    <Image src="/turnier.png" alt="Turnier" fill className="object-contain" />
                  </div>
                  Eigenes Turnier erstellen
                </span>
                <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              </button>
            </div>
          )}

          {/* 👑 MANAGER BUTTON */}
          {isManager && (
            <div className="relative px-1">
              <div className="pointer-events-none absolute inset-x-2 bottom-1 top-1 animate-pulse rounded-2xl bg-amber-500/15 blur-xl" />

              <button
                onClick={() => router.push("/dashboard/manager")}
                className="group relative flex w-full cursor-pointer items-center justify-between rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-amber-600/20 px-4 py-3 text-xs font-bold uppercase tracking-wider text-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.25)] transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(251,191,36,0.45)] active:scale-[0.98]"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-base leading-none">👑</span>
                  <span className="font-extrabold tracking-widest text-amber-200">
                    MANAGER
                  </span>
                </div>
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
              </button>
            </div>
          )}

          {/* 💎 INFLUENCER BUTTON */}
          {isInfluencer && !isManager && (
            <div className="relative px-1">
              <div className="pointer-events-none absolute inset-x-2 bottom-1 top-1 animate-pulse rounded-2xl bg-slate-300/15 blur-xl" />

              <button
                onClick={() => router.push("/dashboard/influencer")}
                className="group relative flex w-full cursor-pointer items-center justify-between rounded-2xl border border-slate-300/40 bg-gradient-to-r from-slate-300/20 via-slate-100/15 to-slate-400/20 px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-200 shadow-[0_0_20px_rgba(226,232,240,0.2)] transition-all duration-300 hover:scale-[1.02] hover:shadow-[0_0_30px_rgba(226,232,240,0.35)] active:scale-[0.98]"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-base leading-none">💎</span>
                  <span className="font-extrabold tracking-widest text-slate-100">
                    INFLUENCER
                  </span>
                </div>
                <span className="h-2.5 w-2.5 rounded-full bg-slate-200 shadow-[0_0_8px_rgba(226,232,240,0.9)]" />
              </button>
            </div>
          )}

          {/* 🎯 EVENT USER ANZEIGE */}
          {isEventUser && !isManager && !isInfluencer && (
            <div className="relative px-1">
              <div className="rounded-2xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 text-center font-mono text-xs font-bold text-cyan-300">
                🎯 Event-Modus aktiv
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="pt-1 text-center">
            <span className="block font-mono text-[10px] text-slate-600">
              <a
                href="https://aerodart.de"
                target="_blank"
                rel="noopener noreferrer"
                className="cursor-pointer transition-colors hover:text-cyan-400 hover:underline"
              >
                AeroDart
              </a>{" "}
              v2.4 • Not Published
            </span>
          </div>
        </div>
      </aside>

      {/* UserProfileModal */}
      <UserProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        userData={userData}
      />

      {/* CreateTournamentModal */}
      {canCreate && (
        <CreateTournamentModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          userId={currentUserId || undefined}
          userRole={role}
        />
      )}
    </>
  );
}
