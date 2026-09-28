"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import { supabase } from "@/lib/supabase";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [userElo, setUserElo] = useState<number>(0);
  const [userStats, setUserStats] = useState({
    average: "47.6",
    checkoutRate: "16.8%",
    totalMatches: 1445
  });
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [friends, setFriends] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboardData() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || !session.user) {
        router.push("/login");
        return;
      }
      setUser(session.user);
      const userId = session.user.id;

      // 1. Elo und Statistiken aus Supabase laden
      const { data: profileData } = await supabase
        .from("profiles")
        .select("elo, average, checkout_rate, total_matches, username")
        .eq("id", userId)
        .maybeSingle();

      if (profileData) {
        if (profileData.elo !== undefined && profileData.elo !== null) {
          setUserElo(profileData.elo);
        }
        setUserStats({
          average: profileData.average || "47.6",
          checkoutRate: profileData.checkout_rate || "16.8%",
          totalMatches: profileData.total_matches || 1445
        });
      }

      // 2. Turniere laden
      const { data: tournData } = await supabase
        .from("tournaments")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(4);

      if (tournData) {
        setTournaments(tournData);
      }

      // 3. Freunde laden
      const { data: friendsData } = await supabase
        .from("friends")
        .select("*")
        .eq("user_id", userId);

      if (friendsData && friendsData.length > 0) {
        setFriends(friendsData);
      } else {
        setFriends([
          { id: 1, name: "Paul M.", status: "online", elo: 1650 },
          { id: 2, name: "Stein180", status: "online", elo: 1820 },
          { id: 3, name: "TrefEtrine", status: "offline", elo: 1410 }
        ]);
      }

      setLoading(false);
    }

    loadDashboardData();
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#030408] text-white flex items-center justify-center font-sans tracking-wide">
        <div className="flex items-center gap-3">
          <div className="w-4 h-4 rounded-full bg-cyan-400 animate-ping" />
          <span className="text-sm font-light text-slate-300">Initialisiere AeroDart Quantum...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#030408] text-slate-100 font-sans pb-36 relative overflow-hidden selection:bg-cyan-500 selection:text-black">
      
      {/* 🌊 Fließende Liquid Glass Ambient Background Blobs */}
      <div className="absolute -top-32 left-1/4 w-[700px] h-[700px] bg-cyan-600/10 rounded-full blur-[180px] pointer-events-none animate-pulse duration-1000" />
      <div className="absolute top-1/4 right-[-10%] w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[180px] pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-[500px] h-[500px] bg-blue-700/10 rounded-full blur-[160px] pointer-events-none" />

      <Sidebar />

      {/* 🌟 Liquid Glass Header */}
      <header className="px-8 py-5 flex items-center justify-between border-b border-white/[0.08] bg-[#030408]/60 sticky top-0 z-40 backdrop-blur-3xl shadow-[0_4px_30px_rgba(0,0,0,0.3)]">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-indigo-600 flex items-center justify-center font-black text-white text-base shadow-[0_0_25px_rgba(34,211,238,0.3)] border border-white/20">
              {user?.email?.[0]?.toUpperCase() || "A"}
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white tracking-tight">{user?.email?.split('@')[0] || "Spieler"}</h2>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]"></span>
                <span className="text-[11px] font-medium text-slate-400">Verbunden</span>
              </div>
            </div>
          </div>

          {/* Gläserne Quick-Stats Bar */}
          <div className="hidden md:flex items-center gap-1 bg-white/[0.03] border border-white/[0.08] px-5 py-2 rounded-2xl backdrop-blur-2xl shadow-inner">
            <div className="px-4 border-r border-white/10">
              <div className="text-[10px] font-medium text-slate-400 tracking-wider">ELO-RATING</div>
              <div className="text-sm font-bold text-cyan-300">{userElo}</div>
            </div>
            <div className="px-4 border-r border-white/10">
              <div className="text-[10px] font-medium text-slate-400 tracking-wider">3-DART-Ø</div>
              <div className="text-sm font-bold text-white">{userStats.average}</div>
            </div>
            <div className="px-4">
              <div className="text-[10px] font-medium text-slate-400 tracking-wider">CHECKOUT</div>
              <div className="text-sm font-bold text-emerald-400">{userStats.checkoutRate}</div>
            </div>
          </div>
        </div>

        {/* Plus Upgrade Button */}
        <button 
          onClick={() => router.push("/dashboard/plus")} 
          className="group relative overflow-hidden bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/20 hover:from-amber-500/30 hover:to-orange-500/30 border border-amber-500/40 text-amber-300 font-bold text-xs px-5 py-2.5 rounded-2xl shadow-[0_0_20px_rgba(245,158,11,0.15)] transition-all backdrop-blur-xl"
        >
          <span className="relative z-10 flex items-center gap-1.5">
            AERODARTS <span className="text-white font-black">PLUS</span> ✨
          </span>
        </button>
      </header>

      {/* 🚀 Main Grid Content */}
      <main className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-4 gap-8 relative z-10">
        
        {/* Linke & Mittlere Spalte */}
        <div className="lg:col-span-3 space-y-8">
          
          {/* Action Hero Cards (Jetzt Spielen & Gegner Finden mit korrekten Routen) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Jetzt Spielen -> Führt zu /dashboard/play */}
            <div 
              onClick={() => router.push("/dashboard/play")}
              className="group relative bg-gradient-to-br from-white/[0.07] via-white/[0.02] to-cyan-500/[0.05] border border-white/[0.12] rounded-3xl p-8 overflow-hidden shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] backdrop-blur-2xl cursor-pointer hover:border-cyan-400/40 hover:shadow-[0_8px_32px_0_rgba(34,211,238,0.15)] transition-all duration-500"
            >
              <div className="absolute -right-10 -bottom-10 w-44 h-44 bg-cyan-500/10 rounded-full blur-3xl group-hover:bg-cyan-500/20 transition-all duration-500" />
              
              <div className="relative z-10 space-y-5">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 font-medium text-xs tracking-wide">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                  Training & Lokaler Modus
                </span>
                
                <div>
                  <h3 className="text-2xl font-black text-white group-hover:text-cyan-300 transition-colors tracking-tight">JETZT SPIELEN</h3>
                  <p className="text-xs text-slate-300/80 mt-1.5 leading-relaxed">Starte ein Einzelspiel, trainiere gegen intelligente Bots oder spiele lokal mit Freunden.</p>
                </div>

                <div className="pt-2 flex items-center text-xs font-semibold text-cyan-400 gap-2">
                  <span>Match konfigurieren</span>
                  <span className="transform group-hover:translate-x-1.5 transition-transform duration-300">→</span>
                </div>
              </div>
            </div>

            {/* Gegner Finden -> Führt zu /dashboard/matchmaking */}
            <div 
              onClick={() => router.push("/dashboard/matchmaking")}
              className="group relative bg-gradient-to-br from-white/[0.07] via-white/[0.02] to-indigo-500/[0.05] border border-white/[0.12] rounded-3xl p-8 overflow-hidden shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] backdrop-blur-2xl cursor-pointer hover:border-indigo-400/40 hover:shadow-[0_8px_32px_0_rgba(129,140,248,0.15)] transition-all duration-500"
            >
              <div className="absolute -right-10 -bottom-10 w-44 h-44 bg-indigo-500/10 rounded-full blur-3xl group-hover:bg-indigo-500/20 transition-all duration-500" />
              
              <div className="relative z-10 space-y-5">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 font-medium text-xs tracking-wide">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
                  Online Rangliste
                </span>
                
                <div>
                  <h3 className="text-2xl font-black text-white group-hover:text-indigo-300 transition-colors tracking-tight">GEGNER FINDEN</h3>
                  <p className="text-xs text-slate-300/80 mt-1.5 leading-relaxed">Finde weltweite Online-Gegner, die perfekt zu deinem aktuellen Elo-Niveau passen.</p>
                </div>

                <div className="pt-2 flex items-center text-xs font-semibold text-indigo-400 gap-2">
                  <span>In Queue einreihen</span>
                  <span className="transform group-hover:translate-x-1.5 transition-transform duration-300">→</span>
                </div>
              </div>
            </div>

          </div>

          {/* Turniere Sektion */}
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-white tracking-tight">Aktive Turniere</h2>
                <p className="text-xs text-slate-400 mt-0.5">Tritt Turnieren bei und spiele im KO-System um die Spitze.</p>
              </div>
              <button 
                onClick={() => router.push("/dashboard/tournaments")}
                className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                Alle anzeigen →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tournaments.length === 0 ? (
                <div className="col-span-2 bg-white/[0.02] border border-white/[0.08] rounded-3xl p-8 text-center backdrop-blur-xl">
                  <p className="text-xs text-slate-400">Aktuell sind keine Turniere im System registriert.</p>
                </div>
              ) : (
                tournaments.map((t) => (
                  <div 
                    key={t.id} 
                    onClick={() => router.push(`/dashboard/tournaments/${t.id}`)}
                    className="bg-white/[0.04] border border-white/[0.08] hover:border-cyan-400/40 rounded-3xl p-6 space-y-4 cursor-pointer transition-all duration-300 group backdrop-blur-2xl shadow-xl"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 px-3 py-1 rounded-xl font-medium text-[11px]">
                        {t.tag || "Turnier"}
                      </span>
                      <span className="text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-xl border border-emerald-500/20 font-medium text-[11px]">
                        {t.status || "Offen"}
                      </span>
                    </div>
                    <h4 className="font-bold text-white text-base group-hover:text-cyan-300 transition-colors">{t.title}</h4>
                    <div className="flex justify-between items-center text-xs text-slate-400 pt-3 border-t border-white/[0.06]">
                      <span>{t.format || "501 • KO-System"}</span>
                      <span className="text-cyan-300 font-semibold">{t.participants?.length || 0} Spieler</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* Rechte Spalte: Freunde / Online-Leiste im Liquid Glass Look */}
        <div className="space-y-6">
          <div className="bg-white/[0.03] border border-white/[0.08] rounded-3xl p-6 space-y-5 shadow-2xl backdrop-blur-3xl">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <h3 className="font-bold text-white text-xs tracking-wider uppercase">Freunde</h3>
              <span className="text-[11px] font-medium text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-xl border border-cyan-500/20">
                {friends.filter(f => f.status === 'online').length} Online
              </span>
            </div>

            <div className="space-y-3">
              {friends.map((friend) => (
                <div key={friend.id} className="flex items-center justify-between p-3 rounded-2xl bg-white/[0.02] hover:bg-white/[0.06] border border-transparent hover:border-white/10 transition-all">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-9 h-9 rounded-2xl bg-white/[0.05] border border-white/10 flex items-center justify-center font-bold text-xs text-cyan-300">
                        {friend.name[0]}
                      </div>
                      <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#030408] ${friend.status === 'online' ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]' : 'bg-slate-500'}`} />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-white">{friend.name}</div>
                      <div className="text-[10px] text-slate-400">ELO: {friend.elo}</div>
                    </div>
                  </div>
                  <button 
                    onClick={() => router.push("/dashboard/play")}
                    className="text-[11px] font-medium bg-cyan-500/15 text-cyan-300 px-3 py-1.5 rounded-xl border border-cyan-500/30 hover:bg-cyan-500/25 transition-all"
                  >
                    Duell
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

      </main>

      <BottomNav />
    </div>
  );
}