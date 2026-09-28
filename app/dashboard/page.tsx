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

      // 1. Echten Elo-Wert und Statistiken aus Supabase laden (z.B. aus 'profiles')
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
      } else {
        // Fallback auf 'users' Tabelle falls profiles nicht existiert
        const { data: userData } = await supabase
          .from("users")
          .select("elo")
          .eq("id", userId)
          .maybeSingle();
        if (userData && userData.elo !== undefined) {
          setUserElo(userData.elo);
        }
      }

      // 2. Aktive Turniere aus Supabase laden
      const { data: tournData } = await supabase
        .from("tournaments")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(4);

      if (tournData) {
        setTournaments(tournData);
      }

      // 3. Freunde-Liste laden (oder Fallback-Daten für den Look)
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
      <div className="min-h-screen bg-[#070913] text-white flex items-center justify-center font-mono">
        Lade AeroDart Dashboard...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#070913] text-slate-100 font-sans pb-32 relative overflow-hidden">
      {/* Hintergrund Glow-Effekte für den Cyberpunk-Look */}
      <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-cyan-500/10 rounded-full blur-[160px] pointer-events-none" />
      <div className="absolute top-1/3 right-10 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[160px] pointer-events-none" />

      <Sidebar />

      {/* Header mit Profil, Live-Elo und Statistiken */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-[#070913]/90 sticky top-0 z-40 backdrop-blur-2xl">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center font-black text-white text-lg shadow-[0_0_15px_rgba(34,211,238,0.4)]">
              {user?.email?.[0]?.toUpperCase() || "A"}
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide">{user?.email?.split('@')[0] || "Player"}</h2>
              <div className="flex items-center gap-2">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-[10px] font-mono text-emerald-400">Online</span>
              </div>
            </div>
          </div>

          {/* Quick-Stats Bar oben */}
          <div className="hidden md:flex items-center gap-2 bg-slate-900/80 border border-white/10 px-4 py-1.5 rounded-2xl shadow-inner">
            <div className="text-center px-3 border-r border-white/10">
              <div className="text-[10px] font-mono text-slate-400 uppercase">ELO</div>
              <div className="text-sm font-black font-mono text-cyan-300">{userElo}</div>
            </div>
            <div className="text-center px-3 border-r border-white/10">
              <div className="text-[10px] font-mono text-slate-400 uppercase">3-Dart-Ø</div>
              <div className="text-sm font-black font-mono text-white">{userStats.average}</div>
            </div>
            <div className="text-center px-3">
              <div className="text-[10px] font-mono text-slate-400 uppercase">Checkout %</div>
              <div className="text-sm font-black font-mono text-emerald-400">{userStats.checkoutRate}</div>
            </div>
          </div>
        </div>

        {/* Action Button oben rechts */}
        <button 
          onClick={() => router.push("/dashboard/plus")} 
          className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-black text-xs px-4 py-2.5 rounded-xl shadow-[0_0_20px_rgba(245,158,11,0.3)] transition-all uppercase tracking-wider"
        >
          Holen Autodarts Plus +
        </button>
      </header>

      {/* Hauptlayout Grid */}
      <div className="max-w-7xl mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-4 gap-8 relative z-10">
        
        {/* Linke & Mittlere Spalte (Inhalt) */}
        <div className="lg:col-span-3 space-y-8">
          
          {/* Hero Action Cards ("Jetzt Spielen" & "Gegner Finden") */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Jetzt Spielen Karte */}
            <div 
              onClick={() => router.push("/dashboard/play")}
              className="group relative bg-gradient-to-br from-slate-900/90 via-slate-950 to-cyan-950/40 border border-white/15 rounded-3xl p-6 sm:p-8 overflow-hidden shadow-2xl cursor-pointer hover:border-cyan-400/50 transition-all"
            >
              <div className="absolute top-0 right-0 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none group-hover:bg-cyan-500/20 transition-all" />
              <div className="relative z-10 space-y-4">
                <span className="bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 px-3 py-1 rounded-full font-mono text-[10px] uppercase tracking-wider">
                  Solo & Custom
                </span>
                <div>
                  <h3 className="text-2xl font-black text-white group-hover:text-cyan-300 transition-colors">JETZT SPIELEN</h3>
                  <p className="text-xs text-slate-400 mt-1">Solo, gegen einen Freund oder gegen einen Bot.</p>
                </div>
                <div className="pt-2 flex items-center text-xs font-mono text-cyan-400 gap-2 font-bold">
                  Match starten <span className="group-hover:translate-x-1 transition-transform">→</span>
                </div>
              </div>
            </div>

            {/* Gegner Finden Karte */}
            <div 
              onClick={() => router.push("/dashboard/matchmaking")}
              className="group relative bg-gradient-to-br from-slate-900/90 via-slate-950 to-indigo-950/40 border border-white/15 rounded-3xl p-6 sm:p-8 overflow-hidden shadow-2xl cursor-pointer hover:border-indigo-400/50 transition-all"
            >
              <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none group-hover:bg-indigo-500/20 transition-all" />
              <div className="relative z-10 space-y-4">
                <span className="bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 px-3 py-1 rounded-full font-mono text-[10px] uppercase tracking-wider">
                  Rangliste
                </span>
                <div>
                  <h3 className="text-2xl font-black text-white group-hover:text-indigo-300 transition-colors">GEGNER FINDEN</h3>
                  <p className="text-xs text-slate-400 mt-1">Passend zu deinem Elo-Level.</p>
                </div>
                <div className="pt-2 flex items-center text-xs font-mono text-indigo-400 gap-2 font-bold">
                  Gegner suchen <span className="group-hover:translate-x-1 transition-transform">→</span>
                </div>
              </div>
            </div>

          </div>

          {/* Turniere Sektion */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-black text-white">Turniere</h2>
                <p className="text-xs text-slate-400">Tritt Turnieren bei und spiele um die Krone.</p>
              </div>
              <button 
                onClick={() => router.push("/dashboard/tournaments")}
                className="text-xs font-mono text-cyan-400 hover:underline"
              >
                Alle anzeigen →
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {tournaments.length === 0 ? (
                <div className="col-span-2 bg-slate-950/60 border border-white/10 rounded-2xl p-6 text-center text-slate-400 text-xs font-mono">
                  Aktuell sind keine Turniere aktiv.
                </div>
              ) : (
                tournaments.map((t) => (
                  <div 
                    key={t.id} 
                    onClick={() => router.push(`/dashboard/tournaments/${t.id}`)}
                    className="bg-slate-950/60 border border-white/10 hover:border-cyan-400/40 rounded-2xl p-5 space-y-3 cursor-pointer transition-all group shadow-lg"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 px-2.5 py-1 rounded-full font-mono text-[10px]">
                        {t.tag || "Turnier"}
                      </span>
                      <span className="text-emerald-400 font-mono text-[10px] bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                        {t.status || "Offen"}
                      </span>
                    </div>
                    <h4 className="font-bold text-white group-hover:text-cyan-300 transition-colors">{t.title}</h4>
                    <div className="flex justify-between items-center text-xs text-slate-400 font-mono pt-2 border-t border-white/5">
                      <span>{t.format || "501 • KO-System"}</span>
                      <span className="text-cyan-300 font-bold">{t.participants?.length || 0} Spieler</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

        </div>

        {/* Rechte Spalte: Freunde / Online-Leiste */}
        <div className="space-y-6">
          <div className="bg-slate-950/80 border border-white/15 rounded-3xl p-5 space-y-4 shadow-xl backdrop-blur-md">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 className="font-black text-white text-sm tracking-wider uppercase">Freunde</h3>
              <span className="text-xs font-mono text-cyan-400 bg-cyan-500/10 px-2.5 py-0.5 rounded-full border border-cyan-500/30">
                {friends.filter(f => f.status === 'online').length} Online
              </span>
            </div>

            <div className="space-y-2.5">
              {friends.map((friend) => (
                <div key={friend.id} className="flex items-center justify-between p-2.5 rounded-2xl bg-white/5 hover:bg-white/10 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-8 h-8 rounded-xl bg-slate-800 flex items-center justify-center font-bold text-xs text-cyan-300 border border-white/10">
                        {friend.name[0]}
                      </div>
                      <div className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-[#070913] ${friend.status === 'online' ? 'bg-emerald-500' : 'bg-slate-500'}`} />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">{friend.name}</div>
                      <div className="text-[10px] font-mono text-slate-400">ELO: {friend.elo}</div>
                    </div>
                  </div>
                  <button className="text-[10px] font-mono bg-cyan-500/20 text-cyan-300 px-2.5 py-1 rounded-lg border border-cyan-500/30 hover:bg-cyan-500/30 transition-all">
                    Duell
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      <BottomNav />
    </div>
  );
}