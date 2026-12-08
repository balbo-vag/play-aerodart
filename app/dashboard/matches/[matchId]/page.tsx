/* ------------------------------------------------------------------ */
/*  MATCH DETAIL PAGE - AERODART                                      */
/* ------------------------------------------------------------------ */

"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import { motion } from "framer-motion";
import Sidebar from "@/components/Sidebar";
import BottomNav from "@/components/BottomNav";
import { supabase } from "@/lib/supabase";
import { getModeLabel } from "@/lib/gameModes";

export default function MatchDetailPage() {
  const router = useRouter();
  const params = useParams();
  const matchId = params?.matchId as string;

  const [match, setMatch] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchMatchDetails() {
      if (!matchId) return;
      setLoading(true);

      // 1. Versuche das Match aus Supabase zu laden
      const { data: dbRow, error } = await supabase
        .from("matches")
        .select("*")
        .eq("id", matchId)
        .maybeSingle();

      if (!error && dbRow) {
        // match_data ist das JSONB-Objekt mit allen Details
        const parsedData = typeof dbRow.match_data === "object" ? dbRow.match_data : {};
        setMatch({
          ...parsedData,
          matchId: dbRow.id,
          createdAt: dbRow.created_at,
        });
      } else {
        // 2. Fallback: Aus dem LocalStorage laden
        const localHistory = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
        const found = localHistory.find((m: any) => m.matchId === matchId || m.id === matchId);
        if (found) {
          setMatch(found);
        }
      }

      setLoading(false);
    }

    fetchMatchDetails();
  }, [matchId]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#05070f] font-sans text-slate-300">
        <div className="flex flex-col items-center gap-4">
          <span className="h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-cyan-400 motion-reduce:animate-none" />
          <span className="text-sm font-medium tracking-wide">Lade Match-Details...</span>
        </div>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center gap-4 overflow-hidden bg-[#05070f] px-5 font-sans text-white antialiased lg:pl-64">
        <Sidebar />
        <div className="pointer-events-none absolute -top-56 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-indigo-600/20 blur-[160px]" />
        <div className="relative z-10 flex flex-col items-center gap-5 rounded-[2rem] border border-white/10 bg-[#0a0e1a]/80 px-8 py-10 text-center backdrop-blur-2xl">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-rose-500/10 text-2xl ring-1 ring-rose-400/25">🔍</div>
          <p className="max-w-xs text-base leading-relaxed text-slate-400">Match konnte nicht gefunden werden (ID: {matchId}).</p>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={() => router.push("/dashboard/matches")}
            className="cursor-pointer rounded-full bg-white px-7 py-3 text-sm font-semibold text-slate-950 shadow-[0_16px_40px_-14px_rgba(255,255,255,0.55)] transition-colors hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070f]"
          >
            ← Zurück zur Historie
          </motion.button>
        </div>
      </div>
    );
  }

  const playersList = Array.isArray(match.players) ? match.players : [match.player1, match.player2].filter(Boolean);
  const isCompleted = match.status === "completed";
  const dateStr = match.createdAt ? new Date(match.createdAt).toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }) : "Kürzlich";

  const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070f]";

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#05070f] pb-36 font-sans text-slate-100 antialiased selection:bg-cyan-400 selection:text-black lg:pl-64">
      <style>{`
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important }
        }
      `}</style>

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

      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#05070f]/70 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-3.5 sm:px-8">
          <div className="min-w-0">
            <span className="block text-xs font-medium text-cyan-200">AeroDart Archiv</span>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h1 className="text-xl font-bold tracking-tight text-white">MATCH DETAILS</h1>
              <span className="text-xs text-slate-500">powered by</span>
              {/* geschütztes & vergrößertes AeroSync-Logo */}
              <div
                className="pointer-events-none relative h-6 w-24 select-none sm:h-7 sm:w-28"
                onContextMenu={(e) => e.preventDefault()}
              >
                <Image
                  src="/AeroSync.png"
                  alt="AeroSync Logo"
                  fill
                  className="object-contain object-left pointer-events-none select-none"
                  draggable={false}
                  priority
                />
              </div>
            </div>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => router.push("/dashboard/matches")}
            className={`shrink-0 cursor-pointer rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-white ${focusRing}`}
          >
            ← Zurück zur Historie
          </motion.button>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-4xl space-y-10 px-5 py-10 sm:px-8 sm:py-12">
        {/* Übersicht Karte */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl sm:p-8"
        >
          <div className="pointer-events-none absolute -right-20 -top-28 h-64 w-64 rounded-full bg-indigo-500/20 blur-[100px]" />

          <div className="relative flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.06] pb-6">
            <div className="min-w-0 space-y-2">
              <span className="inline-flex rounded-full border border-cyan-300/20 bg-cyan-300/[0.06] px-3 py-1 text-xs font-medium text-cyan-100">
                {getModeLabel(match)}
              </span>
              <h2 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">
                {playersList.join(" vs. ")}
              </h2>
            </div>
            <div className="text-right text-sm tabular-nums text-slate-400">
              {dateStr}
            </div>
          </div>

          <div className="relative mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
              <span className="block text-sm text-slate-400">Status</span>
              <span className={`mt-1 block text-lg font-semibold ${isCompleted ? "text-emerald-300" : "text-amber-300"}`}>
                {isCompleted ? "Beendet" : "Laufend"}
              </span>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
              <span className="block text-sm text-slate-400">Sieger</span>
              <span className="mt-1 block truncate text-lg font-semibold text-amber-200">{match.winner || "-"}</span>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
              <span className="block text-sm text-slate-400">Gespielte Legs</span>
              <span className="mt-1 block text-lg font-semibold tabular-nums text-cyan-200">{match.totalLegsPlayed || 1}</span>
            </div>
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
              <span className="block text-sm text-slate-400">Checkout Modus</span>
              <span className="mt-1 block text-lg font-semibold text-slate-100">{match.checkoutMode || "Double Out"}</span>
            </div>
          </div>
        </motion.div>

        {/* Spieler Statistiken */}
        <section className="space-y-5">
          <h3 className="text-xl font-semibold tracking-tight text-white">
            Spieler-Statistiken im Match
          </h3>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {playersList.map((player: string, i: number) => {
              const darts = match.totalDartsMatch?.[player] || 0;
              const points = match.totalPointsMatch?.[player] || 0;
              const avg = darts > 0 ? ((points / darts) * 3).toFixed(2) : "0.00";
              const legsWon = match.legWins?.[player] || 0;
              const breaks = match.breaksCount?.[player] || 0;
              const highscores = match.statsHigh?.[player] || { s60: 0, s100: 0, s140: 0, s180: 0 };

              return (
                <motion.div
                  key={player}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 * i + 0.15, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  whileHover={{ y: -2 }}
                  className="relative space-y-5 overflow-hidden rounded-3xl border border-white/[0.08] bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl transition-colors hover:border-white/20"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-4">
                    <span className="min-w-0 truncate text-xl font-semibold tracking-tight text-white">{player}</span>
                    <span className="shrink-0 rounded-full bg-cyan-400/10 px-3 py-1 text-xs font-semibold tabular-nums text-cyan-200 ring-1 ring-cyan-400/20">
                      Legs: {legsWon} {breaks > 0 ? `| ⚡ Breaks: ${breaks}` : ""}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
                      <span className="block text-sm text-slate-400">Match Average</span>
                      <span className="mt-1 block text-3xl font-bold tabular-nums tracking-tight text-white">{avg}</span>
                    </div>
                    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
                      <span className="block text-sm text-slate-400">Gesamt Darts</span>
                      <span className="mt-1 block text-3xl font-bold tabular-nums tracking-tight text-white">{darts}</span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <span className="block text-sm font-medium text-slate-300">Highscores & Aufnahmen</span>
                    <div className="grid grid-cols-4 gap-2 text-center">
                      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] px-1 py-3">
                        <span className="block text-xs text-slate-500">60+</span>
                        <span className="text-lg font-bold tabular-nums text-white">{highscores.s60 || 0}</span>
                      </div>
                      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] px-1 py-3">
                        <span className="block text-xs text-slate-500">100+</span>
                        <span className="text-lg font-bold tabular-nums text-blue-400">{highscores.s100 || 0}</span>
                      </div>
                      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] px-1 py-3">
                        <span className="block text-xs text-slate-500">140+</span>
                        <span className="text-lg font-bold tabular-nums text-indigo-400">{highscores.s140 || 0}</span>
                      </div>
                      <div className="rounded-2xl border border-cyan-400/25 bg-cyan-400/[0.07] px-1 py-3">
                        <span className="block text-xs text-cyan-200">180er</span>
                        <span className="text-lg font-bold tabular-nums text-cyan-200">{highscores.s180 || 0}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </section>
      </main>

      <div className="lg:hidden">
        <BottomNav />
      </div>
    </div>
  );
}
