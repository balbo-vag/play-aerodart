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
      const { data: { session } } = await supabase.auth.getSession();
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
      <div className="flex min-h-screen items-center justify-center bg-[#030408] font-mono text-white">
        <span>Lade Rangsystem...</span>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#030408] font-sans text-slate-100 pb-12 lg:pl-64">
      <Sidebar user={user} onOpenProfile={() => setIsProfileOpen(true)} />

      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-white/[0.08] bg-[#030408]/60 px-8 py-5 backdrop-blur-3xl">
        <div>
          <h1 className="font-mono text-xl font-black tracking-tight text-white">RANGSYSTEM & ELO</h1>
          <p className="mt-0.5 font-mono text-xs text-slate-400">Übersicht aller Ränge und dein aktueller Status</p>
        </div>
        <button
          onClick={() => router.push("/dashboard/tournaments")}
          className="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-4 py-2 font-mono text-xs font-bold text-slate-300 hover:bg-white/10 hover:text-white"
        >
          ← Zurück zu Turnieren
        </button>
      </header>

      <main className="relative z-10 mx-auto max-w-4xl space-y-6 px-6 py-10">
        {/* Info-Box */}
        <div className="rounded-3xl border border-cyan-500/30 bg-cyan-500/10 p-6 backdrop-blur-xl">
          <div className="flex items-center gap-4">
            <span className="text-3xl">🏆</span>
            <div>
              <h2 className="font-mono text-sm font-bold uppercase tracking-wider text-cyan-300">Dein aktuelles ELO: {userElo}</h2>
              <p className="mt-1 text-xs text-slate-300">
                Spiele Online-Matches und Turniere, um deine ELO-Punkte zu steigern und in den nächsten Rang aufzusteigen!
              </p>
            </div>
          </div>
        </div>

        {/* Rang-Liste */}
        <div className="space-y-4">
          {TIERS.map((tier) => {
            const isCurrentTier = userElo >= tier.min && userElo <= tier.max;

            return (
              <motion.div
                key={tier.name}
                whileHover={{ scale: 1.01 }}
                className={`relative flex items-center justify-between rounded-3xl border p-6 backdrop-blur-2xl transition-all ${
                  isCurrentTier
                    ? "border-cyan-400 bg-gradient-to-r from-cyan-500/20 via-white/[0.04] to-indigo-500/20 shadow-[0_0_35px_rgba(34,211,238,0.3)] ring-2 ring-cyan-400/50"
                    : "border-white/[0.08] bg-white/[0.03]"
                }`}
              >
                {isCurrentTier && (
                  <span className="absolute -top-3 right-6 rounded-full border border-cyan-400 bg-cyan-400 px-3 py-0.5 font-mono text-[10px] font-black uppercase text-black shadow-lg">
                    Dein aktueller Rang ➔
                  </span>
                )}

                <div className="flex items-center gap-4">
                  <span className="grid h-14 w-14 place-items-center rounded-2xl border border-white/10 bg-black/40 text-2xl">
                    {tier.icon}
                  </span>
                  <div>
                    <h3 className="text-lg font-black text-white" style={{ color: `rgb(${tier.rgb})` }}>
                      {tier.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-400">{tier.desc}</p>
                  </div>
                </div>

                <div className="text-right font-mono">
                  <span className="block text-xs uppercase text-slate-500">Bereich</span>
                  <span className="text-sm font-bold text-slate-200">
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

{/* POUSH */}