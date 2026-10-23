/* ------------------------------------------------------------------ */
/*  OBS BROADCAST OVERLAY - ULTRA FALLBACK & LOCALSYNC                 */
/* ------------------------------------------------------------------ */

"use client";

import React, { useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase";

/* ------------------------------------------------------------------ */
/*  Rein visuelle Komponente: Score-Kreis mit Abzugs-Animation         */
/*  (liest nur den bereits berechneten Score, ändert keine Daten)      */
/* ------------------------------------------------------------------ */

function ScoreOrb({
  score,
  isActive,
  pingSide,
}: {
  score: number;
  isActive: boolean;
  pingSide: "left" | "right";
}) {
  const prev = useRef<number>(score);
  const [deduction, setDeduction] = useState<{ id: number; value: number } | null>(null);

  useEffect(() => {
    if (score < prev.current) {
      const diff = prev.current - score;
      setDeduction({ id: Date.now(), value: diff });
      const t = setTimeout(() => setDeduction(null), 1600);
      prev.current = score;
      return () => clearTimeout(t);
    }
    prev.current = score;
  }, [score]);

  const isCheckout = score <= 170 && score > 0;
  const isBig = !!deduction && deduction.value >= 100;

  return (
    <div className="relative">
      {/* Schockwelle bei Abzug */}
      <AnimatePresence>
        {deduction && (
          <motion.span
            key={`ring-${deduction.id}`}
            initial={{ scale: 1, opacity: 0.8 }}
            animate={{ scale: 2.2, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: "easeOut" }}
            className={`pointer-events-none absolute inset-0 rounded-full border-2 ${
              isBig ? "border-amber-300" : "border-cyan-300"
            }`}
          />
        )}
      </AnimatePresence>

      <motion.div
        animate={
          deduction
            ? { scale: [1, 1.18, 0.96, 1], rotate: isBig ? [0, -4, 4, 0] : 0 }
            : { scale: 1, rotate: 0 }
        }
        transition={{ duration: 0.55, ease: "easeOut" }}
        className={`relative flex h-20 w-20 items-center justify-center rounded-full border-2 transition-all duration-300 ${
          isActive
            ? "border-cyan-300 bg-gradient-to-br from-[#12224a] to-[#0a1230] shadow-[0_0_30px_rgba(34,211,238,0.45),inset_0_0_18px_rgba(34,211,238,0.15)]"
            : "border-slate-700 bg-[#0d162d]"
        }`}
      >
        {/* Farb-Flash beim Abzug */}
        <AnimatePresence>
          {deduction && (
            <motion.span
              key={`flash-${deduction.id}`}
              initial={{ opacity: 0.85 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8 }}
              className={`pointer-events-none absolute inset-0 rounded-full ${
                isBig ? "bg-amber-400/50" : "bg-cyan-300/40"
              }`}
            />
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          <motion.span
            key={score}
            initial={{ y: -18, scale: 1.3, opacity: 0, filter: "blur(4px)" }}
            animate={{ y: 0, scale: 1, opacity: 1, filter: "blur(0px)" }}
            exit={{ y: 14, scale: 0.8, opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute font-mono text-2xl font-black tracking-tighter ${
              isCheckout ? "text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.6)]" : "text-white"
            }`}
          >
            {score}
          </motion.span>
        </AnimatePresence>

        {isActive && (
          <span
            className={`absolute -top-1 h-3.5 w-3.5 animate-ping rounded-full bg-cyan-400 ${
              pingSide === "right" ? "-right-1" : "-left-1"
            }`}
          />
        )}
      </motion.div>

      {/* Schwebende "-XX" Anzeige */}
      <AnimatePresence>
        {deduction && (
          <motion.span
            key={`minus-${deduction.id}`}
            initial={{ y: 0, opacity: 0, scale: 0.6 }}
            animate={{ y: -62, opacity: [0, 1, 1, 0], scale: [0.6, 1.25, 1, 1] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            className={`pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 whitespace-nowrap font-mono text-3xl font-black ${
              isBig
                ? "text-amber-300 drop-shadow-[0_0_14px_rgba(251,191,36,0.9)]"
                : "text-rose-400 drop-shadow-[0_0_12px_rgba(251,113,133,0.8)]"
            }`}
          >
            −{deduction.value}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function OBSOverlayPage() {
  const params = useParams();
  const urlMatchId = (params?.matchId as string) || "";

  const [matchData, setMatchData] = useState<any>({
    players: ["Spieler 1", "Spieler 2"],
    startScore: 501,
    targetLegs: 3,
    tournamentName: "2026 AEROSYNC DART CHAMPIONSHIP",
  });
  const [scores, setScores] = useState<{ [key: string]: number }>({});
  const [legWins, setLegWins] = useState<{ [key: string]: number }>({});
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);
  const [tournamentName, setTournamentName] = useState<string>("2026 AEROSYNC DART CHAMPIONSHIP");
  const [statusText, setStatusText] = useState<string>("Suche Match...");

  useEffect(() => {
    const syncData = async () => {
      let foundMatch = null;

      // 1. Zuerst per Supabase nach der exakten URL-ID suchen
      if (urlMatchId) {
        try {
          const { data } = await supabase
            .from("matches")
            .select("*")
            .eq("id", urlMatchId)
            .maybeSingle();

          if (data && data.match_data) {
            foundMatch = data.match_data;
          }
        } catch (err) {
          console.error(err);
        }
      }

      // 2. Wenn in Supabase nichts gefunden wurde, nimm das ALLERLETZTE aktive Match aus dem LocalStorage (Fallback für OBS)
      if (!foundMatch) {
        try {
          const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
          if (history.length > 0) {
            // Nimm das neueste Match
            foundMatch = history[history.length - 1];
          }
        } catch (e) {
          // Ignorieren
        }
      }

      if (foundMatch) {
        setMatchData(foundMatch);
        if (foundMatch.scores) setScores(foundMatch.scores);
        if (foundMatch.legWins) setLegWins(foundMatch.legWins);
        if (foundMatch.activePlayerIndex !== undefined) setActivePlayerIndex(Number(foundMatch.activePlayerIndex));
        if (foundMatch.tournamentName) setTournamentName(foundMatch.tournamentName);
        setStatusText("Verbunden ✅");
      } else {
        setStatusText("Warte auf Spielstart... ⏳");
      }
    };

    syncData();
    const interval = setInterval(syncData, 400);

    return () => clearInterval(interval);
  }, [urlMatchId]);

  const players = matchData?.players || ["Spieler 1", "Spieler 2"];
  const p1 = players[0] || "Spieler 1";
  const p2 = players[1] || "Spieler 2";

  const p1Score = scores[p1] !== undefined ? scores[p1] : (matchData?.startScore ?? 501);
  const p2Score = scores[p2] !== undefined ? scores[p2] : (matchData?.startScore ?? 501);
  const p1Legs = legWins[p1] || 0;
  const p2Legs = legWins[p2] || 0;
  const targetLegs = matchData?.targetLegs || matchData?.target_legs || 3;

  return (
    <div className="flex h-screen w-screen select-none flex-col items-center justify-end overflow-hidden bg-transparent pb-10 font-sans">
      <style>{`
        @keyframes obs-sheen { 0% { transform: translateX(-120%) } 100% { transform: translateX(220%) } }
        @keyframes obs-pulse-bar { 0%,100% { opacity: .55 } 50% { opacity: 1 } }
      `}</style>

      {/* STATUS ANZEIGE */}
      <div className="mb-3 flex items-center gap-2 rounded-full border border-cyan-500/40 bg-black/70 px-3.5 py-1 font-mono text-[10px] text-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.2)] backdrop-blur-md">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-300 shadow-[0_0_8px_#67e8f9]" />
        OBS STATUS: {statusText} | ID: {urlMatchId ? urlMatchId.slice(0, 8) : "Auto-Detect"}
      </div>

      {/* PDC TV STYLE SCOREBOARD CONTAINER */}
      <div className="relative flex flex-col items-center">
        {/* SPIELER NAMENSLEISTE OBEN */}
        <div className="relative flex h-11 w-[560px] overflow-hidden rounded-t-2xl border-x-2 border-t-2 border-cyan-400/60 bg-[#0b1329] shadow-[0_-8px_30px_rgba(34,211,238,0.15)]">
          <div
            className={`relative flex flex-1 items-center justify-center px-4 transition-all duration-500 ${
              activePlayerIndex === 0
                ? "bg-gradient-to-r from-cyan-500 via-cyan-600 to-blue-700 font-black text-white"
                : "bg-gradient-to-r from-slate-800 to-slate-900 font-bold text-slate-400"
            }`}
          >
            {activePlayerIndex === 0 && (
              <span
                className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                style={{ animation: "obs-sheen 3.2s ease-in-out infinite" }}
              />
            )}
            <span className="relative truncate text-sm uppercase tracking-[0.18em]">{p1}</span>
          </div>
          <div className="w-px bg-white/30" />
          <div
            className={`relative flex flex-1 items-center justify-center px-4 transition-all duration-500 ${
              activePlayerIndex === 1
                ? "bg-gradient-to-l from-cyan-500 via-cyan-600 to-blue-700 font-black text-white"
                : "bg-gradient-to-l from-slate-800 to-slate-900 font-bold text-slate-400"
            }`}
          >
            {activePlayerIndex === 1 && (
              <span
                className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                style={{ animation: "obs-sheen 3.2s ease-in-out infinite" }}
              />
            )}
            <span className="relative truncate text-sm uppercase tracking-[0.18em]">{p2}</span>
          </div>
        </div>

        {/* HAUPT SCOREBOARD BOX */}
        <div className="relative flex h-24 w-[640px] items-center justify-between rounded-3xl bg-gradient-to-r from-cyan-400/70 via-indigo-500/40 to-amber-400/70 p-[2px] shadow-[0_10px_40px_rgba(0,0,0,0.8),0_0_40px_rgba(34,211,238,0.18)]">
          <div className="relative flex h-full w-full items-center justify-between overflow-visible rounded-[1.4rem] bg-[#060a17]/95 px-6 backdrop-blur-md">
            {/* Dezente Scanlines / Glanz */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.4rem]">
              <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.06] to-transparent" />
              <div className="absolute -left-10 top-0 h-full w-24 bg-cyan-400/10 blur-2xl" />
              <div className="absolute -right-10 top-0 h-full w-24 bg-amber-400/10 blur-2xl" />
            </div>

            <ScoreOrb score={p1Score} isActive={activePlayerIndex === 0} pingSide="right" />

            <div className="relative flex flex-col items-center justify-center space-y-0.5 px-4 font-mono">
              <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-slate-400">
                First to {targetLegs}
              </span>
              <div className="flex items-center gap-3">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={p1Legs}
                    initial={{ y: -14, opacity: 0, scale: 1.4 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    transition={{ type: "spring", stiffness: 380, damping: 20 }}
                    className="text-3xl font-black text-cyan-300 drop-shadow-[0_0_12px_rgba(103,232,249,0.6)]"
                  >
                    {p1Legs}
                  </motion.span>
                </AnimatePresence>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Legs</span>
                <AnimatePresence mode="wait">
                  <motion.span
                    key={p2Legs}
                    initial={{ y: -14, opacity: 0, scale: 1.4 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    transition={{ type: "spring", stiffness: 380, damping: 20 }}
                    className="text-3xl font-black text-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.6)]"
                  >
                    {p2Legs}
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>

            <ScoreOrb score={p2Score} isActive={activePlayerIndex === 1} pingSide="left" />
          </div>
        </div>

        <div className="mt-2 rounded-full border border-white/10 bg-[#090d16]/90 px-5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-slate-300 shadow-[0_0_20px_rgba(34,211,238,0.12)] backdrop-blur-md">
          {tournamentName}
        </div>
      </div>
    </div>
  );
}
