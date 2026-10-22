/* ------------------------------------------------------------------ */
/*  MATCH DETAIL PAGE - AERODART                                      */
/* ------------------------------------------------------------------ */

"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { motion } from "framer-motion";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import { loadMatch } from "@/lib/matchStorage";

function StatTile({
  label,
  value,
  tone = "text-white",
  accent = false,
}: {
  label: string;
  value: React.ReactNode;
  tone?: string;
  accent?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-4 text-center backdrop-blur-xl ${
        accent ? "border-cyan-400/30 bg-cyan-400/10" : "border-white/10 bg-black/40"
      }`}
    >
      <span className="block text-[10px] uppercase tracking-widest text-slate-400">{label}</span>
      <span className={`mt-1 block text-sm font-black tabular-nums ${tone}`}>{value}</span>
    </div>
  );
}

export default function MatchDetailPage() {
  const router = useRouter();
  const params = useParams();
  const rawId = (params?.matchId ?? params?.id) as string | string[] | undefined;
  const matchId = Array.isArray(rawId) ? rawId[0] : rawId;

  const [match, setMatch] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!matchId) return;
    let cancelled = false;
    (async () => {
      // Lädt aus localStorage UND Supabase (Spalte match_id) und nimmt die neuere Version
      const m = await loadMatch(decodeURIComponent(matchId));
      if (!cancelled) {
        setMatch(m);
        setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [matchId]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#02030a] text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="relative h-12 w-12">
            <span className="absolute inset-0 animate-ping rounded-full bg-cyan-400/30" />
            <span className="absolute inset-2 animate-spin rounded-full border-2 border-cyan-400/20 border-t-cyan-300" />
          </div>
          <span className="font-mono text-xs uppercase tracking-[0.3em] text-cyan-300">Lade Match-Details...</span>
        </div>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center gap-5 overflow-hidden bg-[#02030a] p-6 text-center text-white lg:pl-64">
        <Sidebar />
        <div className="pointer-events-none absolute -top-40 left-1/4 h-[600px] w-[600px] rounded-full bg-cyan-500/10 blur-[170px]" />
        <div className="relative z-10 flex flex-col items-center gap-4 rounded-3xl border border-white/10 bg-white/[0.03] px-8 py-10 backdrop-blur-2xl">
          <div className="grid h-14 w-14 place-items-center rounded-2xl border border-rose-500/30 bg-rose-500/10 text-2xl">🔍</div>
          <p className="font-mono text-sm text-slate-400">Match konnte nicht gefunden werden (ID: {matchId}).</p>
          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.96 }}
            onClick={() => router.push("/dashboard/matches")}
            className="cursor-pointer rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-3 text-xs font-black text-slate-950 shadow-[0_0_30px_rgba(34,211,238,0.35)]"
          >
            ← Zurück zur Historie
          </motion.button>
        </div>
      </div>
    );
  }

  const playersList: string[] = Array.isArray(match.players)
    ? match.players
    : [match.player1, match.player2].filter(Boolean);
  const isCompleted = match.status === "completed";
  const dateStr = match.createdAt
    ? new Date(match.createdAt).toLocaleDateString("de-DE", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Kürzlich";

  const playedLegs =
    match.totalLegsPlayed ||
    (match.legWins
      ? Object.values(match.legWins as Record<string, number>).reduce((a, b) => a + (b || 0), 0)
      : 0) ||
    1;

  const rows = playersList
    .map((p) => {
      const darts = match.totalDartsMatch?.[p] || 0;
      const points = match.totalPointsMatch?.[p] || 0;
      const chances = match.checkoutChances?.[p] || 0;
      const hits = match.checkoutHits?.[p] || 0;
      return {
        name: p,
        darts,
        legs: match.legWins?.[p] || 0,
        breaks: match.breaksCount?.[p] || 0,
        avg: darts > 0 ? ((points / darts) * 3).toFixed(2) : "0.00",
        checkout: chances > 0 ? `${((hits / chances) * 100).toFixed(0)}%` : "-",
        checkoutDetail: chances > 0 ? `${hits}/${chances}` : "",
        hi: match.statsHigh?.[p] || { s60: 0, s100: 0, s140: 0, s180: 0 },
      };
    })
    .sort((a, b) => b.legs - a.legs);

  const resumePath = `/dashboard/new-game/${match.mode === "bob" ? "bobs27" : "x01"}/${match.matchId}`;

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#02030a] pb-36 font-sans text-slate-100 selection:bg-cyan-400 selection:text-black lg:pl-64">
      <style>{`
        @keyframes md-aurora { 0%,100% { transform: translate(0,0) scale(1) } 33% { transform: translate(50px,-30px) scale(1.12) } 66% { transform: translate(-40px,25px) scale(.95) } }
        @keyframes md-shimmer { to { background-position: 200% center } }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important }
        }
      `}</style>

      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(148,163,184,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.08) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse at 50% 0%, black 20%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 0%, black 20%, transparent 75%)",
        }}
      />
      <div className="pointer-events-none absolute -top-40 left-1/4 h-[680px] w-[680px] rounded-full bg-cyan-500/15 blur-[170px]" style={{ animation: "md-aurora 20s ease-in-out infinite" }} />
      <div className="pointer-events-none absolute right-[-10%] top-1/4 h-[620px] w-[620px] rounded-full bg-indigo-600/15 blur-[170px]" style={{ animation: "md-aurora 25s ease-in-out infinite reverse" }} />
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,.6) 100%)" }} />

      <Sidebar />

      <header className="sticky top-0 z-40 flex items-center justify-between gap-4 border-b border-white/[0.08] bg-[#02030a]/60 px-6 py-4 shadow-[0_4px_30px_rgba(0,0,0,0.35)] backdrop-blur-3xl sm:px-8 sm:py-5">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.3em] text-cyan-400">AeroDart Archiv</span>
          <h1 className="font-mono text-lg font-black tracking-tight text-white sm:text-xl">MATCH DETAILS</h1>
        </div>
        <motion.button
          type="button"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => router.push("/dashboard/matches")}
          className="cursor-pointer rounded-2xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 font-mono text-xs font-bold text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.15)] backdrop-blur-xl transition-all hover:bg-cyan-500/20"
        >
          ← Zurück zur Historie
        </motion.button>
      </header>

      <main className="relative z-10 mx-auto max-w-4xl space-y-8 px-6 py-10">
        {/* Übersicht Karte */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="rounded-[1.75rem] bg-gradient-to-br from-cyan-400/50 via-white/[0.06] to-indigo-500/50 p-px shadow-[0_0_60px_rgba(34,211,238,0.15)]"
        >
          <div className="relative overflow-hidden rounded-[1.7rem] bg-[#070b14]/95 p-6 backdrop-blur-2xl sm:p-8">
            <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-cyan-500/10 blur-[90px]" />

            <div className="relative flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
              <div>
                <span className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
                  {match.startScore ? `X01 (${match.startScore})` : "Dart Match"}
                </span>
                <h2
                  className="mt-1 bg-clip-text text-2xl font-black text-transparent sm:text-3xl"
                  style={{
                    backgroundImage: "linear-gradient(90deg,#fff,#a5f3fc,#fff)",
                    backgroundSize: "200% auto",
                    animation: "md-shimmer 8s linear infinite",
                  }}
                >
                  {playersList.join(" vs. ")}
                </h2>
              </div>
              <div className="text-right font-mono text-xs text-slate-400">{dateStr}</div>
            </div>

            <div className="relative mt-5 grid grid-cols-2 gap-3 font-mono sm:grid-cols-4">
              <StatTile
                label="Status"
                value={isCompleted ? "Beendet" : "Laufend"}
                tone={isCompleted ? "text-emerald-400" : "text-amber-400"}
              />
              <StatTile label="Sieger" value={match.winner || "-"} tone="text-amber-400" />
              <StatTile label="Gespielte Legs" value={playedLegs} tone="text-cyan-300" />
              <StatTile label="Checkout Modus" value={match.checkoutMode || "Double Out"} tone="text-slate-200" />
            </div>

            {!isCompleted && (
              <motion.button
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => router.push(resumePath)}
                className="relative mt-5 w-full cursor-pointer rounded-2xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 py-3.5 text-xs font-black uppercase tracking-[0.18em] text-slate-950 shadow-[0_0_40px_rgba(34,211,238,0.35)]"
              >
                Match fortsetzen ➔
              </motion.button>
            )}
          </div>
        </motion.div>

        {/* Spieler Statistiken */}
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <h3 className="font-mono text-[11px] font-black uppercase tracking-[0.22em] text-cyan-300">
              Spieler-Statistiken im Match
            </h3>
            <span className="h-px flex-1 bg-gradient-to-r from-cyan-400/30 to-transparent" />
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {rows.map((r, i) => {
              const isWinner = isCompleted && match.winner === r.name;
              return (
                <motion.div
                  key={r.name}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 * i + 0.15, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  className={`relative space-y-4 overflow-hidden rounded-3xl border p-6 backdrop-blur-2xl ${
                    isWinner
                      ? "border-amber-400/40 bg-amber-400/[0.05] shadow-[0_0_40px_rgba(251,191,36,0.12)]"
                      : "border-white/10 bg-white/[0.035]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                    <span className="truncate text-base font-bold uppercase text-white">
                      {isWinner ? "🏆 " : ""}
                      {r.name}
                    </span>
                    <span className="shrink-0 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono text-xs font-bold text-cyan-300">
                      Legs: {r.legs} {r.breaks > 0 ? `| ⚡ Breaks: ${r.breaks}` : ""}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3 font-mono text-xs">
                    <div className="rounded-xl border border-white/5 bg-black/40 p-3">
                      <span className="block text-[10px] text-slate-500">Match Average</span>
                      <span className="text-lg font-black tabular-nums text-white">{r.avg}</span>
                    </div>
                    <div className="rounded-xl border border-white/5 bg-black/40 p-3">
                      <span className="block text-[10px] text-slate-500">Gesamt Darts</span>
                      <span className="text-lg font-black tabular-nums text-white">{r.darts}</span>
                    </div>
                    <div className="rounded-xl border border-white/5 bg-black/40 p-3">
                      <span className="block text-[10px] text-slate-500">Checkout</span>
                      <span className="text-lg font-black tabular-nums text-emerald-300">{r.checkout}</span>
                      {r.checkoutDetail && <span className="block text-[9px] text-slate-500">{r.checkoutDetail}</span>}
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <span className="block font-mono text-[10px] uppercase tracking-widest text-slate-500">
                      Highscores & Aufnahmen
                    </span>
                    <div className="grid grid-cols-4 gap-2 text-center font-mono text-xs">
                      <div className="rounded-lg border border-white/5 bg-black/30 p-2">
                        <span className="block text-[10px] text-slate-500">60+</span>
                        <span className="font-bold text-white">{r.hi.s60 || 0}</span>
                      </div>
                      <div className="rounded-lg border border-white/5 bg-black/30 p-2">
                        <span className="block text-[10px] text-slate-500">100+</span>
                        <span className="font-bold text-blue-400">{r.hi.s100 || 0}</span>
                      </div>
                      <div className="rounded-lg border border-white/5 bg-black/30 p-2">
                        <span className="block text-[10px] text-slate-500">140+</span>
                        <span className="font-bold text-indigo-400">{r.hi.s140 || 0}</span>
                      </div>
                      <div className="rounded-lg border border-cyan-400/30 bg-cyan-400/10 p-2 shadow-[0_0_18px_rgba(34,211,238,0.15)]">
                        <span className="block text-[10px] text-cyan-300">180er</span>
                        <span className="font-bold text-cyan-300">{r.hi.s180 || 0}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Leg-Verlauf */}
        {Array.isArray(match.legsLog) && match.legsLog.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <h3 className="font-mono text-[11px] font-black uppercase tracking-[0.22em] text-cyan-300">Leg-Verlauf</h3>
              <span className="h-px flex-1 bg-gradient-to-r from-cyan-400/30 to-transparent" />
            </div>
            <div className="space-y-2">
              {match.legsLog.map((l: any) => (
                <div
                  key={l.leg}
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-3 font-mono text-xs backdrop-blur-xl"
                >
                  <span className="text-slate-400">Leg {l.leg}</span>
                  <span className="font-bold text-white">{l.winner}</span>
                  <span className="text-cyan-300">{l.darts} Darts</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <div className="lg:hidden">
        <BottomNav />
      </div>
    </div>
  );
}
