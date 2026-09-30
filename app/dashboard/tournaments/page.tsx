"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import Sidebar from "@/components/Sidebar";
import UserProfileModal from "@/components/UserProfileModal";
import { supabase } from "@/lib/supabase";

export default function TournamentsPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [joinedTournaments, setJoinedTournaments] = useState<string[]>([]);
  const [timeLeft, setTimeLeft] = useState<{ [key: string]: string }>({});
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Turniere und Nutzerdaten aus Supabase laden
  const loadTournamentsData = async (userId: string) => {
    // 1. Alle Turniere abrufen
    const { data: tournData, error: tournError } = await supabase
      .from("tournaments")
      .select("*")
      .order("created_at", { ascending: false });

    if (tournError) {
      console.error("Fehler beim Laden der Turniere:", tournError.message);
    } else if (tournData) {
      setTournaments(tournData);
    }

    // 2. Anmeldungen des aktuellen Nutzers abrufen
    const { data: myParticipations, error: partError } = await supabase
      .from("tournament_participants")
      .select("tournament_id")
      .eq("user_id", userId);

    if (partError) {
      console.error("Fehler beim Laden der Anmeldungen:", partError.message);
    } else if (myParticipations) {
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
      await loadTournamentsData(session.user.id);
      setLoading(false);
    }

    initSession();

    // Realtime Updates für die Turniertabelle
    const subscription = supabase
      .channel("public:tournaments_all")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tournaments" },
        () => {
          if (user?.id) loadTournamentsData(user.id);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [router, user?.id]);

  // Live-Countdown für Turniere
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

  // Turnier löschen (löscht zuerst abhängige Teilnehmer und dann das Turnier)
  const handleDeleteTournament = async (e: React.MouseEvent, tournamentId: string) => {
    e.preventDefault();
    e.stopPropagation();

    if (!confirm("Möchtest du dieses Turnier wirklich unwiderruflich löschen?")) {
      return;
    }

    setDeletingId(tournamentId);

    try {
      // 1. Zuerst Teilnehmer aus 'tournament_participants' löschen
      const { error: partDeleteError } = await supabase
        .from("tournament_participants")
        .delete()
        .eq("tournament_id", tournamentId);

      if (partDeleteError) {
        console.error("Fehler beim Löschen der Teilnehmer:", partDeleteError.message);
      }

      // 2. Turnier aus der Supabase-Datenbank löschen
      const { error: tournDeleteError } = await supabase
        .from("tournaments")
        .delete()
        .eq("id", tournamentId);

      if (tournDeleteError) {
        alert("Löschen fehlgeschlagen! Grund: " + tournDeleteError.message);
        console.error("Löschfehler Supabase:", tournDeleteError);
        return;
      }

      // 3. Aus dem lokalen UI-State entfernen
      setTournaments((prev) => prev.filter((t) => t.id !== tournamentId));
    } catch (err: any) {
      alert("Ein Unerwarteter Fehler ist aufgetreten: " + err.message);
    } finally {
      setDeletingId(null);
    }
  };

  // Anmelden / Abmelden Logik
  const toggleRegistration = async (e: React.MouseEvent, tournamentId: string) => {
    e.preventDefault();
    e.stopPropagation();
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
            Lade Turniere...
          </span>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#030408] text-slate-100 font-sans pb-12 lg:pl-64 relative overflow-hidden selection:bg-cyan-500 selection:text-black">
      {/* Background Blobs */}
      <div className="absolute -top-32 left-1/4 w-[700px] h-[700px] bg-cyan-600/10 rounded-full blur-[180px] pointer-events-none animate-pulse duration-1000" />
      <div className="absolute top-1/4 right-[-10%] w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[180px] pointer-events-none" />

      {/* Seitenleiste */}
      <Sidebar user={user} onOpenProfile={() => setIsProfileOpen(true)} />

      {/* Header */}
      <header className="px-8 py-5 flex items-center justify-between border-b border-white/[0.08] bg-[#030408]/60 sticky top-0 z-40 backdrop-blur-3xl shadow-[0_4px_30px_rgba(0,0,0,0.3)]">
        <div>
          <h1 className="text-xl font-black font-mono text-white tracking-tight">
            TURNIERE
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Tritt einem Turnier bei oder verwalte bestehende Räume.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/tournaments/create"
            className="bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs px-4 py-2.5 rounded-2xl shadow-[0_0_20px_rgba(245,158,11,0.2)] transition-all cursor-pointer font-mono"
          >
            + Turnier Erstellen
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-10 space-y-8 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {tournaments.length === 0 ? (
            <div className="col-span-2 bg-white/[0.02] border border-white/[0.08] rounded-3xl p-12 text-center backdrop-blur-xl">
              <p className="text-sm text-slate-400 font-mono">
                Keine Turniere vorhanden. Erstelle jetzt das erste Turnier!
              </p>
            </div>
          ) : (
            tournaments.map((t) => {
              const isJoined = joinedTournaments.includes(t.id);
              const isCreator = user && (t.created_by === user.id || t.user_id === user.id);

              return (
                <Link
                  key={t.id}
                  href={`/dashboard/tournaments/${t.id}`}
                  prefetch={true}
                  className="block"
                >
                  <motion.div
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    className="bg-white/[0.04] border border-white/[0.08] hover:border-amber-500/40 rounded-3xl p-6 space-y-4 cursor-pointer transition-all duration-300 group backdrop-blur-2xl shadow-xl flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs">
                        <span className="bg-amber-500/10 text-amber-300 border border-amber-500/20 px-3 py-1 rounded-xl font-medium text-[11px] font-mono">
                          ⏱ Start in: {timeLeft[t.id] || "Startet..."}
                        </span>
                        <span className="text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-xl border border-cyan-500/20 font-medium text-[11px]">
                          {t.status === "registration_open" ? "Anmeldung offen" : t.status || "Aktiv"}
                        </span>
                      </div>
                      <h4 className="font-bold text-white text-lg group-hover:text-amber-300 transition-colors">
                        {t.title || t.name}
                      </h4>
                      <p className="text-xs text-slate-400 font-mono">
                        {t.format || "501 - First to 3 Legs"}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500 font-mono">
                          Min. {t.min_players || 4} Spieler
                        </span>

                        {/* Löschen Button für den Ersteller */}
                        <button
                          type="button"
                          disabled={deletingId === t.id}
                          onClick={(e) => handleDeleteTournament(e, t.id)}
                          className="px-3 py-1.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 text-xs font-mono font-semibold transition-all backdrop-blur-md"
                        >
                          {deletingId === t.id ? "Lösche..." : "🗑 Löschen"}
                        </button>
                      </div>

                      <button
                        type="button"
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
      </main>

      {/* Profil Modal */}
      <UserProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        userData={user}
      />
    </div>
  );
}