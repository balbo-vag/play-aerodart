"use client";

import React, { useEffect, useState } from "react";

export interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  userData?: any;
  user?: any;
  currentUserId?: string;
}

export function UserProfileModal({
  isOpen,
  onClose,
  userData,
  user: userProp,
  currentUserId,
}: UserProfileModalProps) {
  const [stats, setStats] = useState({
    elo: "-",
    avg: "-",
    checkout: "-",
    stats60: 0,
    stats100: 0,
    stats140: 0,
    stats180: 0,
  });

  const rawUser = userProp || userData;

  useEffect(() => {
    if (!isOpen) return;

    // 1. Wenn exakte Werte im übergebenen Objekt enthalten sind
    let calculatedStats = {
      elo: rawUser?.elo ?? rawUser?.rating ?? "-",
      avg: rawUser?.avg ?? rawUser?.average ?? "-",
      checkout: rawUser?.checkout ?? rawUser?.checkout_rate ?? "-",
      stats60: rawUser?.stats60 ?? rawUser?.count_60 ?? 0,
      stats100: rawUser?.stats100 ?? rawUser?.count_100 ?? 0,
      stats140: rawUser?.stats140 ?? rawUser?.count_140 ?? 0,
      stats180: rawUser?.stats180 ?? rawUser?.count_180 ?? 0,
    };

    // 2. Falls gespielte Matches im LocalStorage abgelegt sind, tatsächliche Stats aggregieren
    try {
      const matchHistoryRaw = localStorage.getItem("aerodart_match_history");
      if (matchHistoryRaw) {
        const history = JSON.parse(matchHistoryRaw);
        if (Array.isArray(history) && history.length > 0) {
          let total60 = 0;
          let total100 = 0;
          let total140 = 0;
          let total180 = 0;
          let sumAvg = 0;
          let avgCount = 0;

          history.forEach((m: any) => {
            if (m.stats60) total60 += Number(m.stats60);
            if (m.stats100) total100 += Number(m.stats100);
            if (m.stats140) total140 += Number(m.stats140);
            if (m.stats180) total180 += Number(m.stats180);
            if (m.avg) {
              sumAvg += Number(m.avg);
              avgCount++;
            }
          });

          if (calculatedStats.stats60 === 0) calculatedStats.stats60 = total60;
          if (calculatedStats.stats100 === 0) calculatedStats.stats100 = total100;
          if (calculatedStats.stats140 === 0) calculatedStats.stats140 = total140;
          if (calculatedStats.stats180 === 0) calculatedStats.stats180 = total180;
          if (calculatedStats.avg === "-" && avgCount > 0) {
            calculatedStats.avg = (sumAvg / avgCount).toFixed(1);
          }
        }
      }
    } catch (e) {
      console.error("Fehler beim Berechnen der Match-Statistiken:", e);
    }

    setStats(calculatedStats);
  }, [isOpen, rawUser]);

  if (!isOpen) return null;

  const username = rawUser?.username || rawUser?.name || "Unbekannt";
  const userStatus = rawUser?.status || "Online";

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-[#0b0f19] border border-white/10 rounded-3xl max-w-2xl w-full p-6 space-y-6 shadow-2xl relative overflow-hidden">
        {/* Background Glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white text-2xl font-black uppercase shadow-lg">
              {username[0]}
            </div>
            <div>
              <h2 className="text-xl font-bold text-white font-mono flex items-center gap-2">
                {username}{" "}
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  {userStatus}
                </span>
              </h2>
              <p className="text-xs text-slate-400 font-mono">
                {currentUserId ? `ID: ${currentUserId.slice(0, 8)}...` : "Spieler-Profil"}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white transition-all cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Haupt-Stats Grid */}
        <div className="grid grid-cols-3 gap-3 font-mono">
          <div className="bg-white/[0.02] border border-white/5 p-4 rounded-2xl text-center space-y-1">
            <span className="text-xs text-slate-400 block">ELO Rating</span>
            <span className="text-2xl font-black text-cyan-300">{stats.elo}</span>
          </div>
          <div className="bg-white/[0.02] border border-white/5 p-4 rounded-2xl text-center space-y-1">
            <span className="text-xs text-slate-400 block">3-Dart Average</span>
            <span className="text-2xl font-black text-white">{stats.avg}</span>
          </div>
          <div className="bg-white/[0.02] border border-white/5 p-4 rounded-2xl text-center space-y-1">
            <span className="text-xs text-slate-400 block">Checkout Rate</span>
            <span className="text-2xl font-black text-emerald-400">{stats.checkout}</span>
          </div>
        </div>

        {/* Echte Karriere Highscores (nur aus echten Matches) */}
        <div className="space-y-3 font-mono">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
            Karriere Highscores (Gespielte Matches)
          </h3>
          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            <div className="bg-black/40 border border-white/5 p-2 rounded-xl">
              <span className="text-slate-500 block text-[10px]">60+</span>
              <span className="font-bold text-white">{stats.stats60}</span>
            </div>
            <div className="bg-black/40 border border-white/5 p-2 rounded-xl">
              <span className="text-slate-500 block text-[10px]">100+</span>
              <span className="font-bold text-white">{stats.stats100}</span>
            </div>
            <div className="bg-black/40 border border-white/5 p-2 rounded-xl">
              <span className="text-slate-500 block text-[10px]">140+</span>
              <span className="font-bold text-white">{stats.stats140}</span>
            </div>
            <div className="bg-black/40 border border-white/5 p-2 rounded-xl">
              <span className="text-cyan-400 block text-[10px]">180er</span>
              <span className="font-bold text-cyan-300">{stats.stats180}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-2 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold font-mono text-xs uppercase rounded-xl transition-all cursor-pointer"
          >
            Schließen
          </button>
        </div>
      </div>
    </div>
  );
}

export default UserProfileModal;