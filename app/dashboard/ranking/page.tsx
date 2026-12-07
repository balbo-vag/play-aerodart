/* ------------------------------------------------------------------ */
/*  RANKING PAGE - AERODART                                           */
/* ------------------------------------------------------------------ */

"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Sidebar from "@/components/Sidebar";
import UserProfileModal from "@/components/UserProfileModal";
import { supabase } from "@/lib/supabase";

const TIERS = [
  { name: "Newcomer", min: 0, max: 1000, rgb: "200,201,230", icon: "☘️", desc: "Einsteiger-Stufe bis 1000 ELO" },
  { name: "Recruit", min: 1001, max: 1200, rgb: "203,213,225", icon: "🥈", desc: "" },
  { name: "Gold", min: 1201, max: 1700, rgb: "251,191,36", icon: "✨", desc: "" },
  { name: "Platin", min: 1701, max: 2300, rgb: "94,234,212", icon: "💎", desc: "" },
  { name: "Diamant", min: 2301, max: 3500, rgb: "103,232,249", icon: "👑", desc: "" },
  { name: "Grinder", min: 3501, max: 7500, rgb: "103,232,249", icon: "🎯", desc: "" },
  { name: "Professional", min: 7501, max: 99999, rgb: "103,232,249", icon: "🏅", desc: "" },
];

