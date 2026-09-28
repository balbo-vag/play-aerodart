"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import UserProfileModal from "@/components/UserProfileModal";
import { supabase } from "@/lib/supabase";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [userName, setUserName] = useState<string>("Spieler");
  const [userElo, setUserElo] = useState<number>(1000);
  const [userStats, setUserStats] = useState({
    average: "-",
    checkoutRate: "-",
    totalMatches: 0
  });
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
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

      // 1. Profil aus der Supabase-Datenbank laden (alle relevanten Elo-Spaltenvarianten abfragen)
      let { data: profileData, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();

      // Falls noch kein Profil existiert, legen wir direkt eines an
      if (!profileData && !error) {
        const defaultProfile = {
          id: userId,
          username: session.user.user_metadata?.username || session.user.email?.split("@")[0] || "Spieler",
          elo: 1000,
          average: 0,
          checkout_rate: 0,
          total_matches: 0
        };
        await supabase.from("profiles").upsert([defaultProfile]);
        profileData = defaultProfile;
      }

      // 2. Namen ermitteln
      let resolvedName = "Spieler";
      if (profileData && profileData.username && profileData.username.trim() !== "") {
        resolvedName = profileData.username;
      } else if (session.user.user_metadata?.username) {
        resolvedName = session.user.user_metadata.username;
      } else if (session.user.email) {
        resolvedName = session.user.email.split("@")[0];
      }
      setUserName(resolvedName);

      // 3. ELO-Rating auslesen (unterstützt 'elo', 'elo_rating' oder Metadata)
      if (profileData) {
        const eloVal = profileData.elo ?? profileData.elo_rating ?? session.user.user_metadata?.elo ?? 1000;
        setUserElo(Number(eloVal));

        setUserStats({
          average: profileData.average !== null && profileData.average !== undefined ? String(profileData.average) : "-",
          checkoutRate: profileData.checkout_rate !== null && profileData.checkout_rate !== undefined ? `${profileData.checkout_rate}%` : "-",
          totalMatches: profileData.total_matches || 0
        });
      }

      // Turniere laden
      const { data: tournData } = await supabase
        .from("tournaments")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(4);

      if (tournData) {
        setTournaments(tournData);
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
    <div className="min-h-screen bg-[#030408] text-slate-100 font-sans pb-36 lg:pl-64 relative overflow-hidden selection:bg-cyan-500 selection:text-black">
      
      {/* 🌊 Liquid Glass Ambient Background Blobs */}
      <div className="absolute -top-32 left-1/4 w-[700px] h-[700px] bg-cyan-600/10 rounded-full blur-[180px] pointer-events-none animate-pulse duration-1000" />
      <div className="absolute top-1/4 right-[-10%] w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[180px] pointer-events-none" />

      {/* Seitenleiste */}
      <Sidebar onOpenProfile={() => setIsProfileOpen(true)} />

      {/* 🌟 Liquid Glass Header */}
      <header className="px-8 py-5 flex items-center justify-between border-b border-white/[0.08] bg-[#030408]/60 sticky top-0 z-40 backdrop-blur-3xl shadow-[0_4px_30px_rgba(0,0,0,0.3)]">
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-indigo-600 flex items-center justify-center font-black text-white text-base shadow-[0_0_25px_rgba(34,211,238,0.3)] border border-white/20">
              {userName?.[0]?.toUpperCase() || "A"}
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white tracking-tight">{userName}</h2>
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

        {/* AeroDart FLY Button */}
        <button 
          onClick={() => router.push("/dashboard/fly")} 
          className="group relative overflow-hidden bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/20 hover:from-amber-500/30 hover:to-orange-500/30 border border-amber-500/40 text-amber-300 font-bold text-xs px-5 py-2.5 rounded-2xl shadow-[0_0_20px_rgba(245,158,11,0.15)] transition-all backdrop-blur-xl"
        >
          <span className="relative z-10 flex items-center gap-1.5">
            AERODART <span className="text-white font-black">FLY</span> ✈️
          </span>
        </button>
      </header>

      {/* 🚀 Main Grid Content */}
      <main className="max-w-6xl mx-auto px-6 py-10 space-y-8 relative z-10">
        
        {/* Action Hero Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          <div 
            onClick={() => router.push("/dashboard/new-game")}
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

          <div 
            onClick={() => router.push("/dashboard/new-game/x01")}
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

      </main>

      {/* Profil Modal */}
      <UserProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />

      {/* BottomNav nur auf Mobile anzeigen */}
      <div className="lg:hidden">
        <BottomNav />
      </div>
    </div>
  );
}