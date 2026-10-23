/* ------------------------------------------------------------------ */
/*  OBS BROADCAST OVERLAY - ULTRA FALLBACK & LOCALSYNC                 */
/* ------------------------------------------------------------------ */

"use client";

import React, { useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/lib/supabase";

/* ------------------------------------------------------------------ */
/*  Rein visuelle Helfer (lesen nur die bereits vorhandenen Daten)     */
/* ------------------------------------------------------------------ */

type DartOpt = { label: string; val: number };

const SETUP_DARTS: DartOpt[] = [
  ...Array.from({ length: 20 }, (_, i) => ({ label: `T${20 - i}`, val: (20 - i) * 3 })),
  { label: "Bull", val: 50 },
  { label: "25", val: 25 },
  ...Array.from({ length: 20 }, (_, i) => ({ label: `${20 - i}`, val: 20 - i })),
];

const DOUBLE_PREF = [20, 16, 8, 10, 12, 18, 4, 14, 6, 2, 19, 17, 15, 13, 11, 9, 7, 5, 3, 1];
const FINISH_DARTS: DartOpt[] = [
  ...DOUBLE_PREF.map((n) => ({ label: `D${n}`, val: n * 2 })),
  { label: "Bull", val: 50 },
];

/** Berechnet einen professionellen Checkout-Weg (nur Anzeige, Double Out). */
function getCheckoutRoute(score: number): string | null {
  if (score < 2 || score > 170) return null;
  for (let n = 1; n <= 3; n++) {
    let best: { cost: number; route: string } | null = null;
    const finishers = FINISH_DARTS;
    if (n === 1) {
      const f = finishers.findIndex((d) => d.val === score);
      if (f >= 0) return finishers[f].label;
      continue;
    }
    finishers.forEach((fin, fi) => {
      const rest = score - fin.val;
      if (rest <= 0) return;
      if (n === 2) {
        const i = SETUP_DARTS.findIndex((d) => d.val === rest);
        if (i >= 0) {
          const cost = fi * 3 + i;
          if (!best || cost < best.cost) best = { cost, route: `${SETUP_DARTS[i].label} ${fin.label}` };
        }
      } else {
        SETUP_DARTS.forEach((a, ai) => {
          const rest2 = rest - a.val;
          if (rest2 <= 0) return;
          const bi = SETUP_DARTS.findIndex((d) => d.val === rest2);
          if (bi >= 0) {
            const cost = fi * 3 + ai + bi;
            if (!best || cost < best.cost) {
              best = { cost, route: `${a.label} ${SETUP_DARTS[bi].label} ${fin.label}` };
            }
          }
        });
      }
    });
    if (best) return (best as { cost: number; route: string }).route;
  }
  return null;
}

/** Zählt den Score nach Zugende weich herunter (wie Runterscrollen). */
function useCountDown(target: number): { shown: number; counting: boolean } {
  const [shown, setShown] = useState<number>(target);
  const shownRef = useRef<number>(target);
  const [counting, setCounting] = useState(false);

  useEffect(() => {
    const from = shownRef.current;
    if (target >= from) {
      shownRef.current = target;
      setShown(target);
      setCounting(false);
      return;
    }
    const duration = Math.min(1400, 600 + (from - target) * 6);
    const start = performance.now();
    let raf = 0;
    setCounting(true);
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const v = Math.round(from - (from - target) * eased);
      shownRef.current = v;
      setShown(v);
      if (t < 1) raf = requestAnimationFrame(tick);
      else {
        shownRef.current = target;
        setShown(target);
        setCounting(false);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  return { shown, counting };
}

function ScoreOrb({
  score,
  isActive,
  pingSide,
}: {
  score: number;
  isActive: boolean;
  pingSide: "left" | "right";
}) {
  const { shown, counting } = useCountDown(score);
  const isCheckout = score <= 170 && score > 0;

  return (
    <div className="relative">
      {/* Puls-Ring während der Score herunterzählt */}
      <AnimatePresence>
        {counting && (
          <motion.span
            key="ring"
            initial={{ scale: 1, opacity: 0.7 }}
            animate={{ scale: 1.9, opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: "easeOut", repeat: Infinity }}
            className="pointer-events-none absolute inset-0 rounded-full border-2 border-cyan-300"
          />
        )}
      </AnimatePresence>

      <motion.div
        animate={counting ? { scale: [1, 1.1, 1] } : { scale: 1 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className={`relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 transition-all duration-300 ${
          isActive
            ? "border-cyan-300 bg-gradient-to-br from-[#12224a] to-[#0a1230] shadow-[0_0_30px_rgba(34,211,238,0.45),inset_0_0_18px_rgba(34,211,238,0.15)]"
            : "border-slate-700 bg-[#0d162d]"
        }`}
      >
        {counting && <span className="pointer-events-none absolute inset-0 bg-cyan-300/15" />}
        <span
          className={`relative font-mono text-2xl font-black tabular-nums tracking-tighter transition-colors duration-300 ${
            counting
              ? "text-cyan-200 drop-shadow-[0_0_12px_rgba(103,232,249,0.8)]"
              : isCheckout
              ? "text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.6)]"
              : "text-white"
          }`}
        >
          {shown}
        </span>

        {isActive && (
          <span
            className={`absolute -top-1 h-3.5 w-3.5 animate-ping rounded-full bg-cyan-400 ${
              pingSide === "right" ? "-right-1" : "-left-1"
            }`}
          />
        )}
      </motion.div>
    </div>
  );
}

/** Checkout-Weg, der seitlich aus der Punkte-Bar herausfährt. */
function CheckoutPill({ route, side }: { route: string | null; side: "left" | "right" }) {
  const isLeft = side === "left";
  return (
    <AnimatePresence>
      {route && (
        <motion.div
          key={`${side}-${route}`}
          initial={{ x: isLeft ? 90 : -90, opacity: 0, scaleX: 0.6 }}
          animate={{ x: 0, opacity: 1, scaleX: 1 }}
          exit={{ x: isLeft ? 90 : -90, opacity: 0, scaleX: 0.6 }}
          transition={{ type: "spring", stiffness: 220, damping: 24 }}
          style={{ transformOrigin: isLeft ? "right center" : "left center" }}
          className={`absolute top-1/2 z-0 -translate-y-1/2 ${isLeft ? "right-full pr-1" : "left-full pl-1"}`}
        >
          <div
            className={`flex items-center gap-3 border border-amber-400/50 bg-gradient-to-r from-[#1a1405]/95 to-[#0b1329]/95 px-5 py-3 shadow-[0_0_30px_rgba(251,191,36,0.25)] backdrop-blur-md ${
              isLeft ? "rounded-l-2xl rounded-r-md bg-gradient-to-l" : "rounded-r-2xl rounded-l-md"
            }`}
          >
            <span className="font-mono text-[9px] font-bold uppercase tracking-[0.25em] text-amber-300/80">
              Checkout
            </span>
            <span className="whitespace-nowrap font-mono text-xl font-black tracking-wider text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]">
              {route}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function OBSOverlayPage() {
  const params = useParams();
  const urlMatchId = (params?.matchId as string) || "";

  const [matchData, setMatchData] = useState<any>({
    players: ["Spieler 1", "Spieler 2"],
    startScore: 501,
    targetLegs: 3,
    tournamentName: "2026 AEROSYNC DART CHAMPIONSHIP",
  });
  const [scores, setScores] = useState<{ [key: string]: number }>({});
  const [legWins, setLegWins] = useState<{ [key: string]: number }>({});
  const [activePlayerIndex, setActivePlayerIndex] = useState<number>(0);
  const [tournamentName, setTournamentName] = useState<string>("2026 AEROSYNC DART CHAMPIONSHIP");
  const [statusText, setStatusText] = useState<string>("Suche Match...");

  useEffect(() => {
    let alive = true;
    let busy = false;
    let lastStamp = 0;

    // Wendet Match-Daten an, ignoriert aber ältere Stände (verhindert Zurückspringen)
    const apply = (m: any, stamp: number) => {
      if (!alive || !m) return;
      if (stamp && stamp < lastStamp) return;
      if (stamp) lastStamp = stamp;
      setMatchData(m);
      if (m.scores) setScores(m.scores);
      if (m.legWins) setLegWins(m.legWins);
      if (m.activePlayerIndex !== undefined) setActivePlayerIndex(Number(m.activePlayerIndex));
      if (m.tournamentName) setTournamentName(m.tournamentName);
      setStatusText("Verbunden ✅");
    };

    const readLocal = (): any => {
      try {
        const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
        if (history.length > 0) return history[history.length - 1];
      } catch (e) {
        // Ignorieren
      }
      return null;
    };

    const pull = async () => {
      if (busy) return;
      busy = true;
      try {
        let found: any = null;
        let stamp = 0;

        // 1. Supabase per exakter URL-ID
        if (urlMatchId) {
          try {
            const { data } = await supabase
              .from("matches")
              .select("*")
              .eq("id", urlMatchId)
              .maybeSingle();
            if (data && data.match_data) {
              found = data.match_data;
              stamp = Date.parse(data.updated_at) || 0;
            }
          } catch (err) {
            console.error(err);
          }
        }

        // 2. Fallback: letztes Match aus dem LocalStorage
        if (!found) found = readLocal();

        if (found) apply(found, stamp);
        else if (alive) setStatusText("Warte auf Spielstart... ⏳");
      } finally {
        busy = false;
      }
    };

    pull();
    // Nur noch Sicherheitsnetz – die Echtzeit kommt über Realtime / storage-Event
    const interval = setInterval(pull, 1000);

    // Supabase Realtime: Änderungen kommen sofort nach dem Bestätigen an
    const channel = urlMatchId
      ? supabase
          .channel(`obs-${urlMatchId}`)
          .on(
            "postgres_changes",
            { event: "*", schema: "public", table: "matches", filter: `id=eq.${urlMatchId}` },
            (payload: any) => {
              const row = payload.new;
              if (row?.match_data) apply(row.match_data, Date.parse(row.updated_at) || 0);
            }
          )
          .subscribe()
      : null;

    // LocalStorage-Sofort-Update (greift, wenn Eingabe und Overlay im selben Browser laufen)
    const onStorage = (e: StorageEvent) => {
      if (e.key === "aerodart_match_history" && !urlMatchId) {
        const m = readLocal();
        if (m) apply(m, 0);
      }
    };
    window.addEventListener("storage", onStorage);

    return () => {
      alive = false;
      clearInterval(interval);
      window.removeEventListener("storage", onStorage);
      if (channel) supabase.removeChannel(channel);
    };
  }, [urlMatchId]);

  const players = matchData?.players || ["Spieler 1", "Spieler 2"];
  const p1 = players[0] || "Spieler 1";
  const p2 = players[1] || "Spieler 2";

  const p1Score = scores[p1] !== undefined ? scores[p1] : (matchData?.startScore ?? 501);
  const p2Score = scores[p2] !== undefined ? scores[p2] : (matchData?.startScore ?? 501);
  const p1Legs = legWins[p1] || 0;
  const p2Legs = legWins[p2] || 0;
  const targetLegs = matchData?.targetLegs || matchData?.target_legs || 3;

  // Nur Anzeige: Checkout-Weg für den Spieler am Zug (nicht bei Straight Out)
  const showCheckout = matchData?.checkoutMode !== "Straight Out";
  const p1Route = showCheckout && activePlayerIndex === 0 ? getCheckoutRoute(p1Score) : null;
  const p2Route = showCheckout && activePlayerIndex === 1 ? getCheckoutRoute(p2Score) : null;

  return (
    <div className="flex h-screen w-screen select-none flex-col items-center justify-end overflow-hidden bg-transparent pb-10 font-sans">
      <style>{`
        @keyframes obs-sheen { 0% { transform: translateX(-120%) } 100% { transform: translateX(220%) } }
        @keyframes obs-pulse-bar { 0%,100% { opacity: .55 } 50% { opacity: 1 } }
      `}</style>

      {/* STATUS ANZEIGE */}
      <div className="mb-3 flex items-center gap-2 rounded-full border border-cyan-500/40 bg-black/70 px-3.5 py-1 font-mono text-[10px] text-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.2)] backdrop-blur-md">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-300 shadow-[0_0_8px_#67e8f9]" />
        OBS STATUS: {statusText} | ID: {urlMatchId ? urlMatchId.slice(0, 8) : "Auto-Detect"}
      </div>

      {/* PDC TV STYLE SCOREBOARD CONTAINER */}
      <div className="relative flex flex-col items-center">
        {/* SPIELER NAMENSLEISTE OBEN */}
        <div className="relative flex h-11 w-[560px] overflow-hidden rounded-t-2xl border-x-2 border-t-2 border-cyan-400/60 bg-[#0b1329] shadow-[0_-8px_30px_rgba(34,211,238,0.15)]">
          <div
            className={`relative flex flex-1 items-center justify-center px-4 transition-all duration-500 ${
              activePlayerIndex === 0
                ? "bg-gradient-to-r from-cyan-500 via-cyan-600 to-blue-700 font-black text-white"
                : "bg-gradient-to-r from-slate-800 to-slate-900 font-bold text-slate-400"
            }`}
          >
            {activePlayerIndex === 0 && (
              <span
                className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                style={{ animation: "obs-sheen 3.2s ease-in-out infinite" }}
              />
            )}
            <span className="relative truncate text-sm uppercase tracking-[0.18em]">{p1}</span>
          </div>
          <div className="w-px bg-white/30" />
          <div
            className={`relative flex flex-1 items-center justify-center px-4 transition-all duration-500 ${
              activePlayerIndex === 1
                ? "bg-gradient-to-l from-cyan-500 via-cyan-600 to-blue-700 font-black text-white"
                : "bg-gradient-to-l from-slate-800 to-slate-900 font-bold text-slate-400"
            }`}
          >
            {activePlayerIndex === 1 && (
              <span
                className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                style={{ animation: "obs-sheen 3.2s ease-in-out infinite" }}
              />
            )}
            <span className="relative truncate text-sm uppercase tracking-[0.18em]">{p2}</span>
          </div>
        </div>

        {/* HAUPT SCOREBOARD BOX */}
        <div className="relative flex h-24 w-[640px] items-center justify-between rounded-3xl bg-gradient-to-r from-cyan-400/70 via-indigo-500/40 to-amber-400/70 p-[2px] shadow-[0_10px_40px_rgba(0,0,0,0.8),0_0_40px_rgba(34,211,238,0.18)]">
          <CheckoutPill route={p1Route} side="left" />
          <CheckoutPill route={p2Route} side="right" />
          <div className="relative z-10 flex h-full w-full items-center justify-between overflow-visible rounded-[1.4rem] bg-[#060a17] px-6">
            {/* Dezente Scanlines / Glanz */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[1.4rem]">
              <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.06] to-transparent" />
              <div className="absolute -left-10 top-0 h-full w-24 bg-cyan-400/10 blur-2xl" />
              <div className="absolute -right-10 top-0 h-full w-24 bg-amber-400/10 blur-2xl" />
            </div>

            <ScoreOrb score={p1Score} isActive={activePlayerIndex === 0} pingSide="right" />

            <div className="relative flex flex-col items-center justify-center space-y-0.5 px-4 font-mono">
              <span className="text-[10px] font-bold uppercase tracking-[0.25em] text-slate-400">
                First to {targetLegs}
              </span>
              <div className="flex items-center gap-3">
                <AnimatePresence mode="wait">
                  <motion.span
                    key={p1Legs}
                    initial={{ y: -14, opacity: 0, scale: 1.4 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    transition={{ type: "spring", stiffness: 380, damping: 20 }}
                    className="text-3xl font-black text-cyan-300 drop-shadow-[0_0_12px_rgba(103,232,249,0.6)]"
                  >
                    {p1Legs}
                  </motion.span>
                </AnimatePresence>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Legs</span>
                <AnimatePresence mode="wait">
                  <motion.span
                    key={p2Legs}
                    initial={{ y: -14, opacity: 0, scale: 1.4 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    transition={{ type: "spring", stiffness: 380, damping: 20 }}
                    className="text-3xl font-black text-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,0.6)]"
                  >
                    {p2Legs}
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>

            <ScoreOrb score={p2Score} isActive={activePlayerIndex === 1} pingSide="left" />
          </div>
        </div>

        <div className="mt-2 rounded-full border border-white/10 bg-[#090d16]/90 px-5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.25em] text-slate-300 shadow-[0_0_20px_rgba(34,211,238,0.12)] backdrop-blur-md">
          {tournamentName}
        </div>
      </div>
    </div>
  );
}
