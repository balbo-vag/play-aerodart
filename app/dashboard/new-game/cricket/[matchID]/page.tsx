/* ------------------------------------------------------------------ */
/*  CRICKET MATCHID PAGE - AERODART                                    */
/* ------------------------------------------------------------------ */

"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import { useUserPrefs, botDelayMs } from "@/lib/userPrefs";
import { playSound } from "@/lib/sound";
import Celebration, { useCelebration } from "@/components/Celebration";

const CRICKET_TARGETS = [15, 16, 17, 18, 19, 20, 25];

export default function CricketMatchPage() {
  const router = useRouter();
  const params = useParams();
  const matchId = (params?.matchId as string) || "fallback-id";

  // Direkt mit einem Standard-Objekt initialisieren, damit der Ladebildschirm gar nicht erst hängen bleiben kann!
  const [matchData, setMatchData] = useState<any>({
    matchId: matchId,
    mode: "cricket",
    cricketVariant: "standard",
    players: ["Spieler 1", "Bot 60"],
    status: "active",
  });

  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);
  const [marks, setMarks] = useState<{ [player: string]: { [target: number]: number } }>({
    "Spieler 1": { 15: 0, 16: 0, 17: 0, 18: 0, 19: 0, 20: 0, 25: 0 },
    "Bot 60": { 15: 0, 16: 0, 17: 0, 18: 0, 19: 0, 20: 0, 25: 0 },
  });
  const [scores, setScores] = useState<{ [player: string]: number }>({
    "Spieler 1": 0,
    "Bot 60": 0,
  });

  const [isMatchFinished, setIsMatchFinished] = useState<boolean>(false);
  const [matchWinner, setMatchWinner] = useState<string | null>(null);

  const [multiplier, setMultiplier] = useState<number>(1);
  const [currentTurnDarts, setCurrentTurnDarts] = useState<string[]>(["-", "-", "-"]);
  const [currentDartIndex, setCurrentDartIndex] = useState<number>(0);

  // Persönliche Einstellungen (Sound, Effekte, Bot-Tempo)
  const { prefs } = useUserPrefs();
  const [celebration, celebrate] = useCelebration();

  useEffect(() => {
    try {
      const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
      const foundMatch = history.find((m: any) => m.matchId === matchId);

      if (foundMatch) {
        foundMatch.mode = "cricket";
        setMatchData(foundMatch);

        const initialMarks: { [p: string]: { [t: number]: number } } = {};
        const initialScores: { [p: string]: number } = {};

        foundMatch.players.forEach((p: string) => {
          initialScores[p] = 0;
          initialMarks[p] = { 15: 0, 16: 0, 17: 0, 18: 0, 19: 0, 20: 0, 25: 0 };
        });

        setMarks(initialMarks);
        setScores(initialScores);

        if (foundMatch.status === "completed") {
          setIsMatchFinished(true);
          setMatchWinner(foundMatch.winner);
        }
      }
    } catch (e) {
      console.error("Ladefehler:", e);
    }
  }, [matchId]);

  // Bot-Logik für Cricket
  useEffect(() => {
    if (matchData && matchData.players && !isMatchFinished) {
      const currentPlayer = matchData.players[activePlayerIndex];
      if (currentPlayer && currentPlayer.includes("Bot")) {
        const timer = setTimeout(() => {
          simulateBotTurn(currentPlayer);
        }, botDelayMs(1200, prefs.botSpeed));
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
    if (currentPlayer && currentPlayer.includes("Bot")) return;

    processHit(currentPlayer, target, hitMultiplier);
  };

  const processHit = (player: string, target: number, hitMultiplier: number) => {
    if (!player) return;
    let addedMarks = hitMultiplier;
    if (target === 25 && hitMultiplier === 3) addedMarks = 2;

    const currentMarksForPlayer = marks[player]?.[target] || 0;
    const spaceLeftToClose = 3 - currentMarksForPlayer;

    let marksThatClose = Math.min(addedMarks, spaceLeftToClose);
    let overflowMarks = addedMarks - marksThatClose;

    const newPlayerMarks = Math.min(3, currentMarksForPlayer + addedMarks);

    if (target === 0) playSound("miss");
    else if (currentMarksForPlayer < 3 && newPlayerMarks === 3) playSound("close");
    else playSound("mark");
    
    setMarks((prev) => {
      const updatedMarks = {
        ...prev,
        [player]: { ...(prev[player] || { 15: 0, 16: 0, 17: 0, 18: 0, 19: 0, 20: 0, 25: 0 }), [target]: newPlayerMarks }
      };

      if (overflowMarks > 0) {
        const isVariantCutThroat = matchData?.cricketVariant === "cutthroat";
        const allOpponentsOpen = matchData.players.some((p: string) => p !== player && (updatedMarks[p]?.[target] || 0) < 3);

        if (allOpponentsOpen) {
          const baseValue = target === 25 ? 25 : target;
          const pointsEarned = overflowMarks * baseValue;

          setScores((sPrev) => {
            const currentScore = sPrev[player] || 0;
            if (isVariantCutThroat) {
              const updatedScores = { ...sPrev };
              matchData.players.forEach((opp: string) => {
                if (opp !== player && (updatedMarks[opp]?.[target] || 0) < 3) {
                  updatedScores[opp] = (updatedScores[opp] || 0) + pointsEarned;
                }
              });
              return updatedScores;
            } else {
              return { ...sPrev, [player]: currentScore + pointsEarned };
            }
          });
        }
      }

      checkWinCondition(player, updatedMarks);
      return updatedMarks;
    });

    let label = target === 25 ? (hitMultiplier === 2 ? "DBull" : "Bull") : `${hitMultiplier === 3 ? "T" : hitMultiplier === 2 ? "D" : "S"}${target}`;
    if (currentDartIndex < 3) {
      const updatedDarts = [...currentTurnDarts];
      updatedDarts[currentDartIndex] = label;
      setCurrentTurnDarts(updatedDarts);
    }

    if (currentDartIndex + 1 === 3) {
      setTimeout(() => nextTurn(), 400);
    } else {
      setCurrentDartIndex((prev) => prev + 1);
    }
  };

  const checkWinCondition = (player: string, currentMarksState: any) => {
    const playerMarks = currentMarksState[player];
    const allClosed = CRICKET_TARGETS.every((t) => (playerMarks?.[t] || 0) === 3);

    if (allClosed) {
      const isCutThroat = matchData?.cricketVariant === "cutthroat";
      let winsConditionMet = true;

      if (isCutThroat) {
        const myScore = scores[player] || 0;
        winsConditionMet = matchData.players.every((p: string) => myScore <= (scores[p] || 0));
      } else {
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
    for (let i = 0; i < 3; i++) {
      const randomTarget = CRICKET_TARGETS[Math.floor(Math.random() * CRICKET_TARGETS.length)];
      const randomMult = Math.random() > 0.6 ? 2 : 1;
      processHit(botName, randomTarget, randomMult);
    }
    setTimeout(() => nextTurn(), 800);
  };

  const finishMatch = async (winner: string) => {
    if (isMatchFinished) return;
    playSound("matchWin");
    celebrate("confetti");
    setMatchWinner(winner);
    setIsMatchFinished(true);

    const matchResultData = {
      ...matchData,
      mode: "cricket",
      status: "completed",
      winner,
      scores,
      completedAt: new Date().toISOString(),
    };

    const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    const updated = history.map((m: any) => (m.matchId === matchId ? matchResultData : m));
    localStorage.setItem("aerodart_match_history", JSON.stringify(updated));

    if (matchId) {
      try {
        await supabase.from("matches").upsert([
          {
            id: matchId,
            user_id: matchData.userId || null,
            match_data: matchResultData,
            created_at: matchData.createdAt || new Date().toISOString(),
          }
        ], { onConflict: "id" });
      } catch (err) {
        console.error("Supabase Sync Fehler:", err);
      }
    }
  };

  const currentPlayer = matchData?.players?.[activePlayerIndex] || "Spieler 1";

  return (
    <div className="h-screen w-screen bg-[#06080f] text-white font-sans flex flex-col justify-between overflow-hidden select-none relative">
      <Celebration event={celebration} />
      
      {/* HEADER */}
      <header className="px-6 py-3 flex items-center justify-between border-b border-white/10 bg-[#090d16] shrink-0">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <div className="relative w-28 h-7">
            <Image src="/logo.png" alt="Logo" fill className="object-contain object-left" priority />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-bold px-4 py-1.5 rounded-full uppercase">
            Cricket ({matchData?.cricketVariant === "cutthroat" ? "Cut-Throat" : "Standard"})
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
            <span className="text-xs font-mono uppercase text-cyan-400 font-bold">Cricket Match Beendet</span>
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
                {matchData?.players?.map((p: string, idx: number) => (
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
                  {matchData?.players?.map((p: string) => {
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
                {matchData?.players?.map((p: string) => (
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