"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import UserProfileModal from "@/components/UserProfileModal";
import { supabase } from "@/lib/supabase";

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [joinedTournaments, setJoinedTournaments] = useState<string[]>([]);
  const [timeLeft, setTimeLeft] = useState<{ [key: string]: string }>({});
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Turniere und Nutzerdaten laden
  const loadDashboardData = async (userId: string) => {
    // Nur Turniere laden, bei denen die Anmeldephase aktiv ist
    const { data: tournData } = await supabase
      .from("tournaments")
      .select("*")
      .eq("status", "registration_open")
      .order("tournament_start", { ascending: true })
      .limit(4);

    if (tournData) {
      setTournaments(tournData);
    }

    // Eigene Anmeldungen aus der Datenbank abrufen
    const { data: myParticipations } = await supabase
      .from("tournament_participants")
      .select("tournament_id")
      .eq("user_id", userId);

    if (myParticipations) {
      setJoinedTournaments(myParticipations.map((p) => p.tournament_id));
    }
  };

  useEffect(() => {
    async function initSession() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session || !session.user) {
        router.push("/login");
        return;
      }

      setUser(session.user);
      await loadDashboardData(session.user.id);
      setLoading(false);
    }

    initSession();

    // Realtime Subscription für sofortige Updates bei Statusänderungen
    const subscription = supabase
      .channel("public:tournaments")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tournaments" },
        () => {
          if (user?.id) loadDashboardData(user.id);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [router, user?.id]);

  // Live-Countdown für verbleibende Anmeldezeit bis zum Start
  useEffect(() => {
    const timer = setInterval(() => {
      const updatedTimeLeft: { [key: string]: string } = {};

      tournaments.forEach((t) => {
        const startTime = t.start_time || t.tournament_start;
        if (!startTime) return;

        const diff = new Date(startTime).getTime() - new Date().getTime();
        if (diff > 0) {
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          const seconds = Math.floor((diff % (1000 * 60)) / 1000);
          updatedTimeLeft[t.id] = `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
        } else {
          updatedTimeLeft[t.id] = "Startet...";
        }
      });

      setTimeLeft(updatedTimeLeft);
    }, 1000);

    return () => clearInterval(timer);
  }, [tournaments]);

  // Anmelden / Abmelden Logik
  const toggleRegistration = async (e: React.MouseEvent, tournamentId: string) => {
    e.preventDefault(); // Verhindert die Link-Weiterleitung
    if (!user) return;

    const isJoined = joinedTournaments.includes(tournamentId);

    if (isJoined) {
      await supabase
        .from("tournament_participants")
        .delete()
        .eq("tournament_id", tournamentId)
        .eq("user_id", user.id);

      setJoinedTournaments((prev) => prev.filter((id) => id !== tournamentId));
    } else {
      await supabase
        .from("tournament_participants")
        .insert({ tournament_id: tournamentId, user_id: user.id });

      setJoinedTournaments((prev) => [...prev, tournamentId]);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#030408] text-white flex items-center justify-center font-sans tracking-wide">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-center gap-3"
        >
          <div className="w-4 h-4 rounded-full bg-cyan-400 animate-ping" />
          <span className="text-sm font-light text-slate-300">
            Initialisiere AeroDart Quantum...
          </span>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#030408] text-slate-100 font-sans pb-36 lg:pl-64 relative overflow-hidden selection:bg-cyan-500 selection:text-black">
      {/* 🌊 Ambient Background Blobs */}
      <div className="absolute -top-32 left-1/4 w-[700px] h-[700px] bg-cyan-600/10 rounded-full blur-[180px] pointer-events-none animate-pulse duration-1000" />
      <div className="absolute top-1/4 right-[-10%] w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[180px] pointer-events-none" />

      {/* Seitenleiste - JETZT MIT USER PROP */}
      <Sidebar user={user} onOpenProfile={() => setIsProfileOpen(true)} />

      {/* 🌟 Liquid Glass Header */}
      <header className="px-8 py-5 flex items-center justify-between border-b border-white/[0.08] bg-[#030408]/60 sticky top-0 z-40 backdrop-blur-3xl shadow-[0_4px_30px_rgba(0,0,0,0.3)]">
        <div>
          <h1 className="text-xl font-black font-mono text-white tracking-tight">
            DASHBOARD
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Willkommen zurück! Starte direkt ein neues Spiel oder erkunde Turniere.
          </p>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-3">
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={async () => {
              await supabase.auth.signOut();
              router.push("/login");
            }}
            title="Abmelden"
            className="w-10 h-10 rounded-2xl overflow-hidden bg-gradient-to-r from-red-500/20 via-rose-500/20 to-red-500/20 hover:from-red-500/35 hover:to-rose-500/35 border border-red-500/40 shadow-[0_0_20px_rgba(239,68,68,0.25)] transition-all backdrop-blur-xl cursor-pointer flex items-center justify-center flex-shrink-0"
          >
            <img
              src="/logout.jpg"
              alt="Logout"
              className="w-full h-full object-cover mix-blend-multiply"
            />
          </motion.button>

          <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.95 }}>
            <Link
              href="/dashboard/fly"
              prefetch={true}
              className="group relative overflow-hidden bg-gradient-to-r from-amber-500/20 via-orange-500/20 to-amber-500/20 hover:from-amber-500/30 hover:to-orange-500/30 border border-amber-500/40 text-amber-300 font-bold text-xs px-5 py-2.5 rounded-2xl shadow-[0_0_20px_rgba(245,158,11,0.15)] transition-all backdrop-blur-xl cursor-pointer inline-block"
            >
              <span className="relative z-10 flex items-center gap-1.5">
                AEROFLY <span className="text-white font-black">⚡</span>
              </span>
            </Link>
          </motion.div>
        </div>
      </header>

      {/* 🚀 Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-10 space-y-8 relative z-10">
        {/* Action Hero Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link href="/dashboard/new-game" prefetch={true} className="block">
            <motion.div
              whileHover={{ y: -4, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              className="group relative bg-gradient-to-br from-white/[0.07] via-white/[0.02] to-cyan-500/[0.05] border border-white/[0.12] rounded-3xl p-8 overflow-hidden shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] backdrop-blur-2xl cursor-pointer hover:border-cyan-400/40 hover:shadow-[0_8px_32px_0_rgba(34,211,238,0.15)] transition-all duration-300"
            >
              <div className="absolute -right-10 -bottom-10 w-44 h-44 bg-cyan-500/10 rounded-full blur-3xl group-hover:bg-cyan-500/20 transition-all duration-500" />
              <div className="relative z-10 space-y-5">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-300 font-medium text-xs tracking-wide">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                  Training & Lokaler Modus
                </span>
                <div>
                  <h3 className="text-2xl font-black text-white group-hover:text-cyan-300 transition-colors tracking-tight">
                    JETZT SPIELEN
                  </h3>
                  <p className="text-xs text-slate-300/80 mt-1.5 leading-relaxed">
                    Starte ein Einzelspiel, trainiere gegen intelligente Bots oder
                    spiele lokal mit Freunden.
                  </p>
                </div>
                <div className="pt-2 flex items-center text-xs font-semibold text-cyan-400 gap-2">
                  <span>Match konfigurieren</span>
                  <span className="transform group-hover:translate-x-1.5 transition-transform duration-300">
                    →
                  </span>
                </div>
              </div>
            </motion.div>
          </Link>

          <Link href="/dashboard/new-game/x01" prefetch={true} className="block">
            <motion.div
              whileHover={{ y: -4, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              className="group relative bg-gradient-to-br from-white/[0.07] via-white/[0.02] to-indigo-500/[0.05] border border-white/[0.12] rounded-3xl p-8 overflow-hidden shadow-[0_8px_32px_0_rgba(0,0,0,0.37)] backdrop-blur-2xl cursor-pointer hover:border-indigo-400/40 hover:shadow-[0_8px_32px_0_rgba(129,140,248,0.15)] transition-all duration-300"
            >
              <div className="absolute -right-10 -bottom-10 w-44 h-44 bg-indigo-500/10 rounded-full blur-3xl group-hover:bg-indigo-500/20 transition-all duration-500" />
              <div className="relative z-10 space-y-5">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 font-medium text-xs tracking-wide">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
                  Online Rangliste
                </span>
                <div>
                  <h3 className="text-2xl font-black text-white group-hover:text-indigo-300 transition-colors tracking-tight">
                    GEGNER FINDEN
                  </h3>
                  <p className="text-xs text-slate-300/80 mt-1.5 leading-relaxed">
                    Finde weltweite Online-Gegner, die perfekt zu deinem aktuellen
                    Elo-Niveau passen.
                  </p>
                </div>
                <div className="pt-2 flex items-center text-xs font-semibold text-indigo-400 gap-2">
                  <span>In Queue einreihen</span>
                  <span className="transform group-hover:translate-x-1.5 transition-transform duration-300">
                    →
                  </span>
                </div>
              </div>
            </motion.div>
          </Link>
        </div>

        {/* Turniere Sektion */}
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                Aktuelle Anmeldungen
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Sichere dir vor Start deinen Platz. Bereits gestartete Turniere sind nur per Direktlink erreichbar.
              </p>
            </div>
            <Link
              href="/dashboard/tournaments"
              prefetch={true}
              className="text-xs font-medium text-cyan-400 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              Alle anzeigen →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tournaments.length === 0 ? (
              <div className="col-span-2 bg-white/[0.02] border border-white/[0.08] rounded-3xl p-8 text-center backdrop-blur-xl">
                <p className="text-xs text-slate-400 font-mono">
                  Derzeit stehen keine offenen Anmeldungen bereit. Das nächste Turnier öffnet in Kürze!
                </p>
              </div>
            ) : (
              tournaments.map((t) => {
                const isJoined = joinedTournaments.includes(t.id);
                return (
                  <Link key={t.id} href={`/dashboard/tournaments/${t.id}`} prefetch={true} className="block">
                    <motion.div
                      whileHover={{ y: -2 }}
                      whileTap={{ scale: 0.98 }}
                      className="bg-white/[0.04] border border-white/[0.08] hover:border-amber-500/40 rounded-3xl p-6 space-y-4 cursor-pointer transition-all duration-300 group backdrop-blur-2xl shadow-xl flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="bg-amber-500/10 text-amber-300 border border-amber-500/20 px-3 py-1 rounded-xl font-medium text-[11px] font-mono">
                            ⏱ Start in: {timeLeft[t.id] || "--:--"}
                          </span>
                          <span className="text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-xl border border-cyan-500/20 font-medium text-[11px]">
                            Anmeldung offen
                          </span>
                        </div>
                        <h4 className="font-bold text-white text-base group-hover:text-amber-300 transition-colors">
                          {t.title}
                        </h4>
                        <p className="text-xs text-slate-400 font-mono">
                          Format: {t.format}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between gap-3">
                        <span className="text-xs text-slate-500">
                          Min. {t.min_players || 4} Spieler
                        </span>
                        <button
                          onClick={(e) => toggleRegistration(e, t.id)}
                          className={`px-4 py-2 rounded-xl font-mono text-xs font-bold transition-all ${
                            isJoined
                              ? "bg-red-500/20 text-red-300 border border-red-500/40 hover:bg-red-500/30"
                              : "bg-amber-500 text-black hover:bg-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.3)]"
                          }`}
                        >
                          {isJoined ? "Abmelden" : "Jetzt Anmelden"}
                        </button>
                      </div>
                    </motion.div>
                  </Link>
                );
              })
            )}
          </div>
        </div>
      </main>

      {/* Profil Modal */}
      <UserProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        userData={user}
      />

      {/* BottomNav für Mobile */}
      <div className="lg:hidden">
        <BottomNav />
      </div>
    </div>
  );
}