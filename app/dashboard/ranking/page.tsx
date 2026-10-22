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
      <div className="flex min-h-screen items-center justify-center bg-[#02030a] text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="relative h-12 w-12">
            <span className="absolute inset-0 animate-ping rounded-full bg-cyan-400/30" />
            <span className="absolute inset-2 animate-spin rounded-full border-2 border-cyan-400/20 border-t-cyan-300" />
          </div>
          <span className="font-mono text-xs uppercase tracking-[0.3em] text-cyan-300">Lade Rangsystem...</span>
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

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#02030a] pb-16 font-sans text-slate-100 selection:bg-cyan-400 selection:text-black lg:pl-64">
      <style>{`
        @keyframes rk-aurora { 0%,100% { transform: translate(0,0) scale(1) } 33% { transform: translate(50px,-30px) scale(1.12) } 66% { transform: translate(-40px,25px) scale(.95) } }
        @keyframes rk-shimmer { to { background-position: 200% center } }
        @keyframes rk-ping { 0% { transform: scale(1); opacity: .7 } 100% { transform: scale(2.6); opacity: 0 } }
        @keyframes rk-scan { 0% { transform: translateX(-100%) } 100% { transform: translateX(100%) } }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important }
        }
      `}</style>

      {/* Hintergrund: Grid + Aurora + Vignette */}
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
      <div className="pointer-events-none absolute -top-40 left-1/4 h-[680px] w-[680px] rounded-full bg-cyan-500/15 blur-[170px]" style={{ animation: "rk-aurora 20s ease-in-out infinite" }} />
      <div className="pointer-events-none absolute right-[-10%] top-1/4 h-[620px] w-[620px] rounded-full bg-indigo-600/15 blur-[170px]" style={{ animation: "rk-aurora 25s ease-in-out infinite reverse" }} />
      <div className="pointer-events-none absolute bottom-0 left-1/3 h-[460px] w-[460px] rounded-full bg-fuchsia-600/[0.07] blur-[160px]" style={{ animation: "rk-aurora 30s ease-in-out infinite" }} />
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,.6) 100%)" }} />

      <Sidebar user={user} onOpenProfile={() => setIsProfileOpen(true)} />

      <header className="sticky top-0 z-40 flex items-center justify-between gap-4 border-b border-white/[0.08] bg-[#02030a]/60 px-6 py-4 shadow-[0_4px_30px_rgba(0,0,0,0.35)] backdrop-blur-3xl sm:px-8 sm:py-5">
        <div>
          <h1 className="font-mono text-lg font-black tracking-tight text-white sm:text-xl">RANGSYSTEM & ELO</h1>
          <p className="mt-0.5 font-mono text-[11px] text-slate-400 sm:text-xs">Übersicht aller Ränge und dein aktueller Status</p>
        </div>
        <motion.button
          type="button"
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => router.push("/dashboard/tournaments")}
          className="cursor-pointer rounded-2xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2.5 font-mono text-xs font-bold text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.15)] backdrop-blur-xl transition-all hover:bg-cyan-500/20 hover:shadow-[0_0_30px_rgba(34,211,238,0.3)]"
        >
          ← Zurück zu Turnieren
        </motion.button>
      </header>

      <main className="relative z-10 mx-auto max-w-4xl space-y-8 px-6 py-10">
        {/* Hero / Info-Box */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="relative rounded-[1.75rem] p-px shadow-[0_0_60px_rgba(34,211,238,0.15)]"
          style={{ background: `linear-gradient(135deg, rgba(${accent},.6), rgba(255,255,255,.06) 50%, rgba(99,102,241,.5))` }}
        >
          <div className="relative overflow-hidden rounded-[1.7rem] bg-[#070b14]/95 p-6 backdrop-blur-2xl sm:p-8">
            <div
              className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full blur-[90px]"
              style={{ background: `rgba(${accent},.18)` }}
            />
            <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-5">
                <div
                  className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl border bg-black/50 text-4xl"
                  style={{ borderColor: `rgba(${accent},.5)`, boxShadow: `0 0 40px rgba(${accent},.3)` }}
                >
                  {currentTier ? currentTier.icon : "🏆"}
                </div>
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-300">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full rounded-full bg-cyan-400" style={{ animation: "rk-ping 1.8s ease-out infinite" }} />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-300" />
                    </span>
                    Dein Status
                  </div>
                  <h2 className="font-mono text-sm font-bold uppercase tracking-wider text-cyan-300">
                    Dein aktuelles ELO:{" "}
                    <span
                      className="bg-clip-text text-3xl font-black text-transparent tabular-nums"
                      style={{
                        backgroundImage: "linear-gradient(90deg,#67e8f9,#3b82f6,#a78bfa,#67e8f9)",
                        backgroundSize: "200% auto",
                        animation: "rk-shimmer 6s linear infinite",
                      }}
                    >
                      {userElo}
                    </span>
                  </h2>
                  {currentTier && (
                    <p className="text-sm font-black" style={{ color: `rgb(${accent})` }}>
                      Rang: {currentTier.name}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <p className="relative mt-6 text-xs leading-relaxed text-slate-300">
              Spiele Online-Matches und Turniere, um deine ELO-Punkte zu steigern und in den nächsten Rang aufzusteigen!
            </p>

            {/* Fortschritt zum nächsten Rang */}
            {currentTier && (
              <div className="relative mt-5 space-y-2">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-slate-500">
                  <span>{currentTier.name}</span>
                  <span>{nextTier ? `${nextTier.name} ab ${nextTier.min} ELO` : "Höchster Rang erreicht"}</span>
                </div>
                <div className="relative h-2.5 overflow-hidden rounded-full border border-white/10 bg-black/50">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
                    className="relative h-full rounded-full"
                    style={{
                      background: `linear-gradient(90deg, rgba(${accent},.7), rgb(${accent}))`,
                      boxShadow: `0 0 18px rgba(${accent},.6)`,
                    }}
                  >
                    <span
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/50 to-transparent"
                      style={{ animation: "rk-scan 2.4s linear infinite" }}
                    />
                  </motion.div>
                </div>
                {nextTier && (
                  <p className="font-mono text-[11px] text-slate-400">
                    Noch <strong className="text-white tabular-nums">{Math.max(0, nextTier.min - userElo)}</strong> ELO bis{" "}
                    <strong style={{ color: `rgb(${nextTier.rgb})` }}>{nextTier.name}</strong>
                  </p>
                )}
              </div>
            )}
          </div>
        </motion.div>

        {/* Rang-Liste */}
        <div className="space-y-4">
          {TIERS.map((tier, i) => {
            const isCurrentTier = userElo >= tier.min && userElo <= tier.max;
            const isReached = userElo >= tier.min;

            return (
              <motion.div
                key={tier.name}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.07 * i + 0.15, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                whileHover={{ y: -3, scale: 1.01 }}
                className={`group relative flex items-center justify-between gap-4 overflow-hidden rounded-3xl border p-5 backdrop-blur-2xl transition-colors duration-300 sm:p-6 ${
                  isCurrentTier
                    ? "border-cyan-400/70 bg-gradient-to-r from-cyan-500/20 via-white/[0.04] to-indigo-500/20 shadow-[0_0_45px_rgba(34,211,238,0.3)] ring-2 ring-cyan-400/40"
                    : isReached
                    ? "border-white/[0.1] bg-white/[0.045] hover:border-cyan-400/30"
                    : "border-white/[0.06] bg-white/[0.02] opacity-60 hover:opacity-90"
                }`}
              >
                {/* Große Hintergrundnummer */}
                <span className="pointer-events-none absolute -right-1 -top-4 select-none text-7xl font-black text-white/[0.03] transition-colors group-hover:text-white/[0.06]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {/* Farbleiste */}
                <span
                  className="absolute inset-y-0 left-0 w-1"
                  style={{ background: `linear-gradient(to bottom, rgb(${tier.rgb}), transparent)` }}
                />

                {isCurrentTier && (
                  <span className="absolute -top-0 right-6 rounded-b-xl border border-t-0 border-cyan-400 bg-cyan-400 px-3 py-0.5 font-mono text-[10px] font-black uppercase text-black shadow-[0_0_20px_rgba(34,211,238,0.6)]">
                    Dein aktueller Rang ➔
                  </span>
                )}

                <div className="relative flex items-center gap-4">
                  <span
                    className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border bg-black/40 text-2xl transition-transform duration-300 group-hover:scale-110"
                    style={{
                      borderColor: `rgba(${tier.rgb},.35)`,
                      boxShadow: isReached ? `0 0 22px rgba(${tier.rgb},.25)` : "none",
                    }}
                  >
                    {tier.icon}
                  </span>
                  <div>
                    <h3 className="text-lg font-black tracking-tight" style={{ color: `rgb(${tier.rgb})` }}>
                      {tier.name}
                    </h3>
                    {tier.desc && <p className="mt-0.5 text-xs text-slate-400">{tier.desc}</p>}
                  </div>
                </div>

                <div className="relative text-right font-mono">
                  <span className="block text-[10px] uppercase tracking-widest text-slate-500">Bereich</span>
                  <span className="text-sm font-bold tabular-nums text-slate-200">
                    {tier.max === 99999 ? `${tier.min}+ ELO` : `${tier.min} - ${tier.max} ELO`}
                  </span>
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