/* ------------------------------------------------------------------ */
/*  OBS BROADCAST OVERLAY - AERODART (DEBUG & FORCE SYNC)             */
/* ------------------------------------------------------------------ */

"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase";

export default function OBSOverlayPage() {
  const params = useParams();
  const matchId = (params?.matchId as string) || "";

  const [rawDbData, setRawDbData] = useState<any>(null);
  const [players, setPlayers] = useState<string[]>(["Spieler 1", "Spieler 2"]);
  const [scores, setScores] = useState<{ [key: string]: number }>({});
  const [legWins, setLegWins] = useState<{ [key: string]: number }>({});
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);
  const [tournamentName, setTournamentName] = useState<string>("2026 AEROSYNC DART CHAMPIONSHIP");
  const [startScore, setStartScore] = useState<number>(501);
  const [targetLegs, setTargetLegs] = useState<number>(3);

  useEffect(() => {
    if (!matchId) return;

    const fetchMatch = async () => {
      try {
        const { data, error } = await supabase
          .from("matches")
          .select("*")
          .eq("id", matchId)
          .maybeSingle();

        if (error) {
          console.error("Supabase Query Error:", error);
          return;
        }

        if (data) {
          setRawDbData(data);

          // Versuche, das match_data JSON auszulesen
          const mData = data.match_data || data;

          if (mData) {
            // Spieler ermitteln (egal ob Array oder Objekt)
            if (mData.players && Array.isArray(mData.players) && mData.players.length >= 2) {
              setPlayers(mData.players);
            }

            if (mData.scores) setScores(mData.scores);
            if (mData.legWins) setLegWins(mData.legWins);
            if (mData.activePlayerIndex !== undefined) setActivePlayerIndex(Number(mData.activePlayerIndex));
            if (mData.startScore) setStartScore(Number(mData.startScore));
            if (mData.targetLegs) setTargetLegs(Number(mData.targetLegs));

            const tName = mData.tournamentName || mData.tournament_name || mData.customTournamentName;
            if (tName) setTournamentName(tName);
          }
        }
      } catch (err) {
        console.error("Fetch Exception:", err);
      }
    };

    fetchMatch();
    const interval = setInterval(fetchMatch, 400);

    const channel = supabase
      .channel(`obs-debug-${matchId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "matches",
          filter: `id=eq.${matchId}`,
        },
        (payload: any) => {
          if (payload.new) {
            fetchMatch();
          }
        }
      )
      .subscribe();

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [matchId]);

  const p1 = players[0] || "Spieler 1";
  const p2 = players[1] || "Spieler 2";

  const p1Score = scores[p1] !== undefined ? scores[p1] : startScore;
  const p2Score = scores[p2] !== undefined ? scores[p2] : startScore;
  const p1Legs = legWins[p1] || 0;
  const p2Legs = legWins[p2] || 0;

  return (
    <div className="w-screen h-screen bg-transparent flex flex-col items-center justify-end pb-10 font-sans select-none overflow-hidden">
      
      {/* DEBUG-ANZEIGE IN OBS (Hilft uns zu sehen, ob Supabase Daten liefert) */}
      <div className="mb-4 bg-black/80 border border-cyan-500/50 text-cyan-300 px-4 py-2 rounded-xl text-xs font-mono">
        DEBUG: ID: {matchId.slice(0, 6)}... | P1: {p1} ({p1Score}) | P2: {p2} ({p2Score}) | DB-Status: {rawDbData ? "Verbunden ✅" : "Wartet auf DB ⏳"}
      </div>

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
                initial={{ scale: 1.25, opacity: 0 }}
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

          <div className="flex flex-col items-center justify-center space-y-0.5 px-4 font-mono">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              First to {targetLegs}
            </span>
            <div className="flex items-center gap-3">
              <AnimatePresence mode="wait">
                <motion.span
                  key={p1Legs}
                  initial={{ y: -8, opacity: 0 }}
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
                  initial={{ y: -8, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  className="text-3xl font-black text-amber-400"
                >
                  {p2Legs}
                </motion.span>
              </AnimatePresence>
            </div>
          </div>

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
                initial={{ scale: 1.25, opacity: 0 }}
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

        <div className="mt-1.5 px-5 py-1 bg-[#090d16]/90 border border-white/10 rounded-full text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-slate-400 shadow-md">
          {tournamentName}
        </div>

      </div>
    </div>
  );
}