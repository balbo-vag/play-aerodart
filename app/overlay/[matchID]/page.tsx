/* ------------------------------------------------------------------ */
/*  OBS BROADCAST OVERLAY - AERODART (PDC TV STYLE ANIMATED)           */
/* ------------------------------------------------------------------ */

"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase";

export default function OBSOverlayPage() {
  const params = useParams();
  const matchId = (params?.matchId as string) || "";

  const [matchData, setMatchData] = useState<any>(null);
  const [scores, setScores] = useState<{ [key: string]: number }>({});
  const [legWins, setLegWins] = useState<{ [key: string]: number }>({});
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);
  const [tournamentName, setTournamentName] = useState<string>("2026 AEROSYNC DART CHAMPIONSHIP");

  const applyMatchState = (m: any) => {
    if (!m) return;
    setMatchData(m);
    if (m.scores) setScores(m.scores);
    if (m.legWins) setLegWins(m.legWins);
    if (m.tournamentName) setTournamentName(m.tournamentName);
    if (m.activePlayerIndex !== undefined) setActivePlayerIndex(m.activePlayerIndex);
  };

  useEffect(() => {
    if (!matchId) return;

    // 1. Initialer Supabase-Abruf
    async function fetchFromSupabase() {
      try {
        const { data } = await supabase
          .from("matches")
          .select("match_data")
          .eq("id", matchId)
          .maybeSingle();

        if (data && data.match_data) {
          applyMatchState(data.match_data);
        }
      } catch (err) {
        console.error("Supabase Ladefehler:", err);
      }
    }

    fetchFromSupabase();

    // 2. Supabase Realtime Broadcast abonnieren (Echtzeit-Empfang)
    const channel = supabase.channel(`match-broadcast-${matchId}`);

    channel
      .on("broadcast", { event: "STATE_UPDATE" }, (payload) => {
        if (payload?.payload) {
          applyMatchState(payload.payload);
        }
      })
      .subscribe();

    // 3. Datenbank-Änderungen (Postgres Changes) als sekundärer Echtzeit-Kanal
    const dbChannel = supabase
      .channel(`db-changes-${matchId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "matches",
          filter: `id=eq.${matchId}`,
        },
        (payload: any) => {
          if (payload.new && payload.new.match_data) {
            applyMatchState(payload.new.match_data);
          }
        }
      )
      .subscribe();

    // 4. Fallback-Polling alle 1 Sekunde für absolute Ausfallsicherheit
    const interval = setInterval(fetchFromSupabase, 1000);

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
      supabase.removeChannel(dbChannel);
    };
  }, [matchId]);

  const players = matchData?.players || ["Spieler 1", "Spieler 2"];
  const p1 = players[0] || "Spieler 1";
  const p2 = players[1] || "Spieler 2";

  const p1Score = scores[p1] ?? matchData?.startScore ?? 501;
  const p2Score = scores[p2] ?? matchData?.startScore ?? 501;
  const p1Legs = legWins[p1] || 0;
  const p2Legs = legWins[p2] || 0;
  const targetLegs = matchData?.targetLegs || matchData?.target_legs || 3;

  return (
    <div className="w-screen h-screen bg-transparent flex items-end justify-center pb-10 font-sans select-none overflow-hidden">
      {/* PDC TV STYLE SCOREBOARD CONTAINER */}
      <div className="relative flex flex-col items-center">
        
        {/* SPIELER NAMENSLEISTE OBEN */}
        <div className="flex w-[560px] h-11 bg-[#0b1329] border-t-2 border-x-2 border-cyan-500/50 rounded-t-2xl overflow-hidden shadow-2xl">
          <div
            className={`flex-1 flex items-center justify-center px-4 transition-all duration-300 ${
              activePlayerIndex === 0
                ? "bg-gradient-to-r from-cyan-600 to-blue-700 text-white font-black"
                : "bg-gradient-to-r from-slate-800 to-slate-900 text-slate-400 font-bold"
            }`}
          >
            <span className="text-sm uppercase tracking-wider truncate">{p1}</span>
          </div>
          <div className="w-px bg-white/20" />
          <div
            className={`flex-1 flex items-center justify-center px-4 transition-all duration-300 ${
              activePlayerIndex === 1
                ? "bg-gradient-to-l from-cyan-600 to-blue-700 text-white font-black"
                : "bg-gradient-to-l from-slate-800 to-slate-900 text-slate-400 font-bold"
            }`}
          >
            <span className="text-sm uppercase tracking-wider truncate">{p2}</span>
          </div>
        </div>

        {/* HAUPT SCOREBOARD BOX */}
        <div className="relative flex items-center justify-between w-[640px] h-24 bg-[#060a17]/95 border-2 border-cyan-500/40 rounded-3xl px-6 shadow-[0_10px_40px_rgba(0,0,0,0.8)] backdrop-blur-md">
          
          {/* SPIELER 1 KREIS (SCORE MIT ANIMATION) */}
          <div
            className={`relative flex items-center justify-center w-20 h-20 rounded-full bg-[#0d162d] border-2 transition-all duration-300 ${
              activePlayerIndex === 0
                ? "border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.3)]"
                : "border-slate-700"
            }`}
          >
            <AnimatePresence mode="wait">
              <motion.span
                key={p1Score}
                initial={{ scale: 1.2, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="absolute font-mono font-black text-2xl text-white tracking-tighter"
              >
                {p1Score}
              </motion.span>
            </AnimatePresence>
            {activePlayerIndex === 0 && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-cyan-400 rounded-full animate-ping" />
            )}
          </div>

          {/* LEGS / MODUS MITTE (ANIMIERT) */}
          <div className="flex flex-col items-center justify-center space-y-0.5 px-4 font-mono">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              First to {targetLegs}
            </span>
            <div className="flex items-center gap-3">
              <AnimatePresence mode="wait">
                <motion.span
                  key={p1Legs}
                  initial={{ y: -10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="text-3xl font-black text-cyan-300"
                >
                  {p1Legs}
                </motion.span>
              </AnimatePresence>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Legs</span>
              <AnimatePresence mode="wait">
                <motion.span
                  key={p2Legs}
                  initial={{ y: -10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="text-3xl font-black text-amber-400"
                >
                  {p2Legs}
                </motion.span>
              </AnimatePresence>
            </div>
          </div>

          {/* SPIELER 2 KREIS (SCORE MIT ANIMATION) */}
          <div
            className={`relative flex items-center justify-center w-20 h-20 rounded-full bg-[#0d162d] border-2 transition-all duration-300 ${
              activePlayerIndex === 1
                ? "border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.3)]"
                : "border-slate-700"
            }`}
          >
            <AnimatePresence mode="wait">
              <motion.span
                key={p2Score}
                initial={{ scale: 1.2, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.8, opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="absolute font-mono font-black text-2xl text-white tracking-tighter"
              >
                {p2Score}
              </motion.span>
            </AnimatePresence>
            {activePlayerIndex === 1 && (
              <span className="absolute -top-1 -left-1 w-3.5 h-3.5 bg-cyan-400 rounded-full animate-ping" />
            )}
          </div>

        </div>

        {/* TURNIER / EVENT UNTEN */}
        <div className="mt-1.5 px-5 py-1 bg-[#090d16]/90 border border-white/10 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-slate-400 shadow-md">
          {tournamentName}
        </div>

      </div>
    </div>
  );
}