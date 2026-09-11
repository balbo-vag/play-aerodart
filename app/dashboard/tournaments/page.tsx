"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import { supabase } from "@/lib/supabase";

export default function TournamentsPage() {
  const router = useRouter();
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [selectedTournament, setSelectedTournament] = useState<any>(null);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUserName, setCurrentUserName] = useState<string>("Darter");
  const [userElo, setUserElo] = useState<number>(0);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<"tournaments" | "elo">("tournaments");

  useEffect(() => {
    async function init() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session || !session.user) {
        router.push("/login");
        return;
      }
      setCurrentUserId(session.user.id);
      const name = session.user.user_metadata?.full_name || session.user.email?.split("@")[0] || "Darter";
      setCurrentUserName(name);

      // ELO aus Profilen laden (Standard: 0)
      let { data: profile } = await supabase
        .from("profiles")
        .select("elo_rating")
        .eq("id", session.user.id)
        .single();

      if (!profile) {
        // Falls Profil noch nicht existiert, direkt anlegen mit 0 ELO
        await supabase.from("profiles").insert({ id: session.user.id, user_name: name, elo_rating: 0 });
        setUserElo(0);
      } else {
        setUserElo(profile.elo_rating || 0);
      }

      fetchTournaments();
      fetchLeaderboard();
    }
    init();
  }, [router]);

  const fetchTournaments = async () => {
    let { data, error } = await supabase.from("tournaments").select("*");
    
    // Falls Tabelle leer ist, direkt Standard-Turniere erstellen
    if (!data || data.length === 0) {
      const defaultTournaments = [
        { title: "FlyHigh Sprint", tag: "Avg 0-50", format: "501 • First to 3 Legs", start_time: new Date(Date.now() + 5 * 60000).toISOString(), max_players: 32, status: "registration_open" },
        { title: "AeroMasters Cup", tag: "Avg 50+", format: "501 • Best of 5 Legs", start_time: new Date(Date.now() + 35 * 60000).toISOString(), max_players: 16, status: "upcoming" },
        { title: "Nightflight Open", tag: "Open Entry", format: "701 • First to 2 Legs", start_time: new Date(Date.now() + 75 * 60000).toISOString(), max_players: 32, status: "upcoming" },
        { title: "Bullseye Blitz", tag: "Fast Play", format: "301 • Double Out", start_time: new Date(Date.now() + 120 * 60000).toISOString(), max_players: 8, status: "upcoming" },
      ];
      await supabase.from("tournaments").insert(defaultTournaments);
      const { data: newData } = await supabase.from("tournaments").select("*");
      setTournaments(newData || []);
    } else {
      setTournaments(data);
    }
  };

  const fetchLeaderboard = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("user_name, elo_rating")
      .order("elo_rating", { ascending: false })
      .limit(10);
    setLeaderboard(data || []);
  };

  const selectTournament = async (t: any) => {
    setSelectedTournament(t);
    const { data } = await supabase
      .from("tournament_registrations")
      .select("*")
      .eq("tournament_id", t.id);
    setRegistrations(data || []);
  };

  const handleRegister = async () => {
    if (!currentUserId || !selectedTournament) return;

    const { error } = await supabase.from("tournament_registrations").insert({
      tournament_id: selectedTournament.id,
      user_id: currentUserId,
      user_name: currentUserName,
    });

    if (!error) {
      const { data } = await supabase
        .from("tournament_registrations")
        .select("*")
        .eq("tournament_id", selectedTournament.id);
      setRegistrations(data || []);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950/40 to-slate-900 text-slate-100 font-sans pb-32">
      <Sidebar />
      
      <header className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-slate-950/60 sticky top-0 z-40 backdrop-blur-xl">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 w-auto object-contain drop-shadow-[0_0_10px_rgba(168,85,247,0.4)]" />
        </div>
        <div className="flex items-center gap-4">
          <span className="text-xs font-mono bg-amber-500/10 text-amber-300 border border-amber-500/30 px-3 py-1.5 rounded-xl">
            🏆 ELO: <strong>{userElo}</strong>
          </span>
          <button onClick={() => router.push("/dashboard")} className="text-xs font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-3.5 py-2 rounded-2xl hover:bg-cyan-500/20 transition-all shadow-lg">
            ← Dashboard
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-black text-white tracking-wide">Live Turniere & ELO Arena</h1>
            <p className="text-xs text-slate-400 mt-1">Spiele Turniere, steige im Ranking auf und sammle deine ELO-Punkte.</p>
          </div>
          
          {/* Tabs für Turniere oder ELO Leaderboard */}
          <div className="flex bg-black/40 p-1 rounded-2xl border border-white/10">
            <button
              onClick={() => setActiveTab("tournaments")}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${activeTab === "tournaments" ? "bg-cyan-500 text-white shadow-lg" : "text-slate-400 hover:text-white"}`}
            >
              🎯 Turniere
            </button>
            <button
              onClick={() => setActiveTab("elo")}
              className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${activeTab === "elo" ? "bg-amber-500 text-white shadow-lg" : "text-slate-400 hover:text-white"}`}
            >
              🏆 ELO Rangliste
            </button>
          </div>
        </div>

        {activeTab === "elo" ? (
          /* ELO RANGSLISTE / LEADERBOARD */
          <div className="bg-[#12141c] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-black text-white tracking-wide">Globale ELO Rangliste</h3>
            <p className="text-xs text-slate-400">Hier siehst du die besten Spieler sortiert nach ihren Turnier- und Match-ELOs.</p>
            
            <div className="space-y-2 pt-2">
              {leaderboard.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">Noch keine Spieler in der Rangliste.</p>
              ) : (
                leaderboard.map((player, index) => (
                  <div key={index} className="bg-black/30 border border-white/5 p-4 rounded-2xl flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className={`w-7 h-7 rounded-xl flex items-center justify-center font-mono font-bold text-xs ${index === 0 ? "bg-amber-500 text-black" : index === 1 ? "bg-slate-300 text-black" : index === 2 ? "bg-amber-700 text-white" : "bg-white/5 text-slate-400"}`}>
                        {index + 1}
                      </span>
                      <span className="text-sm font-bold text-white">{player.user_name || "Darter"}</span>
                    </div>
                    <span className="font-mono font-black text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-xl text-xs">
                      {player.elo_rating || 0} ELO
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : selectedTournament ? (
          /* DETAILANSICHT & TURNIERBAUM */
          <div className="bg-[#12141c] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-8 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <span className="text-xs font-mono text-cyan-400 font-bold uppercase">{selectedTournament.tag}</span>
                <h2 className="text-2xl font-black text-white mt-1">{selectedTournament.title}</h2>
              </div>
              <button 
                onClick={() => setSelectedTournament(null)}
                className="text-xs font-mono text-slate-400 hover:text-white bg-white/5 px-4 py-2 rounded-xl border border-white/10"
              >
                ← Zurück zur Übersicht
              </button>
            </div>

            <div className="bg-black/30 p-6 rounded-2xl border border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="space-y-1">
                <span className="text-[10px] font-mono bg-rose-500/10 text-rose-300 border border-rose-500/30 px-2.5 py-1 rounded-full">
                  ⏱️ 5 Min Anmeldezeit aktiv
                </span>
                <h3 className="text-sm font-bold text-white mt-2">Teilnehmer: <strong className="text-cyan-400">{registrations.length}</strong> / {selectedTournament.max_players || 32}</h3>
              </div>

              {registrations.some((r) => r.user_id === currentUserId) ? (
                <span className="px-6 py-3 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold text-xs rounded-xl font-mono">
                  ✓ Erfolgreich angemeldet
                </span>
              ) : (
                <button 
                  onClick={handleRegister}
                  className="py-3 px-6 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all"
                >
                  Jetzt Anmelden 🎯
                </button>
              )}
            </div>

            {/* TURNIERBAUM */}
            <div className="space-y-4 pt-4">
              <h3 className="text-sm font-mono uppercase tracking-wider text-cyan-300 font-bold">Turnierbaum (K.O.-System)</h3>
              {registrations.length < 2 ? (
                <div className="p-8 text-center bg-black/40 border border-dashed border-white/10 rounded-2xl">
                  <p className="text-sm text-slate-300 font-bold">Warte auf Teilnehmer ({registrations.length} angemeldet)...</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-3 bg-black/40 p-4 rounded-2xl border border-white/10">
                    <span className="text-[10px] font-mono uppercase text-slate-400 block font-bold">Viertel- / Halbfinale</span>
                    <div className="bg-[#1a1d26] p-3 rounded-xl border border-white/5 flex justify-between items-center text-xs">
                      <span className="font-bold text-white">{registrations[0]?.user_name} vs {registrations[1]?.user_name || "Warte..."}</span>
                      <span className="font-mono text-cyan-400 font-bold">Live</span>
                    </div>
                  </div>
                  <div className="space-y-3 bg-black/40 p-4 rounded-2xl border border-white/10 flex flex-col justify-center">
                    <span className="text-[10px] font-mono uppercase text-amber-400 block font-bold">🏆 Finale & ELO Reward</span>
                    <div className="bg-gradient-to-r from-amber-500/10 to-yellow-500/10 p-4 rounded-xl border border-amber-500/30 flex justify-between items-center text-xs">
                      <span className="font-bold text-amber-300">Gewinner erhält ELO + Pokal</span>
                      <span className="font-mono text-amber-400 font-bold">+50 ELO</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* TURNIER LISTE */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tournaments.map((t) => (
              <div key={t.id} className="bg-[#12141c] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-4 hover:border-cyan-400/40 transition-all flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 px-3 py-1 rounded-full font-mono text-[10px]">
                      {t.tag}
                    </span>
                    <span className="text-rose-400 font-mono text-[10px] bg-black/30 px-3 py-1 rounded-full border border-white/5">
                      ⏱️ 5 Min Anmeldezeit
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-white">{t.title}</h3>
                    <p className="text-xs text-slate-400 mt-1">{t.format}</p>
                  </div>
                </div>

                <div className="pt-4 border-t border-white/5 flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-400">👤 0 / {t.max_players || 32} Spieler</span>
                  <button 
                    onClick={() => selectTournament(t)}
                    className="py-2.5 px-5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all"
                  >
                    Ansehen & Beitreten →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
