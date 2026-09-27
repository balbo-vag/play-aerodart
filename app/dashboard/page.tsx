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

      await generateAndSyncTournaments();
    }

    loadData();
  }, [router]);

  // Generiert feste Turniere mit EINZIGARTIGEN, zufälligen URLs pro Event-Slot
  const generateAndSyncTournaments = async () => {
    const now = new Date();
    const currentHour = now.getHours();
    const todayStr = now.toISOString().split("T")[0]; // YYYY-MM-DD zur Unterscheidung nach Tagen

    // 1. FlyHigh Sprint (Jede gerade volle Stunde)
    let nextFlyHighHour = currentHour % 2 === 0 ? currentHour + 2 : currentHour + 1;
    if (nextFlyHighHour > 23) nextFlyHighHour = 0;
    const flyHighTime = new Date(now);
    flyHighTime.setHours(nextFlyHighHour, 0, 0, 0);

    // 2. AeroMasters Cup (Alle 2 Stunden)
    let nextAeroHour = Math.ceil(currentHour / 2) * 2;
    if (nextAeroHour <= currentHour) nextAeroHour += 2;
    if (nextAeroHour > 23) nextAeroHour = 2;
    const aeroTime = new Date(now);
    aeroTime.setHours(nextAeroHour, 0, 0, 0);

    // 3. Nightflight Open (Abends stündlich von 19 bis 23 Uhr)
    let nextNightHour = currentHour < 19 ? 19 : currentHour + 1;
    if (nextNightHour > 23) nextNightHour = 19;
    const nightTime = new Date(now);
    nightTime.setHours(nextNightHour, 0, 0, 0);

    const baseSlots = [
      {
        slotKey: `flyhigh-${todayStr}-${nextFlyHighHour}h`,
        title: "FlyHigh Sprint",
        tag: "All Averages",
        format: "501 • First to 3 Legs",
        startTime: flyHighTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modes: ["Single In", "Double Out", "Bull Off"],
      },
      {
        slotKey: `aeromasters-${todayStr}-${nextAeroHour}h`,
        title: "AeroMasters Cup",
        tag: "Avg 40+",
        format: "501 • Best of 5 Legs",
        startTime: aeroTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modes: ["Single In", "Double Out", "Bull Off"],
      },
      {
        slotKey: `nightflight-${todayStr}-${nextNightHour}h`,
        title: "Nightflight Open",
        tag: "Avg 50+",
        format: "701 • First to 2 Legs",
        startTime: nightTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        modes: ["Single In", "Double Out", "Bull Off"],
      }
    ];

    const finalizedList = [];

    for (const slot of baseSlots) {
      // Prüfen, ob für diesen Zeitslot bereits ein Turnier in der DB existiert
      let { data: existingList } = await supabase
        .from("tournaments")
        .select("*")
        .eq("slot_key", slot.slotKey);

      let targetTournament;

      if (existingList && existingList.length > 0) {
        targetTournament = existingList[0];
      } else {
        // Erzeuge eine einzigartige, zufällige URL-ID (z.B. "vmsik5i1-cke91jv-rj4k1n4")
        const randomId = Math.random().toString(36).substring(2, 10) + "-" + 
                         Math.random().toString(36).substring(2, 9) + "-" + 
                         Math.random().toString(36).substring(2, 10);

        const newEntry = {
          id: randomId,
          slot_key: slot.slotKey,
          title: slot.title,
          tag: slot.tag,
          format: slot.format,
          status: "open",
          participants: [],
          winner_id: null,
        };

        const { data: inserted } = await supabase.from("tournaments").insert([newEntry]).select().single();
        targetTournament = inserted || newEntry;
      }

      finalizedList.push({
        id: targetTournament.id,
        title: slot.title,
        tag: slot.tag,
        format: slot.format,
        startTime: slot.startTime,
        modes: slot.modes,
      });
    }

    setDynamicTournaments(finalizedList);
  };

  return (
    <div className="min-h-screen bg-[#070913] text-slate-100 font-sans pb-32 relative overflow-hidden">
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-purple-600/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 w-[500px] h-[500px] bg-cyan-600/15 rounded-full blur-[140px] pointer-events-none" />

      <Sidebar />

      <header className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-[#070913]/80 sticky top-0 z-30 backdrop-blur-2xl">
        <div className="flex items-center cursor-pointer pl-10">
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 w-auto object-contain drop-shadow-[0_0_15px_rgba(168,85,247,0.6)]" />
        </div>
        <div className="flex items-center gap-3">
          <span className="flex h-2.5 w-2.5 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          <span className="text-xs font-mono text-emerald-400 font-semibold tracking-wide">Server Online</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-8 relative z-10">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-mono mb-2">
            <span>⚡ READY TO THROW</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            Willkommen zurück, <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-indigo-300 drop-shadow-[0_0_20px_rgba(34,211,238,0.4)]">{userName}</span>! 👋
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">Dein Cockpit für Präzision, Turniere und Highscores.</p>
        </div>

        {/* User Profil Stats Card */}
        <div className="bg-gradient-to-r from-slate-900/90 via-slate-900/60 to-indigo-950/80 backdrop-blur-2xl border border-white/15 rounded-3xl p-6 sm:p-8 shadow-[0_0_40px_rgba(0,0,0,0.5)] flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4 w-full md:w-auto z-10">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500 via-indigo-600 to-purple-600 flex items-center justify-center text-2xl font-black text-white shadow-[0_0_20px_rgba(34,211,238,0.4)] uppercase border border-white/20">
              {userName.substring(0, 2)}
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">{userName}</h2>
              <span className={`text-[10px] font-mono px-3 py-1 rounded-full uppercase border inline-block mt-1.5 font-bold tracking-wider ${
                userRole === "Manager" 
                  ? "text-amber-300 bg-amber-500/15 border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.3)]" 
                  : "text-cyan-300 bg-cyan-500/15 border-cyan-500/40 shadow-[0_0_15px_rgba(34,211,238,0.3)]"
              }`}>
                {userRole}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 w-full md:w-auto text-center z-10">
            <div className="bg-black/40 border border-white/10 px-4 py-3 rounded-2xl">
              <span className="text-[10px] font-mono text-slate-400 block">X501 AVG</span>
              <strong className="text-lg font-mono font-black text-white">{userStats.avg}</strong>
            </div>
            <div className="bg-black/40 border border-white/10 px-4 py-3 rounded-2xl">
              <span className="text-[10px] font-mono text-slate-400 block">Matches</span>
              <strong className="text-lg font-mono font-black text-white">{userStats.matches}</strong>
            </div>
            <div className="bg-black/40 border border-white/10 px-4 py-3 rounded-2xl">
              <span className="text-[10px] font-mono text-slate-400 block">180er</span>
              <strong className="text-lg font-mono font-black text-cyan-300">{userStats.s180}</strong>
            </div>
          </div>
        </div>

        {/* Buttons */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div onClick={() => router.push("/dashboard/new-game")} className="cursor-pointer group flex justify-center w-full">
            <img src="/Button_Spiel_Starten.jpg" alt="Spiel starten" className="w-full h-[88px] object-contain rounded-2xl transition-all duration-300 group-hover:scale-[1.03] group-hover:drop-shadow-[0_0_30px_rgba(168,85,247,0.9)] drop-shadow-[0_0_15px_rgba(168,85,247,0.4)]" />
          </div>
          <div onClick={() => router.push("/dashboard/support")} className="cursor-pointer group flex justify-center w-full">
            <img src="/Support.jpg" alt="Support" className="w-full h-[88px] object-contain rounded-2xl transition-all duration-300 group-hover:scale-[1.03] group-hover:drop-shadow-[0_0_30px_rgba(168,85,247,0.9)] drop-shadow-[0_0_15px_rgba(168,85,247,0.4)]" />
          </div>
        </div>

        {/* LIVE TOURNAMENTS SEKTION */}
        <div className="bg-gradient-to-b from-slate-900/90 to-[#0c0f1d] border border-white/10 rounded-3xl p-6 shadow-xl space-y-4 relative">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <h3 className="text-sm font-black text-white tracking-widest uppercase flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
              Live Tournaments
            </h3>
            <button onClick={() => router.push("/dashboard/tournaments")} className="text-xs font-mono text-cyan-400 hover:text-cyan-300 transition-colors font-bold">
              Alle anzeigen →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {dynamicTournaments.map((t) => (
              <div key={t.id} className="bg-slate-950/60 border border-white/10 rounded-2xl p-4 space-y-4 flex flex-col justify-between hover:border-cyan-400/40 transition-all group">
                <div className="flex items-center justify-between text-xs">
                  <span className="bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 px-2.5 py-1 rounded-full font-mono text-[10px]">
                    {t.tag}
                  </span>
                  <span className="text-emerald-400 font-mono text-[10px] bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                    Start: {t.startTime} Uhr
                  </span>
                </div>

                <div>
                  <h4 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">{t.title}</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">{t.format}</p>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/5">
                  {t.modes.map((m: string, idx: number) => (
                    <span key={idx} className="text-[10px] font-mono bg-black/50 text-slate-300 border border-white/5 px-2 py-0.5 rounded-lg">
                      {m}
                    </span>
                  ))}
                </div>

                {/* Einzigartige, zufällige Turnier-URL */}
                <button 
                  onClick={() => router.push(`/dashboard/tournaments/${t.id}`)}
                  className="w-full py-2.5 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 hover:from-cyan-500/30 hover:to-blue-500/30 border border-cyan-400/40 text-cyan-200 font-bold text-xs rounded-xl transition-all shadow-[0_0_15px_rgba(34,211,238,0.1)]"
                >
                  Details & Anmeldung
                </button>
              </div>
            ))}
          </div>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}