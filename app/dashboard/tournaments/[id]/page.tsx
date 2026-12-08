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
  const [participants, setParticipants] = useState<any[]>([]);
  const [matches, setMatches] = useState<any[]>([]);
  const [isJoined, setIsJoined] = useState<boolean>(false);
  const [timeLeft, setTimeLeft] = useState<string>("--:--");
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasTriggeredStart, setHasTriggeredStart] = useState(false);

  // 1. Daten laden: Turnier + Teilnehmer + Matches
  const loadTournamentData = useCallback(async (userId: string) => {
    if (!tournamentId) return;

    // Turnier-Details
    const { data: tournData, error: tournErr } = await supabase
      .from("tournaments")
      .select("*")
      .eq("id", tournamentId)
      .maybeSingle();

    if (tournErr) console.error("Fehler beim Laden des Turniers:", tournErr.message);
    if (tournData) setTournament(tournData);

    // Teilnehmer laden
    const { data: partData } = await supabase
      .from("tournament_participants")
      .select("user_id")
      .eq("tournament_id", tournamentId);

    if (partData && partData.length > 0) {
      const userIds = partData.map((p) => p.user_id);
      const { data: profilesData } = await supabase
        .from("profiles")
        .select("id, username, elo")
        .in("id", userIds);

      const profileMap = new Map((profilesData || []).map((prof) => [prof.id, prof]));

      const formattedParticipants = partData.map((p: any) => {
        const prof = profileMap.get(p.user_id);
        return {
          userId: p.user_id,
          username: prof?.username || "Spieler",
          elo: prof?.elo || 1000,
        };
      });

      setParticipants(formattedParticipants);
      setIsJoined(formattedParticipants.some((p) => p.userId === userId));
    } else {
      setParticipants([]);
      setIsJoined(false);
    }

    // Matches für den Turnierbaum laden
    const { data: matchData } = await supabase
      .from("tournament_matches")
      .select("*, p1:profiles!player1_id(username), p2:profiles!player2_id(username)")
      .eq("tournament_id", tournamentId)
      .order("round", { ascending: true })
      .order("match_number", { ascending: true });

    if (matchData) {
      setMatches(matchData);
    }
  }, [tournamentId]);

  useEffect(() => {
    async function initTournament() {
      if (!tournamentId) return;
      const { data: { session } } = await supabase.auth.getSession();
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

  // Realtime Updates für Turniere, Teilnehmer und Matches
  useEffect(() => {
    if (!user?.id || !tournamentId) return;

    const channel = supabase
      .channel(`tournament-room-${tournamentId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tournament_participants", filter: `tournament_id=eq.${tournamentId}` },
        () => loadTournamentData(user.id)
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tournaments", filter: `id=eq.${tournamentId}` },
        () => loadTournamentData(user.id)
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tournament_matches", filter: `tournament_id=eq.${tournamentId}` },
        () => loadTournamentData(user.id)
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [tournamentId, user?.id, loadTournamentData]);

  // AUTOMATISCHER TURNIERSTART & MATCH-GENERIERUNG
  const startTournamentAuto = useCallback(async () => {
    if (hasTriggeredStart || !tournament || tournament.status !== "registration_open") return;
    setHasTriggeredStart(true);

    const minPlayers = tournament.min_players || 4;

    if (participants.length < minPlayers) {
      // Abgesagt wegen zu wenig Teilnehmern
      await supabase
        .from("tournaments")
        .update({ status: "cancelled" })
        .eq("id", tournamentId);
      return;
    }

    // 1. Spieler zufällig mischen
    const shuffled = [...participants].sort(() => Math.random() - 0.5);

    // 2. Paarungen für Runde 1 erstellen
    const newMatches = [];
    for (let i = 0; i < shuffled.length; i += 2) {
      const p1 = shuffled[i];
      const p2 = shuffled[i + 1]; // Kann null/undefined sein bei ungerader Zahl

      newMatches.push({
        tournament_id: tournamentId,
        round: 1,
        match_number: Math.floor(i / 2) + 1,
        player1_id: p1 ? p1.userId : null,
        player2_id: p2 ? p2.userId : null,
        status: "pending",
      });
    }

    // Matches in DB speichern
    const { error: matchErr } = await supabase.from("tournament_matches").insert(newMatches);

    if (!matchErr) {
      // Turnier-Status auf "in_progress" setzen
      await supabase
        .from("tournaments")
        .update({ status: "in_progress" })
        .eq("id", tournamentId);

      if (user?.id) loadTournamentData(user.id);
    }
  }, [hasTriggeredStart, tournament, participants, tournamentId, user?.id, loadTournamentData]);

  // Live Countdown & Trigger
  useEffect(() => {
    const startTime = tournament?.start_time || tournament?.tournament_start;
    if (!startTime || tournament?.status !== "registration_open") return;

    const timer = setInterval(() => {
      const diff = new Date(startTime).getTime() - new Date().getTime();
      if (diff > 0) {
        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
        setTimeLeft(`${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`);
      } else {
        setTimeLeft("Turnier startet...");
        startTournamentAuto();
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [tournament, startTournamentAuto]);

  // An-/Abmeldung
  const handleToggleRegistration = async () => {
    if (!user || !tournamentId || isSubmitting) return;
    setIsSubmitting(true);

    if (isJoined) {
      await supabase.from("tournament_participants").delete().eq("tournament_id", tournamentId).eq("user_id", user.id);
    } else {
      await supabase.from("tournament_participants").insert({ tournament_id: tournamentId, user_id: user.id });
    }

    await loadTournamentData(user.id);
    setIsSubmitting(false);
  };

  const handleDeleteTournament = async () => {
    if (!confirm("Möchtest du dieses Turnier wirklich unwiderruflich löschen?")) return;
    await supabase.from("tournament_participants").delete().eq("tournament_id", tournamentId);
    await supabase.from("tournament_matches").delete().eq("tournament_id", tournamentId);
    const { error } = await supabase.from("tournaments").delete().eq("id", tournamentId);
    if (!error) router.push("/dashboard/tournaments");
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#05070f] text-slate-400 flex items-center justify-center gap-3 text-sm">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/10 border-t-cyan-300" />
        Lade Turnier-Arena...
      </div>
    );
  }

  const isOwner = tournament?.created_by === user?.id;
  const isCancelled = tournament?.status === "cancelled";
  const isInProgress = tournament?.status === "in_progress";

  const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070f]";

  return (
    <div className="min-h-screen bg-[#05070f] text-slate-100 font-sans pb-36 lg:pl-64 relative overflow-hidden selection:bg-cyan-300 selection:text-slate-950">
      {/* Hintergrund: feines Raster + weicher Glow */}
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_70%_55%_at_50%_0%,black,transparent)]"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute -top-40 left-1/3 h-[520px] w-[520px] rounded-full bg-indigo-600/20 blur-[160px]" aria-hidden="true" />

      <Sidebar user={user} onOpenProfile={() => setIsProfileOpen(true)} />

      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#05070f]/70 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-6 py-4">
          <button
            onClick={() => router.push("/dashboard/tournaments")}
            className={`flex cursor-pointer items-center gap-2 rounded-full bg-white/[0.05] px-4 py-2 text-xs font-medium text-slate-200 ring-1 ring-inset ring-white/10 transition-colors hover:bg-white/[0.1] hover:text-cyan-200 ${focusRing}`}
          >
            ← Zurück zu den Turnieren
          </button>
          <span className="max-w-[200px] truncate rounded-full bg-white/[0.04] px-3 py-1 font-mono text-[11px] text-slate-500 ring-1 ring-inset ring-white/[0.06]">
            ID: {tournamentId}
          </span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-10 space-y-6 relative z-10">
        <div className="rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl sm:p-8 space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <span className={`rounded-full px-3.5 py-1.5 text-xs font-medium ring-1 ring-inset tabular-nums ${
              isInProgress ? "bg-emerald-400/10 text-emerald-200 ring-emerald-300/25" :
              isCancelled ? "bg-rose-400/10 text-rose-200 ring-rose-300/25" :
              "bg-amber-400/10 text-amber-200 ring-amber-300/25"
            }`}>
              {isInProgress ? "🔥 TURNIER LÄUFT" : isCancelled ? "❌ ABGESAGT" : `⏱ Start in: ${timeLeft}`}
            </span>
            
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-cyan-400/10 px-3.5 py-1.5 text-xs font-medium text-cyan-200 ring-1 ring-inset ring-cyan-300/25">
                {tournament?.status || "Anmeldung aktiv"}
              </span>
            </div>
          </div>

          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              {tournament?.title || "Turnier Arena"}
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              {tournament?.format || "501 - First to 5 Legs"}
            </p>
          </div>

          {/* TURNIER IST AKTIV -> TURNIERBAUM / BRACKET ZEIGEN */}
          {isInProgress ? (
            <div className="rounded-3xl border border-white/[0.06] bg-white/[0.02] p-5 sm:p-6 space-y-5">
              <h3 className="border-b border-white/[0.06] pb-3 text-base font-semibold text-white">
                🏆 TURNIERBAUM (BRACKET) - RUNDE 1
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {matches.map((m, idx) => (
                  <div key={m.id || idx} className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 space-y-3 transition-colors hover:bg-white/[0.05]">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-medium">MATCH #{m.match_number}</span>
                      <span className="rounded-full bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-200 ring-1 ring-inset ring-amber-300/25">{m.status.toUpperCase()}</span>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-3.5 py-2.5 ring-1 ring-inset ring-white/[0.06]">
                        <span className="font-semibold text-white">
                          🎯 {m.p1?.username || "TBD"}
                        </span>
                      </div>
                      <div className="text-center text-[11px] font-medium text-slate-500">VS</div>
                      <div className="flex items-center justify-between rounded-2xl bg-white/[0.04] px-3.5 py-2.5 ring-1 ring-inset ring-white/[0.06]">
                        <span className="font-semibold text-white">
                          🎯 {m.p2?.username || "FREILOS / TBD"}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : isCancelled ? (
            /* TURNIER ABGESAGT */
            <div className="rounded-3xl bg-rose-400/10 p-6 text-center space-y-2 ring-1 ring-inset ring-rose-300/25">
              <h3 className="text-base font-semibold text-rose-200">Turnier wurde automatisch abgesagt</h3>
              <p className="text-sm text-slate-400">
                Es haben sich bis zum Startzeitpunkt nicht ausreichend Spieler (mindestens {tournament?.min_players || 4}) angemeldet.
              </p>
            </div>
          ) : (
            /* ANMELDE-PHASE */
            <div className="rounded-3xl border border-white/[0.06] bg-white/[0.02] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/[0.06] pb-3 text-sm">
                <span className="text-slate-400">Angemeldete Spieler:</span>
                <strong className="text-base font-semibold text-cyan-200 tabular-nums">
                  {participants.length} / {tournament?.max_players || 32}
                </strong>
              </div>

              {participants.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-white/[0.08] py-8 text-center text-sm text-slate-500">
                  Noch keine Spieler angemeldet.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1">
                  {participants.map((p, idx) => (
                    <div
                      key={p.userId || idx}
                      className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-white/[0.03] px-4 py-2.5 text-sm"
                    >
                      <span className="flex items-center gap-2 font-semibold text-white">
                        <span className="text-amber-300">🎯</span> {p.username}
                      </span>
                      <span className="text-xs text-cyan-200/80 tabular-nums">{p.elo} ELO</span>
                    </div>
                  ))}
                </div>
              )}

              <p className="border-t border-white/[0.06] pt-3 text-xs leading-relaxed text-amber-200/80">
                ⚠️ Hinweis: Startet das Turnier mit weniger als {tournament?.min_players || 4} Teilnehmern nach Ablauf der Anmeldezeit, wird es automatisch abgesagt.
              </p>
            </div>
          )}

          {/* AKTIONEN (Nur in der Anmeldephase verfügbar) */}
          {!isInProgress && !isCancelled && (
            <div className="space-y-3 pt-2">
              <button
                disabled={isSubmitting}
                onClick={handleToggleRegistration}
                className={`w-full cursor-pointer rounded-full py-3.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${focusRing} ${
                  isJoined
                    ? "bg-rose-400/10 text-rose-200 ring-1 ring-inset ring-rose-300/30 hover:bg-rose-400/20"
                    : "bg-gradient-to-r from-amber-300 to-orange-400 text-slate-950 hover:from-amber-200 hover:to-orange-300"
                }`}
              >
                {isSubmitting
                  ? "Wird verarbeitet..."
                  : isJoined
                  ? "Vom Turnier abmelden ✕"
                  : "Jetzt für Turnier anmelden 🚀"}
              </button>
            </div>
          )}

          {/* LÖSCHEN-BUTTON FÜR ERSTELLER */}
          {isOwner && (
            <div className="pt-2">
              <button
                onClick={handleDeleteTournament}
                className={`w-full cursor-pointer rounded-full bg-rose-400/10 py-3 text-sm font-semibold text-rose-200 ring-1 ring-inset ring-rose-300/25 transition-colors hover:bg-rose-400/20 ${focusRing}`}
              >
                🗑 Turnier Als Ersteller Löschen
              </button>
            </div>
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