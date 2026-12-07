"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";
import { computePlayerStats, readMatchHistory, type PlayerStats } from "@/lib/stats";
import { hydrateHistoryFromSupabase } from "@/lib/matchStorage";

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  userData?: any;
  user?: any;
  currentUserId?: string;
}

// Aktualisiertes Rang-System passend zur Ranking Page
function getTier(elo: number) {
  if (elo <= 1000) return { name: "Newcomer", rgb: "200,201,230" };
  if (elo <= 1200) return { name: "Recruit", rgb: "203,213,225" };
  if (elo <= 1700) return { name: "Gold", rgb: "251,191,36" };
  if (elo <= 2300) return { name: "Platin", rgb: "94,234,212" };
  if (elo <= 3500) return { name: "Diamant", rgb: "103,232,249" };
  if (elo <= 7500) return { name: "Grinder", rgb: "103,232,249" };
  return { name: "Professional", rgb: "103,232,249" };
}

export function UserProfileModal({
  isOpen,
  onClose,
  userData,
  user,
  currentUserId,
}: UserProfileModalProps) {
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [live, setLive] = useState<PlayerStats | null>(null);

  const activeUserData = userData || user;

  useEffect(() => {
    if (!isOpen) return;

    async function fetchProfileData() {
      setLoading(true);

      const userId = activeUserData?.id;

      if (!userId) {
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.user) {
          setLoading(false);
          return;
        }
      }

      const activeUserId = userId || (await supabase.auth.getUser()).data.user?.id;

      if (activeUserId) {
        const { data, error } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", activeUserId)
          .maybeSingle();

        if (!error && data) {
          setProfile(data);
        }

        const authUser = (await supabase.auth.getUser()).data.user;
        if (authUser?.id === activeUserId) {
          await hydrateHistoryFromSupabase(activeUserId);
          const uname =
            data?.username ||
            activeUserData?.user_metadata?.username ||
            activeUserData?.email?.split("@")[0] ||
            authUser?.user_metadata?.username ||
            authUser?.email?.split("@")[0] ||
            null;
          const s = computePlayerStats(readMatchHistory(), uname);
          setLive(s.matches > 0 ? s : null);
        } else {
          setLive(null);
        }
      }

      setLoading(false);
    }

    fetchProfileData();
  }, [isOpen, activeUserData]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const username =
    profile?.username ||
    activeUserData?.user_metadata?.username ||
    activeUserData?.email?.split("@")[0] ||
    "Spieler";

  // Elo korrekt aus Profil priorisieren (inklusive Fallback auf 1000)
  const elo = profile?.elo ?? profile?.elo_rating ?? activeUserData?.user_metadata?.elo ?? 1000;

  const average = live
    ? live.average.toFixed(2)
    : profile?.average !== null && profile?.average !== undefined
    ? profile.average
    : "-";
  const checkoutRate =
    live && live.checkoutRate !== null
      ? `${live.checkoutRate.toFixed(1)}%`
      : profile?.checkout_rate !== null && profile?.checkout_rate !== undefined
      ? `${profile.checkout_rate}%`
      : "-";

  const score60 =
    live && live.s60 > 0 ? live.s60 : profile?.scores_60plus || profile?.stat_60plus || 0;
  const score100 = live ? live.s100 : profile?.scores_100plus || profile?.stat_100plus || 0;
  const score140 = live ? live.s140 : profile?.scores_140plus || profile?.stat_140plus || 0;
  const score180 = live ? live.s180 : profile?.scores_180s || profile?.stat_180s || 0;

  const tier = getTier(Number(elo) || 1000);
  const maxScore = Math.max(Number(score60) || 0, Number(score100) || 0, Number(score140) || 0, Number(score180) || 0, 1);
  const highscores = [
    { label: "60+", value: score60, bar: "from-slate-400 to-slate-200", text: "text-white", accent: false },
    { label: "100+", value: score100, bar: "from-blue-500 to-cyan-300", text: "text-white", accent: false },
    { label: "140+", value: score140, bar: "from-indigo-500 to-violet-300", text: "text-white", accent: false },
    { label: "180er", value: score180, bar: "from-cyan-400 to-emerald-300", text: "text-cyan-300", accent: true },
  ];

  const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0e1a]";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[#02030a]/80 p-4 backdrop-blur-lg"
    >
      <style>{`
        @keyframes pm-ping { 0% { transform: scale(1); opacity: .7 } 100% { transform: scale(2.4); opacity: 0 } }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important }
        }
      `}</style>

      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Spieler-Profil"
        initial={{ opacity: 0, y: 30, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xl overflow-hidden rounded-[2rem] border border-white/10 bg-[#0a0e1a] font-sans text-slate-100 antialiased shadow-[0_40px_120px_-30px_rgba(34,211,238,0.35)]"
      >
        {/* Kopfbereich mit Rang-Farbe */}
        <div className="relative overflow-hidden px-6 pb-6 pt-6 sm:px-8 sm:pt-8">
          <div
            className="pointer-events-none absolute -right-20 -top-28 h-64 w-64 rounded-full blur-[100px]"
            style={{ background: `rgba(${tier.rgb},0.22)` }}
          />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.3]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
              backgroundSize: "36px 36px",
              maskImage: "radial-gradient(ellipse at 50% 0%, black 10%, transparent 70%)",
              WebkitMaskImage: "radial-gradient(ellipse at 50% 0%, black 10%, transparent 70%)",
            }}
          />

          <div className="relative flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <div
                className="grid h-16 w-16 shrink-0 place-items-center rounded-3xl text-3xl font-bold text-slate-950"
                style={{
                  background: `linear-gradient(135deg, rgb(${tier.rgb}), #818cf8)`,
                  boxShadow: `0 14px 36px -12px rgba(${tier.rgb},0.7)`,
                }}
              >
                {username?.[0]?.toUpperCase() || "U"}
              </div>

              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="truncate text-2xl font-bold tracking-tight text-white">
                    {loading ? "Lade..." : username}
                  </h3>
                  <span className="flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/[0.07] px-2.5 py-0.5 text-xs font-medium text-emerald-200">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400" style={{ animation: "pm-ping 1.8s ease-out infinite" }} />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    </span>
                    Online
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm text-slate-400">Spieler-Profil</p>
                  {!loading && (
                    <span
                      className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                      style={{
                        color: `rgb(${tier.rgb})`,
                        background: `rgba(${tier.rgb},0.12)`,
                        boxShadow: `inset 0 0 0 1px rgba(${tier.rgb},0.35)`,
                      }}
                    >
                      ◆ {tier.name}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <motion.button
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.92 }}
              onClick={onClose}
              aria-label="Schließen"
              className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-slate-400 transition-colors hover:border-white/20 hover:bg-white/[0.08] hover:text-white ${focusRing}`}
            >
              ✕
            </motion.button>
          </div>
        </div>

        <div className="space-y-6 px-6 pb-6 sm:px-8 sm:pb-8">
          {/* Kernwerte */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "ELO Rating", value: loading ? "-" : elo, color: "text-cyan-300", box: "border-cyan-400/15 bg-cyan-400/[0.04]" },
              { label: "3-Dart Average", value: loading ? "-" : average, color: "text-white", box: "border-white/[0.08] bg-white/[0.03]" },
              { label: "Checkout Rate", value: loading ? "-" : checkoutRate, color: "text-emerald-300", box: "border-emerald-400/15 bg-emerald-400/[0.04]" },
            ].map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.08, duration: 0.45 }}
                className={`rounded-2xl border px-3 py-4 text-center ${s.box}`}
              >
                <span className={`block truncate text-2xl font-bold tabular-nums tracking-tight sm:text-3xl ${s.color}`}>
                  {s.value}
                </span>
                <span className="mt-1 block text-xs text-slate-400">{s.label}</span>
              </motion.div>
            ))}
          </div>

          {live && (
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 text-center text-sm text-slate-300">
              🎯 Insgesamt <strong className="font-semibold text-cyan-300">{live.totalLegsPlayed || 0} gespielte(s) Leg(s)</strong> in {live.matches} Matches erfasst.
            </div>
          )}

          {/* Highscores */}
          <div className="space-y-3">
            <h4 className="text-sm font-semibold text-slate-200">
              Karriere Highscores (Gespielte Matches)
            </h4>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {highscores.map((h, i) => {
                const pct = Math.max(((Number(h.value) || 0) / maxScore) * 100, Number(h.value) > 0 ? 8 : 0);
                return (
                  <motion.div
                    key={h.label}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + i * 0.07, duration: 0.45 }}
                    className={`rounded-2xl border p-4 ${
                      h.accent
                        ? "border-cyan-400/25 bg-cyan-400/[0.06]"
                        : "border-white/[0.08] bg-white/[0.02]"
                    }`}
                  >
                    <span className={`block text-xs font-medium ${h.accent ? "text-cyan-300" : "text-slate-400"}`}>
                      {h.label}
                    </span>
                    <span className={`mt-1 block text-2xl font-bold tabular-nums tracking-tight ${h.text}`}>{h.value}</span>
                    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ delay: 0.5 + i * 0.07, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                        className={`h-full rounded-full bg-gradient-to-r ${h.bar}`}
                      />
                    </div>
                  </motion.div>
                );
              })}
            </div>

            <p className="text-center text-xs text-slate-500">
              {live
                ? `Live aus deinen ${live.matches} gewerteten X501 Matches`
                : "Stand: Profil-Statistiken"}
            </p>
          </div>
        </div>

        {/* Fußleiste */}
        <div className="flex justify-end border-t border-white/[0.06] bg-white/[0.02] px-6 py-4 sm:px-8">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            onClick={onClose}
            className={`cursor-pointer rounded-full bg-white px-7 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 ${focusRing}`}
          >
            Schließen
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default UserProfileModal;