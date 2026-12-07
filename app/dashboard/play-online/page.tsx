"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import Sidebar from "@/components/Sidebar";
import { supabase } from "@/lib/supabase";

const SCORE_OPTIONS = [301, 501, 701] as const;
const LEGS_OPTIONS = [
  { value: 1, label: "1 Leg", sub: "Quick" },
  { value: 2, label: "First to 2", sub: "Bo3" },
  { value: 3, label: "First to 3", sub: "Bo5" },
  { value: 5, label: "First to 5", sub: "Bo9" },
] as const;

const IN_MODES = [
  { value: "straight", label: "Straight In" },
  { value: "double", label: "Double In" },
  { value: "master", label: "Master In" },
] as const;

const OUT_MODES = [
  { value: "straight", label: "Straight Out" },
  { value: "double", label: "Double Out" },
  { value: "master", label: "Master Out" },
] as const;

type FoundMatch = {
  matchId: string;
  opponentName: string;
  opponentElo: number;
};

export default function PlayOnlinePage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [username, setUsername] = useState("Spieler");
  const [userElo, setUserElo] = useState<number>(1000);

  const [startScore, setStartScore] = useState<number>(501);
  const [legsToWin, setLegsToWin] = useState<number>(3);
  const [inMode, setInMode] = useState<string>("straight");
  const [outMode, setOutMode] = useState<string>("double");
  const [ranked, setRanked] = useState<boolean>(true);

  const [isSearching, setIsSearching] = useState(false);
  const [searchSeconds, setSearchSeconds] = useState(0);
  const [playersInQueue, setPlayersInQueue] = useState<number>(0);
  const [matchingInQueue, setMatchingInQueue] = useState<number>(0);

  // Pop-Up States
  const [foundMatch, setFoundMatch] = useState<FoundMatch | null>(null);
  const [hasAccepted, setHasAccepted] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isSearchingRef = useRef(false);
  const userIdRef = useRef<string | null>(null);
  const declinedBySelfRef = useRef(false);

  useEffect(() => {
    isSearchingRef.current = isSearching;
  }, [isSearching]);

  const refreshQueueStats = async (
    sScore = startScore,
    sLegs = legsToWin,
    sIn = inMode,
    sOut = outMode,
    sRanked = ranked
  ) => {
    const { data } = await supabase
      .from("matchmaking_queue")
      .select("user_id, start_score, legs_to_win, in_mode, out_mode, ranked");

    if (data) {
      setPlayersInQueue(data.length);
      const exactMatches = data.filter(
        (q) =>
          q.user_id !== userIdRef.current &&
          q.start_score === sScore &&
          q.legs_to_win === sLegs &&
          q.in_mode === sIn &&
          q.out_mode === sOut &&
          q.ranked === sRanked
      ).length;
      setMatchingInQueue(exactMatches);
    }
  };

  useEffect(() => {
    async function init() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        router.push("/login");
        return;
      }

      setUserId(session.user.id);
      userIdRef.current = session.user.id;

      const { data: profile } = await supabase
        .from("profiles")
        .select("username, elo")
        .eq("id", session.user.id)
        .maybeSingle();

      if (profile?.username) setUsername(profile.username);
      if (profile?.elo) setUserElo(Number(profile.elo));

      await refreshQueueStats();
      setLoading(false);
    }

    init();

    return () => {
      if (isSearchingRef.current && userIdRef.current) {
        supabase
          .from("matchmaking_queue")
          .delete()
          .eq("user_id", userIdRef.current)
          .then();
      }
    };
  }, [router]);

  useEffect(() => {
    if (!loading) {
      refreshQueueStats(startScore, legsToWin, inMode, outMode, ranked);
    }
  }, [startScore, legsToWin, inMode, outMode, ranked, loading]);

  // Realtime: Queue-Zähler & neues Match für Spieler 1
  useEffect(() => {
    if (!userId) return;

    const queueChannel = supabase
      .channel("online-queue-stats")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "matchmaking_queue" },
        () => {
          refreshQueueStats(startScore, legsToWin, inMode, outMode, ranked);
        }
      )
      .subscribe();

    const matchChannel = supabase
      .channel(`online-match-for-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "online_matches",
          filter: `player1_id=eq.${userId}`,
        },
        (payload) => {
          const match = payload.new as any;
          if (!match?.id) return;

          setIsSearching(false);
          setHasAccepted(false);
          declinedBySelfRef.current = false;
          setFoundMatch({
            matchId: match.id,
            opponentName: match.player2_username || "Gegner",
            opponentElo: match.player2_elo || 1000,
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(queueChannel);
      supabase.removeChannel(matchChannel);
    };
  }, [userId, startScore, legsToWin, inMode, outMode, ranked]);

  // Realtime: Auf Antwort des Gegners im Pop-Up warten
  useEffect(() => {
    if (!foundMatch) return;

    const statusChannel = supabase
      .channel(`match-ready-${foundMatch.matchId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "online_matches",
          filter: `id=eq.${foundMatch.matchId}`,
        },
        (payload) => {
          const updated = payload.new as any;
          if (updated.status === "active") {
            router.push(`/dashboard/play-online/${foundMatch.matchId}`);
          } else if (updated.status === "declined") {
            setFoundMatch(null);
            setHasAccepted(false);
            if (!declinedBySelfRef.current) {
              setStatusNotice("Der Gegner hat abgelehnt – wir suchen automatisch weiter...");
              handleStartSearch();
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(statusChannel);
    };
  }, [foundMatch, router]);

  // Timer
  useEffect(() => {
    if (!isSearching) {
      setSearchSeconds(0);
      return;
    }
    const timer = setInterval(() => setSearchSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [isSearching]);

  const handleStartSearch = async () => {
    setError(null);
    setIsSearching(true);
    setHasAccepted(false);
    declinedBySelfRef.current = false;

    const { data, error: rpcError } = await supabase.rpc("join_matchmaking_queue", {
      p_start_score: startScore,
      p_legs_to_win: legsToWin,
      p_in_mode: inMode,
      p_out_mode: outMode,
      p_ranked: ranked,
    });

    if (rpcError) {
      console.error("Matchmaking-Fehler:", rpcError);
      setIsSearching(false);
      setError("Fehler beim Starten der Suche. Bitte versuche es erneut.");
      return;
    }

    if (data?.matched && data?.match_id) {
      setIsSearching(false);
      setStatusNotice(null);
      setFoundMatch({
        matchId: data.match_id,
        opponentName: data.opponent_username || "Gegner",
        opponentElo: data.opponent_elo || 1000,
      });
    }
  };

  const handleCancelSearch = async () => {
    setIsSearching(false);
    setStatusNotice(null);
    if (userId) {
      await supabase.from("matchmaking_queue").delete().eq("user_id", userId);
    }
  };

  const handleAcceptMatch = async () => {
    if (!foundMatch) return;
    setHasAccepted(true);

    const { data } = await supabase.rpc("respond_to_match", {
      p_match_id: foundMatch.matchId,
      p_accept: true,
    });

    if (data?.status === "active") {
      router.push(`/dashboard/play-online/${foundMatch.matchId}`);
    }
  };

  const handleDeclineAndContinue = async () => {
    if (!foundMatch) return;
    declinedBySelfRef.current = true;
    const matchId = foundMatch.matchId;

    setFoundMatch(null);
    setHasAccepted(false);

    await supabase.rpc("respond_to_match", {
      p_match_id: matchId,
      p_accept: false,
    });

    setStatusNotice("Gegner übersprungen – suche nach einem neuen Gegner...");
    handleStartSearch();
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60).toString().padStart(2, "0");
    const s = (sec % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#02030a] font-mono text-xs uppercase tracking-[0.3em] text-slate-300">
        Lade Online-Lobby...
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#02030a] pb-16 font-sans text-slate-100 selection:bg-cyan-400 selection:text-black lg:pl-64">
      <div className="pointer-events-none absolute -top-40 left-1/4 h-[600px] w-[600px] rounded-full bg-indigo-600/15 blur-[170px]" />
      <div className="pointer-events-none absolute right-[-10%] bottom-0 h-[550px] w-[550px] rounded-full bg-cyan-500/15 blur-[170px]" />

      <Sidebar />

      <main className="relative z-10 mx-auto max-w-4xl space-y-7 px-6 py-8 sm:py-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <Link
              href="/dashboard"
              className="mb-3 inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-400 hover:text-cyan-300 transition-colors"
            >
              ← Zurück zum Dashboard
            </Link>
            <h1 className="flex items-center gap-3 font-mono text-3xl font-black tracking-tight text-white">
              <span>🌐</span>
              <span className="bg-gradient-to-r from-white via-indigo-300 to-cyan-300 bg-clip-text text-transparent">
                ONLINE MATCHMAKING
              </span>
            </h1>
            <p className="mt-1 font-mono text-xs text-slate-400">
              Wähle deine Regeln & finde live einen passenden Gegner ({username} · {userElo} ELO)
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-2.5 backdrop-blur-xl">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </span>
            <div className="font-mono text-xs">
              <span className="font-bold text-white">{playersInQueue}</span>{" "}
              <span className="text-slate-400">in der Queue</span>
            </div>
          </div>
        </motion.div>

        {error && (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 font-mono text-xs text-rose-300">
            {error}
          </div>
        )}

        {statusNotice && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 font-mono text-xs text-amber-300">
            {statusNotice}
          </div>
        )}

        <AnimatePresence mode="wait">
          {isSearching ? (
            <motion.section
              key="searching"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="rounded-3xl border border-indigo-400/35 bg-[#070b14]/95 p-10 text-center shadow-[0_0_50px_rgba(99,102,241,0.18)] backdrop-blur-2xl space-y-6"
            >
              <div className="mx-auto relative flex h-24 w-24 items-center justify-center">
                <span className="absolute inset-0 rounded-full border-2 border-indigo-500/30 animate-ping" />
                <span className="absolute inset-2 rounded-full border-2 border-t-cyan-400 border-r-indigo-400 border-b-transparent border-l-transparent animate-spin" />
                <span className="text-3xl">🎯</span>
              </div>

              <div className="space-y-1.5">
                <h2 className="font-mono text-xl font-black uppercase tracking-wider text-white">
                  Suche nach Gegner...
                </h2>
                <div className="font-mono text-2xl font-bold tabular-nums text-cyan-300">
                  {formatTimer(searchSeconds)}
                </div>
              </div>

              <div className="mx-auto flex max-w-md flex-wrap justify-center gap-2 font-mono text-[11px]">
                <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-slate-300">{startScore}</span>
                <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-slate-300">First to {legsToWin}</span>
                <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-slate-300">{IN_MODES.find((m) => m.value === inMode)?.label}</span>
                <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1 text-slate-300">{OUT_MODES.find((m) => m.value === outMode)?.label}</span>
                <span className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-indigo-300">{ranked ? "Rangliste (ELO)" : "Unranked"}</span>
              </div>

              <button
                type="button"
                onClick={handleCancelSearch}
                className="cursor-pointer rounded-2xl border border-rose-500/40 bg-rose-500/15 px-8 py-3 font-mono text-xs font-bold uppercase tracking-wider text-rose-300 transition-all hover:bg-rose-500/25"
              >
                Suche abbrechen
              </button>
            </motion.section>
          ) : (
            <motion.section
              key="config"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="rounded-3xl bg-gradient-to-br from-white/[0.12] via-white/[0.03] to-indigo-500/20 p-px shadow-2xl"
            >
              <div className="space-y-6 rounded-[1.45rem] bg-[#070b14]/95 p-6 sm:p-8 backdrop-blur-2xl">
                {/* Spielmodus */}
                <div className="space-y-2.5">
                  <label className="block font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Spielmodus</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setRanked(true)}
                      className={`cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                        ranked ? "border-indigo-400 bg-indigo-500/20 shadow-[0_0_25px_rgba(99,102,241,0.25)]" : "border-white/10 bg-black/30 hover:border-white/20"
                      }`}
                    >
                      <div className="font-mono text-xs font-black uppercase text-white">🏆 Rangliste</div>
                      <div className="mt-1 text-[11px] text-slate-400">Zählt für dein ELO-Rating</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRanked(false)}
                      className={`cursor-pointer rounded-2xl border p-4 text-left transition-all ${
                        !ranked ? "border-cyan-400 bg-cyan-500/20 shadow-[0_0_25px_rgba(34,211,238,0.25)]" : "border-white/10 bg-black/30 hover:border-white/20"
                      }`}
                    >
                      <div className="font-mono text-xs font-black uppercase text-white">🎯 Freundschaftsspiel</div>
                      <div className="mt-1 text-[11px] text-slate-400">Ohne ELO-Wertung</div>
                    </button>
                  </div>
                </div>

                {/* Start-Score */}
                <div className="space-y-2.5">
                  <label className="block font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Start-Score</label>
                  <div className="grid grid-cols-3 gap-3">
                    {SCORE_OPTIONS.map((score) => (
                      <button
                        type="button"
                        key={score}
                        onClick={() => setStartScore(score)}
                        className={`cursor-pointer rounded-2xl border py-3.5 font-mono text-base font-black transition-all ${
                          startScore === score ? "border-cyan-400 bg-cyan-400 text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.35)]" : "border-white/10 bg-black/30 text-slate-300 hover:border-white/25 hover:text-white"
                        }`}
                      >
                        {score}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Legs */}
                <div className="space-y-2.5">
                  <label className="block font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Match-Länge (Legs)</label>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {LEGS_OPTIONS.map((opt) => (
                      <button
                        type="button"
                        key={opt.value}
                        onClick={() => setLegsToWin(opt.value)}
                        className={`cursor-pointer rounded-2xl border p-3 text-center transition-all ${
                          legsToWin === opt.value ? "border-cyan-400 bg-cyan-500/20 text-white shadow-[0_0_20px_rgba(34,211,238,0.2)]" : "border-white/10 bg-black/30 text-slate-400 hover:border-white/25 hover:text-white"
                        }`}
                      >
                        <div className="font-mono text-xs font-bold">{opt.label}</div>
                        <div className="mt-0.5 font-mono text-[10px] text-slate-400">{opt.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* In / Out */}
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="space-y-2.5">
                    <label className="block font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Check-In Modus</label>
                    <div className="grid grid-cols-3 gap-2">
                      {IN_MODES.map((m) => (
                        <button
                          type="button"
                          key={m.value}
                          onClick={() => setInMode(m.value)}
                          className={`cursor-pointer rounded-xl border px-2 py-2.5 font-mono text-[11px] font-bold transition-all ${
                            inMode === m.value ? "border-indigo-400 bg-indigo-500/25 text-white" : "border-white/10 bg-black/30 text-slate-400 hover:text-white"
                          }`}
                        >
                          {m.label.replace(" In", "")}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    <label className="block font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Check-Out Modus</label>
                    <div className="grid grid-cols-3 gap-2">
                      {OUT_MODES.map((m) => (
                        <button
                          type="button"
                          key={m.value}
                          onClick={() => setOutMode(m.value)}
                          className={`cursor-pointer rounded-xl border px-2 py-2.5 font-mono text-[11px] font-bold transition-all ${
                            outMode === m.value ? "border-indigo-400 bg-indigo-500/25 text-white" : "border-white/10 bg-black/30 text-slate-400 hover:text-white"
                          }`}
                        >
                          {m.label.replace(" Out", "")}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="border-t border-white/[0.08] pt-5 space-y-3">
                  {matchingInQueue > 0 && (
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-center font-mono text-xs text-emerald-300">
                      ⚡ {matchingInQueue} Spieler mit exakt diesen Einstellungen wartet gerade!
                    </div>
                  )}

                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={handleStartSearch}
                    className="w-full cursor-pointer rounded-2xl bg-gradient-to-r from-indigo-500 via-cyan-400 to-indigo-500 py-4 font-mono text-sm font-black uppercase tracking-widest text-slate-950 shadow-[0_0_35px_rgba(34,211,238,0.35)] transition-all hover:brightness-110"
                  >
                    Gegner suchen →
                  </motion.button>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* POP-UP: GEGNER GEFUNDEN (ANNEHMEN ODER WEITERSUCHEN) */}
      <AnimatePresence>
        {foundMatch && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.92, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: 20 }}
              className="w-full max-w-md rounded-3xl border border-cyan-400/35 bg-[#070b14] p-7 text-center shadow-[0_0_60px_rgba(34,211,238,0.25)] space-y-6"
            >
              <div className="inline-flex rounded-full border border-cyan-400/35 bg-cyan-500/15 px-3.5 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-cyan-300">
                🎯 Gegner gefunden
              </div>

              <div className="space-y-1">
                <p className="text-xs text-slate-400">Möchtest du gegen diesen Spieler antreten?</p>
                <div className="pt-2 text-2xl font-black text-white">{foundMatch.opponentName}</div>
                <div className="font-mono text-xs font-bold text-indigo-300">{foundMatch.opponentElo} ELO</div>
              </div>

              <div className="flex flex-wrap justify-center gap-2 font-mono text-[11px]">
                <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-slate-300">{startScore}</span>
                <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-slate-300">First to {legsToWin}</span>
                <span className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-slate-300">{outMode.toUpperCase()} OUT</span>
              </div>

              {hasAccepted ? (
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 py-3.5 font-mono text-xs text-emerald-300">
                  ✓ Angenommen – warte auf Bestätigung von {foundMatch.opponentName}...
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleDeclineAndContinue}
                    className="cursor-pointer rounded-2xl border border-white/15 bg-white/5 py-3.5 font-mono text-xs font-bold uppercase text-slate-300 hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-300 transition-all"
                  >
                    Weitersuchen
                  </button>
                  <button
                    type="button"
                    onClick={handleAcceptMatch}
                    className="cursor-pointer rounded-2xl bg-cyan-400 py-3.5 font-mono text-xs font-black uppercase text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.4)] hover:bg-cyan-300 transition-all"
                  >
                    Annehmen
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}