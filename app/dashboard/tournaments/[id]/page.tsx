"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import BottomNav from "@/components/BottomNav";
import UserProfileModal from "@/components/UserProfileModal";
import { supabase } from "@/lib/supabase";

export default function TournamentDetailPage() {
  const router = useRouter();
  const params = useParams();
  const tournamentId = params?.id as string;

  const [user, setUser] = useState<any>(null);
  const [tournament, setTournament] = useState<any>(null);
  const [participantsCount, setParticipantsCount] = useState<number>(0);
  const [isJoined, setIsJoined] = useState<boolean>(false);
  const [timeLeft, setTimeLeft] = useState<string>("--:--");
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Daten laden
  const loadTournamentData = useCallback(async (userId: string) => {
    if (!tournamentId) return;

    // 1. Turnier-Details holen
    const { data: tournData, error: tournErr } = await supabase
      .from("tournaments")
      .select("*")
      .eq("id", tournamentId)
      .maybeSingle();

    if (tournErr) console.error("Fehler beim Laden des Turniers:", tournErr.message);
    if (tournData) setTournament(tournData);

    // 2. Teilnehmeranzahl abfragen
    const { count, error: countErr } = await supabase
      .from("tournament_participants")
      .select("*", { count: "exact", head: true })
      .eq("tournament_id", tournamentId);

    if (countErr) console.error("Fehler beim Zählen der Teilnehmer:", countErr.message);
    setParticipantsCount(count || 0);

    // 3. Status des aktuellen Users prüfen
    const { data: userParticipation, error: partErr } = await supabase
      .from("tournament_participants")
      .select("id")
      .eq("tournament_id", tournamentId)
      .eq("user_id", userId)
      .maybeSingle();

    if (partErr) console.error("Fehler bei User-Teilnahmeabfrage:", partErr.message);
    setIsJoined(!!userParticipation);
  }, [tournamentId]);

  useEffect(() => {
    async function initTournament() {
      if (!tournamentId) return;

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session || !session.user) {
        router.push("/login");
        return;
      }

      setUser(session.user);
      await loadTournamentData(session.user.id);
      setLoading(false);
    }

    initTournament();
  }, [tournamentId, router, loadTournamentData]);

  // Realtime Subscription
  useEffect(() => {
    if (!user?.id || !tournamentId) return;

    const channel = supabase
      .channel(`tournament-${tournamentId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tournament_participants",
          filter: `tournament_id=eq.${tournamentId}`,
        },
        () => {
          loadTournamentData(user.id);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [tournamentId, user?.id, loadTournamentData]);

  // Live-Countdown
  useEffect(() => {
    const startTime = tournament?.start_time || tournament?.tournament_start;
    if (!startTime) return;

    const timer = setInterval(() => {
      const diff = new Date(startTime).getTime() - new Date().getTime();
      if (diff > 0) {
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft(`${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`);
      } else {
        setTimeLeft("Startet...");
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [tournament]);

  // An-/Abmeldung ausführen mit Fehlerbehandlung
  const handleToggleRegistration = async () => {
    if (!user || !tournamentId || isSubmitting) return;

    setIsSubmitting(true);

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
        setIsJoined(false);
        setParticipantsCount((prev) => Math.max(0, prev - 1));
      }
    } else {
      const { error } = await supabase
        .from("tournament_participants")
        .insert({ tournament_id: tournamentId, user_id: user.id });

      if (error) {
        console.error("Fehler beim Anmelden:", error.message);
        alert("Anmeldung fehlgeschlagen: " + error.message);
      } else {
        setIsJoined(true);
        setParticipantsCount((prev) => prev + 1);
      }
    }

    setIsSubmitting(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#030408] text-white flex items-center justify-center font-mono">
        Lade Turnier-Arena...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#030408] text-slate-100 font-sans pb-36 lg:pl-64 relative overflow-hidden selection:bg-cyan-500 selection:text-black">
      <div className="absolute -top-32 left-1/4 w-[700px] h-[700px] bg-cyan-600/10 rounded-full blur-[180px] pointer-events-none animate-pulse duration-1000" />

      <Sidebar user={user} onOpenProfile={() => setIsProfileOpen(true)} />

      <header className="px-8 py-5 flex items-center justify-between border-b border-white/[0.08] bg-[#030408]/60 sticky top-0 z-40 backdrop-blur-3xl shadow-[0_4px_30px_rgba(0,0,0,0.3)]">
        <button
          onClick={() => router.push("/dashboard/tournaments")}
          className="text-xs font-mono text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-2"
        >
          ← Zurück zu den Turnieren
        </button>
        <span className="text-xs font-mono text-slate-500 uppercase tracking-widest truncate max-w-[200px]">
          ID: {tournamentId}
        </span>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10 space-y-6 relative z-10">
        <div className="bg-white/[0.04] border border-white/[0.08] rounded-3xl p-8 backdrop-blur-2xl shadow-2xl space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <span className="bg-amber-500/10 text-amber-300 border border-amber-500/20 px-3 py-1 rounded-xl font-medium text-xs font-mono">
              ⏱ Start in: {timeLeft}
            </span>
            <span className="text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-xl border border-cyan-500/20 font-medium text-xs">
              Anmeldung aktiv
            </span>
          </div>

          <div>
            <h1 className="text-3xl font-black text-white font-mono tracking-tight">
              {tournament?.title || "Turnier Arena"}
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              {tournament?.format || "501 - First to 3 Legs"}
            </p>
          </div>

          <div className="bg-black/40 border border-white/[0.06] rounded-2xl p-5 space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="text-slate-400 font-mono">Angemeldete Spieler:</span>
              <strong className="text-cyan-300 font-mono text-lg">
                {participantsCount} / {tournament?.max_players || 32}
              </strong>
            </div>
            <p className="text-xs text-amber-300/80">
              ⚠️ Hinweis: Startet das Turnier mit weniger als {tournament?.min_players || 4} Teilnehmern nach Ablauf der Anmeldezeit, wird es automatisch abgesagt.
            </p>
          </div>

          <button
            disabled={isSubmitting}
            onClick={handleToggleRegistration}
            className={`w-full py-4 font-mono text-xs font-bold uppercase tracking-wider rounded-xl transition-all shadow-lg cursor-pointer disabled:opacity-50 ${
              isJoined
                ? "bg-red-500/20 text-red-300 border border-red-500/40 hover:bg-red-500/30"
                : "bg-amber-500 text-black hover:bg-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.3)]"
            }`}
          >
            {isSubmitting
              ? "Wird verarbeitet..."
              : isJoined
              ? "Vom Turnier abmelden ✕"
              : "Jetzt für Turnier anmelden 🚀"}
          </button>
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