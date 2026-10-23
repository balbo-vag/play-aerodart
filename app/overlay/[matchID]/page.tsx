/* ------------------------------------------------------------------ */
/*  OBS BROADCAST OVERLAY - AERODART (PDC TV STYLE)                    */
/* ------------------------------------------------------------------ */

"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function OBSOverlayPage() {
  const params = useParams();
  const matchId = params?.matchId as string;

  const [matchData, setMatchData] = useState<any>(null);
  const [scores, setScores] = useState<{ [key: string]: number }>({});
  const [legWins, setLegWins] = useState<{ [key: string]: number }>({});
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);
  const [tournamentName, setTournamentName] = useState<string>("2026 AEROSYNC DART CHAMPIONSHIP");

  // Initiales Laden und Supabase Realtime Subscription für OBS
  useEffect(() => {
    async function fetchMatch() {
      if (!matchId) return;

      // 1. LocalStorage Fallback
      const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
      const localMatch = history.find((m: any) => m.matchId === matchId);
      if (localMatch) {
        setMatchData(localMatch);
        setScores(localMatch.scores || {});
        setLegWins(localMatch.legWins || {});
        if (localMatch.tournamentName) setTournamentName(localMatch.tournamentName);
        if (localMatch.activePlayerIndex !== undefined) setActivePlayerIndex(localMatch.activePlayerIndex);
      }

      // 2. Supabase Abruf
      try {
        const { data } = await supabase
          .from("matches")
          .select("match_data")
          .eq("id", matchId)
          .maybeSingle();

        if (data && data.match_data) {
          setMatchData(data.match_data);
          setScores(data.match_data.scores || {});
          setLegWins(data.match_data.legWins || {});
          if (data.match_data.tournamentName) setTournamentName(data.match_data.tournamentName);
          if (data.match_data.activePlayerIndex !== undefined) setActivePlayerIndex(data.match_data.activePlayerIndex);
        }
      } catch (err) {
        console.error("Fehler beim Laden des OBS Overlays:", err);
      }
    }

    fetchMatch();

    // Supabase Realtime Live-Sync für OBS
    const channel = supabase
      .channel(`obs-match-${matchId}`)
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
            const m = payload.new.match_data;
            setMatchData(m);
            setScores(m.scores || {});
            setLegWins(m.legWins || {});
            if (m.tournamentName) setTournamentName(m.tournamentName);
            if (m.activePlayerIndex !== undefined) setActivePlayerIndex(m.activePlayerIndex);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [matchId]);

  if (!matchData || !matchData.players || matchData.players.length < 2) {
    return (
      <div className="w-screen h-screen bg-transparent flex items-center justify-center font-mono text-cyan-400 text-sm">
        <span>Warte auf Match-Daten...</span>
      </div>
    );
  }

  const p1 = matchData.players[0];
  const p2 = matchData.players[1];
  const p1Score = scores[p1] ?? matchData.startScore;
  const p2Score = scores[p2] ?? matchData.startScore;
  const p1Legs = legWins[p1] || 0;
  const p2Legs = legWins[p2] || 0;
  const targetLegs = matchData.targetLegs || 3;

  return (
    <div className="w-screen h-screen bg-transparent flex items-end justify-center pb-10 font-sans select-none overflow-hidden">
      {/* PDC TV STYLE SCOREBOARD CONTAINER */}
      <div className="relative flex flex-col items-center">
        
        {/* SPIELER NAMENSLEISTE OBEN */}
        <div className="flex w-[560px] h-11 bg-[#0b1329] border-t-2 border-x-2 border-cyan-500/50 rounded-t-2xl overflow-hidden shadow-2xl">
          <div className={`flex-1 flex items-center justify-center px-4 transition-all ${activePlayerIndex === 0 ? "bg-gradient-to-r from-cyan-600 to-blue-700 text-white" : "bg-gradient-to-r from-slate-800 to-slate-900 text-slate-400"}`}>
            <span className="font-black text-sm uppercase tracking-wider truncate">{p1}</span>
          </div>
          <div className="w-px bg-white/20" />
          <div className={`flex-1 flex items-center justify-center px-4 transition-all ${activePlayerIndex === 1 ? "bg-gradient-to-l from-cyan-600 to-blue-700 text-white" : "bg-gradient-to-l from-slate-800 to-slate-900 text-slate-400"}`}>
            <span className="font-black text-sm uppercase tracking-wider truncate">{p2}</span>
          </div>
        </div>

        {/* HAUPT SCOREBOARD BOX */}
        <div className="relative flex items-center justify-between w-[640px] h-24 bg-[#060a17]/95 border-2 border-cyan-500/40 rounded-3xl px-6 shadow-[0_10px_40px_rgba(0,0,0,0.8)] backdrop-blur-md">
          
          {/* SPIELER 1 KREIS (SCORE) */}
          <div className={`relative flex items-center justify-center w-20 h-20 rounded-full bg-[#0d162d] border-2 transition-all ${activePlayerIndex === 0 ? "border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.3)]" : "border-slate-700"}`}>
            <span className="font-mono font-black text-2xl text-white tracking-tighter">{p1Score}</span>
            {activePlayerIndex === 0 && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-cyan-400 rounded-full animate-ping" />
            )}
          </div>

          {/* LEGS / MODUS MITTE */}
          <div className="flex flex-col items-center justify-center space-y-0.5 px-4 font-mono">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              First to {targetLegs}
            </span>
            <div className="flex items-center gap-3">
              <span className="text-3xl font-black text-cyan-300">{p1Legs}</span>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Legs</span>
              <span className="text-3xl font-black text-amber-400">{p2Legs}</span>
            </div>
          </div>

          {/* SPIELER 2 KREIS (SCORE) */}
          <div className={`relative flex items-center justify-center w-20 h-20 rounded-full bg-[#0d162d] border-2 transition-all ${activePlayerIndex === 1 ? "border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.3)]" : "border-slate-700"}`}>
            <span className="font-mono font-black text-2xl text-white tracking-tighter">{p2Score}</span>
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