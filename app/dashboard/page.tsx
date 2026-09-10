"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
// Passe den Pfad zu deinem Supabase-Client an, falls er bei dir anders liegt (z.B. "@/lib/supabase")
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs"; 

export default function DashboardPage() {
  const router = useRouter();
  const supabase = createClientComponentClient();

  const [userName, setUserName] = useState<string>("Darter");
  const [userRole, setUserRole] = useState<string>("Darter");
  const [userStats, setUserStats] = useState({ avg: "0.00", matches: 0, s180: 0 });

  // Deine festen Manager-UIDs aus Supabase
  const MANAGER_UIDS = [
    "8d61f8c0-5a0c-4558-8c49-4ec0af66aecd", // Deine Tim-UID
  ];

  useEffect(() => {
    async function loadUserData() {
      // 1. Hole den aktuell echten, eingeloggten Supabase-User
      const { data: { session } } = await supabase.auth.getSession();

      if (!session || !session.user) {
        // Falls gar nicht eingeloggt, ab zum Login
        router.push("/login");
        return;
      }

      const user = session.user;
      const uid = user.id;
      const email = user.email || "";

      // 2. Name aus den Metadaten oder aus der E-Mail ableiten (z.B. "ptim" aus ptim@...)
      const derivedName = user.user_metadata?.full_name || user.user_metadata?.name || email.split("@")[0] || "Darter";
      
      // Ersten Buchstaben groß machen
      const formattedName = derivedName.charAt(0).toUpperCase() + derivedName.slice(1);
      setUserName(formattedName);

      // 3. Prüfen, ob die echte UID in der Manager-Liste steht
      if (MANAGER_UIDS.includes(uid)) {
        setUserRole("Manager");
      } else {
        setUserRole("Darter");
      }
    }

    loadUserData();

    // Match-History auslesen für die Statistiken
    const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    let matchesCount = 0, dSum = 0, pSum = 0, c180 = 0;

    history.forEach((m: any) => {
      if (m.status === "completed" && m.startScore === 501 && m.totalDartsMatch) {
        matchesCount++;
        Object.keys(m.totalDartsMatch).forEach((p) => {
          dSum += m.totalDartsMatch[p] || 0;
          pSum += m.totalPointsMatch[p] || 0;
          if (m.statsHigh && m.statsHigh[p]) c180 += m.statsHigh[p].s180 || 0;
        });
      }
    });

    setUserStats({
      avg: dSum > 0 ? ((pSum / dSum) * 3).toFixed(2) : "0.00",
      matches: matchesCount,
      s180: c180,
    });
  }, [supabase, router]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950/40 to-slate-900 text-slate-100 font-sans pb-32">
      <Sidebar />

      <header className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-slate-950/60 sticky top-0 z-40 backdrop-blur-xl">
        <div className="flex items-center cursor-pointer">
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 w-auto object-contain drop-shadow-[0_0_10px_rgba(168,85,247,0.4)]" />
        </div>
        <button onClick={() => router.push("/dashboard/matches")} className="text-xs font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-3.5 py-2 rounded-2xl hover:bg-cyan-500/20 transition-all shadow-lg">
          📜 Matches
        </button>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-8">
        <div className="space-y-2">
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Willkommen zurück, <span className="text-cyan-400 drop-shadow-[0_0_15px_rgba(34,211,238,0.5)]">{userName}</span>! 👋
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">Bereit für dein nächstes Leg? Hier ist dein persönlicher Überblick.</p>
        </div>

        <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-2xl font-black text-white shadow-lg uppercase">
              {userName.substring(0, 2)}
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">{userName}</h2>
              {/* Dynamischer Titel basierend auf der echten Supabase-UID */}
              <span className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full uppercase border ${
                userRole === "Manager" 
                  ? "text-amber-300 bg-amber-500/10 border-amber-500/30 shadow-[0_0_10px_rgba(245,158,11,0.2)]" 
                  : "text-cyan-300 bg-cyan-500/10 border-cyan-500/30"
              }`}>
                {userRole}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 w-full md:w-auto text-center">
            <div className="bg-black/30 border border-white/5 px-4 py-3 rounded-2xl">
              <span className="text-[10px] font-mono text-slate-400 block">X501 AVG</span>
              <strong className="text-lg font-mono font-black text-white">{userStats.avg}</strong>
            </div>
            <div className="bg-black/30 border border-white/5 px-4 py-3 rounded-2xl">
              <span className="text-[10px] font-mono text-slate-400 block">Matches</span>
              <strong className="text-lg font-mono font-black text-white">{userStats.matches}</strong>
            </div>
            <div className="bg-black/30 border border-white/5 px-4 py-3 rounded-2xl">
              <span className="text-[10px] font-mono text-slate-400 block">180er</span>
              <strong className="text-lg font-mono font-black text-cyan-300">{userStats.s180}</strong>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            onClick={() => router.push("/dashboard/new-game")}
            className="py-5 px-6 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black text-sm uppercase tracking-wider rounded-2xl shadow-xl transition-all flex items-center justify-center gap-3"
          >
            <span className="text-xl">🎯</span>
            Spiel starten
          </button>

          <button
            onClick={() => router.push("/dashboard/support")}
            className="py-5 px-6 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-cyan-400/40 text-slate-200 font-bold text-sm uppercase tracking-wider rounded-2xl shadow-xl transition-all flex items-center justify-center gap-3"
          >
            <span className="text-xl">🛠️</span>
            Support
          </button>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
