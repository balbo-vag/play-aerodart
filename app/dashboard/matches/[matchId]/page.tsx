/* ------------------------------------------------------------------ */
/*  MATCH DETAIL PAGE - AERODART                                      */
/* ------------------------------------------------------------------ */

"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { motion } from "framer-motion";
import Sidebar from "@/components/Sidebar";
import BottomNav from "@/components/BottomNav";
import { supabase } from "@/lib/supabase";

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
      <div className="flex min-h-screen items-center justify-center bg-[#02030a] font-mono text-cyan-400">
        <span>Lade Match-Details...</span>
      </div>
    );
  }

  if (!match) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#02030a] font-mono text-white lg:pl-64">
        <Sidebar />
        <p className="text-sm text-slate-400">Match konnte nicht gefunden werden (ID: {matchId}).</p>
        <button
          onClick={() => router.push("/dashboard/matches")}
          className="cursor-pointer rounded-xl bg-cyan-400 px-5 py-2.5 text-xs font-bold text-black"
        >
          ← Zurück zur Historie
        </button>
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

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#02030a] pb-36 font-sans text-slate-100 selection:bg-cyan-400 selection:text-black lg:pl-64">
      <Sidebar />

      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/[0.08] bg-[#030408]/60 px-8 py-5 backdrop-blur-3xl">
        <div>
          <span className="font-mono text-[10px] uppercase tracking-widest text-cyan-400">AeroDart Archiv</span>
          <h1 className="font-mono text-xl font-black tracking-tight text-white">MATCH DETAILS</h1>
        </div>
        <button
          onClick={() => router.push("/dashboard/matches")}
          className="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-4 py-2 font-mono text-xs font-bold text-slate-300 hover:bg-white/10 hover:text-white"
        >
          ← Zurück zur Historie
        </button>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-6 py-10">
        {/* Übersicht Karte */}
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-cyan-500/30 bg-gradient-to-br from-cyan-500/10 via-white/[0.03] to-transparent p-6 backdrop-blur-xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-cyan-300">
                {match.startScore ? `X01 (${match.startScore})` : "Dart Match"}
              </span>
              <h2 className="mt-1 text-2xl font-black text-white">
                {playersList.join(" vs. ")}
              </h2>
            </div>
            <div className="text-right font-mono text-xs text-slate-400">
              {dateStr}
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 font-mono">
            <div className="rounded-2xl border border-white/10 bg-black/40 p-4 text-center">
              <span className="block text-[10px] text-slate-400 uppercase">Status</span>
              <span className={`mt-1 block text-sm font-bold ${isCompleted ? "text-emerald-400" : "text-amber-400"}`}>
                {isCompleted ? "Beendet" : "Laufend"}
              </span>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/40 p-4 text-center">
              <span className="block text-[10px] text-slate-400 uppercase">Sieger</span>
              <span className="mt-1 block text-sm font-bold text-amber-400">{match.winner || "-"}</span>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/40 p-4 text-center">
              <span className="block text-[10px] text-slate-400 uppercase">Gespielte Legs</span>
              <span className="mt-1 block text-sm font-bold text-cyan-300">{match.totalLegsPlayed || 1}</span>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/40 p-4 text-center">
              <span className="block text-[10px] text-slate-400 uppercase">Checkout Modus</span>
              <span className="mt-1 block text-sm font-bold text-slate-200">{match.checkoutMode || "Double Out"}</span>
            </div>
          </div>
        </motion.div>

        {/* Spieler Statistiken */}
        <div className="space-y-4">
          <h3 className="font-mono text-xs uppercase tracking-wider text-slate-400">Spieler-Statistiken im Match</h3>
          
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {playersList.map((player: string) => {
              const darts = match.totalDartsMatch?.[player] || 0;
              const points = match.totalPointsMatch?.[player] || 0;
              const avg = darts > 0 ? ((points / darts) * 3).toFixed(2) : "0.00";
              const legsWon = match.legWins?.[player] || 0;
              const breaks = match.breaksCount?.[player] || 0;
              const highscores = match.statsHigh?.[player] || { s60: 0, s100: 0, s140: 0, s180: 0 };

              return (
                <div key={player} className="rounded-3xl border border-white/10 bg-white/[0.03] p-6 space-y-4 backdrop-blur-xl">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <span className="font-bold text-white text-base uppercase">{player}</span>
                    <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 font-mono text-xs font-bold text-cyan-300">
                      Legs: {legsWon} {breaks > 0 ? `| ⚡ Breaks: ${breaks}` : ""}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                    <div className="rounded-xl border border-white/5 bg-black/40 p-3">
                      <span className="text-slate-500 block text-[10px]">Match Average</span>
                      <span className="text-lg font-black text-white">{avg}</span>
                    </div>
                    <div className="rounded-xl border border-white/5 bg-black/40 p-3">
                      <span className="text-slate-500 block text-[10px]">Gesamt Darts</span>
                      <span className="text-lg font-black text-white">{darts}</span>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2">
                    <span className="block font-mono text-[10px] uppercase text-slate-500">Highscores & Aufnahmen</span>
                    <div className="grid grid-cols-4 gap-2 text-center font-mono text-xs">
                      <div className="rounded-lg bg-black/30 p-2 border border-white/5">
                        <span className="text-[10px] text-slate-500 block">60+</span>
                        <span className="font-bold text-white">{highscores.s60 || 0}</span>
                      </div>
                      <div className="rounded-lg bg-black/30 p-2 border border-white/5">
                        <span className="text-[10px] text-slate-500 block">100+</span>
                        <span className="font-bold text-blue-400">{highscores.s100 || 0}</span>
                      </div>
                      <div className="rounded-lg bg-black/30 p-2 border border-white/5">
                        <span className="text-[10px] text-slate-500 block">140+</span>
                        <span className="font-bold text-indigo-400">{highscores.s140 || 0}</span>
                      </div>
                      <div className="rounded-lg bg-cyan-400/10 p-2 border border-cyan-400/30">
                        <span className="text-[10px] text-cyan-300 block">180er</span>
                        <span className="font-bold text-cyan-300">{highscores.s180 || 0}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      <div className="lg:hidden">
        <BottomNav />
      </div>
    </div>
  );
}