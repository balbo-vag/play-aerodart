"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const [userName, setUserName] = useState<string>("Tim");
  const [userRole, setUserRole] = useState<string>("Manager");
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    async function fetchSidebarUser() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session && session.user) {
        const user = session.user;
        const uid = user.id;
        const email = user.email || "";

        if (uid.trim() === "8d61f8c0-5a0c-4558-8c49-4ec0af66aecd" || email.toLowerCase().includes("ptim")) {
          setUserName("Tim");
          setUserRole("Manager");
        } else {
          const name = user.user_metadata?.full_name || email.split("@")[0] || "Darter";
          setUserName(name.charAt(0).toUpperCase() + name.slice(1));
          setUserRole("Darter");
        }
      }
    }
    fetchSidebarUser();
  }, []);

  const navItems = [
    { label: "Dashboard", href: "/dashboard", icon: "🏠" },
    { label: "Spiel starten", href: "/dashboard/new-game", icon: "🎯" },
    { label: "Matches", href: "/dashboard/matches", icon: "📜" },
    { label: "Statistiken", href: "/dashboard/stats", icon: "📊" },
    { label: "Support", href: "/dashboard/support", icon: "🛠️" },
  ];

  return (
    <>
      {/* Burger-Menü-Button */}
      <button
        onClick={() => setIsOpen(true)}
        aria-label="Menü öffnen"
        className="fixed top-3.5 left-3 z-40 p-2 bg-slate-900/80 border border-white/10 backdrop-blur-md rounded-xl text-white shadow-lg hover:bg-slate-800 transition-all flex items-center justify-center"
      >
        <span className="text-base">☰</span>
      </button>

      {/* Backdrop */}
      {isOpen && (
        <div 
          onClick={() => setIsOpen(false)} 
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 transition-opacity"
        />
      )}

      {/* Sidebar Drawer */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 bg-slate-950 border-r border-white/10 flex flex-col shadow-2xl transition-transform duration-300 ease-in-out ${
        isOpen ? "translate-x-0" : "-translate-x-full"
      }`}>
        
        {/* Inhalt & Navigation */}
        <div className="p-6 space-y-6 overflow-y-auto flex-1">
          {/* Header mit Logo und Schließen-Button */}
          <div className="flex items-center justify-between">
            <img src="/logo.png" alt="AeroDart" className="h-7 w-auto object-contain" />
            <button 
              onClick={() => setIsOpen(false)} 
              className="p-2 text-slate-400 hover:text-white bg-white/5 border border-white/10 rounded-xl transition-all"
            >
              ✕
            </button>
          </div>

          {/* User Info Box (Klickbar -> Führt zur Profilseite) */}
          <div 
            onClick={() => {
              router.push("/dashboard/profile");
              setIsOpen(false);
            }}
            className="bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 hover:border-cyan-500/40 rounded-2xl p-4 flex items-center gap-3 shadow-inner cursor-pointer transition-all group"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center font-black text-white text-sm uppercase shadow-md group-hover:scale-105 transition-transform">
              {userName.substring(0, 2)}
            </div>
            <div className="overflow-hidden flex-1">
              <h4 className="text-xs font-bold text-white truncate group-hover:text-cyan-300 transition-colors">{userName}</h4>
              <span className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded-full inline-block border mt-0.5 ${
                userRole === "Manager" 
                  ? "text-amber-300 bg-amber-500/10 border-amber-500/30 shadow-[0_0_10px_rgba(245,158,11,0.2)]" 
                  : "text-cyan-300 bg-cyan-500/10 border-cyan-500/30"
              }`}>
                {userRole}
              </span>
            </div>
            <span className="text-slate-500 group-hover:text-cyan-400 text-xs font-mono transition-colors">→</span>
          </div>

          {/* Navigation Links & Abmelden direkt darunter mit Abstand */}
          <nav className="space-y-1.5 flex flex-col justify-between">
            <div className="space-y-1.5">
              {navItems.map((item) => {
                const active = pathname === item.href;
                return (
                  <button
                    key={item.href}
                    onClick={() => {
                      router.push(item.href);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold transition-all ${
                      active 
                        ? "bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 shadow-[0_0_15px_rgba(34,211,238,0.15)]" 
                        : "text-slate-400 hover:text-white hover:bg-white/5"
                    }`}
                  >
                    <span className="text-base">{item.icon}</span>
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Abmelden-Button direkt unter dem Support-Button mit etwas Abstand */}
            <div className="pt-6 mt-6 border-t border-white/10">
              <button
                onClick={async () => {
                  await supabase.auth.signOut();
                  localStorage.clear();
                  router.push("/login");
                }}
                className="w-full py-3 px-4 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-bold rounded-2xl transition-all flex items-center justify-center gap-2 shadow-lg"
              >
                <span>🚪</span> Abmelden
              </button>
            </div>
          </nav>
        </div>

      </aside>
    </>
  );
}
