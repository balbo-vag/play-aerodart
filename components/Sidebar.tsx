"use client";

import React from "react";
import { useRouter, usePathname } from "next/navigation";

interface SidebarProps {
  onOpenProfile?: () => void;
}

export default function Sidebar({ onOpenProfile }: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const menuItems = [
    { label: "Dashboard", path: "/dashboard", icon: "🏠" },
    { label: "Neues Spiel", path: "/dashboard/new-game", icon: "🎯" },
    { label: "Turniere", path: "/dashboard/tournaments", icon: "🏆" },
    { label: "Statistiken", path: "/dashboard/stats", icon: "📊" },
    { label: "AeroDart FLY", path: "/dashboard/fly", icon: "✈️" },
  ];

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-[#030408]/80 border-r border-white/[0.08] backdrop-blur-3xl z-50 hidden lg:flex flex-col justify-between p-6 shadow-2xl">
      <div className="space-y-8">
        {/* Logo / Brand */}
        <div className="flex items-center gap-3 px-2">
          <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-cyan-500 to-indigo-600 flex items-center justify-center font-black text-white shadow-[0_0_20px_rgba(34,211,238,0.4)]">
            A
          </div>
          <span className="font-black text-lg tracking-wider bg-gradient-to-r from-white via-slate-200 to-cyan-400 bg-clip-text text-transparent">
            AERODART
          </span>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-2">
          {menuItems.map((item) => {
            const isActive = pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => router.push(item.path)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-medium text-xs transition-all duration-300 ${
                  isActive
                    ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shadow-[0_0_20px_rgba(34,211,238,0.15)]"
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

      {/* Profil Button unten in der Sidebar */}
      <div className="pt-4 border-t border-white/[0.08]">
        <button
          onClick={onOpenProfile}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] transition-all text-left group"
        >
          <div className="w-8 h-8 rounded-xl bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-300 font-bold text-xs">
            👤
          </div>
          <div className="overflow-hidden">
            <div className="text-xs font-semibold text-white group-hover:text-cyan-300 transition-colors">Profil & Einstellungen</div>
            <div className="text-[10px] text-slate-400 truncate">Account verwalten</div>
          </div>
        </button>
      </div>
    </aside>
  );
}