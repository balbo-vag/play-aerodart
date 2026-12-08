"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import Sidebar from "@/components/Sidebar";
import UserProfileModal from "@/components/UserProfileModal";
import { supabase } from "@/lib/supabase";
import BottomNav from "@/components/BottomNav";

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

  // Turnier löschen
  const handleDeleteTournament = async (e: React.MouseEvent, tournamentId: string) => {
    e.preventDefault();
    e.stopPropagation();

    if (!confirm("Möchtest du dieses Turnier wirklich unwiderruflich löschen?")) {
      return;
    }

    setDeletingId(tournamentId);

    try {
      // 1. Zuerst Teilnehmer löschen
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
      alert("Ein unerwarteter Fehler ist aufgetreten: " + err.message);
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
      <div className="flex min-h-screen items-center justify-center bg-[#05070f] font-sans text-slate-300">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <span className="h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-cyan-400 motion-reduce:animate-none" />
          <span className="text-sm font-medium tracking-wide">Lade Turniere...</span>
        </motion.div>
      </div>
    );
  }

  const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070f]";

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#05070f] pb-16 font-sans text-slate-100 antialiased selection:bg-cyan-400 selection:text-black lg:pl-64">
      {/* Hintergrund: feines Raster + ein ruhiger Lichtschein */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse at top, black 30%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at top, black 30%, transparent 75%)",
        }}
      />
      <div className="pointer-events-none absolute -top-56 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-indigo-600/20 blur-[160px]" />

      {/* Seitenleiste */}
      <Sidebar user={user} onOpenProfile={() => setIsProfileOpen(true)} />

      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#05070f]/70 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">TURNIERE</h1>
            <p className="mt-0.5 text-sm text-slate-400">
              Tritt einem Turnier bei oder verwalte bestehende Räume.
            </p>
          </div>

          {/* Ranking Button */}
          <button
            onClick={() => router.push("/dashboard/ranking")}
            className={`shrink-0 cursor-pointer rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-white ${focusRing}`}
          >
            🏆 Ranking ansehen
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-6xl space-y-8 px-5 py-10 sm:px-8 sm:py-12">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {tournaments.length === 0 ? (
            <div className="col-span-2 rounded-[2rem] border border-dashed border-white/10 bg-white/[0.02] p-12 text-center">
              <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-white/[0.04] text-2xl">🏁</div>
              <p className="mx-auto max-w-sm text-sm leading-relaxed text-slate-400">
                Keine Turniere vorhanden. Erstelle jetzt das erste Turnier!
              </p>
            </div>
          ) : (
            tournaments.map((t) => {
              const isJoined = joinedTournaments.includes(t.id);

              return (
                <Link
                  key={t.id}
                  href={`/dashboard/tournaments/${t.id}`}
                  prefetch={true}
                  className={`block rounded-3xl ${focusRing}`}
                >
                  <motion.div
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    className={`group flex h-full cursor-pointer flex-col justify-between gap-6 rounded-3xl border p-6 backdrop-blur-2xl transition-colors duration-300 ${
                      isJoined
                        ? "border-emerald-400/30 bg-emerald-400/[0.05] hover:border-emerald-400/50"
                        : "border-white/[0.08] bg-[#0a0e1a]/80 hover:border-white/20"
                    }`}
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3">
                        <span className="rounded-full bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-200 ring-1 ring-cyan-400/20">
                          {t.status === "registration_open" ? "Anmeldung offen" : t.status || "Aktiv"}
                        </span>
                        <div className="shrink-0 rounded-2xl border border-amber-300/20 bg-amber-300/[0.06] px-3.5 py-2 text-right">
                          <div className="text-[11px] text-amber-200/70">⏱ Start in:</div>
                          <div className="text-xl font-bold tabular-nums tracking-tight text-amber-200">
                            {timeLeft[t.id] || "Startet..."}
                          </div>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <h4 className="text-xl font-semibold leading-snug tracking-tight text-white transition-colors group-hover:text-amber-200">
                          {t.title || t.name}
                        </h4>
                        <p className="text-sm text-slate-400">
                          {t.format || "501 - First to 3 Legs"}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-slate-500">
                          Min. {t.min_players || 4} Spieler
                        </span>

                        <button
                          type="button"
                          disabled={deletingId === t.id}
                          onClick={(e) => handleDeleteTournament(e, t.id)}
                          className="cursor-pointer rounded-full border border-white/10 bg-transparent px-3.5 py-1.5 text-sm font-medium text-slate-400 transition-colors hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300/60 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {deletingId === t.id ? "Lösche..." : "🗑 Löschen"}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => toggleRegistration(e, t.id)}
                        className={`cursor-pointer rounded-full px-5 py-2 text-sm font-semibold transition-colors ${focusRing} ${
                          isJoined
                            ? "border border-white/15 text-slate-300 hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-200"
                            : "bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950 hover:brightness-110"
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
          {/* BottomNav nur auf Mobile anzeigen */}
      <div className="lg:hidden">
        <BottomNav />
      </div>
    </div>
  );
}