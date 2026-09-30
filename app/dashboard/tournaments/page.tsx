"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import BottomNav from "@/components/BottomNav";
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
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  // Turniere und Anmeldungen laden
  const loadTournamentsData = useCallback(async (userId: string) => {
    const { data: tournData, error: tournErr } = await supabase
      .from("tournaments")
      .select("*")
      .eq("status", "registration_open")
      .order("start_time", { ascending: true });

    if (tournErr) {
      console.error("Fehler beim Laden der Turniere:", tournErr.message);
    } else if (tournData) {
      setTournaments(tournData);
    }

    const { data: myParticipations, error: partErr } = await supabase
      .from("tournament_participants")
      .select("tournament_id")
      .eq("user_id", userId);

    if (partErr) {
      console.error("Fehler beim Laden der Teilnahmen:", partErr.message);
    } else if (myParticipations) {
      setJoinedTournaments(myParticipations.map((p) => p.tournament_id));
    }
  }, []);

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
  }, [router, loadTournamentsData]);

  // Realtime Subscription separat behandeln
  useEffect(() => {
    if (!user?.id) return;

    const subscription = supabase
      .channel("public:tournaments")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tournaments" },
        () => {
          loadTournamentsData(user.id);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(subscription);
    };
  }, [user?.id, loadTournamentsData]);

  // Countdown Intervall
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

  // An-/Abmeldung verarbeiten mit Fehlerprüfung & Button-Disable
  const toggleRegistration = async (e: React.MouseEvent, tournamentId: string) => {
    e.preventDefault();
    e.stopPropagation(); // Verhindert die Navigation zum Link
    if (!user || submittingId) return;

    setSubmittingId(tournamentId);
    const isJoined = joinedTournaments.includes(tournamentId);

    if (isJoined) {
      const { error } = await supabase
        .from("tournament_participants")
        .delete()
        .eq("tournament_id", tournamentId)
        .eq("user_id", user.id);

      if (error) {
        console.error("Fehler beim Abmelden:", error.message);
        alert("Abmeldung fehlgeschlagen: " + error.message);
      } else {
        setJoinedTournaments((prev) => prev.filter((id) => id !== tournamentId));
      }
    } else {
      const { error } = await supabase
        .from("tournament_participants")
        .insert({ tournament_id: tournamentId, user_id: user.id });

      if (error) {
        console.error("Fehler beim Anmelden:", error.message);
        alert("Anmeldung fehlgeschlagen: " + error.message);
      } else {
        setJoinedTournaments((prev) => [...prev, tournamentId]);
      }
    }

    setSubmittingId(null);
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
      <div className="absolute -top-32 left-1/4 w-[700px] h-[700px] bg-cyan-600/10 rounded-full blur-[180px] pointer-events-none animate-pulse duration-1000" />
      <div className="absolute top-1/4 right-[-10%] w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[180px] pointer-events-none" />

      <Sidebar user={user} onOpenProfile={() => setIsProfileOpen(true)} />

      <header className="px-8 py-5 flex items-center justify-between border-b border-white/[0.08] bg-[#030408]/60 sticky top-0 z-40 backdrop-blur-3xl shadow-[0_4px_30px_rgba(0,0,0,0.3)]">
        <div>
          <h1 className="text-xl font-black font-mono text-white tracking-tight">
            TURNIERE
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-0.5">
            Wähle ein Turnier aus oder trete einem bestehenden Raum bei.
          </p>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-10 space-y-6 relative z-10">
        <div>
          <h2 className="text-2xl font-black text-white tracking-tight font-mono">
            Aktive Turniere
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Anmeldungen sind bis zum offiziellen Turnierstart geöffnet.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {tournaments.length === 0 ? (
            <div className="col-span-2 bg-white/[0.02] border border-white/[0.08] rounded-3xl p-12 text-center backdrop-blur-xl">
              <p className="text-sm text-slate-400 font-mono">
                Derzeit stehen keine offenen Anmeldungen bereit. Das nächste Turnier startet in Kürze!
              </p>
            </div>
          ) : (
            tournaments.map((t) => {
              const isJoined = joinedTournaments.includes(t.id);
              const isProcessing = submittingId === t.id;

              return (
                <Link key={t.id} href={`/dashboard/tournaments/${t.id}`} prefetch={true} className="block">
                  <motion.div
                    whileHover={{ y: -3 }}
                    whileTap={{ scale: 0.98 }}
                    className="bg-white/[0.04] border border-white/[0.08] hover:border-amber-500/40 rounded-3xl p-6 space-y-5 cursor-pointer transition-all duration-300 group backdrop-blur-2xl shadow-xl flex flex-col justify-between"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="bg-amber-500/10 text-amber-300 border border-amber-500/20 px-3 py-1 rounded-xl font-medium text-[11px] font-mono">
                          ⏱ Start in: {timeLeft[t.id] || "--:--"}
                        </span>
                        <span className="text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-xl border border-cyan-500/20 font-medium text-[11px]">
                          Anmeldung offen
                        </span>
                      </div>
                      <div>
                        <h4 className="font-bold text-white text-lg group-hover:text-amber-300 transition-colors">
                          {t.title}
                        </h4>
                        <p className="text-xs text-slate-400 font-mono mt-1">
                          {t.format}
                        </p>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-500">
                        Min. {t.min_players || 4} Spieler
                      </span>
                      <button
                        disabled={isProcessing}
                        onClick={(e) => toggleRegistration(e, t.id)}
                        className={`px-5 py-2.5 rounded-xl font-mono text-xs font-bold transition-all disabled:opacity-50 ${
                          isJoined
                            ? "bg-red-500/20 text-red-300 border border-red-500/40 hover:bg-red-500/30"
                            : "bg-amber-500 text-black hover:bg-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.3)]"
                        }`}
                      >
                        {isProcessing
                          ? "Wird verarbeitet..."
                          : isJoined
                          ? "Abmelden"
                          : "Jetzt Anmelden"}
                      </button>
                    </div>
                  </motion.div>
                </Link>
              );
            })
          )}
        </div>
      </main>

      <UserProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        userData={user}
      />

      <div className="lg:hidden">
        <BottomNav />
      </div>
    </div>
  );
}