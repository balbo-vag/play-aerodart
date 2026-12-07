"use client";

import React from "react";
import { useRouter, usePathname } from "next/navigation";

export default function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();

  const navItems = [
    { label: "Dashboard", icon: "🏠", path: "/dashboard" },
    { label: "Spielen", icon: "🎯", path: "/dashboard/new-game" },
    { label: "Matches", icon: "📜", path: "/dashboard/matches" },
    { label: "Freunde", icon: "👥", path: "/dashboard/friends" }, // Neuer Menüpunkt für die Freundesliste
    { label: "Stats", icon: "📊", path: "/dashboard/stats" },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-[#0a0708]/90 border-t border-rose-950/40 backdrop-blur-lg px-4 py-3">
      <div className="max-w-md mx-auto flex items-center justify-around">
        {navItems.map((item) => {
          const isActive = pathname === item.path || (item.path !== "/dashboard" && pathname.startsWith(item.path));
          return (
            <button
              key={item.label}
              onClick={() => router.push(item.path)}
              className={`flex flex-col items-center gap-1 transition-all ${
                isActive ? "text-rose-400 scale-105" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="text-[10px] font-bold tracking-wider uppercase">{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
