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
    <div className="relative flex h-screen w-screen select-none flex-col justify-between overflow-hidden bg-[#05070f] font-sans text-white antialiased">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_75%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute -top-40 left-1/2 h-[28rem] w-[44rem] -translate-x-1/2 rounded-full bg-indigo-500/15 blur-[120px]" />
      <Celebration event={celebration} />
      
      {/* HEADER */}
      <header className="relative z-10 flex shrink-0 items-center justify-between border-b border-white/[0.08] bg-[#05070f]/70 px-6 py-3 backdrop-blur-2xl">
        <div className="flex cursor-pointer items-center" onClick={() => router.push("/dashboard")}>
          <div className="relative w-28 h-7">
            <Image src="/logo.png" alt="Logo" fill className="object-contain object-left" priority />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-full bg-cyan-400/10 px-4 py-1.5 text-xs font-semibold text-cyan-200 ring-1 ring-inset ring-cyan-300/25">
            Cricket ({matchData?.cricketVariant === "cutthroat" ? "Cut-Throat" : "Standard"})
          </div>
          <div role="status" className="rounded-full bg-amber-400/10 px-3.5 py-1.5 text-xs font-semibold text-amber-200 ring-1 ring-inset ring-amber-300/25">
            Am Zug: {currentPlayer} 🎯
          </div>
        </div>

        <button onClick={() => router.push("/dashboard")} className="cursor-pointer rounded-full bg-rose-500/10 px-4 py-1.5 text-xs font-semibold text-rose-200 ring-1 ring-inset ring-rose-300/25 transition-colors hover:bg-rose-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70">
          Beenden ➔
        </button>
      </header>

      {/* MATCH BEENDET OVERLAY */}
      {isMatchFinished && (
        <div role="dialog" aria-modal="true" className="absolute inset-0 z-50 flex items-center justify-center bg-[#05070f]/90 p-6 backdrop-blur-md">
          <div className="w-full max-w-md space-y-6 rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/90 p-8 text-center shadow-2xl backdrop-blur-2xl">
            <span className="text-sm font-semibold text-cyan-300">Cricket Match Beendet</span>
            <h2 className="text-3xl font-black tracking-tight text-white">Sieger: <span className="text-cyan-400">{matchWinner}</span></h2>
            <button onClick={() => router.push("/dashboard")} className="w-full cursor-pointer rounded-full bg-white py-4 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70">
              Zurück zum Dashboard
            </button>
          </div>
        </div>
      )}

      {/* MAIN CONTENT */}
      <main className="relative z-10 grid min-h-0 flex-1 grid-cols-12 gap-6 overflow-hidden p-6">
        
        {/* TABELLE / SCOREBOARD */}
        <div className="col-span-12 flex flex-col justify-between overflow-x-auto rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-5 backdrop-blur-2xl lg:col-span-7">
          <table className="w-full border-collapse text-center tabular-nums">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs text-slate-400">
                <th className="py-2 text-left font-medium">Ziel</th>
                {matchData?.players?.map((p: string, idx: number) => (
                  <th key={p} className={`py-2 font-medium ${activePlayerIndex === idx ? "font-bold text-cyan-300" : ""}`}>
                    {p}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {CRICKET_TARGETS.map((target) => (
                <tr key={target} className="border-b border-white/[0.05] transition-colors hover:bg-white/[0.03]">
                  <td className="py-3 text-left text-sm font-bold text-cyan-200">
                    {target === 25 ? "BULL" : target}
                  </td>
                  {matchData?.players?.map((p: string) => {
                    const mCount = marks[p]?.[target] || 0;
                    const markSymbol = mCount === 0 ? "·" : mCount === 1 ? "/" : mCount === 2 ? "X" : "⨂";
                    return (
                      <td key={p} className="py-3 text-lg font-black text-white">
                        <span className={`rounded-full px-3 py-1 ${mCount === 3 ? "bg-cyan-400/15 text-cyan-200 ring-1 ring-inset ring-cyan-300/30" : mCount === 0 ? "text-slate-600" : ""}`}>
                          {markSymbol}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr className="bg-white/[0.04] text-sm font-bold">
                <td className="rounded-l-2xl py-3 pl-3 text-left text-slate-400">Punkte</td>
                {matchData?.players?.map((p: string) => (
                  <td key={p} className="py-3 text-lg text-cyan-300">
                    {scores[p] || 0}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        {/* INPUT KEYPAD */}
        <div className="col-span-12 flex h-full flex-col justify-between rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-5 shadow-xl backdrop-blur-2xl lg:col-span-5">
          
          {/* DART ANZEIGE */}
          <div className="grid grid-cols-3 gap-2 shrink-0 mb-3">
            {currentTurnDarts.map((dVal, dIdx) => (
              <div key={dIdx} className={`flex h-11 items-center justify-between rounded-2xl px-3.5 text-sm font-black tabular-nums ring-1 ring-inset transition-colors ${currentDartIndex === dIdx ? "bg-cyan-400/10 text-cyan-200 ring-cyan-300/50" : "bg-white/[0.04] text-white ring-white/10"}`}>
                <span className="text-[10px] font-medium text-slate-500">D{dIdx + 1}</span>
                {dVal}
              </div>
            ))}
          </div>

          {/* MULTIPLIKATOR WAHL */}
          <div role="group" aria-label="Multiplikator" className="mb-3 grid shrink-0 grid-cols-3 gap-1.5 rounded-full bg-white/[0.04] p-1.5 ring-1 ring-inset ring-white/10">
            {[{ label: "Single 1x", val: 1 }, { label: "Double 2x", val: 2 }, { label: "Triple 3x", val: 3 }].map((m) => (
              <button key={m.val} onClick={() => setMultiplier(m.val)} aria-pressed={multiplier === m.val} className={`cursor-pointer rounded-full py-2 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 ${multiplier === m.val ? "bg-white font-bold text-slate-950" : "text-slate-400 hover:text-white"}`}>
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
                className="flex cursor-pointer items-center justify-center rounded-2xl bg-white/[0.04] text-base font-black tabular-nums text-white ring-1 ring-inset ring-white/10 transition-all hover:bg-cyan-400/15 hover:ring-cyan-300/50 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
              >
                {target === 25 ? "BULL" : (multiplier > 1 ? `${multiplier === 3 ? "T" : "D"}${target}` : target)}
              </button>
            ))}
            <button
              onClick={() => processHit(currentPlayer, 0, 0)}
              className="col-span-2 flex cursor-pointer items-center justify-center rounded-full bg-rose-500/10 py-3 text-xs font-semibold text-rose-200 ring-1 ring-inset ring-rose-300/25 transition-colors hover:bg-rose-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
            >
              Fehlwurf (Miss) ✕
            </button>
          </div>

        </div>

      </main>
    </div>
  );
}