/* ------------------------------------------------------------------ */
/*  ONLINE X01 MATCHID PAGE - AERODART                                */
/* ------------------------------------------------------------------ */

"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Image from "next/image";
import { supabase } from "@/lib/supabase";
import { useAeroFlyBridge } from "@/hooks/useAeroFlyBridge";

const CHECKOUT_WAYS: { [key: number]: string } = {
  170: "T20 T20 Bull", 167: "T20 T19 Bull", 164: "T20 T18 Bull", 161: "T20 T17 Bull",
  160: "T20 T20 D20", 158: "T20 T20 D19", 157: "T20 T19 D20", 156: "T20 T20 D18",
  155: "T20 T19 D18", 154: "T20 T18 D20", 153: "T20 T19 D16", 152: "T20 T20 D16",
  151: "T20 T17 D20", 150: "T20 T18 D18", 149: "T20 T19 D16", 148: "T20 T20 D14",
  147: "T20 T19 D15", 146: "T20 T18 D16", 145: "T20 T15 D20", 144: "T20 T20 D12",
  143: "T20 T17 D16", 142: "T20 T14 D20", 141: "T20 T19 D12", 140: "T20 T20 D10",
  139: "T20 T13 D20", 138: "T20 T18 D12", 137: "T19 T18 D12", 136: "T20 T20 D8",
  135: "25 T20 D20",  134: "T20 T14 D16", 133: "T20 T19 D8",  132: "T20 T16 D12",
  131: "T20 T13 D16", 130: "T20 T18 D8",  129: "T19 T16 D16", 128: "T18 T18 D20",
  127: "T20 T17 D8",  126: "T19 T19 D6",  125: "25 T20 D20",  124: "T20 T16 D8",
  123: "T19 T16 D10", 122: "T18 T18 D17", 121: "T20 T15 D8",  120: "T20 20 D20",
  119: "T19 T13 D16", 118: "T20 18 D20",  117: "T20 17 D20",  116: "T20 16 D20",
  115: "T20 15 D20",  114: "T20 14 D20",  113: "T20 13 D20",  112: "T20 12 D20",
  111: "T20 11 D20",  110: "T20 10 D20",  109: "T20 9 D20",   108: "T20 16 D16",
  107: "T19 18 D16",  106: "T20 10 D18",  105: "T20 13 D16",  104: "T18 18 D16",
  103: "T19 10 D18",  102: "T20 10 D16",  101: "T17 14 D16",  100: "T20 D20",
  99: "T19 10 D16",   98: "T20 D19",      97: "T19 D20",      96: "T20 D18",
  95: "T19 D18",      94: "T18 D20",      93: "T19 D18",      92: "T20 D16",
  91: "T17 D20",      90: "T18 D18",      89: "T19 D16",      88: "T16 D20",
  87: "T17 D18",      86: "T18 D16",      85: "T15 D20",      84: "T20 D12",
  83: "T17 D16",      82: "T14 D20",      81: "T19 D12",      80: "T20 D10",
  79: "T13 D20",      78: "T18 D12",      77: "T19 D10",      76: "T20 D8",
  75: "T17 D12",      74: "T14 D16",      73: "T19 D8",       72: "T16 D12",
  71: "T13 D16",      70: "T18 D8",       69: "T19 D6",       68: "T20 D4",
  67: "T17 D8",       66: "T16 D9",       65: "T19 D4",       64: "T16 D8",
  63: "T13 D12",      62: "T10 D16",      61: "T15 D8",       60: "20 D20",
  59: "19 D20",       58: "18 D20",       57: "17 D20",       56: "16 D20",
  55: "15 D20",       54: "14 D20",       53: "13 D20",       52: "12 D20",
  51: "19 D16",       50: "10 D20",       49: "9 D20",        48: "16 D16",
  47: "7 D20",        46: "6 D20",        45: "13 D16",       44: "4 D20",
  43: "3 D20",        42: "10 D16",       41: "9 D16",        40: "D20",
  39: "7 D16",        38: "D19",          37: "5 D16",        36: "D18",
  35: "3 D16",        34: "D17",          33: "1 D16",        32: "D16",
  31: "7 D12",        30: "D15",          29: "13 D8",        28: "D14",
  27: "11 D8",        26: "D13",          25: "9 D8",         24: "D12",
  23: "7 D8",         22: "D11",          21: "5 D8",         20: "D10",
  19: "3 D8",         18: "D9",           17: "1 D8",         16: "D8",
  15: "7 D4",         14: "D7",           13: "5 D4",         12: "D6",
  11: "3 D4",         10: "D5",           9: "1 D4",          8: "D4",
  7: "3 D2",          6: "D3",            5: "1 D2",          4: "D2",
  3: "1 D1",          2: "D1"
};

