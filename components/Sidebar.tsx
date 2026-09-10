"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const [userName, setUserName] = useState<string>("Tim");
  const [userRole, setUserRole] = useState<string>("Darter");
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
          setUserRole("Manager"); // Direkt erzwingen für deinen Account!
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
      {/* Burger Button für Mobile/iPad */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-50 p-2.5 bg-slate-900/90 border border-white/10 backdrop-blur-md rounded-2xl text-white shadow-xl md:hidden"
      >
        ☰
      </button>

      {/* Backdrop bei offener Sidebar auf Mobile/iPad */}
      {isOpen && (
        <div 
          onClick={() => setIsOpen(false)} 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 md:hidden"
        />
      )}

      {/* Sidebar Container als festes Overlay */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-slate-950/95 backdrop-blur-2xl border-r border-white/10 p-6 flex flex-col justify-between transition-transform duration-300 md:translate-x-0 ${
        isOpen ? "translate-x-0" : "-translate-x-full"
      }`}>
        <div className="space-y-6">
          <div className="flex items-center justify-between pt-2 md:pt-0">
            <img src="/logo.png" alt="AeroDart" className="h-8 w-auto object-contain" />
            <button onClick={() => setIsOpen(false)} className="md:hidden text-slate-400 hover:text-white text-lg">✕</button>
          </div>

          {/* User Info Box in Sidebar */}
          <div className="bg-white/[0.03] border border-white/10 rounded-2xl p-4 flex items-center gap-3 shadow-inner">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center font-black text-white text-sm uppercase">
              {userName.substring(0, 2)}
            </div>
            <div className="overflow-hidden">
              <h4 className="text-xs font-bold text-white truncate">{userName}</h4>
              <span className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded-full inline-block border mt-0.5 ${
                userRole === "Manager" 
                  ? "text-amber-300 bg-amber-500/10 border-amber-500/30 shadow-[0_0_10px_rgba(245,158,11,0.2)]" 
                  : "text-cyan-300 bg-cyan-500/10 border-cyan-500/30"
              }`}>
                {userRole}
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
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
          </nav>
        </div>

        {/* Logout Button */}
        <button
          onClick={async () => {
            await supabase.auth.signOut();
            localStorage.clear();
            router.push("/login");
          }}
          className="w-full py-3 px-4 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-bold rounded-2xl transition-all flex items-center justify-center gap-2"
        >
          <span>🚪</span> Abmelden
        </button>
      </aside>
    </>
  );
}
