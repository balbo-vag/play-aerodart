"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Image from "next/image";
import UserProfileModal from "./UserProfileModal";

interface SidebarProps {
  onOpenProfile?: () => void;
}

export default function Sidebar({ onOpenProfile }: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [userData, setUserData] = useState<any>({
    username: "tim",
    elo: 180000,
    avg: 0,
    checkout: "0%",
  });

  useEffect(() => {
    const savedUser = localStorage.getItem("aerodart_user_profile");
    if (savedUser) {
      try {
        setUserData(JSON.parse(savedUser));
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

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

          {/* Profil-Card oben in der Sidebar */}
          <div
            onClick={handleProfileClick}
            className="p-3 bg-white/[0.03] hover:bg-cyan-500/10 border border-white/[0.08] hover:border-cyan-500/40 rounded-2xl transition-all cursor-pointer group shadow-lg"
          >
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-500 flex items-center justify-center text-white font-extrabold text-sm uppercase shadow-md">
                  {userData.username?.[0] || "T"}
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 border-2 border-[#030408] rounded-full" />
              </div>
              <div className="overflow-hidden flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white group-hover:text-cyan-300 transition-colors truncate">
                    {userData.username}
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
                <span className="text-[10px] font-bold text-cyan-300">{userData.elo || 1800}</span>
              </div>
              <div className="bg-black/30 p-1 rounded-lg">
                <span className="text-[8px] text-slate-500 uppercase block">3-Dart</span>
                <span className="text-[10px] font-bold text-white">{userData.avg || "-"}</span>
              </div>
              <div className="bg-black/30 p-1 rounded-lg">
                <span className="text-[8px] text-slate-500 uppercase block">Checkout</span>
                <span className="text-[10px] font-bold text-emerald-400">{userData.checkout || "-"}</span>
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