"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  userData?: any;
  user?: any;             // Neu hinzugefügt
  currentUserId?: string; // Neu hinzugefügt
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
      }

      setLoading(false);
    }

    fetchProfileData();
  }, [isOpen, activeUserData]);

  if (!isOpen) return null;

  // Werte ermitteln (mit Fallbacks)
  const username =
    profile?.username ||
    activeUserData?.user_metadata?.username ||
    activeUserData?.email?.split("@")[0] ||
    "Spieler";

  // ... (Rest deiner Komponente bleibt unverändert)

  const elo = profile?.elo ?? profile?.elo_rating ?? 1000;
  const average =
    profile?.average !== null && profile?.average !== undefined
      ? profile.average
      : "-";
  const checkoutRate =
    profile?.checkout_rate !== null && profile?.checkout_rate !== undefined
      ? `${profile.checkout_rate}%`
      : "-";

  const score60 = profile?.scores_60plus || profile?.stat_60plus || 0;
  const score100 = profile?.scores_100plus || profile?.stat_100plus || 0;
  const score140 = profile?.scores_140plus || profile?.stat_140plus || 0;
  const score180 = profile?.scores_180s || profile?.stat_180s || 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
      <div className="bg-[#080d16] border border-white/10 rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl relative text-slate-100 font-sans">
        {/* Header mit Avatar & Name */}
        <div className="flex items-center justify-between border-b border-white/10 pb-6">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-indigo-600 flex items-center justify-center font-black text-2xl text-white shadow-[0_0_20px_rgba(34,211,238,0.3)] border border-white/20">
              {username?.[0]?.toUpperCase() || "U"}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-bold text-white tracking-tight">
                  {loading ? "Lade..." : username}
                </h3>
                <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[11px] px-2.5 py-0.5 rounded-full font-medium">
                  Online
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">Spieler-Profil</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Core Stats Bar */}
        <div className="grid grid-cols-3 gap-3 my-6">
          <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-4 text-center">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">
              ELO Rating
            </span>
            <span className="text-lg sm:text-xl font-extrabold text-cyan-400 font-mono">
              {loading ? "-" : elo}
            </span>
          </div>

          <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-4 text-center">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">
              3-Dart Average
            </span>
            <span className="text-lg sm:text-xl font-extrabold text-white font-mono">
              {loading ? "-" : average}
            </span>
          </div>

          <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-4 text-center">
            <span className="text-[10px] font-mono text-slate-400 uppercase tracking-wider block mb-1">
              Checkout Rate
            </span>
            <span className="text-lg sm:text-xl font-extrabold text-emerald-400 font-mono">
              {loading ? "-" : checkoutRate}
            </span>
          </div>
        </div>

        {/* Karriere Highscores */}
        <div className="space-y-3">
          <h4 className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
            Karriere Highscores (Gespielte Matches)
          </h4>

          <div className="grid grid-cols-4 gap-2">
            <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-3 text-center">
              <span className="text-[10px] font-mono text-slate-400 block mb-1">60+</span>
              <span className="text-sm font-bold text-white font-mono">{score60}</span>
            </div>

            <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-3 text-center">
              <span className="text-[10px] font-mono text-slate-400 block mb-1">100+</span>
              <span className="text-sm font-bold text-white font-mono">{score100}</span>
            </div>

            <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-3 text-center">
              <span className="text-[10px] font-mono text-slate-400 block mb-1">140+</span>
              <span className="text-sm font-bold text-white font-mono">{score140}</span>
            </div>

            <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-3 text-center">
              <span className="text-[10px] font-mono text-cyan-400 font-semibold block mb-1">180er</span>
              <span className="text-sm font-bold text-cyan-300 font-mono">{score180}</span>
            </div>
          </div>
        </div>

        {/* Schließen Button */}
        <div className="mt-8 flex justify-end">
          <button
            onClick={onClose}
            className="bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs uppercase tracking-wider px-6 py-2.5 rounded-xl transition-all shadow-[0_0_15px_rgba(34,211,238,0.3)] cursor-pointer"
          >
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
}

export default UserProfileModal;