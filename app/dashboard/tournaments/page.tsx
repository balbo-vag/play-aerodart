"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import { supabase } from "@/lib/supabase";

export default function TournamentsOverviewPage() {
  const router = useRouter();
  const [userElo, setUserElo] = useState<number>(0);
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || !session.user) {
        router.push("/login");
        return;
      }

      const userId = session.user.id;

      // 1. Echte Elo aus der Supabase-Tabelle laden (z.B. aus 'profiles' oder 'users')
      const { data: profileData } = await supabase
        .from("profiles")
        .select("elo")
        .eq("id", userId)
        .maybeSingle();

      if (profileData && profileData.elo !== undefined) {
        setUserElo(profileData.elo);
      } else {
        // Fallback, falls die Elo in einer anderen Tabelle liegt
        const { data: userData } = await supabase
          .from("users")
          .select("elo")
          .eq("id", userId)
          .maybeSingle();
        
        if (userData && userData.elo !== undefined) {
          setUserElo(userData.elo);
        }
      }

      // 2. Alle Turniere aus der Datenbank laden
      const { data: tournData } = await supabase
        .from("tournaments")
        .select("*")
        .order("created_at", { ascending: false });

      if (tournData) {
        setTournaments(tournData);
      }

      setLoading(false);
    }

    loadData();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#070913] text-white flex items-center justify-center font-mono">
        Lade Turniere...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070913] text-slate-100 font-sans pb-32 relative overflow-hidden">
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-purple-600/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute top-1/3 right-1/4 w-[500px] h-[500px] bg-cyan-600/15 rounded-full blur-[140px] pointer-events-none" />

      <Sidebar />

      {/* Header mit echter Elo oben rechts */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-[#070913]/80 sticky top-0 z-30 backdrop-blur-2xl">
        <button onClick={() => router.push("/dashboard")} className="text-xs font-mono text-cyan-400 hover:underline">
          ← Zurück zum Dashboard
        </button>

        <div className="flex items-center gap-2 bg-slate-900/80 border border-cyan-500/30 px-3 py-1.5 rounded-full shadow-[0_0_15px_rgba(34,211,238,0.2)]">
          <span className="text-[10px] font-mono text-slate-400 uppercase">ELO:</span>
          <span className="text-sm font-black font-mono text-cyan-300">{userElo}</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6 relative z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">Aktive Turniere</h1>
            <p className="text-xs sm:text-sm text-slate-400 mt-1">Wähle ein Turnier aus oder trete einem bestehenden Raum bei.</p>
          </div>
        </div>

        {tournaments.length === 0 ? (
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm text-slate-400">Aktuell sind keine Turniere im System registriert.</p>
            <button 
              onClick={() => router.push("/dashboard")}
              className="px-4 py-2 bg-cyan-500 text-black font-bold text-xs rounded-xl"
            >
              Zum Dashboard & Turniere generieren
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tournaments.map((t) => (
              <div key={t.id} className="bg-slate-950/60 border border-white/10 rounded-2xl p-5 space-y-4 flex flex-col justify-between hover:border-cyan-400/40 transition-all group">
                <div className="flex items-center justify-between text-xs">
                  <span className="bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 px-2.5 py-1 rounded-full font-mono text-[10px]">
                    {t.tag || "Turnier"}
                  </span>
                  <span className="text-emerald-400 font-mono text-[10px] bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                    Status: {t.status || "Offen"}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors">{t.title}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{t.format || "501 • KO-System"}</p>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-white/5 font-mono">
                  <span>Angemeldete Spieler:</span>
                  <strong className="text-cyan-300">{t.participants?.length || 0}</strong>
                </div>

                <button 
                  onClick={() => router.push(`/dashboard/tournaments/${t.id}`)}
                  className="w-full py-2.5 bg-gradient-to-r from-cyan-500/20 to-blue-500/20 hover:from-cyan-500/30 hover:to-blue-500/30 border border-cyan-400/40 text-cyan-200 font-bold text-xs rounded-xl transition-all shadow-[0_0_15px_rgba(34,211,238,0.1)]"
                >
                  Zur Turnier-Lobby 🚀
                </button>
              </div>
            ))}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}