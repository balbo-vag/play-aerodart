"use client";

import React, { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import UserProfileModal from "@/components/UserProfileModal";

export default function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const navItems = [
    { label: "Dashboard", icon: "🏠", path: "/dashboard" },
    { label: "Spielen", icon: "🎯", path: "/dashboard/new-game" },
    { label: "Matches", icon: "📜", path: "/dashboard/matches" },
    { label: "Freunde", icon: "👥", path: "/dashboard/friends" }, // Neuer Menüpunkt für die Freundesliste
    { label: "Stats", icon: "📊", path: "/dashboard/stats" },
    { label: "Settings", icon: "⚙️", path: "/dashboard/settings" },
  ];

  const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70";

  return (
    <>
      <nav
        aria-label="Hauptnavigation"
        className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-full border border-white/[0.08] bg-[#0a0e1a]/85 p-1.5 shadow-2xl shadow-black/60 backdrop-blur-2xl"
      >
        <div className="flex items-center justify-between">
          {navItems.map((item) => {
            const isActive = pathname === item.path || (item.path !== "/dashboard" && pathname.startsWith(item.path));
            return (
              <button
                key={item.label}
                onClick={() => router.push(item.path)}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-0.5 rounded-full px-0.5 py-2 transition-colors ${focusRing} ${
                  isActive
                    ? "bg-white/[0.1] text-white ring-1 ring-inset ring-white/10"
                    : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-200"
                }`}
              >
                <span className={`text-lg leading-none transition-transform ${isActive ? "scale-110" : ""}`}>{item.icon}</span>
                <span className={`max-w-full truncate text-[9px] font-medium sm:text-[10px] ${isActive ? "text-cyan-200" : ""}`}>
                  {item.label}
                </span>
              </button>
            );
          })}

          {/* Profil öffnen */}
          <button
            type="button"
            onClick={() => setIsProfileOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={isProfileOpen}
            className={`flex min-w-0 flex-1 cursor-pointer flex-col items-center gap-0.5 rounded-full px-0.5 py-2 text-slate-400 transition-colors hover:bg-white/[0.05] hover:text-slate-200 ${focusRing}`}
          >
            <span className="text-lg leading-none">👤</span>
            <span className="max-w-full truncate text-[9px] font-medium sm:text-[10px]">Profil</span>
          </button>
        </div>
      </nav>

      <UserProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />
    </>
  );
}