type MatchState = {
  p1History?: number[];
  p2History?: number[];
  p1Darts?: number;
  p2Darts?: number;
  p1Points?: number;
  p2Points?: number;
  p1Breaks?: number;
  p2Breaks?: number;
  p1CheckedIn?: boolean;
  p2CheckedIn?: boolean;
  legStarterId?: string;
  currentLegNumber?: number;
};

export default function OnlineMatchPage() {
  const router = useRouter();
  const params = useParams();
  const matchId = params?.matchId as string;

  const [userId, setUserId] = useState<string | null>(null);
  const [match, setMatch] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Eingabe-States (wie im normalen X01)
  const [inputMode, setInputMode] = useState<"darts" | "total">("darts");
  const [multiplier, setMultiplier] = useState<number>(1);
  const [currentTurnDarts, setCurrentTurnDarts] = useState<number[]>([0, 0, 0]);
  const [currentDartIndex, setCurrentDartIndex] = useState<number>(0);
  const [turnRemainingScore, setTurnRemainingScore] = useState<number | null>(null);
  const [turnCheckedIn, setTurnCheckedIn] = useState<boolean>(false);
  const [totalInputString, setTotalInputString] = useState<string>("");
  const [bustMessage, setBustMessage] = useState<string | null>(null);
  const [aeroFlyEnabled, setAeroFlyEnabled] = useState<boolean>(true);

  useEffect(() => {
    async function init() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        router.push("/login");
        return;
      }

      setUserId(session.user.id);

      const { data } = await supabase
        .from("online_matches")
        .select("*")
        .eq("id", matchId)
        .single();

      if (data) setMatch(data);
      setLoading(false);
    }

    init();

    const channel = supabase
      .channel(`live-online-match-${matchId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "online_matches",
          filter: `id=eq.${matchId}`,
        },
        (payload) => {
          setMatch(payload.new);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [matchId, router]);

  // Lokalen Wurf-Puffer zurücksetzen, sobald man neu am Zug ist
  useEffect(() => {
    if (!match || !userId) return;
    const isP1 = userId === match.player1_id;
    const state: MatchState = match.match_state || {};

    setCurrentTurnDarts([0, 0, 0]);
    setCurrentDartIndex(0);
    setMultiplier(1);
    setTotalInputString("");
    setTurnRemainingScore(isP1 ? match.player1_score : match.player2_score);

    const needsCheckIn = match.in_mode === "double" || match.in_mode === "master";
    const alreadyIn = isP1 ? state.p1CheckedIn : state.p2CheckedIn;
    setTurnCheckedIn(!needsCheckIn || Boolean(alreadyIn));
  }, [match?.current_turn, match?.player1_legs, match?.player2_legs, userId]);

  const { isConnected: aeroFlyConnected, lastEvent: lastAeroFlyEvent } = useAeroFlyBridge({
    userId,
    enabled: aeroFlyEnabled && Boolean(match && match.status === "active" && match.current_turn === userId),
    onDartHit: (segment, mult) => {
      handleDartSegmentClick(segment, mult);
    },
  });

  if (loading) {
    return (
      <div className="h-screen bg-[#06080f] text-white flex items-center justify-center font-mono text-xs uppercase tracking-widest">
        Lade Online X01 Match...
      </div>
    );
  }

  if (!match) {
    return (
      <div className="h-screen bg-[#06080f] text-white flex flex-col items-center justify-center gap-4 font-mono">
        <p className="text-sm text-slate-300">Match nicht gefunden.</p>
        <button
          onClick={() => router.push("/dashboard/play-online")}
          className="px-6 py-3 bg-cyan-400 text-black font-black rounded-xl text-xs uppercase cursor-pointer"
        >
          Zurück zur Online-Lobby
        </button>
      </div>
    );
  }

  const state: MatchState = match.match_state || {};
  const isPlayer1 = userId === match.player1_id;
  const isMyTurn = match.status === "active" && match.current_turn === userId;
  const isMatchFinished = match.status === "finished" || match.status === "aborted";
  const currentLegNumber = state.currentLegNumber || match.player1_legs + match.player2_legs + 1;
  const legStarterId = state.legStarterId || match.player1_id;
  const legStarterName = legStarterId === match.player1_id ? match.player1_username : match.player2_username;

  // Hilfsfunktion: Wurf an Supabase senden
  const commitTurnToServer = async (
    pointsScored: number,
    dartsCount: number,
    isBust: boolean,
    checkedInNow: boolean,
    bustReason?: string
  ) => {
    if (!isMyTurn || submitting) return;
    setSubmitting(true);

    const myCurrentScore = isPlayer1 ? match.player1_score : match.player2_score;
    const newRemaining = isBust ? myCurrentScore : myCurrentScore - pointsScored;

    let p1Score = match.player1_score;
    let p2Score = match.player2_score;
    let p1Legs = match.player1_legs;
    let p2Legs = match.player2_legs;
    let status = match.status;
    let winnerId = match.winner_id;
    let nextTurn = isPlayer1 ? match.player2_id : match.player1_id;

    const myName = isPlayer1 ? match.player1_username : match.player2_username;
    let lastThrow = isBust ? `${myName}: BUST (${bustReason || "Überworfen"})` : `${myName}: ${pointsScored}`;

    const nextState: MatchState = {
      p1History: [...(state.p1History || [])],
      p2History: [...(state.p2History || [])],
      p1Darts: state.p1Darts || 0,
      p2Darts: state.p2Darts || 0,
      p1Points: state.p1Points || 0,
      p2Points: state.p2Points || 0,
      p1Breaks: state.p1Breaks || 0,
      p2Breaks: state.p2Breaks || 0,
      p1CheckedIn: isPlayer1 ? checkedInNow : Boolean(state.p1CheckedIn),
      p2CheckedIn: !isPlayer1 ? checkedInNow : Boolean(state.p2CheckedIn),
      legStarterId,
      currentLegNumber,
    };

    const effectivePoints = isBust ? 0 : pointsScored;
    if (isPlayer1) {
      nextState.p1History = [...(nextState.p1History || []), effectivePoints].slice(-4);
      nextState.p1Darts = (nextState.p1Darts || 0) + dartsCount;
      nextState.p1Points = (nextState.p1Points || 0) + effectivePoints;
    } else {
      nextState.p2History = [...(nextState.p2History || []), effectivePoints].slice(-4);
      nextState.p2Darts = (nextState.p2Darts || 0) + dartsCount;
      nextState.p2Points = (nextState.p2Points || 0) + effectivePoints;
    }

    if (!isBust && newRemaining === 0) {
      // Leg gewonnen
      const isBreak = userId !== legStarterId;
      if (isPlayer1) {
        p1Legs += 1;
        if (isBreak) nextState.p1Breaks = (nextState.p1Breaks || 0) + 1;
      } else {
        p2Legs += 1;
        if (isBreak) nextState.p2Breaks = (nextState.p2Breaks || 0) + 1;
      }

      if (p1Legs >= match.legs_to_win || p2Legs >= match.legs_to_win) {
        status = "finished";
        winnerId = userId;
        p1Score = isPlayer1 ? 0 : p1Score;
        p2Score = isPlayer1 ? p2Score : 0;
        lastThrow = `🎯 CHECKOUT! ${myName} gewinnt das Match!`;
      } else {
        // Nächstes Leg direkt starten & Anwurf wechseln
        p1Score = match.start_score;
        p2Score = match.start_score;
        const nextStarter = legStarterId === match.player1_id ? match.player2_id : match.player1_id;
        nextTurn = nextStarter;
        nextState.legStarterId = nextStarter;
        nextState.currentLegNumber = currentLegNumber + 1;
        nextState.p1CheckedIn = match.in_mode === "straight";
        nextState.p2CheckedIn = match.in_mode === "straight";
        lastThrow = `🎯 Leg gewonnen von ${myName}${isBreak ? " (⚡ BREAK!)" : ""}!`;
      }
    } else if (!isBust) {
      if (isPlayer1) p1Score = newRemaining;
      else p2Score = newRemaining;
    }

    await supabase
      .from("online_matches")
      .update({
        player1_score: p1Score,
        player2_score: p2Score,
        player1_legs: p1Legs,
        player2_legs: p2Legs,
        current_turn: nextTurn,
        status,
        winner_id: winnerId,
        last_throw: lastThrow,
        match_state: nextState,
      })
      .eq("id", match.id);

    setSubmitting(false);
  };

  const triggerBust = (reason: string, dartsCount: number) => {
    setBustMessage(`BUST! (${reason})`);
    setTimeout(async () => {
      setBustMessage(null);
      await commitTurnToServer(0, dartsCount, true, turnCheckedIn, reason);
    }, 1200);
  };

  // EINZELNE DARTS KLICK
  const handleDartSegmentClick = async (baseVal: number, overrideMultiplier?: number) => {
    if (!isMyTurn || isMatchFinished || bustMessage || submitting) return;

    const activeMult = overrideMultiplier ?? multiplier;
    let dartVal = baseVal * activeMult;
    if ((baseVal === 25 || baseVal === 50) && activeMult === 3) {
      dartVal = 50;
    }

    const isDoubleHit = (baseVal !== 25 && baseVal !== 50 && activeMult === 2) || dartVal === 50;
    const isTripleHit = baseVal !== 25 && baseVal !== 50 && activeMult === 3;

    // Check-In Prüfung (Double In / Master In)
    let isNowCheckedIn = turnCheckedIn;
    if (!isNowCheckedIn) {
      if (match.in_mode === "double" && isDoubleHit) {
        isNowCheckedIn = true;
      } else if (match.in_mode === "master" && (isDoubleHit || isTripleHit)) {
        isNowCheckedIn = true;
      } else {
        // Noch nicht eingecheckt -> Dart zählt 0 Punkte
        dartVal = 0;
      }
    }

    const currentRem = turnRemainingScore ?? (isPlayer1 ? match.player1_score : match.player2_score);
    const newScore = currentRem - dartVal;
    const dartsThrownNow = currentDartIndex + 1;

    // Bust-Prüfung je nach Out-Modus
    const needsDoubleOrMasterOut = match.out_mode === "double" || match.out_mode === "master";
    if (newScore < 0 || (needsDoubleOrMasterOut && newScore === 1)) {
      const updated = [...currentTurnDarts];
      updated[currentDartIndex] = dartVal;
      setCurrentTurnDarts(updated);
      triggerBust(newScore < 0 ? "Ins Minus geworfen" : "Rest 1 ungültig", dartsThrownNow);
      return;
    }

    if (newScore === 0) {
      if (match.out_mode === "double" && !isDoubleHit) {
        triggerBust("Kein Double Out", dartsThrownNow);
        return;
      }
      if (match.out_mode === "master" && !isDoubleHit && !isTripleHit) {
        triggerBust("Kein Master Out", dartsThrownNow);
        return;
      }
    }

    const updatedDarts = [...currentTurnDarts];
    updatedDarts[currentDartIndex] = dartVal;
    setCurrentTurnDarts(updatedDarts);
    setTurnRemainingScore(newScore);
    setTurnCheckedIn(isNowCheckedIn);
    setMultiplier(1);

    const turnSum = updatedDarts.reduce((a, b) => a + b, 0);

    if (newScore === 0 || dartsThrownNow === 3) {
      await commitTurnToServer(turnSum, dartsThrownNow, false, isNowCheckedIn);
    } else {
      setCurrentDartIndex(dartsThrownNow);
    }
  };

  // AUFNAHME GESAMT KEYPAD
  const handleTotalKeypadPress = async (val: string | number) => {
    if (!isMyTurn || isMatchFinished || bustMessage || submitting) return;

    if (val === "DEL") {
      setTotalInputString((prev) => prev.slice(0, -1));
    } else if (val === "ENTER") {
      const total = Number(totalInputString);
      if (isNaN(total) || total < 0 || total > 180) return;

      const myScore = isPlayer1 ? match.player1_score : match.player2_score;
      const newScore = myScore - total;
      const needsDoubleOrMasterOut = match.out_mode === "double" || match.out_mode === "master";

      if (newScore < 0 || (needsDoubleOrMasterOut && newScore === 1)) {
        triggerBust(newScore < 0 ? "Gesamtwurf im Minus" : "Rest 1 ungültig", 3);
        return;
      }

      setTotalInputString("");
      await commitTurnToServer(total, 3, false, total > 0 ? true : turnCheckedIn);
    } else {
      if (totalInputString.length < 3) {
        const nextStr = totalInputString + val;
        if (Number(nextStr) <= 180) {
          setTotalInputString(nextStr);
        }
      }
    }
  };

  // Match aufgeben
  const handleForfeit = async () => {
    if (!confirm("Möchtest du das Online-Match wirklich aufgeben?")) return;
    const opponentId = isPlayer1 ? match.player2_id : match.player1_id;
    await supabase
      .from("online_matches")
      .update({
        status: "finished",
        winner_id: opponentId,
        last_throw: `${isPlayer1 ? match.player1_username : match.player2_username} hat aufgegeben.`,
      })
      .eq("id", match.id);
  };

  const getAvg = (points?: number, darts?: number) => {
    if (!darts || darts === 0) return "0.0";
    return (((points || 0) / darts) * 3).toFixed(1);
  };

  const playersList = [
    {
      id: match.player1_id,
      name: match.player1_username,
      elo: match.player1_elo,
      score:
        isMyTurn && isPlayer1 && turnRemainingScore !== null
          ? turnRemainingScore
          : match.player1_score,
      legs: match.player1_legs,
      breaks: state.p1Breaks || 0,
      history: state.p1History || [],
      avg: getAvg(state.p1Points, state.p1Darts),
      darts: state.p1Darts || 0,
    },
    {
      id: match.player2_id,
      name: match.player2_username,
      elo: match.player2_elo,
      score:
        isMyTurn && !isPlayer1 && turnRemainingScore !== null
          ? turnRemainingScore
          : match.player2_score,
      legs: match.player2_legs,
      breaks: state.p2Breaks || 0,
      history: state.p2History || [],
      avg: getAvg(state.p2Points, state.p2Darts),
      darts: state.p2Darts || 0,
    },
  ];

  const winnerName =
    match.winner_id === match.player1_id ? match.player1_username : match.player2_username;
  const opponentName = isPlayer1 ? match.player2_username : match.player1_username;

  return (
    <div className="h-screen w-screen bg-[#06080f] text-white font-sans flex flex-col justify-between overflow-hidden select-none relative">
      {/* HEADER */}
      <header className="px-6 py-3 flex items-center justify-between border-b border-white/10 bg-[#090d16] shrink-0">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <div className="relative w-28 h-7">
            <Image src="/logo.png" alt="Logo" fill className="object-contain object-left" priority />
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap justify-center">
          <div className="bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-mono font-bold px-3.5 py-1.5 rounded-full uppercase">
            X01 ({match.start_score}) • First to {match.legs_to_win}
          </div>
          <div className="bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-mono font-bold px-3 py-1.5 rounded-full uppercase">
            {match.in_mode} IN / {match.out_mode} OUT
          </div>
          <div className="bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono font-bold px-3 py-1.5 rounded-full uppercase">
            Anwurf: {legStarterName} 🎯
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

          {!isMatchFinished ? (
            <button
              onClick={handleForfeit}
              className="text-xs font-bold text-red-300 bg-red-500/10 border border-red-500/30 px-3 py-1.5 rounded-xl hover:bg-red-500/20 cursor-pointer"
            >
              Aufgeben ➔
            </button>
          ) : (
            <button
              onClick={() => router.push("/dashboard/play-online")}
              className="text-xs font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-3 py-1.5 rounded-xl hover:bg-cyan-500/20 cursor-pointer"
            >
              Lobby ➔
            </button>
          )}
        </div>
      </header>

      {/* BUST OVERLAY */}
      {bustMessage && (
        <div className="absolute inset-0 bg-red-950/90 z-50 flex items-center justify-center">
          <div className="text-center space-y-3">
            <h2 className="text-5xl font-black text-white font-mono">{bustMessage}</h2>
            <p className="text-sm font-mono text-red-200">Punkte werden zurückgesetzt...</p>
          </div>
        </div>
      )}

      {/* MATCH BEENDET OVERLAY */}
      {isMatchFinished && (
        <div className="absolute inset-0 bg-black/90 z-50 flex items-center justify-center p-6 overflow-y-auto">
          <div className="bg-[#090d16] border border-cyan-500/40 rounded-3xl p-8 max-w-3xl w-full space-y-6 shadow-2xl">
            <div className="text-center space-y-2">
              <span className="text-xs font-mono uppercase text-cyan-400 tracking-widest font-bold">
                Online Match Beendet {match.ranked ? "• Rangliste" : "• Unranked"}
              </span>
              <h2 className="text-3xl font-black font-mono text-white">
                Sieger: <span className="text-cyan-400">{winnerName}</span>
              </h2>
              <p className="text-xs text-slate-400 font-mono">
                X01 ({match.start_score}) • Endstand: {match.player1_legs} : {match.player2_legs}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {playersList.map((p) => (
                <div key={p.id} className="bg-black/40 border border-white/10 rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-white/10 pb-2">
                    <span className="font-bold text-sm text-white uppercase">
                      {p.name} <span className="text-xs text-indigo-300 font-mono">({p.elo})</span>
                    </span>
                    <span className="text-cyan-400 font-mono font-bold text-xs">
                      Legs: {p.legs} | Breaks: ⚡ {p.breaks}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 font-mono text-xs">
                    <div className="bg-white/5 p-2.5 rounded-xl border border-white/5">
                      <span className="text-slate-500 block text-[10px]">Match Average</span>
                      <span className="text-base font-black text-white">{p.avg}</span>
                    </div>
                    <div className="bg-white/5 p-2.5 rounded-xl border border-white/5">
                      <span className="text-slate-500 block text-[10px]">Gesamt Darts</span>
                      <span className="text-base font-black text-white">{p.darts}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => router.push("/dashboard/play-online")}
                className="flex-1 py-3.5 bg-cyan-400 hover:bg-cyan-300 text-black font-black rounded-xl text-xs uppercase cursor-pointer transition-all"
              >
                Neues Online-Match suchen
              </button>
              <button
                onClick={() => router.push("/dashboard")}
                className="flex-1 py-3.5 bg-white/5 hover:bg-white/10 text-slate-300 font-bold rounded-xl text-xs uppercase cursor-pointer transition-all"
              >
                Dashboard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 grid grid-cols-12 gap-6 p-6 min-h-0 overflow-hidden">
        {/* LINKE SEITE: SPIELER-SCORES */}
        <div className="col-span-12 lg:col-span-7 flex flex-col gap-4 justify-center h-full">
          {playersList.map((p) => {
            const isActive = match.current_turn === p.id && match.status === "active";
            const isStarter = legStarterId === p.id;
            const pFinish =
              isActive && match.out_mode !== "straight" && p.score <= 170
                ? CHECKOUT_WAYS[p.score]
                : null;

            return (
              <div
                key={p.id}
                className={`p-6 rounded-3xl border flex items-center justify-between transition-all ${
                  isActive
                    ? "bg-[#0e1628] border-cyan-400 shadow-[0_0_30px_rgba(34,211,238,0.1)]"
                    : "bg-[#090d16]/50 border-white/10 opacity-60"
                }`}
              >
                {/* Letzte Würfe */}
                <div className="w-24 flex flex-col gap-1 font-mono text-xs text-slate-400 border-r border-white/10 pr-4">
                  <span className="text-[10px] uppercase text-slate-500 font-bold mb-1">Letzte Würfe</span>
                  {p.history.length === 0 ? (
                    <span className="text-slate-600 italic">-</span>
                  ) : (
                    p.history.slice(-3).map((val, hIdx) => (
                      <span key={hIdx} className="text-slate-300 font-bold">
                        {val}
                      </span>
                    ))
                  )}
                </div>

                {/* Score & Name */}
                <div className="flex-1 text-center px-4">
                  <div className="flex items-center justify-center gap-2 mb-1">
                    <span className="font-bold text-sm uppercase tracking-wider text-slate-200">
                      {p.name}
                    </span>
                    <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded-md font-mono">
                      {p.elo} ELO
                    </span>
                    {isStarter && (
                      <span className="text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-md font-mono">
                        Anwurf
                      </span>
                    )}
                    {isActive && <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />}
                  </div>
                  <div className="text-8xl font-black font-mono tracking-tighter text-white">
                    {p.score}
                  </div>
                  {pFinish && (
                    <div className="mt-2 inline-block bg-amber-400/10 border border-amber-400/30 text-amber-300 text-xs font-mono font-bold px-3 py-1 rounded-lg">
                      Finish: {pFinish}
                    </div>
                  )}
                </div>

                {/* Legs, Breaks & Average */}
                <div className="w-28 flex flex-col items-end font-mono text-xs border-l border-white/10 pl-4 text-right">
                  <span className="text-slate-500 text-[10px] uppercase font-bold">Legs</span>
                  <span className="text-xl font-black text-cyan-400 mb-2">
                    {p.legs} / {match.legs_to_win}
                  </span>
                  <span className="text-slate-500 text-[10px] uppercase font-bold">Breaks</span>
                  <span className="text-sm font-bold text-amber-400 mb-2">⚡ {p.breaks}</span>
                  <span className="text-slate-500 text-[10px] uppercase font-bold">Average</span>
                  <span className="text-sm font-bold text-slate-200">{p.avg}</span>
                </div>
              </div>
            );
          })}

          {match.last_throw && (
            <div className="text-center font-mono text-xs text-slate-400 bg-white/[0.02] border border-white/10 rounded-2xl py-2">
              Letzte Aktion: <span className="text-cyan-300 font-bold">{match.last_throw}</span>
            </div>
          )}
        </div>

        {/* RECHTE SEITE: KEYPAD */}
        <div className="col-span-12 lg:col-span-5 bg-[#090d16] border border-white/10 rounded-3xl p-5 flex flex-col justify-between h-full relative shadow-xl">
          {/* Overlay wenn Gegner am Zug ist */}
          {!isMyTurn && !isMatchFinished && (
            <div className="absolute inset-0 bg-black/75 backdrop-blur-xs z-20 rounded-3xl flex flex-col items-center justify-center space-y-2 p-6 text-center">
              <span className="text-3xl animate-pulse">⏳</span>
              <p className="text-xs font-mono text-cyan-400 font-bold uppercase tracking-wider">
                {opponentName} ist am Zug...
              </p>
              <p className="text-[11px] text-slate-400">
                Dein Keypad wird automatisch freigeschaltet.
              </p>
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

            {!turnCheckedIn && (match.in_mode === "double" || match.in_mode === "master") && (
              <div className="text-center font-mono text-[11px] text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl py-1.5">
                ⚠️ Check-In erforderlich ({match.in_mode.toUpperCase()} IN)
              </div>
            )}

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
                        ? m.val === 3
                          ? "bg-amber-400 text-black font-black"
                          : m.val === 2
                          ? "bg-cyan-400 text-black font-black"
                          : "bg-white/20 text-white"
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
                <button
                  onClick={() => handleDartSegmentClick(25)}
                  className="py-3 bg-black/50 border border-white/10 hover:border-cyan-400 rounded-xl font-mono font-bold text-xs text-white cursor-pointer"
                >
                  25
                </button>
                <button
                  onClick={() => handleDartSegmentClick(50)}
                  className="py-3 bg-black/50 border border-white/10 hover:border-cyan-400 rounded-xl font-mono font-bold text-xs text-white cursor-pointer"
                >
                  Bull
                </button>
                <button
                  onClick={() => handleDartSegmentClick(0)}
                  className="py-3 bg-black/50 border border-white/10 hover:border-cyan-400 rounded-xl font-mono font-bold text-xs text-white cursor-pointer"
                >
                  0
                </button>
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