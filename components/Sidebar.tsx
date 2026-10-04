"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Image from "next/image";
import UserProfileModal from "./UserProfileModal";
import CreateTournamentModal from "./CreateTournamentModal";
import { supabase } from "@/lib/supabase";

// 🎯 UIDs der berechtigten User
const MANAGER_UIDS = [
  "8d61f8c0-5a0c-4558-bc89-4ce0af66aecd",
];

const INFLUENCER_UIDS = [
  "46d38136-9bfb-4fd6-b17f-41eeab0294e8",
];

interface SidebarProps {
  user?: any; // <-- Löst den TypeScript Build-Fehler
  onOpenProfile?: () => void;
}

export default function Sidebar({ user, onOpenProfile }: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(user?.id || null);
  const [loading, setLoading] = useState(true);
  
  const [userData, setUserData] = useState<any>({
    username: "Lade...",
    elo: "-",
    avg: "-",
    checkout: "-",
  });

  useEffect(() => {
    async function fetchCurrentUserData() {
      setLoading(true);

      let activeUser = user;
      if (!activeUser) {
        const { data: { session } } = await supabase.auth.getSession();
        activeUser = session?.user;
      }

      if (activeUser) {
        setCurrentUserId(activeUser.id);

        const { data: profile, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", activeUser.id)
          .maybeSingle();

        if (!error && profile) {
          setUserData({
            id: activeUser.id,
            username:
              profile.username ||
              activeUser.user_metadata?.username ||
              activeUser.email?.split("@")[0] ||
              "Spieler",
            elo: profile.elo ?? profile.elo_rating ?? 1000,
            avg:
              profile.average !== null && profile.average !== undefined
                ? profile.average
                : "-",
            checkout:
              profile.checkout_rate !== null && profile.checkout_rate !== undefined
                ? `${profile.checkout_rate}%`
                : "-",
          });
        } else {
          setUserData({
            id: activeUser.id,
            username:
              activeUser.user_metadata?.username ||
              activeUser.email?.split("@")[0] ||
              "Spieler",
            elo: 1000,
            avg: "-",
            checkout: "-",
          });
        }
      }

      setLoading(false);
    }

    fetchCurrentUserData();
  }, [user]);

  const isManager = currentUserId ? MANAGER_UIDS.includes(currentUserId) : false;
  const isInfluencer = currentUserId ? INFLUENCER_UIDS.includes(currentUserId) : false;
  const canCreate = isManager || isInfluencer;
  const role = isManager ? "manager" : isInfluencer ? "influencer" : null;

  const handleProfileClick = () => {
    if (onOpenProfile) {
      onOpenProfile();
    } else {
      setIsProfileOpen(true);
    }
  };

  // Base Menu Items
  const menuItems = [
    { label: "Dashboard", path: "/dashboard", icon: "🏠" },
    { label: "Neues Spiel", path: "/dashboard/new-game", icon: "🎯" },
    { label: "Matches", path: "/dashboard/matches", icon: "📜" },
    { label: "Freunde", path: "/dashboard/friends", icon: "👥" },
    { label: "Turniere", path: "/dashboard/tournaments", icon: "🏆" },
    // 🎯 "Boards" wird nur eingefügt, wenn die UID des Users in MANAGER_UIDS hinterlegt ist
    ...(isManager ? [{ label: "Boards", path: "/dashboard/boards", icon: "📺" }] : []),
    { label: "Statistiken", path: "/dashboard/stats", icon: "📊" },
    { label: "Einstellungen", path: "/dashboard/settings", icon: "⚙️" },
  ];

  return (
    <>
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-[#030408]/90 border-r border-white/[0.08] backdrop-blur-3xl z-50 flex flex-col justify-between p-5 shadow-2xl select-none hidden lg:flex">
        {/* Oberer Bereich */}
        <div className="space-y-5 overflow-y-auto pr-1">
          {/* Logo */}
          <div className="flex items-center px-2 py-1">
            <div
              className="relative w-36 h-10 cursor-pointer"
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

          {/* Profil-Card */}
          <div
            onClick={handleProfileClick}
            className="p-3.5 bg-white/[0.03] hover:bg-cyan-500/10 border border-white/[0.08] hover:border-cyan-500/40 rounded-2xl transition-all cursor-pointer group shadow-lg"
          >
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-cyan-600 to-blue-500 flex items-center justify-center text-white font-black text-xs uppercase shadow-md">
                  {loading ? "..." : userData.username?.[0]?.toUpperCase() || "U"}
                </div>
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-400 border-2 border-[#030408] rounded-full" />
              </div>

              <div className="overflow-hidden flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-base font-black text-white group-hover:text-cyan-300 transition-colors truncate leading-snug">
                    {loading ? "Lade..." : userData.username}
                  </span>
                  <span className="text-xs font-bold text-cyan-400 font-mono flex items-center gap-1">
                    View ➔
                  </span>
                </div>
                <span className="text-xs font-semibold text-emerald-400 block leading-none mt-0.5">
                  Verbunden
                </span>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-1.5 mt-3 pt-2.5 border-t border-white/[0.08] text-center font-mono">
              <div className="bg-black/40 p-1.5 rounded-xl border border-white/5">
                <span className="text-[10px] text-slate-400 font-bold uppercase block mb-0.5">ELO</span>
                <span className="text-xs font-black text-cyan-300 block truncate">
                  {loading ? "-" : userData.elo}
                </span>
              </div>
              <div className="bg-black/40 p-1.5 rounded-xl border border-white/5">
                <span className="text-[10px] text-slate-400 font-bold uppercase block mb-0.5">3-DART</span>
                <span className="text-xs font-black text-white block truncate">
                  {loading ? "-" : userData.avg}
                </span>
              </div>
              <div className="bg-black/40 p-1.5 rounded-xl border border-white/5">
                <span className="text-[10px] text-slate-400 font-bold uppercase block mb-0.5">CHECKOUT</span>
                <span className="text-xs font-black text-emerald-400 block truncate">
                  {loading ? "-" : userData.checkout}
                </span>
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {menuItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <button
                  key={item.path}
                  onClick={() => router.push(item.path)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl font-medium text-xs transition-all duration-300 cursor-pointer ${
                    isActive
                      ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shadow-[0_0_20px_rgba(34,211,238,0.15)] font-bold"
                      : "text-slate-400 hover:text-white hover:bg-white/[0.04] border border-transparent"
                  }`}
                >
                  <span className="text-base">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Unterer Bereich */}
        <div className="mt-auto pt-4 border-t border-white/[0.08] space-y-3">
          {/* 🏆 TURNIER ERSTELLEN (Nur für Manager & Influencer) */}
          {canCreate && (
            <div className="px-1">
              <button
                onClick={() => setIsCreateModalOpen(true)}
                className="w-full py-2.5 px-3 rounded-2xl bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/20 border border-amber-500/40 text-amber-300 font-mono text-xs font-bold flex items-center justify-center gap-2 hover:from-amber-500/30 hover:to-orange-500/30 transition-all shadow-[0_0_15px_rgba(251,191,36,0.15)] cursor-pointer"
              >
                🏆 Eigenes Turnier erstellen
              </button>
            </div>
          )}

          {/* 👑 MANAGER BUTTON */}
          {isManager && (
            <div className="relative px-1">
              <div className="absolute inset-x-2 bottom-1 top-1 bg-amber-500/15 rounded-2xl blur-xl pointer-events-none animate-pulse" />

              <button
                onClick={() => router.push("/dashboard/manager")}
                className="group relative w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-500/15 to-amber-600/20 border border-amber-400/40 text-amber-300 font-bold text-xs tracking-wider uppercase shadow-[0_0_20px_rgba(251,191,36,0.25)] hover:shadow-[0_0_30px_rgba(251,191,36,0.45)] hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-base leading-none">👑</span>
                  <span className="font-extrabold text-amber-200 tracking-widest">
                    MANAGER
                  </span>
                </div>
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.9)]" />
              </button>
            </div>
          )}

          {/* 💎 INFLUENCER BUTTON */}
          {isInfluencer && !isManager && (
            <div className="relative px-1">
              <div className="absolute inset-x-2 bottom-1 top-1 bg-slate-300/15 rounded-2xl blur-xl pointer-events-none animate-pulse" />

              <button
                onClick={() => router.push("/dashboard/influencer")}
                className="group relative w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-gradient-to-r from-slate-300/20 via-slate-100/15 to-slate-400/20 border border-slate-300/40 text-slate-200 font-bold text-xs tracking-wider uppercase shadow-[0_0_20px_rgba(226,232,240,0.2)] hover:shadow-[0_0_30px_rgba(226,232,240,0.35)] hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <span className="text-base leading-none">💎</span>
                  <span className="font-extrabold text-slate-100 tracking-widest">
                    INFLUENCER
                  </span>
                </div>
                <span className="w-2.5 h-2.5 rounded-full bg-slate-200 shadow-[0_0_8px_rgba(226,232,240,0.9)]" />
              </button>
            </div>
          )}

          {/* Footer */}
          <div className="text-center pt-1">
            <span className="text-[10px] font-mono text-slate-600 block">
              <a 
                href="https://aerodart.de" 
                target="_blank" 
                rel="noopener noreferrer"
                className="hover:text-cyan-400 hover:underline transition-colors cursor-pointer"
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