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
import { syncProfileStats } from "@/lib/playerStats";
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

  // Checkout-Statistik pro Spieler (Versuche / Treffer), wird im Match gespeichert
  const checkoutStatsRef = useRef<{ [player: string]: { attempts: number; hits: number } }>({});
  const BOGEY_NUMBERS = [169, 168, 166, 165, 163, 162, 159];
  const recordCheckoutAttempt = (player: string) => {
    const cur = checkoutStatsRef.current[player] || { attempts: 0, hits: 0 };
    checkoutStatsRef.current = { ...checkoutStatsRef.current, [player]: { ...cur, attempts: cur.attempts + 1 } };
  };
  const recordCheckoutHit = (player: string) => {
    const cur = checkoutStatsRef.current[player] || { attempts: 0, hits: 0 };
    checkoutStatsRef.current = { ...checkoutStatsRef.current, [player]: { ...cur, hits: cur.hits + 1 } };
  };
  // Aufnahme-Modus und Bots: ein Versuch, wenn die Aufnahme mit einem checkbaren Rest beginnt
  const recordVisitCheckout = (player: string, startScr: number, isDoubleOutMode: boolean) => {
    if (startScr < 2 || startScr > 170) return;
    if (isDoubleOutMode && BOGEY_NUMBERS.includes(startScr)) return;
    recordCheckoutAttempt(player);
  };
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
      checkoutStats: checkoutStatsRef.current,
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
        checkoutStatsRef.current = match.checkoutStats || {};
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
      checkoutStats: checkoutStatsRef.current,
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

    // Profil-Statistiken (Average, 180er, Checkout-Quote ...) aus allen Matches neu berechnen
    if (matchData?.userId) {
      try {
        await syncProfileStats(matchData.userId);
      } catch (err) {
        console.error("Profil-Statistik Fehler:", err);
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

    // Checkout-Versuch: Dart auf ein mögliches Finish (Double Out: Doppelfeld oder Bull)
    {
      const dartIsDoubleOut = matchData.checkoutMode === "Double Out";
      const canFinishWithOneDart = dartIsDoubleOut
        ? (currentScr <= 40 && currentScr % 2 === 0) || currentScr === 50
        : currentScr >= 1 && currentScr <= 60;
      if (canFinishWithOneDart) recordCheckoutAttempt(currentPlayer);
    }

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
      recordCheckoutHit(currentPlayer);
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
      recordVisitCheckout(currentPlayer, currentScr, matchData.checkoutMode === "Double Out");
      if (newScore === 0) recordCheckoutHit(currentPlayer);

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
    recordVisitCheckout(botName, botScore, matchData.checkoutMode === "Double Out");
    if (newScore === 0) recordCheckoutHit(botName);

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
      <div role="status" className="flex h-screen items-center justify-center bg-[#05070f] text-slate-300">
        <span>Lade X01 Match...</span>
      </div>
    );
  }

  const currentPlayer = matchData.players[activePlayerIndex];
  const isBotActive = currentPlayer?.includes("Bot");
  const currentScoreVal = scores[currentPlayer] ?? matchData.startScore;
  const finishWay = prefs.showCheckoutHints && currentScoreVal <= 170 ? CHECKOUT_WAYS[currentScoreVal] : null;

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
          <div className="rounded-full bg-cyan-400/10 px-4 py-1.5 text-xs font-semibold tabular-nums text-cyan-200 ring-1 ring-inset ring-cyan-300/25">
            X01 ({matchData.startScore}) • Leg {currentLegNumber} von {getTargetLegs()}
          </div>
          <div className="rounded-full bg-amber-400/10 px-3.5 py-1.5 text-xs font-semibold text-amber-200 ring-1 ring-inset ring-amber-300/25">
            Anwurf: {matchData.players[currentLegStarterIndex]} 🎯
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAeroFlyEnabled((prev) => !prev)}
            aria-pressed={aeroFlyEnabled}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold ring-1 ring-inset transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 ${
              aeroFlyEnabled
                ? "bg-amber-400/15 text-amber-200 ring-amber-300/40"
                : "bg-white/[0.05] text-slate-400 ring-white/10 hover:text-white"
            }`}
          >
            {aeroFlyEnabled
              ? `⚡ AeroFLY AN ${aeroFlyConnected ? "●" : "○"}`
              : "⌨️ Manuell"}
          </button>

          <button
            onClick={() => setIsObsModalOpen(true)}
            className="flex cursor-pointer items-center gap-1.5 rounded-full bg-cyan-400/10 px-4 py-1.5 text-xs font-semibold text-cyan-200 ring-1 ring-inset ring-cyan-300/25 transition-colors hover:bg-cyan-400/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
          >
            📺 OBS Overlay
          </button>
          <button
            onClick={() => finishMatch()}
            className="cursor-pointer rounded-full bg-rose-500/10 px-4 py-1.5 text-xs font-semibold text-rose-200 ring-1 ring-inset ring-rose-300/25 transition-colors hover:bg-rose-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
          >
            Match beenden ➔
          </button>
        </div>
      </header>

      {/* OBS OVERLAY MODAL */}
      {isObsModalOpen && (
        <div role="dialog" aria-modal="true" className="absolute inset-0 z-50 flex items-center justify-center bg-[#05070f]/90 p-6 backdrop-blur-md">
          <div className="w-full max-w-md space-y-6 rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/90 backdrop-blur-2xl p-8 shadow-2xl animate-in zoom-in-95">
            <div className="space-y-1">
              <span className="text-sm font-semibold text-cyan-300">OBS Studio Integration</span>
              <h3 className="text-xl font-black tracking-tight text-white">Broadcast Overlay</h3>
              <p className="text-xs text-slate-400">Nutze diesen Link als Browserquelle in OBS (Transparenter Hintergrund aktiv).</p>
            </div>

            <div className="space-y-4 text-xs">
              <div>
                <label className="mb-1 block font-medium text-slate-400">Turnier- / Eventname unten:</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customTournamentName}
                    onChange={(e) => setCustomTournamentName(e.target.value)}
                    className="flex-1 rounded-full bg-white/[0.05] px-4 py-2 text-white ring-1 ring-inset ring-white/10 outline-none transition focus:ring-2 focus:ring-cyan-300/60"
                  />
                  <button
                    onClick={handleSaveTournamentName}
                    className="cursor-pointer rounded-full bg-cyan-400/15 px-4 py-2 text-xs font-semibold text-cyan-200 ring-1 ring-inset ring-cyan-300/30 transition-colors hover:bg-cyan-400/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
                  >
                    Speichern
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-medium text-slate-400">Deine OBS Browser-Source URL:</label>
                <input
                  type="text"
                  readOnly
                  value={typeof window !== "undefined" ? `${window.location.origin}/overlay/${matchId}` : ""}
                  className="w-full select-all rounded-full bg-white/[0.05] px-4 py-2 text-cyan-200 ring-1 ring-inset ring-cyan-300/25"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                onClick={copyObsUrl}
                className="w-full cursor-pointer rounded-full bg-white text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 py-3.5"
              >
                URL in Zwischenablage kopieren 📋
              </button>
              <button
                onClick={() => setIsObsModalOpen(false)}
                className="w-full cursor-pointer rounded-full bg-white/[0.06] text-sm font-semibold text-slate-300 ring-1 ring-inset ring-white/10 transition-colors hover:bg-white/[0.1] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 py-3"
              >
                Schließen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BUST OVERLAY */}
      {bustMessage && (
        <div role="alert" className="absolute inset-0 z-50 flex items-center justify-center bg-rose-950/90 backdrop-blur-md animate-in fade-in">
          <div className="text-center space-y-3">
            <h2 className="text-5xl font-black tracking-tight text-white">{bustMessage}</h2>
            <p className="text-sm text-rose-200">Punkte werden zurückgesetzt...</p>
          </div>
        </div>
      )}

      {/* LEG BEENDET OVERLAY */}
      {isLegFinished && !isMatchFinished && (
        <div role="dialog" aria-modal="true" className="absolute inset-0 z-50 flex items-center justify-center bg-[#05070f]/90 p-6 backdrop-blur-md">
          <div className="w-full max-w-md space-y-6 rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/90 backdrop-blur-2xl p-8 text-center shadow-2xl animate-in zoom-in-95">
            <div className="space-y-2">
              <span className="text-sm font-semibold text-cyan-300">Leg {currentLegNumber} Beendet</span>
              <h2 className="text-3xl font-black tracking-tight text-white">Gewinner: <span className="text-cyan-300">{legWinner}</span></h2>
              <p className="text-xs tabular-nums text-slate-400">Stand: {matchData.players.map((p: string) => `${p}: ${legWins[p] || 0}`).join(" | ")}</p>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              <button
                onClick={startNextLeg}
                className="w-full cursor-pointer rounded-full bg-white text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 py-4"
              >
                Nächstes Leg starten (Leg {currentLegNumber + 1}) ➔
              </button>
              <button
                onClick={() => {
                  finishMatch();
                  router.push("/dashboard");
                }}
                className="w-full cursor-pointer rounded-full bg-white/[0.06] text-sm font-semibold text-slate-300 ring-1 ring-inset ring-white/10 transition-colors hover:bg-white/[0.1] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 py-3"
              >
                Match beenden & zum Dashboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MATCH BEENDET OVERLAY */}
      {isMatchFinished && (
        <div role="dialog" aria-modal="true" className="absolute inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#05070f]/90 p-6 backdrop-blur-md">
          <div className="w-full max-w-3xl space-y-6 rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/90 backdrop-blur-2xl p-8 shadow-2xl">
            <div className="text-center space-y-2">
              <span className="text-sm font-semibold text-cyan-300">Match Beendet</span>
              <h2 className="text-3xl font-black tracking-tight text-white">Sieger: <span className="text-cyan-300">{matchWinner}</span></h2>
              <p className="text-xs tabular-nums text-slate-400">X01 ({matchData.startScore}) • Gespielte Legs: {totalLegsPlayed}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {matchData.players.map((player: string) => {
                const darts = totalDartsMatch[player] || 0;
                const points = totalPointsMatch[player] || 0;
                const avg = darts > 0 ? ((points / darts) * 3).toFixed(2) : "0.00";
                const legsWon = legWins[player] || 0;
                const breaks = breaksCount[player] || 0;

                return (
                  <div key={player} className="space-y-3 rounded-3xl border border-white/[0.08] bg-white/[0.03] p-5">
                    <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                      <span className="text-sm font-bold text-white">{player}</span>
                      <span className="text-xs font-semibold tabular-nums text-cyan-300">Legs: {legsWon} | Breaks: ⚡ {breaks}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
                      <div className="rounded-2xl bg-white/[0.05] p-3 ring-1 ring-inset ring-white/[0.06]">
                        <span className="block text-[11px] text-slate-500">Match Average</span>
                        <span className="text-base font-black text-white">{avg}</span>
                      </div>
                      <div className="rounded-2xl bg-white/[0.05] p-3 ring-1 ring-inset ring-white/[0.06]">
                        <span className="block text-[11px] text-slate-500">Gesamt Darts</span>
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
                className="flex-1 cursor-pointer rounded-full bg-white py-3.5 text-sm font-bold text-slate-950 transition-colors hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
              >
                Zurück zum Dashboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAIN CONTENT AREA */}
      <main className="relative z-10 grid min-h-0 flex-1 grid-cols-12 gap-6 overflow-hidden p-6">
        {/* LINKE SEITE: SPIELER-SCORES */}
        <div className="col-span-12 flex h-full flex-col justify-center gap-4 lg:col-span-7">
          {matchData.players.map((player: string, idx: number) => {
            const isActive = activePlayerIndex === idx;
            const historyList = playerTurnHistory[player] || [];
            const playerSc = scores[player] !== undefined ? scores[player] : matchData.startScore;
            const pFinish = isActive && prefs.showCheckoutHints && playerSc <= 170 ? CHECKOUT_WAYS[playerSc] : null;
            const isStarter = matchData.players[currentLegStarterIndex] === player;

            return (
              <div
                key={player}
                className={`flex items-center justify-between rounded-[2rem] border p-6 backdrop-blur-2xl transition-all ${
                  isActive
                    ? "border-cyan-300/50 bg-cyan-400/[0.07] shadow-[0_0_40px_rgba(34,211,238,0.12)] ring-1 ring-cyan-300/30"
                    : "border-white/[0.08] bg-[#0a0e1a]/70 opacity-60"
                }`}
              >
                <div className="flex w-24 flex-col gap-1 border-r border-white/[0.08] pr-4 text-xs tabular-nums text-slate-400">
                  <span className="mb-1 text-[11px] font-semibold text-slate-500">Letzte Würfe</span>
                  {historyList.length === 0 ? (
                    <span className="text-slate-600 italic">-</span>
                  ) : (
                    historyList.slice(-3).map((val, hIdx) => (
                      <span key={hIdx} className="text-slate-300 font-bold">{val}</span>
                    ))
                  )}
                </div>

                <div className="flex-1 px-4 text-center">
                  <div className="mb-1 flex items-center justify-center gap-2">
                    <span className="text-sm font-bold text-slate-200">{player}</span>
                    {isStarter && <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-200">Anwurf</span>}
                    {isActive && <span className="h-2 w-2 animate-pulse rounded-full bg-cyan-300" />}
                  </div>
                  <div className="text-8xl font-black tabular-nums tracking-tighter text-white">
                    {playerSc}
                  </div>
                  {pFinish && (
                    <div className="mt-2 inline-block rounded-full bg-amber-400/10 px-3.5 py-1 text-xs font-semibold text-amber-200 ring-1 ring-inset ring-amber-300/30">
                      Finish: {pFinish}
                    </div>
                  )}
                </div>

                <div className="flex w-28 flex-col items-end border-l border-white/[0.08] pl-4 text-right text-xs tabular-nums">
                  <span className="text-[11px] font-semibold text-slate-500">Legs</span>
                  <span className="mb-2 text-xl font-black text-cyan-300">{legWins[player] || 0}</span>
                  <span className="text-[11px] font-semibold text-slate-500">Breaks</span>
                  <span className="mb-2 text-sm font-bold text-amber-300">⚡ {breaksCount[player] || 0}</span>
                  <span className="text-[11px] font-semibold text-slate-500">Average</span>
                  <span className="text-sm font-bold text-slate-200">{getLegAvg(player)}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* RECHTE SEITE: KEYPAD */}
        <div className="relative col-span-12 flex h-full flex-col justify-between rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-5 shadow-xl backdrop-blur-2xl lg:col-span-5">
          {isBotActive && (
            <div role="status" className="absolute inset-0 z-20 flex flex-col items-center justify-center space-y-2 rounded-[2rem] bg-[#05070f]/70 backdrop-blur-sm">
              <span className="text-3xl animate-bounce">🤖</span>
              <p className="text-xs font-semibold text-cyan-200">{currentPlayer} wirft...</p>
            </div>
          )}

          <div className="space-y-3 shrink-0">
            <div role="group" aria-label="Eingabemodus" className="grid grid-cols-2 gap-1.5 rounded-full bg-white/[0.04] p-1 ring-1 ring-inset ring-white/10">
              <button
                onClick={() => setInputMode("darts")}
                aria-pressed={inputMode === "darts"}
                className={`cursor-pointer rounded-full py-2 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 ${
                  inputMode === "darts" ? "bg-white font-bold text-slate-950" : "text-slate-400 hover:text-white"
                }`}
              >
                Einzelne Darts
              </button>
              <button
                onClick={() => setInputMode("total")}
                aria-pressed={inputMode === "total"}
                className={`cursor-pointer rounded-full py-2 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 ${
                  inputMode === "total" ? "bg-white font-bold text-slate-950" : "text-slate-400 hover:text-white"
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
                    className={`flex h-11 items-center justify-between rounded-2xl px-3.5 text-base font-black tabular-nums ring-1 ring-inset transition-colors ${
                      currentDartIndex === dIdx
                        ? "bg-cyan-400/10 text-cyan-200 ring-cyan-300/50"
                        : "bg-white/[0.04] text-white ring-white/10"
                    }`}
                  >
                    <span className="text-[10px] font-medium text-slate-500">D{dIdx + 1}</span>
                    {dVal}
                  </div>
                ))}
              </div>
            ) : (
              <div aria-live="polite" className="flex h-11 items-center justify-center rounded-2xl bg-cyan-400/10 text-xl font-black tabular-nums text-cyan-200 ring-1 ring-inset ring-cyan-300/50">
                {totalInputString || "0"}
              </div>
            )}
          </div>

          {inputMode === "darts" ? (
            <div className="my-2 flex flex-1 flex-col justify-center gap-2">
              <div role="group" aria-label="Multiplikator" className="grid shrink-0 grid-cols-3 gap-1.5 rounded-full bg-white/[0.04] p-1.5 ring-1 ring-inset ring-white/10">
                {[
                  { label: "Single 1x", val: 1 },
                  { label: "Double 2x", val: 2 },
                  { label: "Triple 3x", val: 3 },
                ].map((m) => (
                  <button
                    key={m.val}
                    onClick={() => setMultiplier(m.val)}
                    aria-pressed={multiplier === m.val}
                    className={`cursor-pointer rounded-full py-2.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 ${
                      multiplier === m.val
                        ? m.val === 3 ? "bg-amber-400 font-bold text-slate-950" : m.val === 2 ? "bg-cyan-300 font-bold text-slate-950" : "bg-white font-bold text-slate-950"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="grid flex-1 grid-cols-5 gap-1.5">
                {[20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((num) => (
                  <button
                    key={num}
                    onClick={() => handleDartSegmentClick(num)}
                    className="flex cursor-pointer items-center justify-center rounded-2xl bg-white/[0.04] font-bold tabular-nums text-white ring-1 ring-inset ring-white/10 transition-all hover:bg-cyan-400/15 hover:ring-cyan-300/50 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 rounded-xl text-sm"
                  >
                    {multiplier > 1 ? `${multiplier === 3 ? "T" : "D"}${num}` : num}
                  </button>
                ))}
              </div>

              <div className="grid shrink-0 grid-cols-3 gap-1.5">
                <button onClick={() => handleDartSegmentClick(25)} className="flex cursor-pointer items-center justify-center rounded-2xl bg-white/[0.04] font-bold tabular-nums text-white ring-1 ring-inset ring-white/10 transition-all hover:bg-cyan-400/15 hover:ring-cyan-300/50 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 rounded-xl py-3 text-xs">25</button>
                <button onClick={() => handleDartSegmentClick(50)} className="flex cursor-pointer items-center justify-center rounded-2xl bg-white/[0.04] font-bold tabular-nums text-white ring-1 ring-inset ring-white/10 transition-all hover:bg-cyan-400/15 hover:ring-cyan-300/50 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 rounded-xl py-3 text-xs">Bull</button>
                <button onClick={() => handleDartSegmentClick(0)} className="flex cursor-pointer items-center justify-center rounded-2xl bg-white/[0.04] font-bold tabular-nums text-white ring-1 ring-inset ring-white/10 transition-all hover:bg-cyan-400/15 hover:ring-cyan-300/50 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 rounded-xl py-3 text-xs">0</button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 my-auto">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
                <button
                  key={num}
                  onClick={() => handleTotalKeypadPress(num)}
                  className="flex cursor-pointer items-center justify-center rounded-2xl bg-white/[0.04] font-bold tabular-nums text-white ring-1 ring-inset ring-white/10 transition-all hover:bg-cyan-400/15 hover:ring-cyan-300/50 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 py-5 text-lg"
                >
                  {num}
                </button>
              ))}
              <button
                onClick={() => handleTotalKeypadPress("DEL")}
                className="cursor-pointer rounded-2xl bg-rose-500/10 py-5 text-xs font-bold text-rose-200 ring-1 ring-inset ring-rose-300/25 transition-colors hover:bg-rose-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
              >
                DEL
              </button>
              <button
                onClick={() => handleTotalKeypadPress(0)}
                className="flex cursor-pointer items-center justify-center rounded-2xl bg-white/[0.04] font-bold tabular-nums text-white ring-1 ring-inset ring-white/10 transition-all hover:bg-cyan-400/15 hover:ring-cyan-300/50 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 py-5 text-lg"
              >
                0
              </button>
              <button
                onClick={() => handleTotalKeypadPress("ENTER")}
                className="cursor-pointer rounded-2xl bg-white py-5 text-xs font-black text-slate-950 transition-colors hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70"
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