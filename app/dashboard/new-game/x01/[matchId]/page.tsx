/* ------------------------------------------------------------------ */
/*  X01 MATCHID PAGE - AERODART (FINAL FIX)                            */
/* ------------------------------------------------------------------ */

"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import { useAeroFlyBridge } from "@/hooks/useAeroFlyBridge";
import { useUserPrefs, botDelayMs } from "@/lib/userPrefs";
import { playSound } from "@/lib/sound";
import Celebration, { useCelebration } from "@/components/Celebration";

const CHECKOUT_WAYS: { [key: number]: string } = {
  170: "T20 T20 Bull", 167: "T20 T19 Bull", 164: "T20 T18 Bull", 161: "T20 T17 Bull",
  160: "T20 T20 D20", 158: "T20 T20 D19", 157: "T20 T19 D20", 156: "T20 T20 D18",
  155: "T20 T19 D18", 154: "T20 T18 D20", 153: "T20 T19 D16", 152: "T20 T20 D16",
  151: "T20 T17 D20", 150: "T50 T20 D20 / T18 T20 D18", 149: "T20 T19 D16",
  148: "T20 T20 D14", 147: "T20 T19 D15", 146: "T20 T18 D16", 145: "T20 T15 D20",
  144: "T20 T20 D12", 143: "T20 T17 D16", 142: "T20 T14 D20", 141: "T20 T19 D12",
  140: "T20 T20 D10", 139: "T20 T13 D20", 138: "T20 T18 D12", 137: "T19 T18 D12",
  136: "T20 T20 D8",  135: "T25 T20 D20",  134: "T20 T14 D16", 133: "T20 T19 D8",
  132: "T20 T16 D12", 131: "T20 T13 D16", 130: "T20 T18 D8",  129: "T19 T16 D16",
  128: "T18 T18 D20", 127: "T20 T17 D8",  126: "T19 T19 D6",  125: "T25 T20 D20",
  124: "T20 T16 D8",  123: "T19 T16 D10", 122: "T18 T18 D17", 121: "T20 T15 D8",
  120: "T20 20 D20",   119: "T19 T13 D16", 118: "T20 18 D20",  117: "T20 17 D20",
  116: "T20 16 D20",  115: "T20 15 D20",  114: "T20 14 D20",  113: "T20 13 D20",
  112: "T20 12 D20",  111: "T20 11 D20",  110: "T20 10 D20",  109: "T20 9 D20",
  108: "T20 16 D16",  107: "T19 18 D16",  106: "T20 10 D18",  105: "T20 13 D16",
  104: "T18 18 D16",  103: "T19 10 D18",  102: "T20 10 D16",  101: "T17 14 D16",
  100: "T20 D20",      99: "T19 10 D16",   98: "T20 D19",       97: "T19 D20",
  96: "T20 D18",       95: "T19 D18",       94: "T18 D20",       93: "T19 D18",
  92: "T20 D16",       91: "T17 D20",       90: "T18 D18",       89: "T19 D16",
  88: "T16 D20",       87: "T17 D18",       86: "T18 D16",       85: "T15 D20",
  84: "T20 D12",       83: "T17 D16",       82: "T14 D20",       81: "T19 D12",
  80: "T20 D10",       79: "T13 D20",       78: "T18 D12",       77: "T19 D10",
  76: "T20 D8",        75: "T17 D12",       74: "T14 D16",       73: "T19 D8",
  72: "T16 D12",       71: "T13 D16",       70: "T18 D8",        69: "T19 D6",
  68: "T20 D4",        67: "T17 D8",        66: "T16 D9",        65: "T19 D4",
  64: "T16 D8",        63: "T13 D12",       62: "T10 D16",       61: "T15 D8",
  60: "20 D20",        59: "19 D20",        58: "18 D20",        57: "17 D20",
  56: "16 D20",        55: "15 D20",        54: "14 D20",        53: "13 D20",
  52: "12 D20",        51: "19 D16",        50: "10 D20",        49: "9 D20",
  48: "16 D16",        47: "7 D20",         46: "6 D20",         45: "13 D16",
  44: "4 D20",         43: "3 D20",         42: "10 D16",        41: "9 D16",
  40: "D20",           39: "7 D16",         38: "D19",           37: "5 D16",
  36: "D18",           35: "3 D16",         34: "D17",           33: "1 D16",
  28: "D14",           27: "11 D8",         26: "D13",           25: "9 D8",
  24: "D12",           23: "7 D8",          22: "D11",           21: "5 D8",
  20: "D10",           19: "3 D8",          18: "D9",            17: "1 D8",
  16: "D8",            15: "7 D4",          14: "D7",            13: "5 D4",
  12: "D6",            11: "3 D4",          10: "D5",             9: "1 D4",
  8: "D4",             7: "3 D2",           6: "D3",             5: "1 D2",
  4: "D2",             3: "1 D1",           2: "D1"
};

