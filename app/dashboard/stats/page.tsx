"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion } from "framer-motion";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import UserProfileModal from "@/components/UserProfileModal";
import { supabase } from "@/lib/supabase";
import { hydrateHistoryFromSupabase } from "@/lib/matchStorage";
import {
  computePlayerStats,
  readMatchHistory,
  syncProfileStats,
  STATS_UNLOCK_MATCHES,
} from "@/lib/stats";

/* ------------------------------------------------------------------ */
/*  Kleine Bausteine                                                   */
/* ------------------------------------------------------------------ */

function CountUp({ value, decimals = 0, duration = 900 }: { value: number; decimals?: number; duration?: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const tick = (t: number) => {
      const p = Math.min((t - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setV(value * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);
  return <>{decimals > 0 ? v.toFixed(decimals) : Math.round(v).toString()}</>;
}

function GlassCard({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
      className={`relative overflow-hidden rounded-3xl border border-white/[0.08] bg-white/[0.035] shadow-xl backdrop-blur-2xl ${className}`}
    >
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/*  Seite                                                              */
/* ------------------------------------------------------------------ */

export default function StatsPage() {
  const router = useRouter();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [synced, setSynced] = useState<boolean | null>(null);
  const [completedMatchesCount, setCompletedMatchesCount] = useState(0);
// Innerhalb der StatsPage Komponente:
  const [statsData, setStatsData] = useState<{
    totalDarts: number;
    totalPoints: number;
    s180: number;
    s140: number;
    s100: number;
    checkoutRate: number | null;
    totalLegsPlayed: number; // Neu
  }>({
    totalDarts: 0,
    totalPoints: 0,
    s180: 0,
    s140: 0,
    s100: 0,
    checkoutRate: null,
    totalLegsPlayed: 0, // Neu
  });

  // Beim Laden:
  setStatsData({
    totalDarts: stats.totalDarts,
    totalPoints: stats.totalPoints,
    s180: stats.s180,
    s140: stats.s140,
    s100: stats.s100,
    checkoutRate: stats.checkoutRate,
    totalLegsPlayed: stats.totalLegsPlayed || 0, // Aus computedStats übernehmen
  });

  useEffect(() => {
    async function loadStats() {
      // 1. Eingeloggten User + Spielernamen ermitteln (nur eigene Würfe zählen)
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session?.user) {
        router.push("/login");
        return;
      }

      const uid = session.user.id;
      const { data: profile } = await supabase
        .from("profiles")
        .select("username")
        .eq("id", uid)
        .maybeSingle();

      const username =
        profile?.username ||
        session.user.user_metadata?.username ||
        session.user.email?.split("@")[0] ||
        "";

      // 2. Statistiken aus den gespielten Matches berechnen
      // Beendete Matches aus Supabase nachladen (z. B. von anderen Geräten)
      await hydrateHistoryFromSupabase(uid);
      const history = readMatchHistory();
      const stats = computePlayerStats(history, username);

      setCompletedMatchesCount(stats.matches);
      setStatsData({
        totalDarts: stats.totalDarts,
        totalPoints: stats.totalPoints,
        s180: stats.s180,
        s140: stats.s140,
        s100: stats.s100,
        checkoutRate: stats.checkoutRate,
      });
      setReady(true);

      // 3. Für Freunde sichtbar machen (Profil in der Datenbank aktualisieren)
      if (stats.matches > 0) {
        const ok = await syncProfileStats(uid, username);
        setSynced(ok);
      }
    }

    loadStats();
  }, [router]);

  const overallAvg = statsData.totalDarts > 0 ? ((statsData.totalPoints / statsData.totalDarts) * 3).toFixed(2) : "0.00";
  const isUnlocked = completedMatchesCount >= STATS_UNLOCK_MATCHES;

  const progress = Math.min(100, (completedMatchesCount / STATS_UNLOCK_MATCHES) * 100);
  const R = 54;
  const C = 2 * Math.PI * R;

  const maxHigh = Math.max(statsData.s180, statsData.s140, statsData.s100, 1);
  const highs = [
    { label: "180er", value: statsData.s180, bar: "from-cyan-400 to-emerald-300", text: "text-cyan-300", glow: "shadow-[0_0_22px_rgba(34,211,238,0.12)] border-cyan-400/25 bg-cyan-400/[0.05]" },
    { label: "140+", value: statsData.s140, bar: "from-indigo-500 to-violet-300", text: "text-white", glow: "border-white/[0.08] bg-black/40" },
    { label: "100+", value: statsData.s100, bar: "from-blue-500 to-cyan-300", text: "text-white", glow: "border-white/[0.08] bg-black/40" },
  ];

  const dartsPerMatch = completedMatchesCount > 0 ? Math.round(statsData.totalDarts / completedMatchesCount) : 0;
  const pointsPerDart = statsData.totalDarts > 0 ? statsData.totalPoints / statsData.totalDarts : 0;
  const s180PerMatch = completedMatchesCount > 0 ? statsData.s180 / completedMatchesCount : 0;

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#02030a] pb-36 font-sans text-slate-100 selection:bg-cyan-400 selection:text-black lg:pl-64">
      <style>{`
        @keyframes sp-aurora { 0%,100% { transform: translate(0,0) scale(1) } 33% { transform: translate(50px,-30px) scale(1.12) } 66% { transform: translate(-40px,25px) scale(.95) } }
        @keyframes sp-shimmer { to { background-position: 200% center } }
        @keyframes sp-ping { 0% { transform: scale(1); opacity: .7 } 100% { transform: scale(2.6); opacity: 0 } }
        @keyframes sp-pulse { 0%,100% { opacity: .55 } 50% { opacity: 1 } }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important }
        }
      `}</style>

      {/* Hintergrund */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(148,163,184,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.08) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse at 50% 0%, black 20%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 0%, black 20%, transparent 75%)",
        }}
      />
      <div className="pointer-events-none absolute -top-40 left-1/4 h-[680px] w-[680px] rounded-full bg-cyan-500/15 blur-[170px]" style={{ animation: "sp-aurora 20s ease-in-out infinite" }} />
      <div className="pointer-events-none absolute right-[-10%] top-1/4 h-[620px] w-[620px] rounded-full bg-indigo-600/15 blur-[170px]" style={{ animation: "sp-aurora 25s ease-in-out infinite reverse" }} />
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,.6) 100%)" }} />

      {/* Seitenleiste */}
      <Sidebar onOpenProfile={() => setIsProfileOpen(true)} />

      {/* Header */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/[0.08] bg-[#02030a]/60 px-6 py-4 shadow-[0_4px_30px_rgba(0,0,0,0.35)] backdrop-blur-3xl sm:px-8 sm:py-5">
        <div className="flex cursor-pointer items-center" onClick={() => router.push("/dashboard")}>
          <div className="relative h-10 w-36">
            <Image
              src="/logo.png"
              alt="AeroDart Logo"
              fill
              className="object-contain object-left drop-shadow-[0_0_14px_rgba(34,211,238,0.35)]"
              priority
            />
          </div>
        </div>
        <motion.button
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => router.push("/dashboard/new-game")}
          className="cursor-pointer rounded-2xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 text-xs font-semibold text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.15)] backdrop-blur-xl transition-all hover:bg-cyan-500/20 hover:shadow-[0_0_30px_rgba(34,211,238,0.3)]"
        >
          + Neues Spiel
        </motion.button>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto max-w-4xl space-y-7 px-6 py-10">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-3"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-300 backdrop-blur-xl">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_10px_#22d3ee]" />
              Analyse
            </span>
            {synced !== null && (
              <span
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] backdrop-blur-xl ${
                  synced
                    ? "border-emerald-400/25 bg-emerald-400/[0.07] text-emerald-300"
                    : "border-amber-400/25 bg-amber-400/[0.07] text-amber-300"
                }`}
              >
                <span className="relative flex h-1.5 w-1.5">
                  {synced && <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400" style={{ animation: "sp-ping 1.8s ease-out infinite" }} />}
                  <span className={`relative inline-flex h-1.5 w-1.5 rounded-full ${synced ? "bg-emerald-400" : "bg-amber-400"}`} />
                </span>
                {synced ? "Für Freunde sichtbar" : "Profil-Sync fehlgeschlagen"}
              </span>
            )}
          </div>
          <h1 className="text-4xl font-black tracking-tight text-white sm:text-5xl">
            Statistiken{" "}
            <span
              className="bg-clip-text text-transparent"
              style={{
                backgroundImage: "linear-gradient(90deg,#67e8f9,#3b82f6,#a78bfa,#67e8f9)",
                backgroundSize: "200% auto",
                animation: "sp-shimmer 6s linear infinite",
              }}
            >
              (X501)
            </span>
          </h1>
          <p className="text-xs text-slate-400 sm:text-sm">Detaillierte Einblicke in deine Match-Historie.</p>
        </motion.div>

        {!ready ? (
          <div className="py-20 text-center font-mono text-sm text-cyan-400" style={{ animation: "sp-pulse 1.4s ease-in-out infinite" }}>
            Lade deine Statistiken...
          </div>
        ) : !isUnlocked ? (
          <GlassCard className="p-8 text-center sm:p-12">
            <div className="pointer-events-none absolute -top-20 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-cyan-500/15 blur-[80px]" />
            <div className="relative space-y-7">
              <div className="relative mx-auto h-40 w-40">
                <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                  <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(255,255,255,.07)" strokeWidth="8" />
                  <motion.circle
                    cx="60"
                    cy="60"
                    r={R}
                    fill="none"
                    stroke="url(#sp-ring)"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={C}
                    initial={{ strokeDashoffset: C }}
                    animate={{ strokeDashoffset: C - (C * progress) / 100 }}
                    transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                    style={{ filter: "drop-shadow(0 0 8px rgba(34,211,238,.6))" }}
                  />
                  <defs>
                    <linearGradient id="sp-ring" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#22d3ee" />
                      <stop offset="100%" stopColor="#6366f1" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl">🔒</span>
                  <span className="mt-1 font-mono text-xs font-bold text-cyan-300">
                    {completedMatchesCount} / {STATS_UNLOCK_MATCHES}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-black uppercase tracking-wider text-white">Sperre aktiv</h3>
                <p className="mx-auto max-w-md text-xs leading-relaxed text-slate-400">
                  Detaillierte Auswertungen, Trefferbilder & Verlaufsdiagramme stehen erst nach{" "}
                  <strong className="text-cyan-400">10 gespielten X501 Matches</strong> bereit.
                </p>
              </div>

              <div className="mx-auto max-w-xs space-y-2 rounded-2xl border border-white/[0.08] bg-black/40 p-4 shadow-inner">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Fortschritt</span>
                  <strong className="text-cyan-300">{completedMatchesCount} / 10 Matches</strong>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full border border-white/[0.08] bg-white/[0.05]">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-500 to-blue-600 shadow-[0_0_14px_rgba(34,211,238,0.6)] transition-all duration-500"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              <motion.button
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => router.push("/dashboard/new-game")}
                className="cursor-pointer rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-6 py-3 text-xs font-bold uppercase tracking-wider text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.35)] transition-shadow hover:shadow-[0_0_42px_rgba(34,211,238,0.55)]"
              >
                Match spielen 🎯
              </motion.button>
            </div>
          </GlassCard>
        ) : (
          <div className="space-y-6">
            {/* Hero Average */}
            <GlassCard className="p-8 text-center sm:p-10">
              <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-cyan-500/20 blur-[90px]" style={{ animation: "sp-pulse 5s ease-in-out infinite" }} />
              <div className="relative space-y-2">
                <span className="text-xs font-bold uppercase tracking-[0.25em] text-cyan-300">Gesamt Average</span>
                <p
                  className="bg-clip-text font-mono text-7xl font-black tabular-nums tracking-tighter text-transparent sm:text-8xl"
                  style={{ backgroundImage: "linear-gradient(180deg,#ffffff,#67e8f9)" }}
                >
                  <CountUp value={parseFloat(overallAvg)} decimals={2} duration={1200} />
                </p>
                <p className="text-[11px] text-slate-500">3-Dart-Durchschnitt aus {completedMatchesCount} beendeten X501 Matches</p>
              </div>
            </GlassCard>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              {[
                { label: "Beendete X501 Matches", value: completedMatchesCount, delay: 0.1 },
                { label: "Gespielte Legs", value: statsData.totalLegsPlayed, delay: 0.14 }, // Neu
                { label: "Geworfene Darts", value: statsData.totalDarts, delay: 0.18 },
                { label: "Erzielte Punkte", value: statsData.totalPoints, delay: 0.26 },
              ].map((s) => (
                <motion.div key={s.label} whileHover={{ y: -4 }}>
                  <GlassCard delay={s.delay} className="space-y-2 p-6 text-center transition-colors hover:border-cyan-400/30">
                    <span className="text-xs font-bold uppercase tracking-wide text-cyan-300">{s.label}</span>
                    <p className="font-mono text-4xl font-black tabular-nums tracking-tighter text-white sm:text-5xl">
                      <CountUp value={s.value} />
                    </p>
                  </GlassCard>
                </motion.div>
              ))}
            </div>

            {/* High Scores */}
            <GlassCard delay={0.3} className="space-y-5 p-6">
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-300">High Scores (X501)</h3>
                <span className="h-px flex-1 bg-gradient-to-r from-cyan-400/30 to-transparent" />
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                {highs.map((h, i) => {
                  const pct = Math.max((h.value / maxHigh) * 100, h.value > 0 ? 8 : 0);
                  return (
                    <motion.div key={h.label} whileHover={{ y: -3 }} className={`rounded-2xl border p-4 ${h.glow}`}>
                      <span className="mb-1 block text-xs text-slate-400">{h.label}</span>
                      <strong className={`font-mono text-2xl tabular-nums ${h.text}`}>
                        <CountUp value={h.value} />
                      </strong>
                      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ delay: 0.5 + i * 0.1, duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                          className={`h-full rounded-full bg-gradient-to-r ${h.bar}`}
                        />
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </GlassCard>

            {/* Abgeleitete Kennzahlen */}
            <GlassCard delay={0.4} className="space-y-4 p-6">
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-300">Details</h3>
                <span className="h-px flex-1 bg-gradient-to-r from-cyan-400/30 to-transparent" />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Darts pro Match", value: String(dartsPerMatch) },
                  { label: "Punkte pro Dart", value: pointsPerDart.toFixed(2) },
                  { label: "180er pro Match", value: s180PerMatch.toFixed(2) },
                  { label: "Checkout-Quote", value: statsData.checkoutRate !== null ? `${statsData.checkoutRate.toFixed(1)}%` : "-" },
                ].map((d) => (
                  <div key={d.label} className="rounded-2xl border border-white/[0.08] bg-black/40 p-4 text-center">
                    <span className="mb-1 block text-xs text-slate-400">{d.label}</span>
                    <strong className="font-mono text-xl tabular-nums text-white">{d.value}</strong>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>
        )}
      </main>

      {/* Profil Modal */}
      <UserProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} />

      {/* BottomNav nur auf Mobile anzeigen */}
      <div className="lg:hidden">
        <BottomNav />
      </div>
    </div>
  );
}
