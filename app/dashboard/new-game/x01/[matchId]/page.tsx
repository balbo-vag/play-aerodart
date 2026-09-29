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
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);
  const [winner, setWinner] = useState<string | null>(null);

  const [currentTurnDarts, setCurrentTurnDarts] = useState<number[]>([0, 0, 0]);
  const [currentDartIndex, setCurrentDartIndex] = useState<number>(0);
  const [dartsThrownLeg, setDartsThrownLeg] = useState<{ [key: string]: number }>({});
  const [totalDartsMatch, setTotalDartsMatch] = useState<{ [key: string]: number }>({});
  const [totalPointsMatch, setTotalPointsMatch] = useState<{ [key: string]: number }>({});
  const [statsHigh, setStatsHigh] = useState<{ [key: string]: { s60: number; s100: number; s140: number; s180: number } }>({});

  const [inputMode, setInputMode] = useState<"darts" | "total">("darts");
  const [totalInputScore, setTotalInputScore] = useState<string>("");

  const [multiplier, setMultiplier] = useState<number>(1);
  const [showCheckoutModal, setShowCheckoutModal] = useState<boolean>(false);

  const [customShortcuts, setCustomShortcuts] = useState<number[]>([26, 41, 45, 60, 81, 100, 140, 180]);
  const [newShortcutVal, setNewShortcutVal] = useState<string>("");

  useEffect(() => {
    if (matchId) {
      const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
      const match = history.find((m: any) => m.matchId === matchId);
      if (match) {
        setMatchData(match);
        setScores(match.scores || {});
        
        const initialDarts: any = {};
        const initialStats: any = {};
        match.players.forEach((p: string) => {
          initialDarts[p] = 0;
          initialStats[p] = { s60: 0, s100: 0, s140: 0, s180: 0 };
        });
        setDartsThrownLeg(initialDarts);
        setTotalDartsMatch(initialDarts);
        setTotalPointsMatch(initialDarts);
        setStatsHigh(initialStats);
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
    if (matchData && matchData.players && matchData.players.length > 0) {
      const firstPlayer = matchData.players[activePlayerIndex];
      if (firstPlayer && firstPlayer.includes("Bot") && !winner) {
        const timer = setTimeout(() => {
          simulateBot(activePlayerIndex, scores[firstPlayer] ?? matchData.startScore);
        }, 1000);
        return () => clearTimeout(timer);
      }
    }
  }, [matchData, activePlayerIndex, winner, scores]);

  const saveMatchComplete = (winningPlayer: string) => {
    setWinner(winningPlayer);
    const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    const updated = history.map((m: any) => {
      if (m.matchId === matchId) {
        return {
          ...m,
          status: "completed",
          winner: winningPlayer,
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
    if (score > 170 || score === 1 || score === 169 || score === 168 || score === 166 || score === 165 || score === 163 || score === 162 || score === 159) {
      return null;
    }

    const checkouts: { [key: number]: string } = {
      170: "T20 • T20 • Bull",
      167: "T20 • T19 • Bull",
      164: "T20 • T18 • Bull",
      161: "T20 • T17 • Bull",
      160: "T20 • T20 • D20",
      158: "T20 • T20 • D19",
      157: "T20 • T19 • D20",
      156: "T20 • T20 • D18",
      155: "T20 • T19 • D19",
      154: "T20 • T18 • D20",
      153: "T20 • T19 • D18",
      152: "T20 • T20 • D16",
      151: "T20 • T17 • D20",
      150: "T20 • T18 • D18",
      149: "T20 • T19 • D16",
      148: "T20 • T16 • D20",
      147: "T20 • T17 • D18",
      146: "T20 • T18 • D16",
      145: "T20 • T15 • D20",
      144: "T20 • T20 • D12",
      143: "T20 • T17 • D16",
      142: "T20 • T14 • D20",
      141: "T20 • T19 • D12",
      140: "T20 • T20 • D10",
      139: "T20 • T13 • D20",
      138: "T20 • T18 • D12",
      137: "T20 • T15 • D16",
      136: "T20 • T20 • D8",
      135: "T20 • T15 • D15",
      134: "T20 • T14 • D16",
      133: "T20 • T19 • D8",
      132: "T20 • T20 • D6",
      131: "T20 • T13 • D16",
      130: "T20 • 20 • Bull",
      129: "T19 • T16 • D12",
      128: "T18 • T14 • D16",
      127: "T20 • T17 • D8",
      126: "T19 • T19 • D6",
      125: "T18 • T17 • D10",
      124: "T20 • T16 • D8",
      123: "T19 • T16 • D9",
      122: "T18 • T18 • D7",
      121: "T20 • T15 • D8",
      120: "T20 • 20 • D20",
      119: "T19 • T10 • D16",
      118: "T20 • 18 • D20",
      117: "T20 • 17 • D20",
      116: "T20 • 16 • D20",
      115: "T20 • 15 • D20",
      114: "T20 • 14 • D20",
      113: "T20 • 13 • D20",
      112: "T20 • 12 • D20",
      111: "T20 • 19 • D16",
      110: "T20 • 10 • D20",
      109: "T20 • 9 • D20",
      108: "T20 • 16 • D16",
      107: "T19 • 10 • D20",
      106: "T20 • 10 • D18",
      105: "T20 • 13 • D16",
      104: "T18 • 10 • D20",
      103: "T19 • 10 • D18",
      102: "T20 • 10 • D16",
      101: "T17 • 10 • D20",
      100: "T20 • D20",
    };

    if (checkouts[score]) return checkouts[score];
    if (score <= 40 && score % 2 === 0) return `D${score / 2}`;
    if (score === 50) return `Bull`;
    if (score <= 50) return `1 • D${(score - 1) / 2}`;
    
    const half = Math.floor(score / 2);
    if (half <= 20 && score % 2 === 0) return `${half} • D${half}`;
    
    return `Finish mgl.`;
  };

  const getAllowedDartCountsForCheckout = (score: number) => {
    if (score <= 0 || score > 170) return [];
    const can1Dart = (score <= 40 && score % 2 === 0) || score === 50;
    const can2Dart = score <= 100 && score !== 1;
    const invalid3Darts = [1, 159, 162, 163, 165, 166, 168, 169];
    const can3Dart = !invalid3Darts.includes(score) && score <= 170;

    const options: number[] = [];
    if (can1Dart) options.push(1);
    if (can2Dart) options.push(2);
    if (can3Dart) options.push(3);

    if (options.length === 0 && score > 0) options.push(3);
    return options;
  };

  const handleNumberInput = (baseVal: number) => {
    if (winner || !matchData) return;
    
    let calculatedVal = baseVal * multiplier;
    if ((baseVal === 25 || baseVal === 50) && multiplier === 3) calculatedVal = 50;

    if (currentDartIndex < 3) {
      const newDarts = [...currentTurnDarts];
      newDarts[currentDartIndex] = calculatedVal;
      setCurrentTurnDarts(newDarts);
      setMultiplier(1);
      
      const nextIndex = currentDartIndex + 1;
      setCurrentDartIndex(nextIndex);

      const currentPlayer = matchData.players[activePlayerIndex];
      const currentScore = scores[currentPlayer] ?? matchData.startScore;
      const newScore = currentScore - calculatedVal;

      let valid = true;
      if (newScore < 0 || newScore === 1) valid = false;

      if (newScore === 0 && valid && matchData.checkoutMode === "Double Out") {
        const isDoubleOrBull = (calculatedVal > 0 && calculatedVal % 2 === 0) || calculatedVal === 50;
        if (!isDoubleOrBull) valid = false;
      }

      let updatedScores = { ...scores };
      let legWon = false;

      if (newScore === 0 && valid) {
        updatedScores[currentPlayer] = 0;
        legWon = true;
      } else if (valid) {
        updatedScores[currentPlayer] = newScore;
      }

      const newLegDarts = (dartsThrownLeg[currentPlayer] || 0) + 1;
      const newMatchDarts = (totalDartsMatch[currentPlayer] || 0) + 1;
      const newMatchPoints = (totalPointsMatch[currentPlayer] || 0) + (valid ? calculatedVal : 0);

      setDartsThrownLeg({ ...dartsThrownLeg, [currentPlayer]: newLegDarts });
      setTotalDartsMatch({ ...totalDartsMatch, [currentPlayer]: newMatchDarts });
      setTotalPointsMatch({ ...totalPointsMatch, [currentPlayer]: newMatchPoints });
      setScores(updatedScores);

      if (legWon) {
        saveMatchComplete(currentPlayer);
        return;
      }

      if (nextIndex === 3) {
        const turnTotal = newDarts.reduce((a, b) => a + b, 0);
        if (valid || turnTotal <= 180) {
          let h = { ...statsHigh[currentPlayer] };
          if (turnTotal >= 180) h.s180++;
          else if (turnTotal >= 140) h.s140++;
          else if (turnTotal >= 100) h.s100++;
          else if (turnTotal >= 60) h.s60++;
          setStatsHigh({ ...statsHigh, [currentPlayer]: h });
        }

        setTimeout(() => {
          setCurrentTurnDarts([0, 0, 0]);
          setCurrentDartIndex(0);
          setMultiplier(1);
          setActivePlayerIndex((activePlayerIndex + 1) % matchData.players.length);
        }, 200);
      }
    }
  };

  const handleKeyPad = (val: string | number) => {
    if (winner || !matchData) return;

    if (val === "DEL") {
      if (inputMode === "total") {
        setTotalInputScore(prev => prev.slice(0, -1));
      } else {
        if (currentDartIndex > 0) {
          const targetIndex = currentDartIndex - 1;
          const removedVal = currentTurnDarts[targetIndex];
          const newDarts = [...currentTurnDarts];
          newDarts[targetIndex] = 0;
          setCurrentTurnDarts(newDarts);
          setCurrentDartIndex(targetIndex);

          const currentPlayer = matchData.players[activePlayerIndex];
          const currentScore = scores[currentPlayer] ?? matchData.startScore;
          
          const restoredScore = currentScore + removedVal;
          setScores({ ...scores, [currentPlayer]: restoredScore });
          
          setDartsThrownLeg(prev => ({ ...prev, [currentPlayer]: Math.max(0, (prev[currentPlayer] || 0) - 1) }));
          setTotalDartsMatch(prev => ({ ...prev, [currentPlayer]: Math.max(0, (prev[currentPlayer] || 0) - 1) }));
          setTotalPointsMatch(prev => ({ ...prev, [currentPlayer]: Math.max(0, (totalPointsMatch[currentPlayer] || 0) - removedVal) }));
        }
      }
    } else if (val === "ENTER") {
      if (inputMode === "total") {
        const total = Number(totalInputScore);
        if (isNaN(total) || total < 0 || total > 180) {
          alert("Bitte einen gültigen Wert zwischen 0 und 180 eingeben.");
          return;
        }
        submitTurnTotal(total);
      } else {
        if (currentDartIndex > 0) {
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
          setActivePlayerIndex((activePlayerIndex + 1) % matchData.players.length);
        }
      }
    } else if (typeof val === "number") {
      if (inputMode === "total") {
        setTotalInputScore(prev => (prev.length < 3 ? prev + val : prev));
      } else {
        handleNumberInput(val);
      }
    }
  };

  const submitTurnTotal = (totalPoints: number, customDartCount?: number) => {
    if (totalPoints > 180) {
      alert("Ungültiger Wurf (max 180 Punkte).");
      setTotalInputScore("");
      return;
    }

    const currentPlayer = matchData.players[activePlayerIndex];
    const currentScore = scores[currentPlayer];
    const newScore = currentScore - totalPoints;

    let valid = true;
    if (newScore < 0 || newScore === 1) valid = false;

    let updatedScores = { ...scores };
    let legWon = false;

    if (newScore === 0 && valid) {
      updatedScores[currentPlayer] = 0;
      legWon = true;
    } else if (valid) {
      updatedScores[currentPlayer] = newScore;
    }

    const dCount = customDartCount || 3;
    const newLegDarts = (dartsThrownLeg[currentPlayer] || 0) + dCount;
    const newMatchDarts = (totalDartsMatch[currentPlayer] || 0) + dCount;
    const newMatchPoints = (totalPointsMatch[currentPlayer] || 0) + (valid ? totalPoints : 0);

    setDartsThrownLeg({ ...dartsThrownLeg, [currentPlayer]: newLegDarts });
    setTotalDartsMatch({ ...totalDartsMatch, [currentPlayer]: newMatchDarts });
    setTotalPointsMatch({ ...totalPointsMatch, [currentPlayer]: newMatchPoints });
    setScores(updatedScores);
    setTotalInputScore("");

    if (valid) {
      let h = { ...statsHigh[currentPlayer] };
      if (totalPoints >= 180) h.s180++;
      else if (totalPoints >= 140) h.s140++;
      else if (totalPoints >= 100) h.s100++;
      else if (totalPoints >= 60) h.s60++;
      setStatsHigh({ ...statsHigh, [currentPlayer]: h });
    }

    if (legWon) {
      saveMatchComplete(currentPlayer);
      return;
    }

    setActivePlayerIndex((activePlayerIndex + 1) % matchData.players.length);
  };

  const handleQuickCheckout = (dartsNeeded: number) => {
    const currentPlayer = matchData.players[activePlayerIndex];
    const currentScore = scores[currentPlayer];

    let updatedScores = { ...scores };
    updatedScores[currentPlayer] = 0;

    const newLegDarts = (dartsThrownLeg[currentPlayer] || 0) + dartsNeeded;
    const newMatchDarts = (totalDartsMatch[currentPlayer] || 0) + dartsNeeded;
    const newMatchPoints = (totalPointsMatch[currentPlayer] || 0) + currentScore;

    setDartsThrownLeg({ ...dartsThrownLeg, [currentPlayer]: newLegDarts });
    setTotalDartsMatch({ ...totalDartsMatch, [currentPlayer]: newMatchDarts });
    setTotalPointsMatch({ ...totalPointsMatch, [currentPlayer]: newMatchPoints });
    setScores(updatedScores);
    setShowCheckoutModal(false);

    saveMatchComplete(currentPlayer);
  };

  const simulateBot = (botIndex: number, botScore: number) => {
    if (winner || !matchData) return;
    const botName = matchData.players[botIndex];
    let avg = 60;
    const matchAvg = botName.match(/\d+/);
    if (matchAvg) avg = Number(matchAvg[0]);

    const points = Math.min(botScore, Math.max(10, Math.floor(avg * 0.8 + Math.random() * 25)));
    const newScore = botScore - points;
    
    let legWon = false;
    if (newScore === 0) legWon = true;

    setScores(prevScores => {
      const updated = { ...prevScores };
      if (newScore === 0) {
        updated[botName] = 0;
      } else if (newScore > 1) {
        updated[botName] = newScore;
      }
      return updated;
    });

    setTotalDartsMatch(prev => ({ ...prev, [botName]: (prev[botName] || 0) + 3 }));
    setTotalPointsMatch(prev => ({ ...prev, [botName]: (prev[botName] || 0) + points }));

    if (legWon) {
      saveMatchComplete(botName);
      return;
    }

    setActivePlayerIndex((prev) => (prev + 1) % matchData.players.length);
  };

  const addCustomShortcut = () => {
    const val = Number(newShortcutVal);
    if (!isNaN(val) && val > 0 && val <= 180 && !customShortcuts.includes(val)) {
      const updated = [...customShortcuts, val].sort((a, b) => a - b);
      setCustomShortcuts(updated);
      localStorage.setItem("aerodart_custom_shortcuts", JSON.stringify(updated));
      setNewShortcutVal("");
    } else {
      alert("Bitte einen gültigen Wert zwischen 1 und 180 eingeben.");
    }
  };

  const removeCustomShortcut = (val: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = customShortcuts.filter(s => s !== val);
    setCustomShortcuts(updated);
    localStorage.setItem("aerodart_custom_shortcuts", JSON.stringify(updated));
  };

  const getLegAvg = (player: string) => {
    const darts = dartsThrownLeg[player] || 0;
    if (darts === 0) return "0.0";
    const pts = totalPointsMatch[player] || 0;
    return ((pts / darts) * 3).toFixed(1);
  };

  const getMatchAvg = (player: string) => {
    const darts = totalDartsMatch[player] || 0;
    if (darts === 0) return "0.0";
    const pts = totalPointsMatch[player] || 0;
    return ((pts / darts) * 3).toFixed(2);
  };

  if (!matchData) {
    return (
      <div className="min-h-screen bg-[#030408] text-slate-100 flex items-center justify-center font-mono">
        <div className="flex items-center gap-3 bg-white/[0.03] border border-white/[0.08] px-6 py-4 rounded-2xl backdrop-blur-2xl">
          <span className="w-4 h-4 rounded-full bg-cyan-400 animate-ping" />
          <span>Lade Match-Daten...</span>
        </div>
      </div>
    );
  }

  const currentPlayer = matchData.players[activePlayerIndex];
  const currentScore = scores[currentPlayer] || matchData.startScore;
  const checkoutText = getCheckoutWay(currentScore);
  const allowedDartCounts = getAllowedDartCountsForCheckout(currentScore);

  return (
    <div className="min-h-screen bg-[#030408] text-slate-100 font-sans pb-36 relative overflow-hidden selection:bg-cyan-500 selection:text-black">
      
      {/* 🌊 Liquid Glass Ambient Background Blobs */}
      <div className="absolute -top-32 left-1/4 w-[700px] h-[700px] bg-cyan-600/10 rounded-full blur-[180px] pointer-events-none animate-pulse duration-1000" />
      <div className="absolute top-1/3 right-[-10%] w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[180px] pointer-events-none" />

      {/* 🌟 Header */}
      <header className="px-8 py-5 flex items-center justify-between border-b border-white/[0.08] bg-[#030408]/60 sticky top-0 z-40 backdrop-blur-3xl shadow-[0_4px_30px_rgba(0,0,0,0.3)]">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <div className="relative w-36 h-10">
            <Image 
              src="/logo.png" 
              alt="AeroDart Logo" 
              fill 
              className="object-contain object-left" 
              priority 
            />
          </div>
        </div>
        <button 
          onClick={() => router.push("/dashboard/matches")} 
          className="text-xs font-semibold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-4 py-2.5 rounded-2xl hover:bg-cyan-500/20 transition-all shadow-[0_0_20px_rgba(34,211,238,0.15)] backdrop-blur-xl cursor-pointer"
        >
          📜 Matches
        </button>
      </header>

      {/* 🚀 Main Match Section */}
      <main className="max-w-6xl mx-auto px-6 py-8 space-y-6 relative z-10">
        
        {/* Match Header Info Card */}
        <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-6 flex flex-col md:flex-row items-center justify-between gap-4 shadow-2xl">
          <div>
            <div className="flex items-center gap-2">
              <span className="bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 text-[10px] font-mono font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                X01 ({matchData.startScore}) • {matchData.checkoutMode}
              </span>
              <span className="text-xs font-mono text-slate-400">Lobby: {matchId.substring(0, 6)}</span>
            </div>
            <h2 className="text-xl font-black text-white mt-2 uppercase tracking-wide">
              Am Zug: <span className="text-cyan-400 drop-shadow-[0_0_12px_rgba(34,211,238,0.6)]">{currentPlayer}</span>
            </h2>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {checkoutText && !winner && !currentPlayer.includes("Bot") && (
              <button
                onClick={() => setShowCheckoutModal(true)}
                className="bg-emerald-500/20 border border-emerald-500/40 hover:bg-emerald-500/30 text-emerald-300 font-mono font-bold text-xs px-4 py-3 rounded-2xl transition-all shadow-[0_0_20px_rgba(16,185,129,0.2)] flex items-center gap-2 animate-pulse cursor-pointer"
              >
                <span>🎯</span> Check-Out ({currentScore})
              </button>
            )}

            {checkoutText && (
              <div className="bg-amber-500/10 border border-amber-500/30 px-5 py-2.5 rounded-2xl text-center backdrop-blur-md">
                <p className="text-[9px] font-mono uppercase text-amber-400 font-bold">Checkout Weg</p>
                <p className="text-sm font-black font-mono text-amber-300 tracking-wider">
                  {checkoutText}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* 🎯 Checkout Modal */}
        {showCheckoutModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 transition-all">
            <div className="bg-[#080c14] border border-emerald-500/40 rounded-3xl p-6 max-w-sm w-full text-center space-y-4 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
              <span className="text-4xl">🎯</span>
              <h3 className="text-lg font-black text-white uppercase">Check-Out geschafft!</h3>
              <p className="text-xs text-slate-300">Du hast <strong className="text-emerald-400 font-mono">{currentScore}</strong> Restpunkte ausgecheckt. Wie viele Darts hast du gebraucht?</p>
              
              <div className="grid grid-cols-3 gap-3 pt-2">
                {[1, 2, 3].map((dCount) => {
                  const isPossible = allowedDartCounts.includes(dCount);
                  return (
                    <button
                      key={dCount}
                      disabled={!isPossible}
                      onClick={() => handleQuickCheckout(dCount)}
                      className={`py-4 font-mono font-black text-lg rounded-2xl transition-all shadow-lg ${
                        isPossible
                          ? "bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400 text-emerald-300 cursor-pointer shadow-emerald-950/50 active:scale-95"
                          : "bg-white/5 border border-white/5 text-slate-600 opacity-40 cursor-not-allowed"
                      }`}
                    >
                      {dCount} {dCount === 1 ? "Dart" : "Darts"}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => setShowCheckoutModal(false)}
                className="w-full mt-2 py-2 text-xs font-mono text-slate-400 hover:text-white cursor-pointer"
              >
                Abbrechen
              </button>
            </div>
          </div>
        )}

        {/* 👥 Player Cards */}
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${matchData.players.length > 2 ? 'lg:grid-cols-4' : 'lg:grid-cols-2'} gap-4`}>
          {matchData.players.map((player: string, idx: number) => {
            const isActive = activePlayerIndex === idx && !winner;
            const stats = statsHigh[player] || { s60: 0, s100: 0, s140: 0, s180: 0 };
            return (
              <div
                key={player}
                className={`p-6 rounded-3xl border transition-all duration-300 flex flex-col justify-between backdrop-blur-2xl shadow-2xl ${
                  isActive
                    ? "bg-white/[0.06] border-cyan-400/80 ring-4 ring-cyan-500/20 shadow-[0_0_30px_rgba(34,211,238,0.2)] scale-[1.02]"
                    : "bg-white/[0.02] border-white/[0.08] opacity-80 hover:opacity-100"
                }`}
              >
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                  <span className="font-extrabold text-sm text-white uppercase tracking-wider truncate max-w-[130px]">
                    {player} {isActive && " 🔥"}
                  </span>
                  <div className="text-right">
                    <span className="text-[10px] font-mono text-slate-400 block">Leg AVG: <strong className="text-cyan-400">{getLegAvg(player)}</strong></span>
                    <span className="text-[10px] font-mono text-slate-400">Match AVG: <strong className="text-slate-200">{getMatchAvg(player)}</strong></span>
                  </div>
                </div>

                <div className="my-6 text-center">
                  <span className="text-7xl font-black font-mono tracking-tighter text-white drop-shadow-[0_0_25px_rgba(255,255,255,0.15)]">
                    {scores[player] !== undefined ? scores[player] : matchData.startScore}
                  </span>
                  <div className="text-xs font-mono text-cyan-300/80 mt-2 font-bold tracking-wide">
                    Darts im Leg: {dartsThrownLeg[player] || 0}
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1 text-center bg-black/40 p-2.5 rounded-2xl border border-white/[0.08] text-[10px] font-mono">
                  <div><span className="text-slate-400 block">60+</span><strong className="text-white">{stats.s60}</strong></div>
                  <div><span className="text-slate-400 block">100+</span><strong className="text-white">{stats.s100}</strong></div>
                  <div><span className="text-slate-400 block">140+</span><strong className="text-white">{stats.s140}</strong></div>
                  <div><span className="text-cyan-400 block">180</span><strong className="text-cyan-400">{stats.s180}</strong></div>
                </div>
              </div>
            );
          })}
        </div>

        {/* ⌨️ Score Input Section */}
        {!winner && !currentPlayer.includes("Bot") ? (
          <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-6 max-w-xl mx-auto space-y-6 shadow-2xl">
            
            <div className="grid grid-cols-2 gap-2 bg-black/40 p-1.5 rounded-2xl border border-white/[0.08]">
              <button
                onClick={() => setInputMode("darts")}
                className={`py-2.5 rounded-xl font-bold text-xs uppercase transition-all cursor-pointer ${
                  inputMode === "darts"
                    ? "bg-cyan-500 text-slate-950 font-black shadow-lg shadow-cyan-500/20"
                    : "bg-transparent text-slate-400 hover:text-white"
                }`}
              >
                🎯 Einzelne Darts
              </button>
              <button
                onClick={() => setInputMode("total")}
                className={`py-2.5 rounded-xl font-bold text-xs uppercase transition-all cursor-pointer ${
                  inputMode === "total"
                    ? "bg-cyan-500 text-slate-950 font-black shadow-lg shadow-cyan-500/20"
                    : "bg-transparent text-slate-400 hover:text-white"
                }`}
              >
                📊 Komplette Aufnahme
              </button>
            </div>

            {inputMode === "darts" ? (
              <div className="space-y-2 text-center">
                <p className="text-xs text-cyan-300 uppercase font-mono font-bold tracking-wider">Aktueller Wurf (3 Darts)</p>
                <div className="grid grid-cols-3 gap-3">
                  {currentTurnDarts.map((dartVal, dIdx) => (
                    <div
                      key={dIdx}
                      className={`h-20 rounded-2xl border flex flex-col items-center justify-center font-mono font-black text-3xl transition-all shadow-inner ${
                        currentDartIndex === dIdx
                          ? "bg-cyan-500/10 border-cyan-400 text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.15)] ring-2 ring-cyan-400/50"
                          : "bg-black/40 border-white/[0.08] text-white"
                      }`}
                    >
                      <span className="text-[10px] uppercase text-slate-400 font-sans tracking-widest mb-0.5">Dart {dIdx + 1}</span>
                      {dartVal}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-3 gap-2 bg-black/40 p-1.5 rounded-2xl border border-white/[0.08] mt-3">
                  {[
                    { label: "Single (1x)", val: 1 },
                    { label: "Double (2x)", val: 2 },
                    { label: "Triple (3x)", val: 3 },
                  ].map((m) => (
                    <button
                      key={m.val}
                      onClick={() => setMultiplier(m.val)}
                      className={`py-2 rounded-xl font-bold text-xs uppercase transition-all cursor-pointer ${
                        multiplier === m.val
                          ? m.val === 3 
                            ? "bg-amber-500/30 border border-amber-400 text-amber-300 shadow-lg" 
                            : m.val === 2 
                            ? "bg-cyan-500/30 border border-cyan-400 text-cyan-300 shadow-lg"
                            : "bg-white/10 text-white border border-white/20"
                          : "bg-transparent text-slate-400 hover:text-white"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-center">
                <p className="text-xs text-cyan-300 uppercase font-mono font-bold tracking-wider">Gesamtpunkte der Aufnahme</p>
                <div className="h-20 rounded-2xl border bg-black/40 border-cyan-400 text-cyan-300 flex flex-col items-center justify-center font-mono font-black text-4xl shadow-[0_0_20px_rgba(34,211,238,0.1)]">
                  {totalInputScore || "0"}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="grid grid-cols-5 gap-2">
                {[20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((btn) => (
                  <button
                    key={btn}
                    onClick={() => handleKeyPad(btn)}
                    className="py-3.5 bg-black/40 border border-white/[0.08] hover:border-cyan-400/50 hover:bg-cyan-500/10 rounded-2xl font-mono font-bold text-base text-white transition-all shadow cursor-pointer active:scale-95"
                  >
                    {inputMode === "darts" && multiplier > 1
                      ? `${multiplier === 3 ? 'T' : 'D'}${btn}`
                      : btn}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-4 gap-2 pt-1">
                <button
                  onClick={() => handleKeyPad(25)}
                  className="py-3.5 bg-black/40 border border-white/[0.08] hover:border-cyan-400/50 hover:bg-cyan-500/10 rounded-2xl font-mono font-bold text-sm text-white transition-all shadow cursor-pointer active:scale-95"
                >
                  25
                </button>
                <button
                  onClick={() => handleKeyPad(50)}
                  className="py-3.5 bg-black/40 border border-white/[0.08] hover:border-cyan-400/50 hover:bg-cyan-500/10 rounded-2xl font-mono font-bold text-sm text-white transition-all shadow cursor-pointer active:scale-95"
                >
                  Bull
                </button>
                <button
                  onClick={() => handleKeyPad(0)}
                  className="py-3.5 bg-black/40 border border-white/[0.08] hover:border-cyan-400/50 hover:bg-cyan-500/10 rounded-2xl font-mono font-bold text-sm text-white transition-all shadow cursor-pointer active:scale-95"
                >
                  0
                </button>
                <button
                  onClick={() => handleKeyPad("DEL")}
                  className="py-3.5 bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500/20 rounded-2xl font-mono font-bold text-xs text-rose-300 transition-all shadow cursor-pointer active:scale-95"
                >
                  DEL
                </button>
              </div>

              <button
                onClick={() => handleKeyPad("ENTER")}
                className="w-full py-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-2xl font-mono font-black text-xs uppercase tracking-wider transition-all shadow-[0_0_20px_rgba(34,211,238,0.2)] cursor-pointer mt-2 active:scale-98"
              >
                {inputMode === "darts" ? "NÄCHSTER SPIELER ↵" : "ENTER ↵"}
              </button>
            </div>

            <div className="pt-4 border-t border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase text-cyan-300 font-bold tracking-wider">⚡ Quick-Score Shortcuts</span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {customShortcuts.map((val) => (
                  <button
                    key={val}
                    onClick={() => submitTurnTotal(val, 3)}
                    className="relative group py-2.5 bg-black/40 border border-white/[0.08] hover:border-cyan-400/50 rounded-xl text-xs font-mono font-bold text-slate-200 transition-all hover:bg-cyan-500/10 cursor-pointer active:scale-95"
                  >
                    {val}
                    <span
                      onClick={(e) => removeCustomShortcut(val, e)}
                      className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-rose-500 text-white rounded-full text-[9px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow"
                      title="Shortcut löschen"
                    >
                      ×
                    </span>
                  </button>
                ))}
              </div>

              <div className="flex gap-2 pt-1">
                <input
                  type="number"
                  placeholder="Neuer Shortcut (z.B. 85)..."
                  value={newShortcutVal}
                  onChange={(e) => setNewShortcutVal(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') addCustomShortcut(); }}
                  className="flex-1 bg-black/40 border border-white/[0.08] rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-all font-mono"
                />
                <button
                  onClick={addCustomShortcut}
                  className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-xl font-bold text-xs transition-all border border-white/10 cursor-pointer font-mono active:scale-95"
                >
                  + Hinzufügen
                </button>
              </div>
            </div>

          </div>
        ) : currentPlayer.includes("Bot") && !winner ? (
          <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-8 text-center space-y-3 max-w-md mx-auto shadow-2xl">
            <span className="text-4xl animate-spin inline-block">🤖</span>
            <h3 className="text-base font-bold text-white uppercase tracking-wide">Bot am Zug...</h3>
            <p className="text-xs text-slate-400">{currentPlayer} wirft seine Darts.</p>
          </div>
        ) : null}

        {winner && (
          <div className="bg-white/[0.03] backdrop-blur-2xl border border-amber-500/40 rounded-3xl p-8 text-center space-y-4 max-w-md mx-auto shadow-2xl animate-in zoom-in-95 duration-300">
            <span className="text-6xl animate-bounce inline-block">🏆</span>
            <h3 className="text-2xl font-black text-white uppercase">Match beendet!</h3>
            <p className="text-xs text-slate-300">Der Gewinner ist <span className="text-amber-400 font-bold text-base">{winner}</span>.</p>
            <button
              onClick={() => router.push("/dashboard/new-game")}
              className="w-full py-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs uppercase tracking-widest rounded-2xl shadow-[0_0_20px_rgba(34,211,238,0.2)] transition-all cursor-pointer active:scale-95"
            >
              Neues Match starten 🎯
            </button>
          </div>
        )}

      </main>

      <BottomNav />
    </div>
  );
}