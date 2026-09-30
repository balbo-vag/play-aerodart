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
  const [isJoined, setIsJoined] = useState<boolean>(false);
  const [timeLeft, setTimeLeft] = useState<string>("--:--");
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Daten laden: Turnier-Details + namentliche Spielerliste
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

    // 2. Registrierte Teilnehmer laden
    const { data: partData, error: partErr } = await supabase
      .from("tournament_participants")
      .select("user_id")
      .eq("tournament_id", tournamentId);

    if (partErr) {
      console.error("Fehler beim Laden der Teilnehmer:", partErr.message);
      return;
    }

    if (partData && partData.length > 0) {
      const userIds = partData.map((p) => p.user_id);

      // Profile der Teilnehmer abrufen
      const { data: profilesData, error: profErr } = await supabase
        .from("profiles")
        .select("id, username, elo")
        .in("id", userIds);

      if (profErr) {
        console.error("Fehler beim Laden der Profile:", profErr.message);
      }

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

  // Realtime Subscription für Teilnehmer-Änderungen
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
        await loadTournamentData(user.id);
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
        await loadTournamentData(user.id);
      }
    }

    setIsSubmitting(false);
  };

  // Turnier als Ersteller löschen
  const handleDeleteTournament = async () => {
    if (!confirm("Möchtest du dieses Turnier wirklich unwiderruflich löschen?")) return;

    await supabase.from("tournament_participants").delete().eq("tournament_id", tournamentId);

    const { error } = await supabase.from("tournaments").delete().eq("id", tournamentId);

    if (error) {
      alert("Fehler beim Löschen: " + error.message);
    } else {
      router.push("/dashboard/tournaments");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#030408] text-white flex items-center justify-center font-mono">
        Lade Turnier-Arena...
      </div>
    );
  }

  const isOwner = tournament?.created_by === user?.id;

  return (
    <div className="min-h-screen bg-[#030408] text-slate-100 font-sans pb-36 lg:pl-64 relative overflow-hidden selection:bg-cyan-500 selection:text-black">
      <div className="absolute -top-32 left-1/4 w-[700px] h-[700px] bg-cyan-600/10 rounded-full blur-[180px] pointer-events-none animate-pulse duration-1000" />

      <Sidebar user={user} onOpenProfile={() => setIsProfileOpen(true)} />

      <header className="px-8 py-5 flex items-center justify-between border-b border-white/[0.08] bg-[#030408]/60 sticky top-0 z-40 backdrop-blur-3xl shadow-[0_4px_30px_rgba(0,0,0,0.3)]">
        <button
          onClick={() => router.push("/dashboard/tournaments")}
          className="text-xs font-mono text-cyan-400 hover:text-cyan-300 transition-colors flex items-center gap-2 cursor-pointer"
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
            
            <div className="flex items-center gap-2">
              {tournament?.creator_name && (
                <span className="text-slate-400 font-mono text-xs bg-white/5 px-3 py-1 rounded-xl border border-white/10">
                  Host: <strong className="text-cyan-300">{tournament.creator_name}</strong>
                </span>
              )}
              <span className="text-cyan-400 bg-cyan-500/10 px-3 py-1 rounded-xl border border-cyan-500/20 font-medium text-xs">
                Anmeldung aktiv
              </span>
            </div>
          </div>

          <div>
            <h1 className="text-3xl font-black text-white font-mono tracking-tight">
              {tournament?.title || "Turnier Arena"}
            </h1>
            <p className="text-xs text-slate-400 font-mono mt-1">
              {tournament?.format || "501 - First to 3 Legs"}
            </p>
          </div>

          {/* NAMENTLICHE SPIELERLISTE */}
          <div className="bg-black/40 border border-white/[0.06] rounded-2xl p-5 space-y-4">
            <div className="flex justify-between items-center text-sm font-mono border-b border-white/10 pb-3">
              <span className="text-slate-400">Angemeldete Spieler:</span>
              <strong className="text-cyan-300 text-base">
                {participants.length} / {tournament?.max_players || 32}
              </strong>
            </div>

            {participants.length === 0 ? (
              <p className="text-xs text-slate-500 font-mono py-2">
                Noch keine Spieler angemeldet. Sei der Erste!
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto pr-1">
                {participants.map((p, idx) => (
                  <div
                    key={p.userId || idx}
                    className="flex items-center justify-between bg-white/[0.03] border border-white/[0.06] px-3.5 py-2.5 rounded-xl text-xs font-mono"
                  >
                    <span className="text-white font-semibold flex items-center gap-2">
                      <span className="text-amber-400">🎯</span> {p.username}
                    </span>
                    <span className="text-cyan-400/80 text-[11px] font-mono">{p.elo} ELO</span>
                  </div>
                ))}
              </div>
            )}

            <p className="text-xs text-amber-300/80 pt-2 border-t border-white/[0.06]">
              ⚠️ Hinweis: Startet das Turnier mit weniger als {tournament?.min_players || 4} Teilnehmern nach Ablauf der Anmeldezeit, wird es automatisch abgesagt.
            </p>
          </div>

          <div className="space-y-3 pt-2">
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

            {/* LÖSCHEN-BUTTON FÜR TURNIER-ERSTELLER */}
            {isOwner && (
              <button
                onClick={handleDeleteTournament}
                className="w-full py-3 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 font-mono text-xs font-bold uppercase tracking-wider rounded-xl transition-all cursor-pointer"
              >
                🗑 Turnier Als Ersteller Löschen
              </button>
            )}
          </div>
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