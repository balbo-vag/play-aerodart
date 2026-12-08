"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import BottomNav from "@/components/BottomNav";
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
      <div className="flex min-h-screen items-center justify-center bg-[#05070f] text-slate-300">
        <div className="flex flex-col items-center gap-4">
          <span className="h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-cyan-400 motion-reduce:animate-none" />
          <span className="text-sm font-medium tracking-wide">Lade Online-Lobby...</span>
        </div>
      </div>
    );
  }

  const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070f]";
  const chip =
    "rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-slate-300";
  const segment = (active: boolean) =>
    `cursor-pointer rounded-xl px-2 py-2.5 text-sm font-semibold transition-colors ${focusRing} ${
      active
        ? "bg-white text-slate-950 shadow-[0_6px_20px_-8px_rgba(255,255,255,0.5)]"
        : "text-slate-400 hover:bg-white/[0.06] hover:text-white"
    }`;
  const sectionLabel = "text-sm font-semibold text-slate-200";
  const sectionHint = "text-xs text-slate-500";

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

      <Sidebar />

      <main className="relative z-10 mx-auto max-w-6xl space-y-8 px-5 py-8 sm:px-8 sm:py-12">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="space-y-4">
            <Link
              href="/dashboard"
              className={`inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-slate-400 transition-colors hover:border-white/20 hover:text-white ${focusRing}`}
            >
              ← Zurück zum Dashboard
            </Link>
            <div>
              <h1 className="flex items-center gap-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/[0.06] text-2xl ring-1 ring-white/10">🌐</span>
                Online Matchmaking
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-400">
                Wähle deine Regeln & finde live einen passenden Gegner
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] py-2 pl-2 pr-4 backdrop-blur-xl">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-400 text-sm font-bold text-slate-950">
                {username.charAt(0).toUpperCase()}
              </span>
              <div className="leading-tight">
                <div className="text-sm font-semibold text-white">{username}</div>
                <div className="text-xs tabular-nums text-slate-400">{userElo} ELO</div>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] px-4 py-3 backdrop-blur-xl">
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:animate-none" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
              </span>
              <span className="text-sm">
                <span className="font-semibold tabular-nums text-white">{playersInQueue}</span>{" "}
                <span className="text-slate-400">in der Queue</span>
              </span>
            </div>
          </div>
        </motion.header>

        {error && (
          <div role="alert" className="flex items-start gap-3 rounded-2xl border border-rose-500/25 bg-rose-500/[0.08] px-4 py-3.5 text-sm text-rose-200">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-rose-400" />
            {error}
          </div>
        )}

        {statusNotice && (
          <div role="status" className="flex items-start gap-3 rounded-2xl border border-amber-400/25 bg-amber-400/[0.08] px-4 py-3.5 text-sm text-amber-200">
            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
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
              className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[#0a0e1a]/90 px-6 py-12 text-center backdrop-blur-2xl sm:py-16"
            >
              {/* Dartscheiben-Radar */}
              <div className="relative mx-auto h-48 w-48">
                <div
                  className="absolute inset-0 rounded-full ring-1 ring-white/10"
                  style={{
                    background:
                      "repeating-conic-gradient(from 9deg, rgba(255,255,255,0.06) 0deg 18deg, transparent 18deg 36deg)",
                  }}
                />
                <div className="absolute inset-[16%] rounded-full border border-white/10" />
                <div className="absolute inset-[32%] rounded-full border border-white/10" />
                <div
                  className="absolute inset-0 animate-[spin_2.6s_linear_infinite] rounded-full motion-reduce:animate-none"
                  style={{ background: "conic-gradient(from 0deg, rgba(34,211,238,0.5), rgba(99,102,241,0.15) 60deg, transparent 90deg)" }}
                />
                <div className="absolute inset-[42%] rounded-full bg-emerald-500 ring-4 ring-[#0a0e1a]" />
                <div className="absolute inset-[46%] rounded-full bg-rose-500 shadow-[0_0_24px_rgba(244,63,94,0.7)]" />
              </div>

              <div className="mt-8 space-y-2">
                <h2 className="text-xl font-semibold text-white">Suche nach Gegner...</h2>
                <div className="text-5xl font-bold tabular-nums tracking-tight text-white">
                  {formatTimer(searchSeconds)}
                </div>
              </div>

              <div className="mx-auto mt-7 flex max-w-lg flex-wrap justify-center gap-2">
                <span className={chip}>{startScore}</span>
                <span className={chip}>First to {legsToWin}</span>
                <span className={chip}>{IN_MODES.find((m) => m.value === inMode)?.label}</span>
                <span className={chip}>{OUT_MODES.find((m) => m.value === outMode)?.label}</span>
                <span className="rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-200">
                  {ranked ? "Rangliste (ELO)" : "Unranked"}
                </span>
              </div>

              <button
                type="button"
                onClick={handleCancelSearch}
                className={`mt-9 cursor-pointer rounded-full border border-white/15 bg-white/[0.04] px-7 py-3 text-sm font-semibold text-slate-200 transition-colors hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-200 ${focusRing}`}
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
              className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]"
            >
              {/* Einstellungen */}
              <div className="space-y-8 rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl sm:p-8">
                {/* Spielmodus */}
                <div className="space-y-3">
                  <label className={sectionLabel}>Spielmodus</label>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <button
                      type="button"
                      aria-pressed={ranked}
                      onClick={() => setRanked(true)}
                      className={`group relative cursor-pointer overflow-hidden rounded-2xl border p-5 text-left transition-colors ${focusRing} ${
                        ranked
                          ? "border-indigo-400/60 bg-gradient-to-br from-indigo-500/25 to-indigo-500/[0.04]"
                          : "border-white/[0.08] bg-white/[0.02] hover:border-white/20"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-2xl">🏆</span>
                        <span className={`h-4 w-4 rounded-full border-2 ${ranked ? "border-indigo-300 bg-indigo-300 shadow-[inset_0_0_0_3px_#0a0e1a]" : "border-white/20"}`} />
                      </div>
                      <div className="mt-4 text-base font-semibold text-white">Rangliste</div>
                      <div className="mt-1 text-sm text-slate-400">Zählt für dein ELO-Rating</div>
                    </button>
                    <button
                      type="button"
                      aria-pressed={!ranked}
                      onClick={() => setRanked(false)}
                      className={`group relative cursor-pointer overflow-hidden rounded-2xl border p-5 text-left transition-colors ${focusRing} ${
                        !ranked
                          ? "border-cyan-400/60 bg-gradient-to-br from-cyan-500/20 to-cyan-500/[0.03]"
                          : "border-white/[0.08] bg-white/[0.02] hover:border-white/20"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-2xl">🎯</span>
                        <span className={`h-4 w-4 rounded-full border-2 ${!ranked ? "border-cyan-300 bg-cyan-300 shadow-[inset_0_0_0_3px_#0a0e1a]" : "border-white/20"}`} />
                      </div>
                      <div className="mt-4 text-base font-semibold text-white">Freundschaftsspiel</div>
                      <div className="mt-1 text-sm text-slate-400">Ohne ELO-Wertung</div>
                    </button>
                  </div>
                </div>

                {/* Start-Score */}
                <div className="space-y-3">
                  <label className={sectionLabel}>Start-Score</label>
                  <div className="grid grid-cols-3 gap-3">
                    {SCORE_OPTIONS.map((score) => (
                      <button
                        type="button"
                        key={score}
                        aria-pressed={startScore === score}
                        onClick={() => setStartScore(score)}
                        className={`cursor-pointer rounded-2xl border py-5 text-3xl font-bold tabular-nums tracking-tight transition-colors ${focusRing} ${
                          startScore === score
                            ? "border-cyan-300 bg-cyan-400 text-slate-950 shadow-[0_12px_40px_-12px_rgba(34,211,238,0.7)]"
                            : "border-white/[0.08] bg-white/[0.02] text-slate-300 hover:border-white/20 hover:text-white"
                        }`}
                      >
                        {score}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Legs */}
                <div className="space-y-3">
                  <label className={sectionLabel}>Match-Länge (Legs)</label>
                  <div className="grid grid-cols-2 gap-1 rounded-2xl bg-white/[0.03] p-1 ring-1 ring-white/[0.06] sm:grid-cols-4">
                    {LEGS_OPTIONS.map((opt) => (
                      <button
                        type="button"
                        key={opt.value}
                        aria-pressed={legsToWin === opt.value}
                        onClick={() => setLegsToWin(opt.value)}
                        className={`${segment(legsToWin === opt.value)} py-3`}
                      >
                        <div>{opt.label}</div>
                        <div className="mt-0.5 text-xs font-medium text-slate-500">{opt.sub}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* In / Out */}
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  <div className="space-y-3">
                    <label className={sectionLabel}>Check-In Modus</label>
                    <div className="grid grid-cols-3 gap-1 rounded-2xl bg-white/[0.03] p-1 ring-1 ring-white/[0.06]">
                      {IN_MODES.map((m) => (
                        <button
                          type="button"
                          key={m.value}
                          aria-pressed={inMode === m.value}
                          onClick={() => setInMode(m.value)}
                          className={segment(inMode === m.value)}
                        >
                          {m.label.replace(" In", "")}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-3">
                    <label className={sectionLabel}>Check-Out Modus</label>
                    <div className="grid grid-cols-3 gap-1 rounded-2xl bg-white/[0.03] p-1 ring-1 ring-white/[0.06]">
                      {OUT_MODES.map((m) => (
                        <button
                          type="button"
                          key={m.value}
                          aria-pressed={outMode === m.value}
                          onClick={() => setOutMode(m.value)}
                          className={segment(outMode === m.value)}
                        >
                          {m.label.replace(" Out", "")}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Zusammenfassung + Start */}
              <aside className="lg:sticky lg:top-8 lg:self-start">
                <div className="space-y-5 rounded-[2rem] border border-white/[0.08] bg-gradient-to-b from-white/[0.06] to-white/[0.01] p-6 backdrop-blur-2xl">
                  <div className="flex items-baseline justify-between">
                    <span className={sectionLabel}>Dein Match</span>
                    <span className={sectionHint}>{ranked ? "Rangliste (ELO)" : "Unranked"}</span>
                  </div>

                  <div className="text-6xl font-bold tabular-nums tracking-tighter text-white">{startScore}</div>

                  <dl className="divide-y divide-white/[0.06] text-sm">
                    <div className="flex justify-between py-2.5">
                      <dt className="text-slate-500">Legs</dt>
                      <dd className="font-medium text-slate-200">First to {legsToWin}</dd>
                    </div>
                    <div className="flex justify-between py-2.5">
                      <dt className="text-slate-500">Check-In</dt>
                      <dd className="font-medium text-slate-200">{IN_MODES.find((m) => m.value === inMode)?.label}</dd>
                    </div>
                    <div className="flex justify-between py-2.5">
                      <dt className="text-slate-500">Check-Out</dt>
                      <dd className="font-medium text-slate-200">{OUT_MODES.find((m) => m.value === outMode)?.label}</dd>
                    </div>
                  </dl>

                  {matchingInQueue > 0 && (
                    <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.08] px-4 py-3 text-sm text-emerald-200">
                      <span>⚡</span>
                      <span>{matchingInQueue} Spieler mit exakt diesen Einstellungen wartet gerade!</span>
                    </div>
                  )}

                  <motion.button
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    type="button"
                    onClick={handleStartSearch}
                    className={`w-full cursor-pointer rounded-2xl bg-white py-4 text-base font-semibold text-slate-950 shadow-[0_16px_40px_-14px_rgba(255,255,255,0.55)] transition-colors hover:bg-cyan-300 ${focusRing}`}
                  >
                    Gegner suchen →
                  </motion.button>
                </div>
              </aside>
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#02030a]/80 p-4 backdrop-blur-lg"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="found-match-title"
              initial={{ scale: 0.94, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.94, y: 20 }}
              className="w-full max-w-lg overflow-hidden rounded-[2rem] border border-white/10 bg-[#0a0e1a] shadow-[0_40px_120px_-30px_rgba(34,211,238,0.35)]"
            >
              <div className="space-y-6 p-7 text-center">
                <div id="found-match-title" className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3.5 py-1 text-xs font-semibold text-cyan-200">
                  🎯 Gegner gefunden
                </div>

                <p className="text-sm text-slate-400">Möchtest du gegen diesen Spieler antreten?</p>

                {/* Versus */}
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                  <div className="min-w-0 rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/[0.06]">
                    <div className="truncate text-base font-semibold text-slate-300">{username}</div>
                    <div className="mt-0.5 text-xs tabular-nums text-slate-500">{userElo} ELO</div>
                  </div>
                  <span className="text-sm font-bold text-slate-600">vs</span>
                  <div className="min-w-0 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-cyan-400/10 p-4 ring-1 ring-cyan-400/30">
                    <div className="truncate text-lg font-bold text-white">{foundMatch.opponentName}</div>
                    <div className="mt-0.5 text-xs font-semibold tabular-nums text-cyan-200">{foundMatch.opponentElo} ELO</div>
                  </div>
                </div>

                <div className="flex flex-wrap justify-center gap-2">
                  <span className={chip}>{startScore}</span>
                  <span className={chip}>First to {legsToWin}</span>
                  <span className={chip}>{outMode.toUpperCase()} OUT</span>
                </div>
              </div>

              <div className="border-t border-white/[0.06] bg-white/[0.02] p-5">
                {hasAccepted ? (
                  <div role="status" className="flex items-center justify-center gap-2.5 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.08] py-3.5 text-sm text-emerald-200">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-300/30 border-t-emerald-300 motion-reduce:animate-none" />
                    ✓ Angenommen – warte auf Bestätigung von {foundMatch.opponentName}...
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={handleDeclineAndContinue}
                      className={`cursor-pointer rounded-2xl border border-white/15 bg-transparent py-3.5 text-sm font-semibold text-slate-300 transition-colors hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-200 ${focusRing}`}
                    >
                      Weitersuchen
                    </button>
                    <button
                      type="button"
                      onClick={handleAcceptMatch}
                      className={`cursor-pointer rounded-2xl bg-cyan-400 py-3.5 text-sm font-semibold text-slate-950 shadow-[0_12px_32px_-10px_rgba(34,211,238,0.8)] transition-colors hover:bg-cyan-300 ${focusRing}`}
                    >
                      Annehmen
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* BottomNav nur auf Mobile anzeigen */}
      <div className="lg:hidden">
        <BottomNav />
      </div>
    </div>
  );
}