export default function X01MatchPage() {
  const router = useRouter();
  const params = useParams();
  const matchId = params?.matchId as string;

  const [matchData, setMatchData] = useState<any>(null);
  const [scores, setScores] = useState<{ [key: string]: number }>({});
  const [turnStartScore, setTurnStartScore] = useState<number>(501);
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);

  const [isLegFinished, setIsLegFinished] = useState<boolean>(false);
  const [legWinner, setLegWinner] = useState<string | null>(null);
  const [isMatchFinished, setIsMatchFinished] = useState<boolean>(false);
  const [matchWinner, setMatchWinner] = useState<string | null>(null);

  const [legWins, setLegWins] = useState<{ [key: string]: number }>({});
  const [breaksCount, setBreaksCount] = useState<{ [key: string]: number }>({});
  const [currentLegStarterIndex, setCurrentLegStarterIndex] = useState<number>(0);

  const [playerTurnHistory, setPlayerTurnHistory] = useState<{ [key: string]: number[] }>({});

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
  const [currentLegNumber, setCurrentLegNumber] = useState<number>(1);
  const [totalLegsPlayed, setTotalLegsPlayed] = useState<number>(1);

  const [aeroFlyEnabled, setAeroFlyEnabled] = useState<boolean>(true);

  // Persönliche Einstellungen (Sound, Effekte, Voreinstellungen)
  const { prefs, ready: prefsReady } = useUserPrefs();
  const [celebration, celebrate] = useCelebration();
  const prefsApplied = useRef(false);
  useEffect(() => {
    if (!prefsReady || prefsApplied.current) return;
    prefsApplied.current = true;
    setInputMode(prefs.defaultInputMode);
    setAeroFlyEnabled(prefs.aeroFlyDefault);
  }, [prefsReady, prefs]);
  useEffect(() => {
    if (isLegFinished && !isMatchFinished) {
      playSound("legWin");
      celebrate("confetti");
    }
  }, [isLegFinished]);
  useEffect(() => {
    if (isMatchFinished) {
      playSound("matchWin");
      celebrate("confetti");
    }
  }, [isMatchFinished]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // OBS Overlay Modal States
  const [isObsModalOpen, setIsObsModalOpen] = useState<boolean>(false);
  const [customTournamentName, setCustomTournamentName] = useState<string>("2026 AEROSYNC DART CHAMPIONSHIP");

  // Supabase Live Sync Funktion
  const syncMatchDataLive = async (
    updatedScores: any,
    updatedWins: any,
    activeIdx: number,
    tName?: string,
    mBase?: any
  ) => {
    const base = mBase || matchData;
    if (!base) return;

    const currentTName = tName !== undefined ? tName : customTournamentName;

    const liveData = {
      ...base,
      scores: updatedScores,
      legWins: updatedWins,
      activePlayerIndex: activeIdx,
      tournamentName: currentTName,
    };

    // 1. LocalStorage-Update
    try {
      const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
      const updatedHistory = history.map((m: any) => (m.matchId === matchId ? liveData : m));
      localStorage.setItem("aerodart_match_history", JSON.stringify(updatedHistory));
    } catch (e) {
      console.error("LocalStorage Fehler:", e);
    }

    // 2. Supabase Upsert
    if (matchId) {
      try {
        await supabase.from("matches").upsert(
          [
            {
              id: matchId,
              user_id: base.userId || null,
              match_data: liveData,
              created_at: base.createdAt || new Date().toISOString(),
            },
          ],
          { onConflict: "id" }
        );
      } catch (err) {
        console.error("Supabase Sync Fehler:", err);
      }
    }
  };

  useEffect(() => {
    if (matchId) {
      const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
      const match = history.find((m: any) => m.matchId === matchId);
      if (match) {
        setMatchData(match);
        const startSc = match.startScore || 501;
        const initialScores: { [key: string]: number } = {};
        match.players.forEach((p: string) => {
          initialScores[p] = match.scores?.[p] ?? startSc;
        });
        setScores(initialScores);
        setTurnStartScore(startSc);
        setLegWins(match.legWins || {});
        setBreaksCount(match.breaksCount || {});
        setTotalLegsPlayed(match.totalLegsPlayed || 1);

        const tourName = match.tournamentName || "2026 AEROSYNC DART CHAMPIONSHIP";
        setCustomTournamentName(tourName);

        if (match.status === "completed") {
          setIsMatchFinished(true);
          setMatchWinner(match.winner);
        }

        const initialDarts: { [key: string]: number } = {};
        const initialStats: { [key: string]: { s60: number; s100: number; s140: number; s180: number } } = {};
        const initialHistory: { [key: string]: number[] } = {};
        match.players.forEach((p: string) => {
          initialDarts[p] = 0;
          initialStats[p] = match.statsHigh?.[p] || { s60: 0, s100: 0, s140: 0, s180: 0 };
          initialHistory[p] = [];
        });
        setDartsThrownLeg(initialDarts);
        setTotalDartsMatch(match.totalDartsMatch || {});
        setTotalPointsMatch(match.totalPointsMatch || {});
        setStatsHigh(initialStats);
        setPlayerTurnHistory(initialHistory);

        syncMatchDataLive(initialScores, match.legWins || {}, 0, tourName, match);
      }
    }
  }, [matchId]);

  useEffect(() => {
    if (matchData && matchData.players && matchData.players.length > 0 && !isMatchFinished && !isLegFinished) {
      const currentPlayer = matchData.players[activePlayerIndex];
      const currentScr = scores[currentPlayer] ?? matchData.startScore;
      setTurnStartScore(currentScr);

      if (currentPlayer && currentPlayer.includes("Bot")) {
        const timer = setTimeout(() => {
          simulateBot(activePlayerIndex, currentScr);
        }, botDelayMs(1000, prefs.botSpeed));
        return () => clearTimeout(timer);
      }
    }
  }, [matchData, activePlayerIndex, isMatchFinished, isLegFinished]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) setCurrentUserId(session.user.id);
    });
  }, []);

  const currentPlayerName = matchData?.players?.[activePlayerIndex];
  const isCurrentPlayerBot = Boolean(currentPlayerName?.includes("Bot"));

  const { isConnected: aeroFlyConnected } = useAeroFlyBridge({
    userId: currentUserId,
    enabled:
      aeroFlyEnabled &&
      Boolean(matchData) &&
      !isMatchFinished &&
      !isLegFinished &&
      !isCurrentPlayerBot &&
      !bustMessage,
    onDartHit: (segment, mult) => handleDartSegmentClick(segment, mult),
  });

  const triggerBust = (player: string, reason: string) => {
    playSound("bust");
    setBustMessage(`BUST! (${reason})`);

    setScores((prev) => {
      const reset = { ...prev, [player]: turnStartScore };
      syncMatchDataLive(reset, legWins, activePlayerIndex);
      return reset;
    });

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
    setTurnStartScore(scores[nextPlayer] ?? matchData.startScore);
    setActivePlayerIndex(nextIndex);
    syncMatchDataLive(scores, legWins, nextIndex);
  };

  const startNextLeg = () => {
    const nextLegNum = currentLegNumber + 1;
    setCurrentLegNumber(nextLegNum);
    setTotalLegsPlayed(nextLegNum);

    const nextStarterIndex = (currentLegStarterIndex + 1) % matchData.players.length;
    setCurrentLegStarterIndex(nextStarterIndex);
    setActivePlayerIndex(nextStarterIndex);

    const startSc = matchData.startScore || 501;
    const resetScores: { [key: string]: number } = {};
    matchData.players.forEach((p: string) => {
      resetScores[p] = startSc;
    });
    setScores(resetScores);
    setTurnStartScore(startSc);
    setDartsThrownLeg({});
    setIsLegFinished(false);
    setLegWinner(null);
    setCurrentTurnDarts([0, 0, 0]);
    setCurrentDartIndex(0);
    setMultiplier(1);
    setTotalInputString("");

    syncMatchDataLive(resetScores, legWins, nextStarterIndex);
  };

  const finishMatch = async (winnerName?: string) => {
    let finalWinner = winnerName;

    if (!finalWinner && matchData?.players) {
      let maxWins = -1;
      let topPlayer = matchData.players[0];
      matchData.players.forEach((p: string) => {
        const wins = legWins[p] || 0;
        if (wins > maxWins) {
          maxWins = wins;
          topPlayer = p;
        }
      });
      finalWinner = topPlayer;
    }

    const determinedWinner = finalWinner || "Spieler";
    setMatchWinner(determinedWinner);
    setIsMatchFinished(true);
    setIsLegFinished(false);

    const matchResultData = {
      ...matchData,
      status: "completed",
      winner: determinedWinner,
      legWins,
      scores,
      breaksCount,
      totalLegsPlayed: totalLegsPlayed,
      totalDartsMatch,
      totalPointsMatch,
      statsHigh,
      tournamentName: customTournamentName,
      completedAt: new Date().toISOString(),
    };

    const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    const updated = history.map((m: any) => {
      if (m.matchId === matchId) {
        return matchResultData;
      }
      return m;
    });
    localStorage.setItem("aerodart_match_history", JSON.stringify(updated));

    if (matchId) {
      try {
        await supabase.from("matches").upsert(
          [
            {
              id: matchId,
              user_id: matchData.userId || null,
              match_data: matchResultData,
              created_at: matchData.createdAt || new Date().toISOString(),
            },
          ],
          { onConflict: "id" }
        );
      } catch (err) {
        console.error("Supabase Fehler:", err);
      }
    }
  };

  const getTargetLegs = () => {
    if (!matchData) return 3;
    return Number(matchData.targetLegs ?? matchData.target_legs ?? 3);
  };

  const checkMatchOver = (currentWins: number) => {
    const targetLegs = getTargetLegs();
    const isIndividualLegs = matchData.legMode === "Individuelle Legs" || matchData.isIndividual;
    if (isIndividualLegs) {
      return currentLegNumber >= targetLegs;
    } else {
      const requiredWins = Math.floor(targetLegs / 2) + 1;
      return currentWins >= requiredWins || currentLegNumber >= targetLegs;
    }
  };

  const handleDartSegmentClick = (baseVal: number, overrideMultiplier?: number) => {
    if (isMatchFinished || isLegFinished || !matchData || bustMessage) return;
    const currentPlayer = matchData.players[activePlayerIndex];
    if (currentPlayer?.includes("Bot")) return;

    const activeMult = overrideMultiplier ?? multiplier;
    let dartVal = baseVal * activeMult;
    if ((baseVal === 25 || baseVal === 50) && activeMult === 3) {
      dartVal = 50;
    }

    const currentScr = scores[currentPlayer] ?? matchData.startScore;
    const newScore = currentScr - dartVal;

    if (newScore < 0 || newScore === 1) {
      const newDarts = [...currentTurnDarts];
      newDarts[currentDartIndex] = dartVal;
      setCurrentTurnDarts(newDarts);
      triggerBust(currentPlayer, newScore < 0 ? "Ins Minus geworfen" : "Rest 1 ist ungültig");
      return;
    }

    const isDoubleOut = matchData.checkoutMode === "Double Out";
    if (newScore === 0 && isDoubleOut) {
      const isDoubleHit = (baseVal !== 25 && baseVal !== 50 && activeMult === 2) || dartVal === 50;
      if (!isDoubleHit) {
        const newDarts = [...currentTurnDarts];
        newDarts[currentDartIndex] = dartVal;
        setCurrentTurnDarts(newDarts);
        triggerBust(currentPlayer, "Kein Double Out");
        return;
      }
    }

    if (dartVal === 0) playSound("miss");
    else if (activeMult === 3 && baseVal !== 25 && baseVal !== 50) playSound("triple");
    else if (activeMult === 2 || dartVal === 50) playSound("double");
    else playSound("dart");

    const updatedDarts = [...currentTurnDarts];
    updatedDarts[currentDartIndex] = dartVal;
    setCurrentTurnDarts(updatedDarts);

    const updatedScores = { ...scores, [currentPlayer]: newScore };
    setScores(updatedScores);
    syncMatchDataLive(updatedScores, legWins, activePlayerIndex);

    const dartsThrownNow = currentDartIndex + 1;
    setMultiplier(1);

    if (newScore === 0) {
      const legStarter = matchData.players[currentLegStarterIndex];
      let isBreak = false;
      if (currentPlayer !== legStarter) {
        isBreak = true;
        setBreaksCount((prev) => ({
          ...prev,
          [currentPlayer]: (prev[currentPlayer] || 0) + 1,
        }));
      }

      const currentWins = (legWins[currentPlayer] || 0) + 1;
      const newWins: { [key: string]: number } = { ...legWins, [currentPlayer]: currentWins };
      setLegWins(newWins);
      setLegWinner(currentPlayer + (isBreak ? " (⚡ BREAK!)" : ""));

      syncMatchDataLive(updatedScores, newWins, activePlayerIndex);

      const totalTurnSum = updatedDarts.reduce((a, b) => a + b, 0);
      updateStatsAndHistory(currentPlayer, totalTurnSum, dartsThrownNow);

      if (checkMatchOver(currentWins)) {
        let overallWinner = currentPlayer;
        let maxWins = -1;
        matchData.players.forEach((p: string) => {
          const wins = newWins[p] || 0;
          if (wins > maxWins) {
            maxWins = wins;
            overallWinner = p;
          }
        });
        finishMatch(overallWinner);
      } else {
        setIsLegFinished(true);
      }
      return;
    }

    if (dartsThrownNow === 3) {
      const totalTurnSum = updatedDarts.reduce((a, b) => a + b, 0);
      updateStatsAndHistory(currentPlayer, totalTurnSum, 3);

      setCurrentTurnDarts([0, 0, 0]);
      setCurrentDartIndex(0);
      nextTurn();
    } else {
      setCurrentDartIndex(dartsThrownNow);
    }
  };

  const updateStatsAndHistory = (player: string, turnScore: number, dartsCount: number) => {
    setPlayerTurnHistory((prev) => ({
      ...prev,
      [player]: [...(prev[player] || []), turnScore].slice(-4),
    }));

    setDartsThrownLeg((prev) => ({ ...prev, [player]: (prev[player] || 0) + dartsCount }));
    setTotalDartsMatch((prev) => ({ ...prev, [player]: (prev[player] || 0) + dartsCount }));
    setTotalPointsMatch((prev) => ({ ...prev, [player]: (prev[player] || 0) + turnScore }));

    const h = { ...(statsHigh[player] || { s60: 0, s100: 0, s140: 0, s180: 0 }) };
    if (turnScore >= 180) h.s180++;
    else if (turnScore >= 140) h.s140++;
    else if (turnScore >= 100) h.s100++;
    else if (turnScore >= 60) h.s60++;

    if (turnScore >= 180) {
      playSound("oneEighty");
      celebrate("oneEighty");
    } else if (turnScore >= 140) playSound("score140");
    else if (turnScore >= 100) playSound("score100");
    else if (turnScore >= 60) playSound("score60");
    setStatsHigh((prev) => ({ ...prev, [player]: h }));
  };

  const handleTotalKeypadPress = (val: string | number) => {
    if (isMatchFinished || isLegFinished || !matchData || bustMessage) return;
    const currentPlayer = matchData.players[activePlayerIndex];

    if (val === "DEL") {
      setTotalInputString((prev) => prev.slice(0, -1));
    } else if (val === "ENTER") {
      const total = Number(totalInputString);
      if (isNaN(total) || total < 0 || total > 180) {
        alert("Bitte einen Wert zwischen 0 und 180 eingeben.");
        return;
      }
      const currentScr = scores[currentPlayer] ?? matchData.startScore;
      const newScore = currentScr - total;

      if (newScore < 0 || newScore === 1) {
        triggerBust(currentPlayer, newScore < 0 ? "Gesamtwurf im Minus" : "Rest 1 ungültig");
        return;
      }

      const updatedScores = { ...scores, [currentPlayer]: newScore };
      setScores(updatedScores);
      syncMatchDataLive(updatedScores, legWins, activePlayerIndex);

      updateStatsAndHistory(currentPlayer, total, 3);
      setTotalInputString("");

      if (newScore === 0) {
        const legStarter = matchData.players[currentLegStarterIndex];
        let isBreak = false;
        if (currentPlayer !== legStarter) {
          isBreak = true;
          setBreaksCount((prev) => ({ ...prev, [currentPlayer]: (prev[currentPlayer] || 0) + 1 }));
        }
        const currentWins = (legWins[currentPlayer] || 0) + 1;
        const newWins: { [key: string]: number } = { ...legWins, [currentPlayer]: currentWins };
        setLegWins(newWins);
        setLegWinner(currentPlayer + (isBreak ? " (⚡ BREAK!)" : ""));

        syncMatchDataLive(updatedScores, newWins, activePlayerIndex);

        if (checkMatchOver(currentWins)) {
          finishMatch(currentPlayer);
        } else {
          setIsLegFinished(true);
        }
        return;
      }
      nextTurn();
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
    if (isMatchFinished || isLegFinished || !matchData) return;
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
    syncMatchDataLive(updatedScores, legWins, botIndex);

    updateStatsAndHistory(botName, points, 3);

    if (newScore === 0) {
      const legStarter = matchData.players[currentLegStarterIndex];
      let isBreak = false;
      if (botName !== legStarter) {
        isBreak = true;
        setBreaksCount((prev) => ({ ...prev, [botName]: (prev[botName] || 0) + 1 }));
      }
      const currentWins = (legWins[botName] || 0) + 1;
      const newWins: { [key: string]: number } = { ...legWins, [botName]: currentWins };
      setLegWins(newWins);
      setLegWinner(botName + (isBreak ? " (⚡ BREAK!)" : ""));

      syncMatchDataLive(updatedScores, newWins, botIndex);

      if (checkMatchOver(currentWins)) {
        finishMatch(botName);
      } else {
        setIsLegFinished(true);
      }
      return;
    }
    nextTurn();
  };

  const copyObsUrl = () => {
    const url = `${window.location.origin}/overlay/${matchId}`;
    navigator.clipboard.writeText(url);
    alert("OBS Overlay URL in die Zwischenablage kopiert!");
  };

  const handleSaveTournamentName = () => {
    syncMatchDataLive(scores, legWins, activePlayerIndex, customTournamentName);
    alert("Turniername gespeichert & an OBS Overlay übertragen!");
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

  const currentPlayer = matchData.players[activePlayerIndex];
  const isBotActive = currentPlayer?.includes("Bot");
  const currentScoreVal = scores[currentPlayer] ?? matchData.startScore;
  const finishWay = prefs.showCheckoutHints && currentScoreVal <= 170 ? CHECKOUT_WAYS[currentScoreVal] : null;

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
            X01 ({matchData.startScore}) • Leg {currentLegNumber} von {getTargetLegs()}
          </div>
          <div className="bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono font-bold px-3 py-1.5 rounded-full uppercase">
            Anwurf: {matchData.players[currentLegStarterIndex]} 🎯
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAeroFlyEnabled((prev) => !prev)}
            className={`text-xs font-mono font-bold px-3 py-1.5 rounded-xl border cursor-pointer transition-all ${
              aeroFlyEnabled
                ? "bg-amber-500/20 border-amber-400/50 text-amber-300"
                : "bg-white/5 border-white/15 text-slate-400 hover:text-white"
            }`}
          >
            {aeroFlyEnabled
              ? `⚡ AeroFLY AN ${aeroFlyConnected ? "●" : "○"}`
              : "⌨️ Manuell"}
          </button>

          <button
            onClick={() => setIsObsModalOpen(true)}
            className="text-xs font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-3 py-1.5 rounded-xl hover:bg-cyan-500/20 cursor-pointer flex items-center gap-1.5"
          >
            📺 OBS Overlay
          </button>
          <button
            onClick={() => finishMatch()}
            className="text-xs font-bold text-red-300 bg-red-500/10 border border-red-500/30 px-3 py-1.5 rounded-xl hover:bg-red-500/20 cursor-pointer"
          >
            Match beenden ➔
          </button>
        </div>
      </header>

      {/* OBS OVERLAY MODAL */}
      {isObsModalOpen && (
        <div className="absolute inset-0 bg-black/90 z-50 flex items-center justify-center p-6">
          <div className="bg-[#090d16] border border-cyan-500/40 rounded-3xl p-8 max-w-md w-full space-y-6 shadow-2xl animate-in zoom-in-95">
            <div className="space-y-1">
              <span className="text-xs font-mono uppercase text-cyan-400 font-bold">OBS Studio Integration</span>
              <h3 className="text-xl font-black font-mono text-white">Broadcast Overlay</h3>
              <p className="text-xs text-slate-400">Nutze diesen Link als Browserquelle in OBS (Transparenter Hintergrund aktiv).</p>
            </div>

            <div className="space-y-4 font-mono text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Turnier- / Eventname unten:</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customTournamentName}
                    onChange={(e) => setCustomTournamentName(e.target.value)}
                    className="flex-1 bg-black/50 border border-white/10 rounded-xl px-3 py-2 text-white focus:border-cyan-400 outline-none"
                  />
                  <button
                    onClick={handleSaveTournamentName}
                    className="px-3 py-2 bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/30 font-bold rounded-xl text-xs uppercase cursor-pointer"
                  >
                    Speichern
                  </button>
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Deine OBS Browser-Source URL:</label>
                <input
                  type="text"
                  readOnly
                  value={typeof window !== "undefined" ? `${window.location.origin}/overlay/${matchId}` : ""}
                  className="w-full bg-black/50 border border-cyan-500/30 rounded-xl px-3 py-2 text-cyan-300 select-all"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={copyObsUrl}
                className="w-full py-3.5 bg-cyan-400 hover:bg-cyan-300 text-black font-black rounded-xl text-xs uppercase cursor-pointer transition-all shadow-lg shadow-cyan-400/20"
              >
                URL in Zwischenablage kopieren 📋
              </button>
              <button
                onClick={() => setIsObsModalOpen(false)}
                className="w-full py-3 bg-white/5 hover:bg-white/10 text-slate-300 font-bold rounded-xl text-xs uppercase cursor-pointer transition-all"
              >
                Schließen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BUST OVERLAY */}
      {bustMessage && (
        <div className="absolute inset-0 bg-red-950/90 z-50 flex items-center justify-center animate-in fade-in">
          <div className="text-center space-y-3">
            <h2 className="text-5xl font-black text-white font-mono">{bustMessage}</h2>
            <p className="text-sm font-mono text-red-200">Punkte werden zurückgesetzt...</p>
          </div>
        </div>
      )}

      {/* LEG BEENDET OVERLAY */}
      {isLegFinished && !isMatchFinished && (
        <div className="absolute inset-0 bg-black/90 z-50 flex items-center justify-center p-6">
          <div className="bg-[#090d16] border border-cyan-500/40 rounded-3xl p-8 max-w-md w-full text-center space-y-6 shadow-2xl animate-in zoom-in-95">
            <div className="space-y-2">
              <span className="text-xs font-mono uppercase text-cyan-400 tracking-widest font-bold">Leg {currentLegNumber} Beendet</span>
              <h2 className="text-3xl font-black font-mono text-white">Gewinner: <span className="text-cyan-400">{legWinner}</span></h2>
              <p className="text-xs text-slate-400 font-mono">Stand: {matchData.players.map((p: string) => `${p}: ${legWins[p] || 0}`).join(" | ")}</p>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              <button
                onClick={startNextLeg}
                className="w-full py-4 bg-cyan-400 hover:bg-cyan-300 text-black font-black rounded-xl text-xs uppercase cursor-pointer transition-all shadow-lg shadow-cyan-400/20"
              >
                Nächstes Leg starten (Leg {currentLegNumber + 1}) ➔
              </button>
              <button
                onClick={() => {
                  finishMatch();
                  router.push("/dashboard");
                }}
                className="w-full py-3 bg-white/5 hover:bg-white/10 text-slate-300 font-bold rounded-xl text-xs uppercase cursor-pointer transition-all"
              >
                Match beenden & zum Dashboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MATCH BEENDET OVERLAY */}
      {isMatchFinished && (
        <div className="absolute inset-0 bg-black/90 z-50 flex items-center justify-center p-6 overflow-y-auto">
          <div className="bg-[#090d16] border border-cyan-500/40 rounded-3xl p-8 max-w-3xl w-full space-y-6 shadow-2xl">
            <div className="text-center space-y-2">
              <span className="text-xs font-mono uppercase text-cyan-400 tracking-widest font-bold">Match Beendet</span>
              <h2 className="text-3xl font-black font-mono text-white">Sieger: <span className="text-cyan-400">{matchWinner}</span></h2>
              <p className="text-xs text-slate-400 font-mono">X01 ({matchData.startScore}) • Gespielte Legs: {totalLegsPlayed}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {matchData.players.map((player: string) => {
                const darts = totalDartsMatch[player] || 0;
                const points = totalPointsMatch[player] || 0;
                const avg = darts > 0 ? ((points / darts) * 3).toFixed(2) : "0.00";
                const legsWon = legWins[player] || 0;
                const breaks = breaksCount[player] || 0;

                return (
                  <div key={player} className="bg-black/40 border border-white/10 rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between border-b border-white/10 pb-2">
                      <span className="font-bold text-sm text-white uppercase">{player}</span>
                      <span className="text-cyan-400 font-mono font-bold text-xs">Legs: {legsWon} | Breaks: ⚡ {breaks}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                      <div className="bg-white/5 p-2.5 rounded-xl border border-white/5">
                        <span className="text-slate-500 block text-[10px]">Match Average</span>
                        <span className="text-base font-black text-white">{avg}</span>
                      </div>
                      <div className="bg-white/5 p-2.5 rounded-xl border border-white/5">
                        <span className="text-slate-500 block text-[10px]">Gesamt Darts</span>
                        <span className="text-base font-black text-white">{darts}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => router.push("/dashboard")}
                className="flex-1 py-3.5 bg-cyan-400 hover:bg-cyan-300 text-black font-black rounded-xl text-xs uppercase cursor-pointer transition-all"
              >
                Zurück zum Dashboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 grid grid-cols-12 gap-6 p-6 min-h-0 overflow-hidden">
        {/* LINKE SEITE: SPIELER-SCORES */}
        <div className="col-span-12 lg:col-span-7 flex flex-col gap-4 justify-center h-full">
          {matchData.players.map((player: string, idx: number) => {
            const isActive = activePlayerIndex === idx;
            const historyList = playerTurnHistory[player] || [];
            const playerSc = scores[player] !== undefined ? scores[player] : matchData.startScore;
            const pFinish = isActive && prefs.showCheckoutHints && playerSc <= 170 ? CHECKOUT_WAYS[playerSc] : null;
            const isStarter = matchData.players[currentLegStarterIndex] === player;

            return (
              <div
                key={player}
                className={`p-6 rounded-3xl border flex items-center justify-between transition-all ${
                  isActive
                    ? "bg-[#0e1628] border-cyan-400 shadow-[0_0_30px_rgba(34,211,238,0.1)]"
                    : "bg-[#090d16]/50 border-white/10 opacity-60"
                }`}
              >
                <div className="w-24 flex flex-col gap-1 font-mono text-xs text-slate-400 border-r border-white/10 pr-4">
                  <span className="text-[10px] uppercase text-slate-500 font-bold mb-1">Letzte Würfe</span>
                  {historyList.length === 0 ? (
                    <span className="text-slate-600 italic">-</span>
                  ) : (
                    historyList.slice(-3).map((val, hIdx) => (
                      <span key={hIdx} className="text-slate-300 font-bold">{val}</span>
                    ))
                  )}
                </div>

                <div className="flex-1 text-center px-4">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <span className="font-bold text-sm uppercase tracking-wider text-slate-200">{player}</span>
                    {isStarter && <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-md font-mono">Anwurf</span>}
                    {isActive && <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />}
                  </div>
                  <div className="text-8xl font-black font-mono tracking-tighter text-white">
                    {playerSc}
                  </div>
                  {pFinish && (
                    <div className="mt-2 inline-block bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-mono font-bold px-3 py-1 rounded-lg">
                      Finish: {pFinish}
                    </div>
                  )}
                </div>

                <div className="w-28 flex flex-col items-end font-mono text-xs border-l border-white/10 pl-4 text-right">
                  <span className="text-slate-500 text-[10px] uppercase font-bold">Legs</span>
                  <span className="text-xl font-black text-cyan-400 mb-2">{legWins[player] || 0}</span>
                  <span className="text-slate-500 text-[10px] uppercase font-bold">Breaks</span>
                  <span className="text-sm font-bold text-amber-400 mb-2">⚡ {breaksCount[player] || 0}</span>
                  <span className="text-slate-500 text-[10px] uppercase font-bold">Average</span>
                  <span className="text-sm font-bold text-slate-200">{getLegAvg(player)}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* RECHTE SEITE: KEYPAD */}
        <div className="col-span-12 lg:col-span-5 bg-[#090d16] border border-white/10 rounded-3xl p-5 flex flex-col justify-between h-full relative shadow-xl">
          {isBotActive && (
            <div className="absolute inset-0 bg-black/70 backdrop-blur-xs z-20 rounded-3xl flex flex-col items-center justify-center space-y-2">
              <span className="text-3xl animate-bounce">🤖</span>
              <p className="text-xs font-mono text-cyan-400 font-bold">{currentPlayer} wirft...</p>
            </div>
          )}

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

          {inputMode === "darts" ? (
            <div className="flex-1 flex flex-col gap-2 justify-center my-2">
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
                        ? m.val === 3 ? "bg-amber-400 text-black font-black" : m.val === 2 ? "bg-cyan-400 text-black font-black" : "bg-white/20 text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-5 gap-1.5 flex-1">
                {[20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((num) => (
                  <button
                    key={num}
                    onClick={() => handleDartSegmentClick(num)}
                    className="bg-black/50 border border-white/10 hover:border-cyan-400 hover:bg-cyan-500/20 rounded-xl font-mono font-bold text-sm text-white transition-all cursor-pointer active:scale-95 flex items-center justify-center"
                  >
                    {multiplier > 1 ? `${multiplier === 3 ? "T" : "D"}${num}` : num}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-1.5 shrink-0">
                <button onClick={() => handleDartSegmentClick(25)} className="py-3 bg-black/50 border border-white/10 hover:border-cyan-400 rounded-xl font-mono font-bold text-xs text-white cursor-pointer">25</button>
                <button onClick={() => handleDartSegmentClick(50)} className="py-3 bg-black/50 border border-white/10 hover:border-cyan-400 rounded-xl font-mono font-bold text-xs text-white cursor-pointer">Bull</button>
                <button onClick={() => handleDartSegmentClick(0)} className="py-3 bg-black/50 border border-white/10 hover:border-cyan-400 rounded-xl font-mono font-bold text-xs text-white cursor-pointer">0</button>
              </div>
            </div>
          ) : (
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