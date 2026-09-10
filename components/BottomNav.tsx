"use client";

import React from "react";
import { useRouter, usePathname } from "next/navigation";

export default function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();

  const navItems = [
    { label: "Dashboard", href: "/dashboard", icon: "🏠" },
    { label: "Neues Spiel", href: "/dashboard/new-game", icon: "🎯" },
    { label: "Matches", href: "/dashboard/matches", icon: "📜" },
    { label: "Statistik", href: "/dashboard/stats", icon: "📊" },
    { label: "Profil", href: "/dashboard/profile", icon: "⚙️" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-[#0a0708]/95 border-t border-rose-950/50 backdrop-blur-md px-4 py-2">
      <div className="max-w-md mx-auto flex items-center justify-around">
        {navItems.map((item) => {
          const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));

          return (
            <button
              key={item.href}
              onClick={() => router.push(item.href)}
              className={`flex flex-col items-center py-1 px-3 rounded-2xl transition-all ${
                isActive ? "text-rose-400 bg-rose-500/10 border border-rose-500/20 shadow" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <span className="text-lg">{item.icon}</span>
              <span className="text-[10px] font-bold uppercase tracking-wider mt-0.5">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
