/* ------------------------------------------------------------------ */
/*  CRICKET MATCHID PAGE - AERODART                                    */
/* ------------------------------------------------------------------ */

"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import { supabase } from "@/lib/supabase";

const CRICKET_TARGETS = [15, 16, 17, 18, 19, 20, 25]; // 25 steht symbolisch für das Bullseye

export default function CricketMatchPage() {
  const router = useRouter();
  const params = useParams();
  const matchId = params?.matchId as string;

  const [matchData, setMatchData] = useState<any>(null);
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);

  // Marks Zustand pro Spieler und Ziel: marks[playerName][targetNumber] = 0 bis 3
  const [marks, setMarks] = useState<{ [player: string]: { [target: number]: number } }>({});
  
  // Punkte Zustand pro Spieler
  const [scores, setScores] = useState<{ [player: string]: number }>({});

  const [isMatchFinished, setIsMatchFinished] = useState<boolean>(false);
  const [matchWinner, setMatchWinner] = useState<string | null>(null);

  // Aktueller Wurf (3 Darts im Zug)
  const [multiplier, setMultiplier] = useState<number>(1);
  const [currentTurnDarts, setCurrentTurnDarts] = useState<string[]>(["-", "-", "-"]);
  const [currentDartIndex, setCurrentDartIndex] = useState<number>(0);

  useEffect(() => {
    async function loadMatch() {
      if (!matchId) return;

      // 1. Versuche zuerst aus dem LocalStorage zu laden
      const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
      let match = history.find((m: any) => m.matchId === matchId);

      // 2. Falls nicht im LocalStorage, direkt von Supabase laden
      if (!match) {
        try {
          const { data, error } = await supabase
            .from("matches")
            .select("match_data")
            .eq("id", matchId)
            .maybeSingle();

          if (data && data.match_data) {
            match = data.match_data;
          }
        } catch (err) {
          console.error("Fehler beim Laden des Matches aus Supabase:", err);
        }
      }

      if (match) {
        setMatchData(match);

        const initialMarks: { [p: string]: { [t: number]: number } } = {};
        const initialScores: { [p: string]: number } = {};

        match.players.forEach((p: string) => {
          initialScores[p] = 0;
          initialMarks[p] = { 15: 0, 16: 0, 17: 0, 18: 0, 19: 0, 20: 0, 25: 0 };
        });

        setMarks(initialMarks);
        setScores(initialScores);

        if (match.status === "completed") {
          setIsMatchFinished(true);
          setMatchWinner(match.winner);
        }
      }
    }

    loadMatch();
  }, [matchId]);

  // Bot-Logik für Cricket
  useEffect(() => {
    if (matchData && matchData.players && !isMatchFinished) {
      const currentPlayer = matchData.players[activePlayerIndex];
      if (currentPlayer && currentPlayer.includes("Bot")) {
        const timer = setTimeout(() => {
          simulateBotTurn(currentPlayer);
        }, 1200);
        return () => clearTimeout(timer);
      }
    }
  }, [matchData, activePlayerIndex, isMatchFinished]);

  const nextTurn = () => {
    setCurrentTurnDarts(["-", "-", "-"]);
    setCurrentDartIndex(0);
    setMultiplier(1);
    setActivePlayerIndex((prev) => (prev + 1) % matchData.players.length);
  };

  const handleSegmentHit = (target: number, hitMultiplier: number) => {
    if (isMatchFinished || !matchData) return;
    const currentPlayer = matchData.players[activePlayerIndex];
    if (currentPlayer.includes("Bot")) return;

    processHit(currentPlayer, target, hitMultiplier);
  };

  const processHit = (player: string, target: number, hitMultiplier: number) => {
    // Bull-Spezial: Single Bull (25) = 1 Mark, Double Bull (50) = 2 Marks
    let addedMarks = hitMultiplier;
    if (target === 25 && hitMultiplier === 3) addedMarks = 2; // Triple Bull gibt es physikalisch nicht, zählt als Double (2 Marks)

    const currentMarksForPlayer = marks[player]?.[target] || 0;
    const spaceLeftToClose = 3 - currentMarksForPlayer;

    let marksThatClose = Math.min(addedMarks, spaceLeftToClose);
    let overflowMarks = addedMarks - marksThatClose;

    // Aktualisiere Marks
    const newPlayerMarks = Math.min(3, currentMarksForPlayer + addedMarks);
    setMarks((prev) => ({
      ...prev,
      [player]: { ...prev[player], [target]: newPlayerMarks }
    }));

    // Visuelles Feedback für den aktuellen Dart
    let label = target === 25 ? (hitMultiplier === 2 ? "DBull" : "Bull") : `${hitMultiplier === 3 ? "T" : hitMultiplier === 2 ? "D" : "S"}${target}`;
    if (currentDartIndex < 3) {
      const updatedDarts = [...currentTurnDarts];
      updatedDarts[currentDartIndex] = label;
      setCurrentTurnDarts(updatedDarts);
    }

    // Scoring Logik: Wenn Überlauf-Marks vorhanden sind und nicht alle Gegner dieses Ziel geschlossen haben
    if (overflowMarks > 0) {
      const isVariantCutThroat = matchData.cricketVariant === "cutthroat";
      const allOpponentsOpen = matchData.players.some((p: string) => p !== player && (marks[p]?.[target] || 0) < 3);

      if (allOpponentsOpen) {
        const baseValue = target === 25 ? 25 : target;
        const pointsEarned = overflowMarks * baseValue;

        setScores((prev) => {
          const currentScore = prev[player] || 0;
          if (isVariantCutThroat) {
            // Bei Cut-Throat bekommt der Gegner mit offenen Feldern die Punkte aufgeschrieben!
            const updated = { ...prev };
            matchData.players.forEach((opp: string) => {
              if (opp !== player && (marks[opp]?.[target] || 0) < 3) {
                updated[opp] = (updated[opp] || 0) + pointsEarned;
              }
            });
            return updated;
          } else {
            // Standard Cricket: Eigene Punkte für den Spieler selbst
            return { ...prev, [player]: currentScore + pointsEarned };
          }
        });
      }
    }

    // Prüfen, ob das Spiel gewonnen ist
    checkWinCondition(player);

    if (currentDartIndex + 1 === 3) {
      setTimeout(() => nextTurn(), 400);
    } else {
      setCurrentDartIndex((prev) => prev + 1);
    }
  };

  const checkWinCondition = (player: string) => {
    const playerMarks = marks[player];
    const allClosed = CRICKET_TARGETS.every((t) => (playerMarks?.[t] || 0) === 3);

    if (allClosed) {
      const isCutThroat = matchData.cricketVariant === "cutthroat";
      let winsConditionMet = true;

      if (isCutThroat) {
        // Gewinner ist, wer alle geschlossen hat und die WENIGSTEN Punkte besitzt
        const myScore = scores[player] || 0;
        winsConditionMet = matchData.players.every((p: string) => myScore <= (scores[p] || 0));
      } else {
        // Standard: Gewinner hat alle zu und MEISTE oder GLEICHE Punkte
        const myScore = scores[player] || 0;
        winsConditionMet = matchData.players.every((p: string) => myScore >= (scores[p] || 0));
      }

      if (winsConditionMet) {
        finishMatch(player);
      }
    }
  };

  const simulateBotTurn = (botName: string) => {
    if (isMatchFinished) return;
    // Simuliere 3 Darts für den Bot auf zufällige offene Cricket-Ziele
    for (let i = 0; i < 3; i++) {
      const randomTarget = CRICKET_TARGETS[Math.floor(Math.random() * CRICKET_TARGETS.length)];
      const randomMult = Math.random() > 0.6 ? 2 : 1;
      processHit(botName, randomTarget, randomMult);
    }
    setTimeout(() => nextTurn(), 800);
  };

  const finishMatch = async (winner: string) => {
    setMatchWinner(winner);
    setIsMatchFinished(true);

    const matchResultData = {
      ...matchData,
      status: "completed",
      winner,
      completedAt: new Date().toISOString(),
    };

    const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    const updated = history.map((m: any) => (m.matchId === matchId ? matchResultData : m));
    localStorage.setItem("aerodart_match_history", JSON.stringify(updated));

    if (matchId && matchData.userId) {
      try {
        await supabase.from("matches").upsert([
          {
            id: matchId,
            user_id: matchData.userId,
            match_data: matchResultData,
            created_at: matchData.createdAt || new Date().toISOString(),
          }
        ], { onConflict: "id" });
      } catch (err) {
        console.error("Supabase Sync Fehler:", err);
      }
    }
  };

  if (!matchData) {
    return (
      <div className="h-screen bg-black text-white flex flex-col items-center justify-center font-mono gap-4">
        <p>Lade Cricket Match...</p>
        <button onClick={() => router.push("/dashboard")} className="text-xs bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 px-4 py-2 rounded-xl cursor-pointer">
          Zurück zum Dashboard
        </button>
      </div>
    );
  }

  const currentPlayer = matchData.players[activePlayerIndex];

  return (
    <div className="h-screen w-screen bg-[#06080f] text-white font-sans flex flex-col justify-between overflow-hidden select-none relative">
      
      {/* HEADER */}
      <header className="px-6 py-3 flex items-center justify-between border-b border-white/10 bg-[#090d16] shrink-0">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <div className="relative w-28 h-7">
            <Image src="/logo.png" alt="Logo" fill className="object-contain object-left" priority />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-bold px-4 py-1.5 rounded-full uppercase">
            Cricket ({matchData.cricketVariant === "cutthroat" ? "Cut-Throat" : "Standard"})
          </div>
          <div className="bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono font-bold px-3 py-1.5 rounded-full uppercase">
            Am Zug: {currentPlayer} 🎯
          </div>
        </div>

        <button onClick={() => router.push("/dashboard")} className="text-xs font-bold text-red-300 bg-red-500/10 border border-red-500/30 px-3 py-1.5 rounded-xl hover:bg-red-500/20 cursor-pointer">
          Beenden ➔
        </button>
      </header>

      {/* MATCH BEENDET OVERLAY */}
      {isMatchFinished && (
        <div className="absolute inset-0 bg-black/90 z-50 flex items-center justify-center p-6">
          <div className="bg-[#090d16] border border-cyan-500/40 rounded-3xl p-8 max-w-md w-full text-center space-y-6 shadow-2xl">
            <span className="text-xs font-mono uppercase text-cyan-400 font-bold">Cricket Leg Beendet</span>
            <h2 className="text-3xl font-black font-mono text-white">Sieger: <span className="text-cyan-400">{matchWinner}</span></h2>
            <button onClick={() => router.push("/dashboard")} className="w-full py-4 bg-cyan-400 hover:bg-cyan-300 text-black font-black rounded-xl text-xs uppercase cursor-pointer">
              Zurück zum Dashboard
            </button>
          </div>
        </div>
      )}

      {/* MAIN CONTENT */}
      <main className="flex-1 grid grid-cols-12 gap-6 p-6 min-h-0 overflow-hidden">
        
        {/* TABELLE / SCOREBOARD */}
        <div className="col-span-12 lg:col-span-7 bg-[#090d16]/70 border border-white/10 rounded-3xl p-5 flex flex-col justify-between overflow-x-auto">
          <table className="w-full text-center font-mono border-collapse">
            <thead>
              <tr className="border-b border-white/10 text-slate-400 text-xs">
                <th className="py-2 text-left">Ziel</th>
                {matchData.players.map((p: string, idx: number) => (
                  <th key={p} className={`py-2 uppercase ${activePlayerIndex === idx ? "text-cyan-400 font-bold underline" : ""}`}>
                    {p}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CRICKET_TARGETS.map((target) => (
                <tr key={target} className="border-b border-white/5 hover:bg-white/[0.02]">
                  <td className="py-3 text-left font-bold text-sm text-cyan-300">
                    {target === 25 ? "BULL" : target}
                  </td>
                  {matchData.players.map((p: string) => {
                    const mCount = marks[p]?.[target] || 0;
                    const markSymbol = mCount === 0 ? "·" : mCount === 1 ? "/" : mCount === 2 ? "X" : "⨂";
                    return (
                      <td key={p} className="py-3 text-lg font-black text-white">
                        <span className={`px-3 py-1 rounded-lg ${mCount === 3 ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/30" : ""}`}>
                          {markSymbol}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr className="bg-black/30 font-bold text-sm">
                <td className="py-3 text-left text-slate-400">Punkte</td>
                {matchData.players.map((p: string) => (
                  <td key={p} className="py-3 text-cyan-400 text-base">
                    {scores[p] || 0}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* INPUT KEYPAD */}
        <div className="col-span-12 lg:col-span-5 bg-[#090d16] border border-white/10 rounded-3xl p-5 flex flex-col justify-between h-full shadow-xl">
          
          {/* DART ANZEIGE */}
          <div className="grid grid-cols-3 gap-2 shrink-0 mb-3">
            {currentTurnDarts.map((dVal, dIdx) => (
              <div key={dIdx} className={`h-11 rounded-xl border flex items-center justify-between px-3 font-mono font-black text-sm ${currentDartIndex === dIdx ? "bg-cyan-500/10 border-cyan-400 text-cyan-300" : "bg-black/40 border-white/10 text-white"}`}>
                <span className="text-[9px] uppercase text-slate-500">D{dIdx + 1}</span>
                {dVal}
              </div>
            ))}
          </div>

          {/* MULTIPLIKATOR WAHL */}
          <div className="grid grid-cols-3 gap-2 bg-black/40 p-1.5 rounded-xl border border-white/10 shrink-0 mb-3">
            {[{ label: "Single 1x", val: 1 }, { label: "Double 2x", val: 2 }, { label: "Triple 3x", val: 3 }].map((m) => (
              <button key={m.val} onClick={() => setMultiplier(m.val)} className={`py-2 rounded-lg font-bold text-xs uppercase cursor-pointer transition-all ${multiplier === m.val ? "bg-cyan-400 text-black font-black" : "text-slate-400 hover:text-white"}`}>
                {m.label}
              </button>
            ))}
          </div>

          {/* CRICKET SEGMENT TASTEN (15 bis 20 & Bull) */}
          <div className="grid grid-cols-2 gap-2 flex-1">
            {CRICKET_TARGETS.map((target) => (
              <button
                key={target}
                onClick={() => handleSegmentHit(target, multiplier)}
                className="bg-black/50 border border-white/10 hover:border-cyan-400 hover:bg-cyan-500/20 rounded-2xl font-mono font-black text-base text-white transition-all cursor-pointer flex items-center justify-center"
              >
                {target === 25 ? "BULL" : (multiplier > 1 ? `${multiplier === 3 ? "T" : "D"}${target}` : target)}
              </button>
            ))}
            <button
              onClick={() => processHit(currentPlayer, 0, 0)}
              className="col-span-2 bg-red-500/10 border border-red-500/30 hover:bg-red-500/20 rounded-2xl font-mono font-bold text-xs text-red-300 cursor-pointer flex items-center justify-center py-3"
            >
              Fehlwurf (Miss) ✕
            </button>
          </div>

        </div>

      </main>
    </div>
  );
}