export default function RankingPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [userElo, setUserElo] = useState<number>(1000);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function init() {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session || !session.user) {
        router.push("/login");
        return;
      }
      setUser(session.user);

      // Komplettes Profil laden, um Schreibweisen-Probleme auszuschließen
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.user.id)
        .maybeSingle();

      // Elo aus Profil (verschiedene mögliche Spaltennamen) oder User Metadata ermitteln
      const resolvedElo =
        profile?.elo ??
        profile?.elo_rating ??
        profile?.rating ??
        session.user.user_metadata?.elo ??
        1000;

      setUserElo(Number(resolvedElo));
      setLoading(false);
    }
    init();
  }, [router]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#05070f] font-sans text-slate-300">
        <div className="flex flex-col items-center gap-4">
          <span className="h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-cyan-400 motion-reduce:animate-none" />
          <span className="text-sm font-medium tracking-wide">Lade Rangsystem...</span>
        </div>
      </div>
    );
  }

  const currentIdx = TIERS.findIndex((t) => userElo >= t.min && userElo <= t.max);
  const currentTier = currentIdx >= 0 ? TIERS[currentIdx] : null;
  const nextTier = currentIdx >= 0 && currentIdx < TIERS.length - 1 ? TIERS[currentIdx + 1] : null;
  const progress = currentTier && nextTier
    ? Math.min(100, Math.max(0, ((userElo - currentTier.min) / (nextTier.min - currentTier.min)) * 100))
    : 100;
  const accent = currentTier ? currentTier.rgb : "34,211,238";

  const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070f]";

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#05070f] pb-16 font-sans text-slate-100 antialiased selection:bg-cyan-400 selection:text-black lg:pl-64">
      <style>{`
        @keyframes rk-ping { 0% { transform: scale(1); opacity: .7 } 100% { transform: scale(2.6); opacity: 0 } }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important }
        }
      `}</style>

      {/* Hintergrund: feines Raster + ein ruhiger Lichtschein */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse at top, black 30%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at top, black 30%, transparent 75%)",
        }}
      />
      <div className="pointer-events-none absolute -top-56 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full blur-[160px]" style={{ background: `rgba(${accent},.18)` }} />

      <Sidebar user={user} onOpenProfile={() => setIsProfileOpen(true)} />

      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-[#05070f]/70 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">RANGSYSTEM & ELO</h1>
            <p className="mt-0.5 text-sm text-slate-400">Übersicht aller Ränge und dein aktueller Status</p>
          </div>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            onClick={() => router.push("/dashboard/tournaments")}
            className={`shrink-0 cursor-pointer rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-white ${focusRing}`}
          >
            ← Zurück zu Turnieren
          </motion.button>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-4xl space-y-8 px-5 py-10 sm:px-8 sm:py-12">
        {/* Hero / Info-Box */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="relative overflow-hidden rounded-[2rem] border bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl sm:p-8"
          style={{ borderColor: `rgba(${accent},.3)` }}
        >
          <div
            className="pointer-events-none absolute -right-20 -top-28 h-64 w-64 rounded-full blur-[100px]"
            style={{ background: `rgba(${accent},.22)` }}
          />
          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-5">
              <div
                className="grid h-24 w-24 shrink-0 place-items-center rounded-[1.75rem] text-5xl"
                style={{
                  background: `rgba(${accent},.14)`,
                  boxShadow: `inset 0 0 0 1px rgba(${accent},.4), 0 20px 50px -20px rgba(${accent},.6)`,
                }}
              >
                {currentTier ? currentTier.icon : "🏆"}
              </div>
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-slate-300">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-cyan-400" style={{ animation: "rk-ping 1.8s ease-out infinite" }} />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-300" />
                  </span>
                  Dein Status
                </div>
                <h2 className="text-sm font-medium text-slate-400">
                  Dein aktuelles ELO:{" "}
                  <span className="block text-5xl font-bold tabular-nums tracking-tight text-white sm:text-6xl">
                    {userElo}
                  </span>
                </h2>
                {currentTier && (
                  <p className="text-base font-semibold" style={{ color: `rgb(${accent})` }}>
                    Rang: {currentTier.name}
                  </p>
                )}
              </div>
            </div>
          </div>

          <p className="relative mt-7 max-w-2xl text-base leading-relaxed text-slate-300">
            Spiele Online-Matches und Turniere, um deine ELO-Punkte zu steigern und in den nächsten Rang aufzusteigen!
          </p>

          {/* Fortschritt zum nächsten Rang */}
          {currentTier && (
            <div className="relative mt-6 space-y-2.5">
              <div className="flex items-center justify-between text-sm text-slate-400">
                <span className="font-medium">{currentTier.name}</span>
                <span>{nextTier ? `${nextTier.name} ab ${nextTier.min} ELO` : "Höchster Rang erreicht"}</span>
              </div>
              <div className="relative h-2.5 overflow-hidden rounded-full bg-white/[0.06]">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
                  className="relative h-full rounded-full"
                  style={{ background: `rgb(${accent})`, boxShadow: `0 0 16px rgba(${accent},.5)` }}
                />
              </div>
              {nextTier && (
                <p className="text-sm text-slate-400">
                  Noch <strong className="font-semibold tabular-nums text-white">{Math.max(0, nextTier.min - userElo)}</strong> ELO bis{" "}
                  <strong className="font-semibold" style={{ color: `rgb(${nextTier.rgb})` }}>{nextTier.name}</strong>
                </p>
              )}
            </div>
          )}
        </motion.div>

        {/* Rang-Liste */}
        <div className="space-y-3">
          {TIERS.map((tier, i) => {
            const isCurrentTier = userElo >= tier.min && userElo <= tier.max;
            const isReached = userElo >= tier.min;

            return (
              <motion.div
                key={tier.name}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.07 * i + 0.15, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -2 }}
                className={`group relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-3xl border p-5 backdrop-blur-2xl transition-colors duration-300 sm:p-6 ${
                  isCurrentTier
                    ? "border-cyan-300/60 bg-cyan-400/[0.07] ring-1 ring-cyan-300/30"
                    : isReached
                    ? "border-white/[0.08] bg-[#0a0e1a]/80 hover:border-white/20"
                    : "border-white/[0.05] bg-white/[0.015] opacity-60 hover:opacity-90"
                }`}
              >
                <div className="relative flex items-center gap-4">
                  <span
                    className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-2xl"
                    style={{
                      background: `rgba(${tier.rgb},${isReached ? ".14" : ".06"})`,
                      boxShadow: `inset 0 0 0 1px rgba(${tier.rgb},.3)`,
                    }}
                  >
                    {tier.icon}
                  </span>
                  <div>
                    <h3 className="text-xl font-semibold tracking-tight" style={{ color: `rgb(${tier.rgb})` }}>
                      {tier.name}
                    </h3>
                    {tier.desc && <p className="mt-0.5 text-sm text-slate-400">{tier.desc}</p>}
                  </div>
                </div>

                <div className="relative flex flex-col items-end gap-2 text-right">
                  {isCurrentTier && (
                    <span className="rounded-full bg-cyan-300 px-3 py-1 text-xs font-semibold text-slate-950">
                      Dein aktueller Rang ➔
                    </span>
                  )}
                  <div>
                    <span className="block text-xs text-slate-500">Bereich</span>
                    <span className="text-base font-semibold tabular-nums text-slate-200">
                      {tier.max === 99999 ? `${tier.min}+ ELO` : `${tier.min} - ${tier.max} ELO`}
                    </span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </main>

      <UserProfileModal isOpen={isProfileOpen} onClose={() => setIsProfileOpen(false)} userData={user} />
    </div>
  );
}

{/* Farbleiste */}