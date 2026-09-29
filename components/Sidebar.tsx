"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Image from "next/image";
import UserProfileModal from "./UserProfileModal";
import { supabase } from "@/lib/supabase";

// 🎯 UIDs der berechtigten User
const MANAGER_UIDS = [
  "8d61f8c0-5a0c-4558-bc89-4ce0af66aecd",
];

const INFLUENCER_UIDS = [
  "DEINE-INFLUENCER-USER-UID-1",
];

interface SidebarProps {
  onOpenProfile?: () => void;
}

export default function Sidebar({ onOpenProfile }: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  
  // Dynamischer Zustand ohne hartcodierte Platzhalter
  const [userData, setUserData] = useState<any>({
    username: "Lade...",
    elo: "-",
    avg: "-",
    checkout: "-",
  });

  useEffect(() => {
    async function fetchCurrentUserData() {
      setLoading(true);

      // 1. Session & Authentifizierten User holen
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const user = session?.user;

      if (user) {
        setCurrentUserId(user.id);

        // 2. Echtes Profil aus der Supabase `profiles` Tabelle auslesen
        const { data: profile, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();

        if (!error && profile) {
          setUserData({
            id: user.id,
            username:
              profile.username ||
              user.user_metadata?.username ||
              user.email?.split("@")[0] ||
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
          // Fallback, falls noch kein Profil-Eintrag existiert
          setUserData({
            id: user.id,
            username:
              user.user_metadata?.username ||
              user.email?.split("@")[0] ||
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
  }, []);

  const isManager = currentUserId ? MANAGER_UIDS.includes(currentUserId) : false;
  const isInfluencer = currentUserId ? INFLUENCER_UIDS.includes(currentUserId) : false;

  const handleProfileClick = () => {
    if (onOpenProfile) {
      onOpenProfile();
    } else {
      setIsProfileOpen(true);
    }
  };

  const menuItems = [
    { label: "Dashboard", path: "/dashboard", icon: "🏠" },
    { label: "Neues Spiel", path: "/dashboard/new-game", icon: "🎯" },
    { label: "Turniere", path: "/dashboard/tournaments", icon: "🏆" },
    { label: "Statistiken", path: "/dashboard/stats", icon: "📊" },
    { label: "Einstellungen", path: "/dashboard/settings", icon: "⚙️" },
  ];

  return (
    <>
      <aside className="fixed left-0 top-0 h-full w-64 bg-[#030408]/90 border-r border-white/[0.08] backdrop-blur-3xl z-50 hidden lg:flex flex-col justify-between p-5 shadow-2xl">
        <div className="space-y-6">
          {/* Logo / Brand Image */}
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

          {/* Profil-Card oben in der Sidebar (Liest jetzt echte Supabase-Daten aus) */}
          <div
            onClick={handleProfileClick}
            className="p-3 bg-white/[0.03] hover:bg-cyan-500/10 border border-white/[0.08] hover:border-cyan-500/40 rounded-2xl transition-all cursor-pointer group shadow-lg"
          >
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-500 flex items-center justify-center text-white font-extrabold text-sm uppercase shadow-md">
                  {loading ? "..." : userData.username?.[0]?.toUpperCase() || "U"}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 border-2 border-[#030408] rounded-full" />
              </div>
              <div className="overflow-hidden flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors truncate">
                    {loading ? "Lade..." : userData.username}
                  </span>
                  <span className="text-[10px] text-cyan-400 font-mono">View ➔</span>
                </div>
                <span className="text-[10px] font-mono text-slate-400 block">Verbunden</span>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-1 mt-3 pt-2 border-t border-white/[0.06] text-center font-mono">
              <div className="bg-black/30 p-1 rounded-lg">
                <span className="text-[8px] text-slate-500 uppercase block">ELO</span>
                <span className="text-[10px] font-bold text-cyan-300">
                  {loading ? "-" : userData.elo}
                </span>
              </div>
              <div className="bg-black/30 p-1 rounded-lg">
                <span className="text-[8px] text-slate-500 uppercase block">3-Dart</span>
                <span className="text-[10px] font-bold text-white">
                  {loading ? "-" : userData.avg}
                </span>
              </div>
              <div className="bg-black/30 p-1 rounded-lg">
                <span className="text-[8px] text-slate-500 uppercase block">Checkout</span>
                <span className="text-[10px] font-bold text-emerald-400">
                  {loading ? "-" : userData.checkout}
                </span>
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1.5">
            {menuItems.map((item) => {
              const isActive = pathname === item.path;
              return (
                <button
                  key={item.path}
                  onClick={() => router.push(item.path)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-medium text-xs transition-all duration-300 cursor-pointer ${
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

            {/* 👑 MANAGER BUTTON (Gold glänzend) */}
            {isManager && (
              <div className="pt-3">
                <button
                  onClick={() => router.push("/dashboard/manager")}
                  className="group relative w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-400/20 to-amber-600/20 border border-amber-400/40 text-amber-300 font-bold text-xs tracking-wider uppercase shadow-[0_0_25px_rgba(251,191,36,0.25)] hover:shadow-[0_0_35px_rgba(251,191,36,0.4)] transition-all duration-500 backdrop-blur-xl overflow-hidden cursor-pointer"
                >
                  <span className="absolute inset-0 bg-gradient-to-r from-transparent via-amber-200/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                  <span className="relative z-10 flex items-center gap-2.5">
                    <span className="text-base">👑</span>
                    <span>MANAGER</span>
                  </span>
                  <span className="relative z-10 w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                </button>
              </div>
            )}

            {/* 💎 INFLUENCER BUTTON (Silber glänzend) */}
            {isInfluencer && !isManager && (
              <div className="pt-3">
                <button
                  onClick={() => router.push("/dashboard/influencer")}
                  className="group relative w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-gradient-to-r from-slate-300/20 via-slate-100/20 to-slate-400/20 border border-slate-300/40 text-slate-200 font-bold text-xs tracking-wider uppercase shadow-[0_0_25px_rgba(226,232,240,0.2)] hover:shadow-[0_0_35px_rgba(226,232,240,0.35)] transition-all duration-500 backdrop-blur-xl overflow-hidden cursor-pointer"
                >
                  <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                  <span className="relative z-10 flex items-center gap-2.5">
                    <span className="text-base">💎</span>
                    <span>INFLUENCER</span>
                  </span>
                  <span className="relative z-10 w-2 h-2 rounded-full bg-slate-200 animate-pulse" />
                </button>
              </div>
            )}
          </nav>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-white/[0.08] text-center">
          <span className="text-[10px] font-mono text-slate-600 block">
            <a 
              href="https://aerodart.de" 
              target="_blank" 
              rel="noopener noreferrer"
              className="hover:text-cyan-400 hover:underline transition-colors cursor-pointer"
            >
              AeroDart
            </a>{" "}
            v2.4 • Online
          </span>
        </div>
      </aside>

      {/* Detailliertes UserProfileModal */}
      <UserProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        userData={userData}
      />
    </>
  );
}