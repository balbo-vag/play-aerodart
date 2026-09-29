"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase";

// 🎯 Hier hinterlegst du die UIDs der berechtigten User:
const MANAGER_UIDS = [
  "DEINE-MANAGER-SUPER-USER-UID-1",
  "DEINE-MANAGER-SUPER-USER-UID-2",
];

const INFLUENCER_UIDS = [
  "DEINE-INFLUENCER-USER-UID-1",
  "DEINE-INFLUENCER-USER-UID-2",
];

interface SidebarProps {
  onOpenProfile?: () => void;
}

export default function Sidebar({ onOpenProfile }: SidebarProps) {
  const pathname = usePathname();
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // Beim Laden die aktuelle Supabase-User-ID abfragen
  useEffect(() => {
    async function checkUserRole() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session?.user) {
        setCurrentUserId(session.user.id);
      }
    }
    checkUserRole();
  }, []);

  // Prüfen, welche Rolle zutrifft
  const isManager = currentUserId ? MANAGER_UIDS.includes(currentUserId) : false;
  const isInfluencer = currentUserId ? INFLUENCER_UIDS.includes(currentUserId) : false;

  const navItems = [
    { name: "Dashboard", path: "/dashboard", icon: "🏠" },
    { name: "Neues Spiel", path: "/dashboard/new-game", icon: "🎯" },
    { name: "Turniere", path: "/dashboard/tournaments", icon: "🏆" },
    { name: "Statistiken", path: "/dashboard/stats", icon: "📊" },
    { name: "Einstellungen", path: "/dashboard/settings", icon: "⚙️" },
  ];

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 bg-[#030408] border-r border-white/[0.08] flex flex-col justify-between p-6 z-30 font-sans hidden lg:flex">
      <div className="space-y-8">
        {/* Logo Header */}
        <div className="flex items-center gap-2">
          <Link href="/dashboard" className="text-xl font-black tracking-wider text-cyan-400 font-mono flex items-center gap-1">
            AERO<span className="text-white">DART</span>
          </Link>
        </div>

        {/* Navigations-Links */}
        <nav className="space-y-2">
          {navItems.map((item) => {
            const isActive = pathname === item.path;
            return (
              <Link
                key={item.path}
                href={item.path}
                className={`flex items-center gap-3.5 px-4 py-3 rounded-2xl font-medium text-sm transition-all duration-300 ${
                  isActive
                    ? "bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.15)]"
                    : "text-slate-400 hover:text-white hover:bg-white/[0.03]"
                }`}
              >
                <span className="text-base">{item.icon}</span>
                <span>{item.name}</span>
              </Link>
            );
          })}

          {/* 🌟 DYNAMISCHER ROLE BUTTON BEREICH (Eingezeichneter Bereich) */}
          
          {/* 👑 MANAGER BUTTON (Gold glänzend) */}
          {isManager && (
            <div className="pt-4">
              <Link
                href="/dashboard/manager"
                className="group relative w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-500/20 via-yellow-400/20 to-amber-600/20 border border-amber-400/40 text-amber-300 font-bold text-xs tracking-wider uppercase shadow-[0_0_25px_rgba(251,191,36,0.25)] hover:shadow-[0_0_35px_rgba(251,191,36,0.4)] transition-all duration-500 backdrop-blur-xl overflow-hidden"
              >
                {/* Glanz-Animation Effekt */}
                <span className="absolute inset-0 bg-gradient-to-r from-transparent via-amber-200/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                
                <span className="relative z-10 flex items-center gap-2.5">
                  <span className="text-base">👑</span>
                  <span>MANAGER</span>
                </span>
                <span className="relative z-10 w-2 h-2 rounded-full bg-amber-400 animate-ping" />
              </Link>
            </div>
          )}

          {/* 💎 INFLUENCER BUTTON (Silber glänzend) */}
          {isInfluencer && !isManager && (
            <div className="pt-4">
              <Link
                href="/dashboard/influencer"
                className="group relative w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-gradient-to-r from-slate-300/20 via-slate-100/20 to-slate-400/20 border border-slate-300/40 text-slate-200 font-bold text-xs tracking-wider uppercase shadow-[0_0_25px_rgba(226,232,240,0.2)] hover:shadow-[0_0_35px_rgba(226,232,240,0.35)] transition-all duration-500 backdrop-blur-xl overflow-hidden"
              >
                {/* Glanz-Animation Effekt */}
                <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
                
                <span className="relative z-10 flex items-center gap-2.5">
                  <span className="text-base">💎</span>
                  <span>INFLUENCER</span>
                </span>
                <span className="relative z-10 w-2 h-2 rounded-full bg-slate-200 animate-pulse" />
              </Link>
            </div>
          )}
        </nav>
      </div>

      {/* Footer Bereich */}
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
  );
}