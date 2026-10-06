"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";

export default function X01MatchPage() {
  const router = useRouter();
  const params = useParams();
  const matchId = params?.matchId as string;

  const [matchData, setMatchData] = useState<any>(null);
  const [scores, setScores] = useState<{ [key: string]: number }>({});
  const [turnStartScores, setTurnStartScores] = useState<{ [key: string]: number }>({});
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);
  const [winner, setWinner] = useState<string | null>(null);

  // Legs Tracker
  const [legWins, setLegWins] = useState<{ [key: string]: number }>({});

  // Checkout PopUp State
  const [pendingCheckoutPlayer, setPendingCheckoutPlayer] = useState<string | null>(null);

  // Chalkboard Historie
  const [playerTurnHistory, setPlayerTurnHistory] = useState<{ [key: string]: number[][] }>({});

  // Eingabe-Modi
  const [inputMode, setInputMode] = useState<"darts" | "total">("darts");
  const [multiplier, setMultiplier] = useState<number>(1);
  const [currentTurnDarts, setCurrentTurnDarts] = useState<number[]>([0, 0, 0]);
  const [currentDartIndex, setCurrentDartIndex] = useState<number>(0);
  const [totalInputString, setTotalInputString] = useState<string>("");

  const [dartsThrownLeg, setDartsThrownLeg] = useState<{ [key: string]: number }>({});
  const [totalDartsMatch, setTotalDartsMatch] = useState<{ [key: string]: number }>({});
  const [totalPointsMatch, setTotalPointsMatch] = useState<{ [key: string]: number }>({});
  const [statsHigh, setStatsHigh] = useState<{ [key: string]: { s60: number; s100: number; s140: number; s180: number } }>({});
  const [bustMessage, setBustMessage] = useState<string | null>(null);

  useEffect(() => {
    if (matchId) {
      const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
      const match = history.find((m: any) => m.matchId === matchId);
      if (match) {
        setMatchData(match);
        setScores(match.scores || {});
        setTurnStartScores(match.scores || {});
        setLegWins(match.legWins || {});

        if (match.winner || match.status === "completed") {
          setWinner(match.winner || match.players[0]);
        }

        const initialDarts: any = {};
        const initialStats: any = {};
        const initialWins: any = {};
        const initialHistory: any = {};
        match.players.forEach((p: string) => {
          initialDarts[p] = match.totalDartsMatch?.[p] || 0;
          initialStats[p] = match.statsHigh?.[p] || { s60: 0, s100: 0, s140: 0, s180: 0 };
          initialWins[p] = match.legWins?.[p] || 0;
          initialHistory[p] = [];
        });
        setDartsThrownLeg(initialDarts);
        setTotalDartsMatch(initialDarts);
        setTotalPointsMatch(initialDarts);
        setStatsHigh(initialStats);
        setLegWins(initialWins);
        setPlayerTurnHistory(initialHistory);
      }
    }
  }, [matchId]);

  useEffect(() => {
    if (matchData && matchData.players && matchData.players.length > 0 && !winner && !pendingCheckoutPlayer) {
      const currentPlayer = matchData.players[activePlayerIndex];
      if (currentPlayer && turnStartScores[currentPlayer] === undefined) {
        setTurnStartScores((prev) => ({
          ...prev,
          [currentPlayer]: scores[currentPlayer] ?? matchData.startScore,
        }));
      }

      if (currentPlayer && currentPlayer.includes("Bot")) {
        const timer = setTimeout(() => {
          simulateBot(activePlayerIndex, scores[currentPlayer] ?? matchData.startScore);
        }, 1000);
        return () => clearTimeout(timer);
      }
    }
  }, [matchData, activePlayerIndex, winner, scores, pendingCheckoutPlayer]);

  const triggerBust = (player: string, reason: string) => {
    const startScore = turnStartScores[player] ?? scores[player];
    setBustMessage(`BUST! (${reason})`);
    setScores((prev) => ({ ...prev, [player]: startScore }));

    setTimeout(() => {
      setBustMessage(null);
      setCurrentTurnDarts([0, 0, 0]);
      setCurrentDartIndex(0);
      setMultiplier(1);
      setTotalInputString("");
      nextTurn();
    }, 1500);
  };

  const nextTurn = () => {
    const nextIndex = (activePlayerIndex + 1) % matchData.players.length;
    const nextPlayer = matchData.players[nextIndex];

    setTurnStartScores((prev) => ({
      ...prev,
      [nextPlayer]: scores[nextPlayer] ?? matchData.startScore,
    }));
    setActivePlayerIndex(nextIndex);
  };

  const handleCheckout = (winningPlayer: string, updatedScores: any) => {
    const newWins = { ...legWins, [winningPlayer]: (legWins[winningPlayer] || 0) + 1 };
    setLegWins(newWins);

    if (matchData?.isManualEnd) {
      setPendingCheckoutPlayer(winningPlayer);
    } else {
      saveMatchComplete(winningPlayer, updatedScores, newWins);
    }
  };

  const startNextLeg = () => {
    if (!matchData) return;
    const resetScores: any = {};
    matchData.players.forEach((p: string) => {
      resetScores[p] = matchData.startScore;
    });

    setScores(resetScores);
    setTurnStartScores(resetScores);
    setCurrentTurnDarts([0, 0, 0]);
    setCurrentDartIndex(0);
    setMultiplier(1);
    setTotalInputString("");
    setPendingCheckoutPlayer(null);
    nextTurn();
  };

  const saveMatchComplete = (winningPlayer: string, finalScores?: any, finalLegWins?: any) => {
    setWinner(winningPlayer);
    setPendingCheckoutPlayer(null);
    const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    const updated = history.map((m: any) => {
      if (m.matchId === matchId) {
        return {
          ...m,
          status: "completed",
          winner: winningPlayer,
          scores: finalScores || scores,
          legWins: finalLegWins || legWins,
          totalDartsMatch,
          totalPointsMatch,
          statsHigh,
        };
      }
      return m;
    });
    localStorage.setItem("aerodart_match_history", JSON.stringify(updated));
  };

  const commitTurn = (scoredValue: number, dartsCount: number) => {
    const currentPlayer = matchData.players[activePlayerIndex];
    const currentScore = scores[currentPlayer] ?? matchData.startScore;
    const newScore = currentScore - scoredValue;

    if (newScore < 0) {
      triggerBust(currentPlayer, "Restpunkte im Minus");
      return;
    }
    if (newScore === 1) {
      triggerBust(currentPlayer, "Rest 1 - Ungültig");
      return;
    }

    const isDoubleOut = matchData.checkoutMode === "Double Out";
    if (newScore === 0 && isDoubleOut && inputMode === "darts") {
      const lastDartVal = currentTurnDarts[dartsCount - 1];
      const wasDoubleHit = multiplier === 2 || lastDartVal === 50;
      if (!wasDoubleHit) {
        triggerBust(currentPlayer, "Kein Doppel-Treffer");
        return;
      }
    }

    const updatedScores = { ...scores, [currentPlayer]: newScore };
    setScores(updatedScores);

    setPlayerTurnHistory((prev) => ({
      ...prev,
      [currentPlayer]: [...(prev[currentPlayer] || []), scoredValue].slice(-4),
    }));

    const newLegDarts = (dartsThrownLeg[currentPlayer] || 0) + dartsCount;
    const newMatchDarts = (totalDartsMatch[currentPlayer] || 0) + dartsCount;
    const newMatchPoints = (totalPointsMatch[currentPlayer] || 0) + scoredValue;

    setDartsThrownLeg({ ...dartsThrownLeg, [currentPlayer]: newLegDarts });
    setTotalDartsMatch({ ...totalDartsMatch, [currentPlayer]: newMatchDarts });
    setTotalPointsMatch({ ...totalPointsMatch, [currentPlayer]: newMatchPoints });

    let h = { ...statsHigh[currentPlayer] };
    if (scoredValue >= 180) h.s180++;
    else if (scoredValue >= 140) h.s140++;
    else if (scoredValue >= 100) h.s100++;
    else if (scoredValue >= 60) h.s60++;
    setStatsHigh({ ...statsHigh, [currentPlayer]: h });

    if (newScore === 0) {
      handleCheckout(currentPlayer, updatedScores);
      return;
    }

    setCurrentTurnDarts([0, 0, 0]);
    setCurrentDartIndex(0);
    setMultiplier(1);
    setTotalInputString("");
    nextTurn();
  };

  const handleDartSegmentClick = (baseVal: number) => {
    if (winner || pendingCheckoutPlayer || !matchData || bustMessage) return;
    const currentPlayer = matchData.players[activePlayerIndex];
    if (currentPlayer?.includes("Bot")) return;

    let val = baseVal * multiplier;
    if ((baseVal === 25 || baseVal === 50) && multiplier === 3) val = 50;

    if (currentDartIndex < 3) {
      const newDarts = [...currentTurnDarts];
      newDarts[currentDartIndex] = val;
      setCurrentTurnDarts(newDarts);

      const nextIdx = currentDartIndex + 1;
      setCurrentDartIndex(nextIdx);
      setMultiplier(1);

      if (nextIdx === 3) {
        const sum = newDarts.reduce((a, b) => a + b, 0);
        setTimeout(() => commitTurn(sum, 3), 150);
      }
    }
  };

  const handleTotalKeypadPress = (val: string | number) => {
    if (winner || pendingCheckoutPlayer || !matchData || bustMessage) return;

    if (val === "DEL") {
      setTotalInputString((prev) => prev.slice(0, -1));
    } else if (val === "ENTER") {
      const total = Number(totalInputString);
      if (isNaN(total) || total < 0 || total > 180) {
        alert("Bitte einen Wert zwischen 0 und 180 eingeben.");
        return;
      }
      commitTurn(total, 3);
    } else {
      if (totalInputString.length < 3) {
        const nextStr = totalInputString + val;
        if (Number(nextStr) <= 180) {
          setTotalInputString(nextStr);
        }
      }
    }
  };

  const simulateBot = (botIndex: number, botScore: number) => {
    if (winner || pendingCheckoutPlayer || !matchData) return;
    const botName = matchData.players[botIndex];
    let avg = 60;
    const matchAvg = botName.match(/\d+/);
    if (matchAvg) avg = Number(matchAvg[0]);

    const points = Math.min(botScore, Math.max(10, Math.floor(avg * 0.8 + Math.random() * 25)));
    const newScore = botScore - points;

    if (newScore < 0 || newScore === 1) {
      triggerBust(botName, "Bot Überworfen");
      return;
    }

    const updatedScores = { ...scores, [botName]: newScore };
    setScores(updatedScores);
    setPlayerTurnHistory((prev) => ({
      ...prev,
      [botName]: [...(prev[botName] || []), points].slice(-4),
    }));

    setTotalDartsMatch((prev) => ({ ...prev, [botName]: (prev[botName] || 0) + 3 }));
    setTotalPointsMatch((prev) => ({ ...prev, [botName]: (prev[botName] || 0) + points }));

    if (newScore === 0) {
      handleCheckout(botName, updatedScores);
      return;
    }
    nextTurn();
  };

  const getLegAvg = (player: string) => {
    const darts = totalDartsMatch[player] || 0;
    if (darts === 0) return "0.0";
    return (((totalPointsMatch[player] || 0) / darts) * 3).toFixed(1);
  };

  if (!matchData) {
    return (
      <div className="h-screen bg-black text-white flex items-center justify-center font-mono">
        <span>Lade X01 Match...</span>
      </div>
    );
  }

  const p1 = matchData.players[0] || "Spieler 1";
  const p2 = matchData.players[1] || "Spieler 2";
  const currentPlayer = matchData.players[activePlayerIndex];
  const isBotActive = currentPlayer?.includes("Bot");

  return (
    <div className="h-screen w-screen bg-[#06080f] text-white font-sans flex flex-col justify-between overflow-hidden select-none">
      
      {/* HEADER */}
      <header className="px-6 py-3 flex items-center justify-between border-b border-white/10 bg-[#090d16] shrink-0">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <div className="relative w-28 h-7">
            <Image src="/logo.png" alt="Logo" fill className="object-contain object-left" priority />
          </div>
        </div>
        <div className="bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-bold px-4 py-1.5 rounded-full uppercase">
          X01 ({matchData.startScore}) • {matchData.checkoutMode}
        </div>
        <button
          onClick={() => router.push("/dashboard/matches")}
          className="text-xs font-bold text-slate-300 bg-white/5 border border-white/10 px-3 py-1.5 rounded-xl hover:bg-white/10"
        >
          Matches ➔
        </button>
      </header>

      {/* BUST OVERLAY */}
      {bustMessage && (
        <div className="absolute inset-0 bg-red-950/90 z-50 flex items-center justify-center animate-in fade-in">
          <div className="text-center space-y-3">
            <h2 className="text-5xl font-black text-white font-mono">{bustMessage}</h2>
            <p className="text-sm font-mono text-red-200">Punkte werden zurückgesetzt...</p>
          </div>
        </div>
      )}

      {/* CHECKOUT POPUP */}
      {pendingCheckoutPlayer && (
        <div className="absolute inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div className="bg-[#0e1422] border border-cyan-500/40 p-8 rounded-3xl max-w-sm w-full text-center space-y-6 shadow-2xl">
            <h2 className="text-2xl font-black font-mono text-cyan-400">LEG GEWONNEN!</h2>
            <p className="text-sm text-slate-300"><strong className="text-white">{pendingCheckoutPlayer}</strong> hat das Leg beendet.</p>
            <div className="space-y-3">
              <button onClick={startNextLeg} className="w-full py-3.5 bg-cyan-400 text-black font-black rounded-xl text-xs uppercase cursor-pointer">
                Nächstes Leg starten
              </button>
              <button onClick={() => saveMatchComplete(pendingCheckoutPlayer)} className="w-full py-3.5 bg-white/10 text-white font-bold rounded-xl text-xs uppercase cursor-pointer">
                Match abschließen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 grid grid-cols-12 gap-6 p-6 min-h-0 overflow-hidden">
        
        {/* LINKE SEITE: SPIELER-SCORES & CHALKBOARD */}
        <div className="col-span-12 lg:col-span-7 flex flex-col gap-4 justify-center h-full">
          {matchData.players.map((player: string, idx: number) => {
            const isActive = activePlayerIndex === idx;
            const historyList = playerTurnHistory[player] || [];

            return (
              <div
                key={player}
                className={`p-6 rounded-3xl border flex items-center justify-between transition-all ${
                  isActive
                    ? "bg-[#0e1628] border-cyan-400 shadow-[0_0_30px_rgba(34,211,238,0.1)]"
                    : "bg-[#090d16]/50 border-white/10 opacity-60"
                }`}
              >
                {/* LINZES CHALKBOARD: Letzte Würfe */}
                <div className="w-24 flex flex-col gap-1 font-mono text-xs text-slate-400 border-r border-white/10 pr-4">
                  <span className="text-[10px] uppercase text-slate-500 font-bold mb-1">Letzte Aufnahmen</span>
                  {historyList.length === 0 ? (
                    <span className="text-slate-600 italic">-</span>
                  ) : (
                    historyList.slice(-3).map((val, hIdx) => (
                      <span key={hIdx} className="text-slate-300 font-bold">
                        {val}
                      </span>
                    ))
                  )}
                </div>

                {/* SPIELER INFO & SCORE */}
                <div className="flex-1 text-center px-4">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <span className="font-bold text-sm uppercase tracking-wider text-slate-200">{player}</span>
                    {isActive && <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />}
                  </div>
                  <div className="text-8xl font-black font-mono tracking-tighter text-white">
                    {scores[player] !== undefined ? scores[player] : matchData.startScore}
                  </div>
                </div>

                {/* RECHTES CHALKBOARD: Legs & AVG */}
                <div className="w-28 flex flex-col items-end font-mono text-xs border-l border-white/10 pl-4 text-right">
                  <span className="text-slate-500 text-[10px] uppercase font-bold">Legs</span>
                  <span className="text-xl font-black text-cyan-400 mb-2">{legWins[player] || 0}</span>
                  <span className="text-slate-500 text-[10px] uppercase font-bold">Average</span>
                  <span className="text-sm font-bold text-slate-200">{getLegAvg(player)}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* RECHTE SEITE: KEYPAD (MAXIMALER PLATZ FÜR EINZELNE DARTS) */}
        <div className="col-span-12 lg:col-span-5 bg-[#090d16] border border-white/10 rounded-3xl p-5 flex flex-col justify-between h-full relative shadow-xl">
          {isBotActive && (
            <div className="absolute inset-0 bg-black/70 backdrop-blur-xs z-20 rounded-3xl flex flex-col items-center justify-center space-y-2">
              <span className="text-3xl animate-bounce">🤖</span>
              <p className="text-xs font-mono text-cyan-400 font-bold">{currentPlayer} wirft...</p>
            </div>
          )}

          {/* INPUT MODUS AUSWAHL */}
          <div className="space-y-3 shrink-0">
            <div className="grid grid-cols-2 gap-2 bg-black/40 p-1 rounded-2xl border border-white/10">
              <button
                onClick={() => setInputMode("darts")}
                className={`py-2 rounded-xl font-bold text-xs uppercase cursor-pointer transition-all ${
                  inputMode === "darts" ? "bg-cyan-400 text-black font-black" : "text-slate-400 hover:text-white"
                }`}
              >
                Einzelne Darts
              </button>
              <button
                onClick={() => setInputMode("total")}
                className={`py-2 rounded-xl font-bold text-xs uppercase cursor-pointer transition-all ${
                  inputMode === "total" ? "bg-cyan-400 text-black font-black" : "text-slate-400 hover:text-white"
                }`}
              >
                Aufnahme Gesamt
              </button>
            </div>

            {/* ANZEIGE FÜR JEWEILIGEN MODUS */}
            {inputMode === "darts" ? (
              <div className="grid grid-cols-3 gap-2">
                {currentTurnDarts.map((dVal, dIdx) => (
                  <div
                    key={dIdx}
                    className={`h-11 rounded-xl border flex items-center justify-between px-3 font-mono font-black text-base ${
                      currentDartIndex === dIdx
                        ? "bg-cyan-500/10 border-cyan-400 text-cyan-300 ring-1 ring-cyan-400/50"
                        : "bg-black/40 border-white/10 text-white"
                    }`}
                  >
                    <span className="text-[9px] uppercase text-slate-500 font-sans">D{dIdx + 1}</span>
                    {dVal}
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-11 rounded-xl border bg-black/40 border-cyan-400 text-cyan-300 flex items-center justify-center font-mono font-black text-xl">
                {totalInputString || "0"}
              </div>
            )}
          </div>

          {/* DYNAMISCHES KEYPAD (FÜLLT DEN GESAMTEN RESTPLATZ AUS) */}
          {inputMode === "darts" ? (
            <div className="flex-1 flex flex-col gap-2 justify-center my-2">
              {/* Multiplikator-Buttons */}
              <div className="grid grid-cols-3 gap-2 bg-black/40 p-1.5 rounded-xl border border-white/10 shrink-0">
                {[
                  { label: "Single 1x", val: 1 },
                  { label: "Double 2x", val: 2 },
                  { label: "Triple 3x", val: 3 },
                ].map((m) => (
                  <button
                    key={m.val}
                    onClick={() => setMultiplier(m.val)}
                    className={`py-2.5 rounded-lg font-bold text-xs uppercase transition-all cursor-pointer ${
                      multiplier === m.val
                        ? m.val === 3 ? "bg-amber-400 text-black font-black shadow-md shadow-amber-400/20" : m.val === 2 ? "bg-cyan-400 text-black font-black shadow-md shadow-cyan-400/20" : "bg-white/20 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* Zahlenfelder 20 bis 1 (Größere Touch-Flächen für maximale Ausnutzung) */}
              <div className="grid grid-cols-5 gap-1.5 flex-1">
                {[20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((num) => (
                  <button
                    key={num}
                    onClick={() => handleDartSegmentClick(num)}
                    className="bg-black/50 border border-white/10 hover:border-cyan-400 hover:bg-cyan-500/20 rounded-xl font-mono font-bold text-sm text-white transition-all cursor-pointer active:scale-95 flex items-center justify-center"
                  >
                    {multiplier > 1 ? `${multiplier === 3 ? 'T' : 'D'}${num}` : num}
                  </button>
                ))}
              </div>

              {/* Sonderfelder: 25, Bull, 0 */}
              <div className="grid grid-cols-3 gap-1.5 shrink-0">
                <button onClick={() => handleDartSegmentClick(25)} className="py-3 bg-black/50 border border-white/10 hover:border-cyan-400 hover:bg-cyan-500/20 rounded-xl font-mono font-bold text-xs text-white cursor-pointer transition-all">25</button>
                <button onClick={() => handleDartSegmentClick(50)} className="py-3 bg-black/50 border border-white/10 hover:border-cyan-400 hover:bg-cyan-500/20 rounded-xl font-mono font-bold text-xs text-white cursor-pointer transition-all">Bull</button>
                <button onClick={() => handleDartSegmentClick(0)} className="py-3 bg-black/50 border border-white/10 hover:border-cyan-400 hover:bg-cyan-500/20 rounded-xl font-mono font-bold text-xs text-white cursor-pointer transition-all">0</button>
              </div>
            </div>
          ) : (
            /* KLASSISCHES NUMMERNFELD FÜR GESAMTEINGABE */
            <div className="grid grid-cols-3 gap-2 my-auto">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                <button
                  key={num}
                  onClick={() => handleTotalKeypadPress(num)}
                  className="py-5 bg-[#121929] hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-400 rounded-2xl font-mono font-bold text-lg text-white transition-all cursor-pointer active:scale-95"
                >
                  {num}
                </button>
              ))}
              <button
                onClick={() => handleTotalKeypadPress("DEL")}
                className="py-5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 rounded-2xl font-mono font-bold text-xs uppercase cursor-pointer"
              >
                DEL
              </button>
              <button
                onClick={() => handleTotalKeypadPress(0)}
                className="py-5 bg-[#121929] hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-400 rounded-2xl font-mono font-bold text-lg text-white transition-all cursor-pointer active:scale-95"
              >
                0
              </button>
              <button
                onClick={() => handleTotalKeypadPress("ENTER")}
                className="py-5 bg-cyan-400 hover:bg-cyan-300 text-black rounded-2xl font-mono font-black text-xs uppercase tracking-wider cursor-pointer shadow-lg shadow-cyan-400/10"
              >
                ENTER ↵
              </button>
            </div>
          )}
        </div>

      </main>
    </div>
  );
}