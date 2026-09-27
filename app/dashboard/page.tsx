"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import { supabase } from "@/lib/supabase"; 

export default function DashboardPage() {
  const router = useRouter();
  const [userName, setUserName] = useState<string>("Tim");
  const [userRole, setUserRole] = useState<string>("Manager");
  const [userStats, setUserStats] = useState({ avg: "0.00", matches: 0, s180: 0 });
  const [dynamicTournaments, setDynamicTournaments] = useState<any[]>([]);

  useEffect(() => {
    async function loadData() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || !session.user) {
        router.push("/login");
        return;
      }

      const user = session.user;
      const uid = user.id;
      const email = user.email || "";

      if (uid.trim() === "8d61f8c0-5a0c-4558-8c49-4ec0af66aecd" || email.toLowerCase().includes("ptim")) {
        setUserName("Tim");
        setUserRole("Manager");
      } else {
        const derivedName = user.user_metadata?.full_name || email.split("@")[0] || "Darter";
        setUserName(derivedName.charAt(0).toUpperCase() + derivedName.slice(1));
        setUserRole("Darter");
      }

      // Matches laden für Stats
      const { data: matchesFromDb } = await supabase
        .from("matches")
        .select("match_data")
        .eq("user_id", user.id);

      const history = matchesFromDb ? matchesFromDb.map((m: any) => m.match_data) : [];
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

      // Dynamische Turniere im 30-Minuten-Takt generieren
      generateTournaments();
    }

    loadData();
  }, [router]);

  const generateTournaments = () => {
    const now = new Date();
    const tournamentNames = [
      { name: "FlyHigh Sprint", tag: "Avg 0-50", format: "501 • First to 3 Legs" },
      { name: "AeroMasters Cup", tag: "Avg 50+", format: "501 • Best of 5 Legs" },
      { name: "Nightflight Open", tag: "Open Entry", format: "701 • First to 2 Legs" },
      { name: "Bullseye Blitz", tag: "Fast Play", format: "301 • Double Out" },
    ];

    const generated = tournamentNames.map((t, idx) => {
      const tTime = new Date(now.getTime() + (idx + 1) * 25 * 60000);
      const timeString = tTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      return {
        id: `tourn-${idx + 1}`,
        title: t.name,
        tag: t.tag,
        status: `Start: ${timeString} Uhr`,
        players: `${Math.floor(Math.random() * 12) + 4}/32`,
        format: t.format,
        modes: ["Single In", "Double Out", "Bull Off"],
      };
    });

    setDynamicTournaments(generated);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950/40 to-slate-900 text-slate-100 font-sans pb-32">
      <Sidebar />

      <header className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-slate-950/60 sticky top-0 z-30 backdrop-blur-xl">
        <div className="flex items-center cursor-pointer pl-10">
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 w-auto object-contain drop-shadow-[0_0_10px_rgba(168,85,247,0.4)]" />
        </div>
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
              <span className={`text-[10px] font-mono px-2.5 py-0.5 rounded-full uppercase border inline-block mt-1 ${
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

        {/* Spiel starten und Support als Bild-Buttons mit dynamischem Glow */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div 
            onClick={() => router.push("/dashboard/new-game")}
            className="cursor-pointer group flex justify-center w-full"
          >
            <img 
              src="/Button_Spiel_Starten.jpg" 
              alt="Spiel starten" 
              className="w-full h-auto max-h-[88px] object-contain rounded-2xl transition-all duration-300 group-hover:scale-105 group-hover:drop-shadow-[0_0_25px_rgba(168,85,247,0.8)] drop-shadow-[0_0_10px_rgba(168,85,247,0.4)]"
            />
          </div>

          <div 
            onClick={() => router.push("/dashboard/support")}
            className="cursor-pointer group flex justify-center w-full"
          >
            <img 
              src="/Support.jpg" 
              alt="Support" 
              className="w-full h-auto max-h-[88px] object-contain rounded-2xl transition-all duration-300 group-hover:scale-105 group-hover:drop-shadow-[0_0_25px_rgba(168,85,247,0.8)] drop-shadow-[0_0_10px_rgba(168,85,247,0.4)]"
            />
          </div>
        </div>

        {/* TOURNAMENTS SEKTION */}
        <div className="bg-[#12141c] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-black text-white tracking-wide">TOURNAMENTS</h3>
            <button 
              onClick={() => router.push("/dashboard/tournaments")}
              className="text-xs font-mono text-cyan-400 hover:text-cyan-300 transition-colors font-bold"
            >
              Alle anzeigen →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {dynamicTournaments.slice(0, 3).map((t) => (
              <div key={t.id} className="bg-[#1a1d26] border border-white/5 rounded-2xl p-4 space-y-4 flex flex-col justify-between hover:border-cyan-500/30 transition-all">
                <div className="flex items-center justify-between text-xs">
                  <span className="bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 px-2.5 py-1 rounded-full font-mono text-[10px]">
                    {t.tag}
                  </span>
                  <span className="text-emerald-400 font-mono text-[10px] bg-black/30 px-2.5 py-1 rounded-full border border-white/5">
                    {t.status}
                  </span>
                  <span className="text-slate-400 font-mono text-[10px]">👤 {t.players}</span>
                </div>

                <div>
                  <h4 className="text-sm font-bold text-white">{t.title}</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">{t.format}</p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/5">
                  {t.modes.map((m: string, idx: number) => (
                    <span key={idx} className="text-[10px] font-mono bg-black/40 text-slate-300 border border-white/5 px-2 py-0.5 rounded-lg">
                      {m}
                    </span>
                  ))}
                </div>

                <button 
                  onClick={() => router.push("/dashboard/tournaments")}
                  className="w-full py-2.5 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 font-bold text-xs rounded-xl transition-all"
                >
                  Details & Anmeldung
                </button>
              </div>
            ))}
          </div>

          <div className="w-full flex justify-center pt-2">
            <div className="w-20 h-1 bg-white/20 rounded-full"></div>
          </div>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}