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
  user?: any;             // Neu hinzugefügt
  currentUserId?: string; // Neu hinzugefügt
}

// Rang-Stufe nur zur Darstellung, abgeleitet aus dem ELO-Wert
function getTier(elo: number) {
  if (elo < 900) return { name: "Bronze", rgb: "205,127,50" };
  if (elo < 1100) return { name: "Silber", rgb: "203,213,225" };
  if (elo < 1300) return { name: "Gold", rgb: "251,191,36" };
  if (elo < 1500) return { name: "Platin", rgb: "94,234,212" };
  return { name: "Diamant", rgb: "103,232,249" };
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
  // Live-Statistiken aus den eigenen gespielten Matches (nur beim eigenen Profil)
  const [live, setLive] = useState<PlayerStats | null>(null);

  // Verwende 'user' falls 'userData' nicht übergeben wurde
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

        // Eigenes Profil: Statistiken live aus den gespielten Matches ziehen.
        // Fremde Profile (Freunde): Werte kommen aus der Tabelle "profiles",
        // die von der Statistik-Seite synchronisiert werden.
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

  // Komfort: mit Escape schließen
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Werte ermitteln (mit Fallbacks)
  const username =
    profile?.username ||
    activeUserData?.user_metadata?.username ||
    activeUserData?.email?.split("@")[0] ||
    "Spieler";

  const elo = profile?.elo ?? profile?.elo_rating ?? 1000;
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

  // Nur Darstellung
  const tier = getTier(Number(elo) || 1000);
  const maxScore = Math.max(Number(score60) || 0, Number(score100) || 0, Number(score140) || 0, Number(score180) || 0, 1);
  const highscores = [
    { label: "60+", value: score60, bar: "from-slate-400 to-slate-200", text: "text-white", accent: false },
    { label: "100+", value: score100, bar: "from-blue-500 to-cyan-300", text: "text-white", accent: false },
    { label: "140+", value: score140, bar: "from-indigo-500 to-violet-300", text: "text-white", accent: false },
    { label: "180er", value: score180, bar: "from-cyan-400 to-emerald-300", text: "text-cyan-300", accent: true },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      onClick={onClose}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
    >
      <style>{`
        @keyframes pm-ping { 0% { transform: scale(1); opacity: .7 } 100% { transform: scale(2.4); opacity: 0 } }
        @keyframes pm-spin { to { transform: rotate(360deg) } }
        @keyframes pm-pulse { 0%,100% { opacity: .5 } 50% { opacity: 1 } }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important }
        }
      `}</style>

      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.94 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xl rounded-[1.75rem] bg-gradient-to-br from-cyan-400/50 via-white/[0.08] to-indigo-500/50 p-px shadow-[0_0_80px_rgba(34,211,238,0.18)]"
      >
        <div className="relative overflow-hidden rounded-[1.7rem] bg-[#070b14]/95 p-6 font-sans text-slate-100 sm:p-8">
          {/* Ambient */}
          <div className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-cyan-500/15 blur-[90px]" style={{ animation: "pm-pulse 5s ease-in-out infinite" }} />
          <div className="pointer-events-none absolute -bottom-28 -left-20 h-64 w-64 rounded-full bg-indigo-600/15 blur-[90px]" style={{ animation: "pm-pulse 7s ease-in-out infinite" }} />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.25]"
            style={{
              backgroundImage:
                "linear-gradient(rgba(148,163,184,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.08) 1px, transparent 1px)",
              backgroundSize: "36px 36px",
              maskImage: "radial-gradient(ellipse at 50% 0%, black 10%, transparent 70%)",
              WebkitMaskImage: "radial-gradient(ellipse at 50% 0%, black 10%, transparent 70%)",
            }}
          />

          {/* Header mit Avatar & Name */}
          <div className="relative flex items-center justify-between gap-4 border-b border-white/10 pb-6">
            <div className="flex min-w-0 items-center gap-4">
              <div className="relative shrink-0">
                <div
                  className="absolute -inset-1.5 rounded-[1.15rem] opacity-80"
                  style={{
                    background: "conic-gradient(from 0deg, #22d3ee, #6366f1, #a78bfa, #22d3ee)",
                    animation: "pm-spin 6s linear infinite",
                    filter: "blur(2px)",
                  }}
                />
                <div className="relative grid h-14 w-14 place-items-center rounded-2xl border border-white/20 bg-gradient-to-tr from-cyan-500 via-blue-600 to-indigo-600 text-2xl font-black text-white shadow-[0_0_25px_rgba(34,211,238,0.4)]">
                  {username?.[0]?.toUpperCase() || "U"}
                </div>
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="truncate text-xl font-bold tracking-tight text-white">
                    {loading ? "Lade..." : username}
                  </h3>
                  <span className="flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400" style={{ animation: "pm-ping 1.8s ease-out infinite" }} />
                      <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    </span>
                    Online
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <p className="text-xs text-slate-400">Spieler-Profil</p>
                  {!loading && (
                    <span
                      className="rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest"
                      style={{
                        color: `rgb(${tier.rgb})`,
                        borderColor: `rgba(${tier.rgb},0.4)`,
                        background: `rgba(${tier.rgb},0.1)`,
                        boxShadow: `0 0 14px rgba(${tier.rgb},0.25)`,
                      }}
                    >
                      ◆ {tier.name}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <motion.button
              whileHover={{ rotate: 90, scale: 1.08 }}
              whileTap={{ scale: 0.9 }}
              onClick={onClose}
              aria-label="Schließen"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-400 transition-colors hover:border-rose-400/40 hover:bg-white/10 hover:text-white"
            >
              ✕
            </motion.button>
          </div>

                  {/* Core Stats Bar */}
          <div className="relative my-6 grid grid-cols-3 gap-3">
            {[
              { label: "ELO Rating", value: loading ? "-" : elo, color: "text-cyan-400", glow: "rgba(34,211,238,0.18)", edge: "border-cyan-400/20" },
              { label: "3-Dart Average", value: loading ? "-" : average, color: "text-white", glow: "rgba(255,255,255,0.08)", edge: "border-white/[0.1]" },
              { label: "Checkout Rate", value: loading ? "-" : checkoutRate, color: "text-emerald-400", glow: "rgba(52,211,153,0.16)", edge: "border-emerald-400/20" },
            ].map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + i * 0.08, duration: 0.45 }}
                whileHover={{ y: -3 }}
                className={`relative overflow-hidden rounded-2xl border ${s.edge} bg-white/[0.03] p-4 text-center backdrop-blur-xl`}
                style={{ boxShadow: `inset 0 0 30px ${s.glow}` }}
              >
                <span className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  {s.label}
                </span>
                <span className={`block font-mono text-lg font-extrabold tabular-nums sm:text-2xl ${s.color}`}>
                  {s.value}
                </span>
              </motion.div>
            ))}
          </div>

          {/* Neu: Gespielte Legs Info */}
          {live && (
            <div className="mb-6 rounded-2xl border border-white/10 bg-black/30 p-3 text-center font-mono text-xs text-slate-300">
              🎯 Insgesamt <strong className="text-cyan-400">{live.totalLegsPlayed || 0} gespielte Legs</strong> in {live.matches} Matches erfasst.
            </div>
          )}

          {/* Karriere Highscores */}
          <div className="relative space-y-3">
            <div className="flex items-center gap-3">
              <h4 className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                Karriere Highscores (Gespielte Matches)
              </h4>
              <span className="h-px flex-1 bg-gradient-to-r from-cyan-400/30 to-transparent" />
            </div>

            <div className="grid grid-cols-4 gap-2">
              {highscores.map((h, i) => {
                const pct = Math.max(((Number(h.value) || 0) / maxScore) * 100, Number(h.value) > 0 ? 8 : 0);
                return (
                  <motion.div
                    key={h.label}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 + i * 0.07, duration: 0.45 }}
                    whileHover={{ y: -3 }}
                    className={`rounded-xl border p-3 text-center ${
                      h.accent
                        ? "border-cyan-400/25 bg-cyan-400/[0.05] shadow-[0_0_22px_rgba(34,211,238,0.12)]"
                        : "border-white/[0.06] bg-white/[0.02]"
                    }`}
                  >
                    <span className={`mb-1 block font-mono text-[10px] ${h.accent ? "font-semibold text-cyan-400" : "text-slate-400"}`}>
                      {h.label}
                    </span>
                    <span className={`block font-mono text-sm font-bold tabular-nums ${h.text}`}>{h.value}</span>
                    <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/[0.06]">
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

            <p className="pt-1 text-center font-mono text-[10px] text-slate-600">
              {live
                ? `Live aus deinen ${live.matches} gewerteten X501 Matches`
                : "Stand: Profil-Statistiken"}
            </p>
          </div>

          {/* Schließen Button */}
          <div className="relative mt-6 flex justify-end">
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              onClick={onClose}
              className="group relative cursor-pointer overflow-hidden rounded-xl bg-gradient-to-r from-cyan-400 via-blue-500 to-indigo-500 px-7 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-950 shadow-[0_0_25px_rgba(34,211,238,0.35)] transition-shadow hover:shadow-[0_0_40px_rgba(34,211,238,0.55)]"
            >
              <span className="relative z-10">Schließen</span>
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
            </motion.button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

export default UserProfileModal;


{/* GIT */}