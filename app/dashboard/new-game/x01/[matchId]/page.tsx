"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import BottomNav from "@/components/BottomNav";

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

  // Checkout PopUp State für manuelles Ende
  const [pendingCheckoutPlayer, setPendingCheckoutPlayer] = useState<string | null>(null);

  const [currentTurnDarts, setCurrentTurnDarts] = useState<number[]>([0, 0, 0]);
  const [currentDartIndex, setCurrentDartIndex] = useState<number>(0);
  const [dartsThrownLeg, setDartsThrownLeg] = useState<{ [key: string]: number }>({});
  const [totalDartsMatch, setTotalDartsMatch] = useState<{ [key: string]: number }>({});
  const [totalPointsMatch, setTotalPointsMatch] = useState<{ [key: string]: number }>({});
  const [statsHigh, setStatsHigh] = useState<{ [key: string]: { s60: number; s100: number; s140: number; s180: number } }>({});

  const [inputMode, setInputMode] = useState<"darts" | "total">("darts");
  const [totalInputScore, setTotalInputScore] = useState<string>("");

  const [multiplier, setMultiplier] = useState<number>(1);
  const [bustMessage, setBustMessage] = useState<string | null>(null);

  const [customShortcuts, setCustomShortcuts] = useState<number[]>([26, 41, 45, 60, 81, 100, 140, 180]);
  const [newShortcutVal, setNewShortcutVal] = useState<string>("");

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

        if (match.totalDartsMatch) setTotalDartsMatch(match.totalDartsMatch);
        if (match.totalPointsMatch) setTotalPointsMatch(match.totalPointsMatch);
        if (match.statsHigh) setStatsHigh(match.statsHigh);

        const initialDarts: any = {};
        const initialStats: any = {};
        const initialWins: any = {};
        match.players.forEach((p: string) => {
          initialDarts[p] = match.totalDartsMatch?.[p] || 0;
          initialStats[p] = match.statsHigh?.[p] || { s60: 0, s100: 0, s140: 0, s180: 0 };
          initialWins[p] = match.legWins?.[p] || 0;
        });
        setDartsThrownLeg(initialDarts);
        if (!match.totalDartsMatch) setTotalDartsMatch(initialDarts);
        if (!match.totalPointsMatch) setTotalPointsMatch(initialDarts);
        if (!match.statsHigh) setStatsHigh(initialStats);
        if (!match.legWins) setLegWins(initialWins);
      }

      const savedShortcuts = localStorage.getItem("aerodart_custom_shortcuts");
      if (savedShortcuts) {
        try {
          setCustomShortcuts(JSON.parse(savedShortcuts));
        } catch (e) {
          console.error(e);
        }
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
        }, 1200);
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
      nextTurn();
    }, 2000);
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

  // Wird aufgerufen, wenn ein Spieler 0 Punkte erreicht
  const handleCheckout = (winningPlayer: string, updatedScores: any) => {
    const newWins = { ...legWins, [winningPlayer]: (legWins[winningPlayer] || 0) + 1 };
    setLegWins(newWins);

    // Falls manuelles Match-Ende aktiviert ist -> Pop-Up öffnen
    if (matchData?.isManualEnd) {
      setPendingCheckoutPlayer(winningPlayer);
    } else {
      // Normale Logik (sofort beenden)
      saveMatchComplete(winningPlayer, updatedScores, newWins);
    }
  };

  // Startet das nächste Leg im manuellen Ende Modus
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
    setPendingCheckoutPlayer(null);

    // Nächsten Spieler anfangen lassen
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

  const getCheckoutWay = (score: number) => {
    if (score > 170 || score <= 1 || [169, 168, 166, 165, 163, 162, 159].includes(score)) return null;

    const checkouts: { [key: number]: string } = {
      170: "T20 • T20 • Bull", 167: "T20 • T19 • Bull", 164: "T20 • T18 • Bull", 161: "T20 • T17 • Bull",
      160: "T20 • T20 • D20", 158: "T20 • T20 • D19", 157: "T20 • T19 • D20", 156: "T20 • T20 • D18",
      150: "T20 • T18 • D18", 140: "T20 • T20 • D10", 130: "T20 • 20 • Bull", 120: "T20 • 20 • D20",
      110: "T20 • 10 • D20", 100: "T20 • D20",
    };

    if (checkouts[score]) return checkouts[score];
    if (score <= 40 && score % 2 === 0) return `D${score / 2}`;
    if (score === 50) return `Bull`;
    if (score <= 50) return `1 • D${(score - 1) / 2}`;

    return `Finish mgl.`;
  };

  const handleNumberInput = (baseVal: number) => {
    if (winner || pendingCheckoutPlayer || !matchData || bustMessage) return;

    let calculatedVal = baseVal * multiplier;
    if ((baseVal === 25 || baseVal === 50) && multiplier === 3) calculatedVal = 50;

    if (currentDartIndex < 3) {
      const currentPlayer = matchData.players[activePlayerIndex];
      const currentScore = scores[currentPlayer] ?? matchData.startScore;
      const newScore = currentScore - calculatedVal;

      const newDarts = [...currentTurnDarts];
      newDarts[currentDartIndex] = calculatedVal;
      setCurrentTurnDarts(newDarts);

      const isDoubleOut = matchData.checkoutMode === "Double Out";
      const isDoubleHit = multiplier === 2;
      const isBullseye = baseVal === 50;

      if (newScore < 0) {
        triggerBust(currentPlayer, "Restpunkte im Minus");
        return;
      }

      if (newScore === 1) {
        triggerBust(currentPlayer, "Rest 1 - Kein Doppel möglich");
        return;
      }

      if (newScore === 0 && isDoubleOut && !(isDoubleHit || isBullseye)) {
        triggerBust(currentPlayer, "Kein Doppel-Treffer");
        return;
      }

      setMultiplier(1);
      const updatedScores = { ...scores, [currentPlayer]: newScore };
      setScores(updatedScores);

      const newLegDarts = (dartsThrownLeg[currentPlayer] || 0) + 1;
      const newMatchDarts = (totalDartsMatch[currentPlayer] || 0) + 1;
      const newMatchPoints = (totalPointsMatch[currentPlayer] || 0) + calculatedVal;

      setDartsThrownLeg({ ...dartsThrownLeg, [currentPlayer]: newLegDarts });
      setTotalDartsMatch({ ...totalDartsMatch, [currentPlayer]: newMatchDarts });
      setTotalPointsMatch({ ...totalPointsMatch, [currentPlayer]: newMatchPoints });

      if (newScore === 0) {
        handleCheckout(currentPlayer, updatedScores);
        return;
      }

      const nextIndex = currentDartIndex + 1;
      setCurrentDartIndex(nextIndex);

      if (nextIndex === 3) {
        const turnTotal = newDarts.reduce((a, b) => a + b, 0);
        let h = { ...statsHigh[currentPlayer] };
        if (turnTotal >= 180) h.s180++;
        else if (turnTotal >= 140) h.s140++;
        else if (turnTotal >= 100) h.s100++;
        else if (turnTotal >= 60) h.s60++;
        setStatsHigh({ ...statsHigh, [currentPlayer]: h });

        setTimeout(() => {
          setCurrentTurnDarts([0, 0, 0]);
          setCurrentDartIndex(0);
          setMultiplier(1);
          nextTurn();
        }, 200);
      }
    }
  };

  const handleKeyPad = (val: string | number) => {
    if (winner || pendingCheckoutPlayer || !matchData || bustMessage || matchData.players[activePlayerIndex]?.includes("Bot")) return;

    if (val === "DEL") {
      if (inputMode === "total") {
        setTotalInputScore((prev) => prev.slice(0, -1));
      } else if (currentDartIndex > 0) {
        const targetIndex = currentDartIndex - 1;
        const removedVal = currentTurnDarts[targetIndex];
        const newDarts = [...currentTurnDarts];
        newDarts[targetIndex] = 0;
        setCurrentTurnDarts(newDarts);
        setCurrentDartIndex(targetIndex);

        const currentPlayer = matchData.players[activePlayerIndex];
        const currentScore = scores[currentPlayer] ?? matchData.startScore;

        setScores({ ...scores, [currentPlayer]: currentScore + removedVal });
        setDartsThrownLeg((prev) => ({ ...prev, [currentPlayer]: Math.max(0, (prev[currentPlayer] || 0) - 1) }));
        setTotalDartsMatch((prev) => ({ ...prev, [currentPlayer]: Math.max(0, (prev[currentPlayer] || 0) - 1) }));
        setTotalPointsMatch((prev) => ({ ...prev, [currentPlayer]: Math.max(0, (totalPointsMatch[currentPlayer] || 0) - removedVal) }));
      }
    } else if (val === "ENTER") {
      if (inputMode === "total") {
        const total = Number(totalInputScore);
        if (isNaN(total) || total < 0 || total > 180) {
          alert("Gültigen Wert zwischen 0 und 180 eingeben.");
          return;
        }
        submitTurnTotal(total);
      } else if (currentDartIndex > 0) {
        const currentPlayer = matchData.players[activePlayerIndex];
        const turnTotal = currentTurnDarts.reduce((a, b) => a + b, 0);

        let h = { ...statsHigh[currentPlayer] };
        if (turnTotal >= 180) h.s180++;
        else if (turnTotal >= 140) h.s140++;
        else if (turnTotal >= 100) h.s100++;
        else if (turnTotal >= 60) h.s60++;
        setStatsHigh({ ...statsHigh, [currentPlayer]: h });

        setCurrentTurnDarts([0, 0, 0]);
        setCurrentDartIndex(0);
        setMultiplier(1);
        nextTurn();
      }
    } else if (typeof val === "number") {
      if (inputMode === "total") {
        setTotalInputScore((prev) => (prev.length < 3 ? prev + val : prev));
      } else {
        handleNumberInput(val);
      }
    }
  };

  const submitTurnTotal = (totalPoints: number) => {
    if (winner || pendingCheckoutPlayer || totalPoints > 180 || matchData.players[activePlayerIndex]?.includes("Bot")) return;

    const currentPlayer = matchData.players[activePlayerIndex];
    const currentScore = scores[currentPlayer];
    const newScore = currentScore - totalPoints;

    if (newScore < 0 || newScore === 1) {
      triggerBust(currentPlayer, newScore < 0 ? "Restpunkte im Minus" : "Rest 1 - Kein Doppel möglich");
      setTotalInputScore("");
      return;
    }

    const updatedScores = { ...scores, [currentPlayer]: newScore };
    setScores(updatedScores);
    const newLegDarts = (dartsThrownLeg[currentPlayer] || 0) + 3;
    const newMatchDarts = (totalDartsMatch[currentPlayer] || 0) + 3;
    const newMatchPoints = (totalPointsMatch[currentPlayer] || 0) + totalPoints;

    setDartsThrownLeg({ ...dartsThrownLeg, [currentPlayer]: newLegDarts });
    setTotalDartsMatch({ ...totalDartsMatch, [currentPlayer]: newMatchDarts });
    setTotalPointsMatch({ ...totalPointsMatch, [currentPlayer]: newMatchPoints });
    setTotalInputScore("");

    let h = { ...statsHigh[currentPlayer] };
    if (totalPoints >= 180) h.s180++;
    else if (totalPoints >= 140) h.s140++;
    else if (totalPoints >= 100) h.s100++;
    else if (totalPoints >= 60) h.s60++;
    setStatsHigh({ ...statsHigh, [currentPlayer]: h });

    if (newScore === 0) {
      handleCheckout(currentPlayer, updatedScores);
      return;
    }

    nextTurn();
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
    setTotalDartsMatch((prev) => ({ ...prev, [botName]: (prev[botName] || 0) + 3 }));
    setTotalPointsMatch((prev) => ({ ...prev, [botName]: (prev[botName] || 0) + points }));

    if (newScore === 0) {
      handleCheckout(botName, updatedScores);
      return;
    }

    nextTurn();
  };

  const addCustomShortcut = () => {
    const val = Number(newShortcutVal);
    if (!isNaN(val) && val > 0 && val <= 180 && !customShortcuts.includes(val)) {
      const updated = [...customShortcuts, val].sort((a, b) => a - b);
      setCustomShortcuts(updated);
      localStorage.setItem("aerodart_custom_shortcuts", JSON.stringify(updated));
      setNewShortcutVal("");
    }
  };

  const removeCustomShortcut = (val: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = customShortcuts.filter((s) => s !== val);
    setCustomShortcuts(updated);
    localStorage.setItem("aerodart_custom_shortcuts", JSON.stringify(updated));
  };

  const getLegAvg = (player: string) => {
    const darts = totalDartsMatch[player] || 0;
    if (darts === 0) return "0.0";
    return (((totalPointsMatch[player] || 0) / darts) * 3).toFixed(1);
  };

  if (!matchData) {
    return (
      <div className="h-screen bg-[#030408] text-slate-100 flex items-center justify-center font-mono">
        <span className="w-4 h-4 rounded-full bg-cyan-400 animate-ping mr-3" /> Lade Match-Daten...
      </div>
    );
  }

  const p1 = matchData.players[0] || "Spieler 1";
  const p2 = matchData.players[1] || "Bot / Spieler 2";
  const currentPlayer = matchData.players[activePlayerIndex];
  const currentScore = scores[currentPlayer] || matchData.startScore;
  const checkoutText = getCheckoutWay(currentScore);
  const isBotActive = currentPlayer?.includes("Bot");

  return (
    <div className="h-screen w-screen bg-[#030408] text-slate-100 font-sans flex flex-col justify-between overflow-hidden relative selection:bg-cyan-500 selection:text-black">
      {/* Background Glows */}
      <div className="absolute -top-32 left-1/4 w-[500px] h-[500px] bg-cyan-600/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[140px] pointer-events-none" />

      {/* Header */}
      <header className="px-6 py-2 flex items-center justify-between border-b border-white/[0.08] bg-[#030408]/80 backdrop-blur-3xl shrink-0 z-20">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <div className="relative w-28 h-7">
            <Image src="/logo.png" alt="AeroDart Logo" fill className="object-contain object-left" priority />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 text-[10px] font-mono font-bold px-3 py-1 rounded-full uppercase">
            X01 ({matchData.startScore}) • {matchData.checkoutMode} {matchData.isManualEnd && "• Endlos"}
          </span>
          {!winner && checkoutText && (
            <div className="bg-amber-500/10 border border-amber-500/30 px-3 py-1 rounded-full text-xs font-mono font-bold text-amber-300">
              Checkout: {checkoutText}
            </div>
          )}
        </div>

        <button
          onClick={() => router.push("/dashboard/matches")}
          className="text-xs font-semibold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-3 py-1.5 rounded-xl hover:bg-cyan-500/20"
        >
          📜 Matches
        </button>
      </header>

      {/* Bust Alert Overlay */}
      {bustMessage && (
        <div className="absolute inset-0 bg-rose-950/80 backdrop-blur-md z-50 flex items-center justify-center animate-in fade-in duration-200">
          <div className="bg-rose-900/90 border border-rose-500 p-8 rounded-3xl text-center space-y-2 shadow-2xl">
            <span className="text-6xl">💥</span>
            <h2 className="text-3xl font-black text-white font-mono uppercase tracking-wider">{bustMessage}</h2>
            <p className="text-xs font-mono text-rose-200">Punkte werden zurückgesetzt...</p>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 🎯 POPUP MODAL FÜR MANUELLES MATCH-ENDE (NACH EINEM CHECKOUT) */}
      {/* ========================================================================= */}
      {pendingCheckoutPlayer && (
        <div className="absolute inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-[#0b0f19] border border-cyan-500/30 p-8 rounded-3xl max-w-md w-full text-center space-y-6 shadow-2xl relative overflow-hidden">
            <div className="absolute -top-10 left-1/2 -translate-x-1/2 w-40 h-40 bg-cyan-500/20 rounded-full blur-2xl pointer-events-none" />
            
            <div className="space-y-2 relative z-10">
              <span className="text-5xl">🎯</span>
              <h2 className="text-2xl font-black text-white font-mono uppercase tracking-wider">
                Leg-Gewinn!
              </h2>
              <p className="text-sm text-cyan-300 font-semibold">
                <strong className="text-white">{pendingCheckoutPlayer}</strong> hat das Leg gecheckt.
              </p>
            </div>

            <p className="text-xs text-slate-400">
              Wie möchtest du mit der Partie fortfahren?
            </p>

            <div className="flex flex-col gap-3 relative z-10">
              <button
                onClick={startNextLeg}
                className="w-full py-3.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black rounded-xl text-xs uppercase tracking-wider transition-all shadow-lg hover:shadow-cyan-500/20 cursor-pointer"
              >
                ▶️ Nächstes Leg starten
              </button>
              <button
                onClick={() => saveMatchComplete(pendingCheckoutPlayer)}
                className="w-full py-3.5 bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 font-bold rounded-xl text-xs uppercase tracking-wider transition-all cursor-pointer"
              >
                🏁 Match jetzt abschließen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 🏆 MATCH COMPLETED / ENDSCREEN VIEW */}
      {/* ========================================================================= */}
      {winner ? (
        <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-4 flex flex-col justify-between min-h-0 overflow-y-auto relative z-10 space-y-4">
          
          {/* Top Banner mit Spielernamen & Score */}
          <div className="grid grid-cols-2 rounded-2xl overflow-hidden border border-white/10 bg-slate-900/80 backdrop-blur-xl shadow-2xl">
            {/* Player 1 */}
            <div className={`p-6 flex flex-col items-center justify-center transition-all ${winner === p1 ? "bg-gradient-to-r from-fuchsia-800/80 to-purple-900/80 text-white" : "bg-slate-950/50 text-slate-400"}`}>
              <span className="text-xs font-mono uppercase tracking-wider mb-1 flex items-center gap-2">
                👤 {p1} {winner === p1 && "👑"}
              </span>
              <span className="text-6xl font-black font-mono">{legWins[p1] || (scores[p1] === 0 ? "1" : "0")}</span>
            </div>

            {/* Player 2 / Bot */}
            <div className={`p-6 flex flex-col items-center justify-center transition-all ${winner === p2 ? "bg-gradient-to-r from-teal-800/80 to-emerald-900/80 text-white" : "bg-slate-950/50 text-slate-400"}`}>
              <span className="text-xs font-mono uppercase tracking-wider mb-1 flex items-center gap-2">
                🤖 {p2} {winner === p2 && "👑"}
              </span>
              <span className="text-6xl font-black font-mono">{legWins[p2] || (scores[p2] === 0 ? "1" : "0")}</span>
            </div>
          </div>

          {/* Spielstatistik Details */}
          <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 space-y-4 backdrop-blur-xl">
            <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-slate-400 border-b border-white/10 pb-2">
              Spielstatistik
            </h3>

            <div className="grid grid-cols-12 gap-6 items-center font-mono">
              <div className="col-span-8 space-y-3 border-r border-white/10 pr-6">
                <div className="flex items-center justify-between text-xs">
                  <span className="px-2 py-0.5 rounded bg-fuchsia-500/20 text-fuchsia-300 font-bold">{getLegAvg(p1)}</span>
                  <span className="text-slate-400 text-[11px]">3-Dart-Average</span>
                  <span className="px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 font-bold">{getLegAvg(p2)}</span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="px-2 py-0.5 rounded bg-fuchsia-500/20 text-fuchsia-300 font-bold">
                    {statsHigh[p1]?.s180 ? 180 : statsHigh[p1]?.s140 ? 140 : statsHigh[p1]?.s100 ? 100 : statsHigh[p1]?.s60 ? 60 : "-"}
                  </span>
                  <span className="text-slate-400 text-[11px]">Höchster Aufnahme-Wert</span>
                  <span className="px-2 py-0.5 rounded bg-teal-500/20 text-teal-300 font-bold">
                    {statsHigh[p2]?.s180 ? 180 : statsHigh[p2]?.s140 ? 140 : statsHigh[p2]?.s100 ? 100 : statsHigh[p2]?.s60 ? 60 : "-"}
                  </span>
                </div>
              </div>

              <div className="col-span-4 space-y-2 text-xs">
                <div className="flex justify-between border-b border-white/5 pb-1">
                  <span>{totalDartsMatch[p1] || 0}</span>
                  <span className="text-slate-400 text-[10px]">Geworfene Darts</span>
                  <span>{totalDartsMatch[p2] || 0}</span>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-1">
                  <span>{statsHigh[p1]?.s60 || 0}</span>
                  <span className="text-slate-400 text-[10px]">60+</span>
                  <span>{statsHigh[p2]?.s60 || 0}</span>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-1">
                  <span>{statsHigh[p1]?.s100 || 0}</span>
                  <span className="text-slate-400 text-[10px]">100+</span>
                  <span>{statsHigh[p2]?.s100 || 0}</span>
                </div>
                <div className="flex justify-between border-b border-white/5 pb-1">
                  <span>{statsHigh[p1]?.s140 || 0}</span>
                  <span className="text-slate-400 text-[10px]">140+</span>
                  <span>{statsHigh[p2]?.s140 || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-fuchsia-400 font-bold">{statsHigh[p1]?.s180 || 0}</span>
                  <span className="text-slate-400 text-[10px]">180</span>
                  <span className="text-teal-400 font-bold">{statsHigh[p2]?.s180 || 0}</span>
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={() => router.push("/dashboard")}
            className="w-full py-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-2xl font-mono font-black text-sm uppercase tracking-widest transition-all shadow-xl hover:shadow-cyan-500/20 cursor-pointer"
          >
            Zum Dashboard ➔
          </button>
        </main>
      ) : (
        /* ========================================================================= */
        /* 🎯 REGULÄRE MATCH-ANSICHT (LAUFENDES SPIEL) */
        /* ========================================================================= */
        <main className="flex-1 grid grid-cols-12 gap-4 px-6 pt-2 pb-20 min-h-0 overflow-hidden relative z-10">
          
          {/* LINKS: RIESIGE SPIELER SCORES */}
          <div className="col-span-12 lg:col-span-6 flex flex-col gap-3 justify-center h-full">
            <div className={`grid gap-3 h-full ${matchData.players.length > 2 ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {matchData.players.map((player: string, idx: number) => {
                const isActive = activePlayerIndex === idx;
                return (
                  <div
                    key={player}
                    className={`p-4 rounded-3xl border flex flex-col justify-between backdrop-blur-2xl transition-all duration-300 ${
                      isActive
                        ? "bg-cyan-950/20 border-cyan-400 ring-2 ring-cyan-500/30 shadow-[0_0_40px_rgba(34,211,238,0.15)]"
                        : "bg-white/[0.02] border-white/[0.08] opacity-70"
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-white/[0.08] pb-1">
                      <span className="font-extrabold text-base text-white uppercase tracking-wider flex items-center gap-2">
                        {player} {isActive && <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />}
                      </span>
                      <span className="text-xs font-mono text-slate-400">
                        Legs: <strong className="text-white">{legWins[player] || 0}</strong> | AVG: <strong className="text-cyan-400">{getLegAvg(player)}</strong>
                      </span>
                    </div>

                    <div className="flex-1 flex items-center justify-center py-1">
                      <span className="text-7xl xl:text-8xl font-black font-mono tracking-tighter text-white drop-shadow-[0_0_35px_rgba(255,255,255,0.2)]">
                        {scores[player] !== undefined ? scores[player] : matchData.startScore}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-1 text-center bg-black/40 p-2 rounded-xl border border-white/[0.05] text-[10px] font-mono">
                      <div><span className="text-slate-400 block">60+</span><strong>{statsHigh[player]?.s60 || 0}</strong></div>
                      <div><span className="text-slate-400 block">100+</span><strong>{statsHigh[player]?.s100 || 0}</strong></div>
                      <div><span className="text-slate-400 block">140+</span><strong>{statsHigh[player]?.s140 || 0}</strong></div>
                      <div><span className="text-cyan-400 block">180</span><strong className="text-cyan-400">{statsHigh[player]?.s180 || 0}</strong></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RECHTS: TASTATUR & SHORTCUTS */}
          <div className="col-span-12 lg:col-span-6 bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-3 flex flex-col justify-between h-full shadow-2xl relative">
            
            {/* Bot Overlay/Status */}
            {isBotActive && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-20 rounded-3xl flex flex-col items-center justify-center space-y-2">
                <span className="text-4xl animate-bounce">🤖</span>
                <p className="text-sm font-mono font-bold text-cyan-300">{currentPlayer} wirft...</p>
              </div>
            )}

            {/* Input Toggle & Darts Display */}
            <div className="space-y-1.5">
              <div className="grid grid-cols-2 gap-2 bg-black/40 p-1 rounded-xl border border-white/[0.08]">
                <button
                  onClick={() => setInputMode("darts")}
                  className={`py-1 rounded-lg font-bold text-xs uppercase transition-all cursor-pointer ${
                    inputMode === "darts" ? "bg-cyan-500 text-slate-950 font-black" : "text-slate-400"
                  }`}
                >
                  🎯 Einzelne Darts
                </button>
                <button
                  onClick={() => setInputMode("total")}
                  className={`py-1 rounded-lg font-bold text-xs uppercase transition-all cursor-pointer ${
                    inputMode === "total" ? "bg-cyan-500 text-slate-950 font-black" : "text-slate-400"
                  }`}
                >
                  📊 Aufnahme Gesamt
                </button>
              </div>

              {inputMode === "darts" ? (
                <div className="grid grid-cols-3 gap-2">
                  {currentTurnDarts.map((dartVal, dIdx) => (
                    <div
                      key={dIdx}
                      className={`h-10 rounded-xl border flex items-center justify-between px-3 font-mono font-black text-lg transition-all ${
                        currentDartIndex === dIdx
                          ? "bg-cyan-500/10 border-cyan-400 text-cyan-300 ring-1 ring-cyan-400/50"
                          : "bg-black/40 border-white/[0.08] text-white"
                      }`}
                    >
                      <span className="text-[9px] uppercase text-slate-400 font-sans">D{dIdx + 1}</span>
                      {dartVal}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-10 rounded-xl border bg-black/40 border-cyan-400 text-cyan-300 flex items-center justify-center font-mono font-black text-xl">
                  {totalInputScore || "0"}
                </div>
              )}
            </div>

            {/* Multiplier Options */}
            {inputMode === "darts" && (
              <div className="grid grid-cols-3 gap-2 bg-black/40 p-1 rounded-xl border border-white/[0.08]">
                {[
                  { label: "Single 1x", val: 1 },
                  { label: "Double 2x", val: 2 },
                  { label: "Triple 3x", val: 3 },
                ].map((m) => (
                  <button
                    key={m.val}
                    onClick={() => setMultiplier(m.val)}
                    className={`py-1 rounded-lg font-bold text-xs uppercase transition-all cursor-pointer ${
                      multiplier === m.val
                        ? m.val === 3 ? "bg-amber-500 text-black" : m.val === 2 ? "bg-cyan-500 text-black" : "bg-white/20 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}

            {/* Compact Keypad */}
            <div className="grid grid-cols-5 gap-1">
              {[20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((btn) => (
                <button
                  key={btn}
                  onClick={() => handleKeyPad(btn)}
                  className="py-2 bg-black/40 border border-white/[0.08] hover:border-cyan-400 hover:bg-cyan-500/10 rounded-xl font-mono font-bold text-xs text-white transition-all active:scale-95 cursor-pointer"
                >
                  {inputMode === "darts" && multiplier > 1 ? `${multiplier === 3 ? 'T' : 'D'}${btn}` : btn}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-4 gap-1">
              <button onClick={() => handleKeyPad(25)} className="py-2 bg-black/40 border border-white/[0.08] rounded-xl font-mono font-bold text-xs">25</button>
              <button onClick={() => handleKeyPad(50)} className="py-2 bg-black/40 border border-white/[0.08] rounded-xl font-mono font-bold text-xs">Bull</button>
              <button onClick={() => handleKeyPad(0)} className="py-2 bg-black/40 border border-white/[0.08] rounded-xl font-mono font-bold text-xs">0</button>
              <button onClick={() => handleKeyPad("DEL")} className="py-2 bg-rose-500/20 border border-rose-500/40 text-rose-300 rounded-xl font-mono font-bold text-xs">DEL</button>
            </div>

            <button
              onClick={() => handleKeyPad("ENTER")}
              className="w-full py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-xl font-mono font-black text-xs uppercase tracking-wider transition-all cursor-pointer"
            >
              ENTER ↵
            </button>

            {/* Quick Shortcuts */}
            <div className="pt-2 border-t border-white/[0.08] space-y-1">
              <div className="grid grid-cols-4 gap-1">
                {customShortcuts.map((val) => (
                  <button
                    key={val}
                    onClick={() => submitTurnTotal(val)}
                    className="relative group py-1 bg-black/40 border border-white/[0.08] hover:border-cyan-400 rounded-lg text-xs font-mono font-bold text-slate-200"
                  >
                    {val}
                    <span onClick={(e) => removeCustomShortcut(val, e)} className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-rose-500 text-white rounded-full text-[8px] flex items-center justify-center opacity-0 group-hover:opacity-100">×</span>
                  </button>
                ))}
              </div>

              <div className="flex gap-1">
                <input
                  type="number"
                  placeholder="Shortcut +..."
                  value={newShortcutVal}
                  onChange={(e) => setNewShortcutVal(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addCustomShortcut()}
                  className="flex-1 bg-black/40 border border-white/[0.08] rounded-lg px-2 py-0.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                />
                <button onClick={addCustomShortcut} className="bg-white/10 text-white px-2.5 py-0.5 rounded-lg font-bold text-xs font-mono">+</button>
              </div>
            </div>

          </div>

        </main>
      )}

      <BottomNav />
    </div>
  );
}