/* ------------------------------------------------------------------ */
/*  SIDEBAR - AERODART                                                */
/* ------------------------------------------------------------------ */

"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import UserProfileModal from "./UserProfileModal";
import SupportTicketForm from "./SupportTicketForm";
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
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [userEmail, setUserEmail] = useState("");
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
    status: "online", // Standard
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
        setUserEmail(activeUser.email || "");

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

        // 2. Einstellungen aus user_settings (JSONB settings_data) laden
        const { data: settingsRow } = await supabase
          .from("user_settings")
          .select("settings_data")
          .eq("user_id", userId)
          .maybeSingle();

        const userStatus = settingsRow?.settings_data?.status || profile?.status || "online";
        const accentColor = settingsRow?.settings_data?.accent || "cyan";

        // Akzentfarbe direkt global setzen
        const accentMap: Record<string, string> = {
          cyan: "34,211,238",
          violet: "167,139,250",
          emerald: "52,211,153",
          amber: "251,191,36",
          rose: "251,113,133",
        };
        if (typeof document !== "undefined") {
          document.documentElement.style.setProperty("--ac", accentMap[accentColor] || "34,211,238");
        }

        // 3. Live-Stats aus Match-History holen
        await hydrateHistoryFromSupabase(userId);
        const history = readMatchHistory();
        const computedStats = computePlayerStats(history, username);

        const finalAvg = computedStats.totalDarts > 0 ? computedStats.average.toFixed(2) : (profile?.average ?? "-");
        const finalCheckout = computedStats.checkoutRate !== null ? `${computedStats.checkoutRate.toFixed(1)}%` : (profile?.checkout_rate !== undefined ? `${profile.checkout_rate}%` : "-");

        setUserData({
          id: userId,
          username,
          elo: profile?.elo ?? profile?.elo_rating ?? 1000,
          avg: finalAvg,
          checkout: finalCheckout,
          totalLegsPlayed: computedStats.totalLegsPlayed || 0,
          status: userStatus,
        });

        // 4. Datenbank-Rollen abfragen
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

  // Support-Popup per Escape schließen
  useEffect(() => {
    if (!isSupportOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsSupportOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isSupportOpen]);

  // Dynamische Punktfarbe für den Status
  const getStatusDotClass = (status: string) => {
    switch (status) {
      case "away": return "bg-amber-400";
      case "dnd": return "bg-rose-500";
      case "invisible": return "bg-slate-500";
      default: return "bg-emerald-400"; // online
    }
  };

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

  const menuItems = [
    { label: "Dashboard", path: "/dashboard", icon: "/home.png" },
    { label: "Neues Spiel", path: "/dashboard/new-game", icon: "/play-logo.png" },
    { label: "Matches", path: "/dashboard/matches", icon: "/matches.png" },
    // "Freunde" wurde hier entfernt
    { label: "Turniere", path: "/dashboard/tournaments", icon: "/turnier.png" },
    { label: "Boards", path: "/dashboard/boards", icon: "/boards.png" },
    { label: "Statistiken", path: "/dashboard/stats", icon: "/statistik.png" },
    { label: "Einstellungen", path: "/dashboard/settings", icon: "/settings.png" },
  ];

  return (
    <>
      <aside className="fixed left-0 top-0 z-50 hidden h-full w-64 select-none flex-col justify-between overflow-hidden border-r border-white/[0.06] bg-[#070a14]/95 p-4 font-sans antialiased backdrop-blur-2xl lg:flex">
        <style>{`
          @keyframes sb-ping { 0% { transform: scale(1); opacity: .7 } 100% { transform: scale(2.4); opacity: 0 } }
          @media (prefers-reduced-motion: reduce) { .sb-ping { animation: none !important } }
          .sb-scroll { scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.12) transparent }
          .sb-scroll::-webkit-scrollbar { width: 4px }
          .sb-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,.12); border-radius: 999px }
        `}</style>

        {/* Ruhiger Lichtschein in der Akzentfarbe */}
        <div
          className="pointer-events-none absolute -left-24 -top-28 h-64 w-64 rounded-full blur-[100px]"
          style={{ background: "rgba(var(--ac, 34,211,238), 0.14)" }}
        />

        <div className="sb-scroll relative space-y-6 overflow-y-auto pr-1">
          {/* Logo */}
          <div className="flex items-center px-2 pt-1">
            <div
              className="relative h-10 w-36 cursor-pointer transition-opacity duration-200 hover:opacity-80"
              onClick={() => router.push("/dashboard")}
            >
              <Image
                src="/logo.png"
                alt="AeroDart Logo"
                fill
                className="object-contain object-left"
                priority
              />
            </div>
          </div>

          {/* Profil-Karte */}
          <motion.div
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleProfileClick}
            className="group relative cursor-pointer rounded-3xl border border-white/[0.08] bg-white/[0.03] p-3.5 transition-colors duration-200 hover:border-white/[0.16] hover:bg-white/[0.05]"
          >
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-2xl text-sm font-bold uppercase text-slate-950"
                  style={{ background: "linear-gradient(135deg, rgb(var(--ac, 34,211,238)), #818cf8)" }}
                >
                  {loading ? "..." : userData.username?.[0]?.toUpperCase() || "U"}
                </div>
                {/* Live Status Punkt */}
                <span className="absolute -bottom-1 -right-1 flex h-3.5 w-3.5">
                  <span className={`sb-ping absolute inline-flex h-full w-full rounded-full ${getStatusDotClass(userData.status)}`} style={{ animation: "sb-ping 2s ease-out infinite" }} />
                  <span className={`relative inline-flex h-3.5 w-3.5 rounded-full border-[3px] border-[#070a14] ${getStatusDotClass(userData.status)}`} />
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold leading-snug text-white">
                    {loading ? "Lade..." : userData.username}
                  </span>
                  <span className="whitespace-nowrap rounded-full bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-slate-300 transition-colors group-hover:bg-white group-hover:text-slate-950">
                    View ➔
                  </span>
                </div>
                <span className="mt-0.5 block text-xs text-slate-400">
                  Verbunden
                </span>
              </div>
            </div>

            <div className="mt-3.5 grid grid-cols-3 divide-x divide-white/[0.06] rounded-2xl bg-black/30 py-2.5 text-center ring-1 ring-white/[0.04]">
              <div className="min-w-0 px-1">
                <span className="block truncate text-sm font-bold tabular-nums tracking-tight" style={{ color: "rgb(var(--ac, 34,211,238))" }}>
                  {loading ? "-" : userData.elo}
                </span>
                <span className="mt-0.5 block text-[10px] text-slate-500">ELO</span>
              </div>
              <div className="min-w-0 px-1">
                <span className="block truncate text-sm font-bold tabular-nums tracking-tight text-white">
                  {loading ? "-" : userData.avg}
                </span>
                <span className="mt-0.5 block text-[10px] text-slate-500">3-DART</span>
              </div>
              <div className="min-w-0 px-1">
                <span className="block truncate text-sm font-bold tabular-nums tracking-tight text-emerald-300">
                  {loading ? "-" : userData.checkout}
                </span>
                <span className="mt-0.5 block text-[10px] text-slate-500">CHECKOUT</span>
              </div>
            </div>
          </motion.div>

          {/* Navigation */}
          <nav className="space-y-0.5">
            <p className="px-3 pb-2 text-xs font-medium text-slate-500">
              Navigation
            </p>
            {menuItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <motion.button
                  key={item.path}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => router.push(item.path)}
                  aria-current={isActive ? "page" : undefined}
                  className={`group relative flex w-full cursor-pointer items-center gap-3 rounded-2xl px-2.5 py-2 text-sm transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 ${
                    isActive
                      ? "font-semibold text-white"
                      : "font-medium text-slate-400 hover:bg-white/[0.04] hover:text-slate-100"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="sidebar-active-pill"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-2xl bg-white/[0.07] ring-1 ring-white/[0.08]"
                    />
                  )}
                  {isActive && (
                    <span
                      className="absolute -left-4 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full"
                      style={{ background: "rgb(var(--ac, 34,211,238))", boxShadow: "0 0 14px rgba(var(--ac, 34,211,238), 0.7)" }}
                    />
                  )}
                  <span
                    className={`relative grid h-8 w-8 shrink-0 place-items-center rounded-xl transition-colors duration-200 ${
                      isActive ? "" : "bg-white/[0.03] group-hover:bg-white/[0.06]"
                    }`}
                    style={isActive ? { background: "rgba(var(--ac, 34,211,238), 0.16)" } : undefined}
                  >
                    <div className="relative h-4 w-4">
                      <Image
                        src={item.icon}
                        alt={item.label}
                        fill
                        className={`object-contain transition-opacity ${isActive ? "opacity-100" : "opacity-70 group-hover:opacity-100"}`}
                      />
                    </div>
                  </span>
                  <span className="relative">{item.label}</span>
                </motion.button>
              );
            })}
          </nav>
        </div>

        {/* Unterer Bereich */}
        <div className="relative mt-auto space-y-2.5 border-t border-white/[0.06] pt-4">
          {canCreate && (
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 to-orange-400 px-3 py-2.5 text-sm font-semibold text-slate-950 shadow-[0_10px_28px_-12px_rgba(251,146,60,0.9)] transition-[filter,transform] hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/70"
            >
              <div className="relative h-4 w-4">
                <Image src="/turnier.png" alt="Turnier" fill className="object-contain" />
              </div>
              Eigenes Turnier erstellen
            </button>
          )}

          {isManager && (
            <button
              onClick={() => router.push("/dashboard/manager")}
              className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-amber-300/25 bg-amber-300/[0.07] px-3.5 py-2.5 text-sm transition-colors duration-200 hover:border-amber-300/45 hover:bg-amber-300/[0.12] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200/60"
            >
              <span className="flex items-center gap-2.5">
                <span className="text-base leading-none">👑</span>
                <span className="font-semibold tracking-wide text-amber-100">MANAGER</span>
              </span>
              <span className="h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
            </button>
          )}

          {isInfluencer && !isManager && (
            <button
              onClick={() => router.push("/dashboard/influencer")}
              className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-slate-200/20 bg-slate-200/[0.06] px-3.5 py-2.5 text-sm transition-colors duration-200 hover:border-slate-200/40 hover:bg-slate-200/[0.1] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-100/50"
            >
              <span className="flex items-center gap-2.5">
                <span className="text-base leading-none">💎</span>
                <span className="font-semibold tracking-wide text-slate-100">INFLUENCER</span>
              </span>
              <span className="h-2 w-2 rounded-full bg-slate-200 shadow-[0_0_8px_rgba(226,232,240,0.9)]" />
            </button>
          )}

          {isEventUser && !isManager && !isInfluencer && (
            <div
              className="rounded-2xl px-3.5 py-2.5 text-center text-sm font-medium"
              style={{
                color: "rgb(var(--ac, 34,211,238))",
                background: "rgba(var(--ac, 34,211,238), 0.08)",
                boxShadow: "inset 0 0 0 1px rgba(var(--ac, 34,211,238), 0.25)",
              }}
            >
              🎯 Event-Modus aktiv
            </div>
          )}

          <div className="pt-1 text-center">
            <span className="block text-[11px] text-slate-600">
              <a href="https://aerodart.de" target="_blank" rel="noopener noreferrer" className="cursor-pointer font-medium text-slate-500 transition-colors hover:text-slate-200">
                AeroDart
              </a>{" "}
              v3.2 • Not Published - Dev Build
            </span>
          </div>
        </div>
      </aside>

      {/* Schwebender Bug-Button (nur Desktop) -> öffnet das Support-Ticket */}
      <button
        type="button"
        onClick={() => setIsSupportOpen(true)}
        aria-label="Fehler melden oder Support-Ticket erstellen"
        title="Fehler melden / Support"
        className="fixed bottom-5 right-5 z-40 hidden h-12 w-12 cursor-pointer place-items-center rounded-full border border-white/[0.1] bg-[#0a0e1a]/90 text-xl shadow-xl shadow-black/50 backdrop-blur-2xl transition-[transform,background-color] duration-200 hover:scale-105 hover:bg-white/[0.1] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 lg:grid"
      >
        <span aria-hidden="true">🐞</span>
      </button>

      <AnimatePresence>
        {isSupportOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSupportOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Support-Ticket"
            className="fixed inset-0 z-[65] flex items-center justify-center overflow-y-auto bg-[#05070f]/80 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
              onClick={(e) => e.stopPropagation()}
              className="relative my-auto w-full max-w-lg"
            >
              <button
                type="button"
                onClick={() => setIsSupportOpen(false)}
                aria-label="Schließen"
                className="absolute right-4 top-4 z-10 grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-white/[0.06] text-slate-400 ring-1 ring-inset ring-white/10 transition-colors hover:bg-white/[0.12] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
              >
                ✕
              </button>
              <SupportTicketForm userEmail={userEmail} userName={userData.username} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <UserProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} userData={userData} />

      {canCreate && (
        <CreateTournamentModal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} userId={currentUserId || undefined} userRole={role} />
      )}
    </>
  );
}