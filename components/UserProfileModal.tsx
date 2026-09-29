"use client";

import React from "react";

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
  if (!isOpen) return null;

  const user = userProp || userData || {
    username: "tim",
    elo: 1800,
    avg: "57.8",
    checkout: "35.2%",
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-[#0b0f19] border border-white/10 rounded-3xl max-w-2xl w-full p-6 space-y-6 shadow-2xl relative overflow-hidden">
        {/* Background Glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white text-2xl font-black uppercase shadow-lg">
              {user.username?.[0] || "T"}
            </div>
            <div>
              <h2 className="text-xl font-bold text-white font-mono flex items-center gap-2">
                {user.username || "Spieler"}{" "}
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                  {user.status || "Online"}
                </span>
              </h2>
              <p className="text-xs text-slate-400 font-mono">
                {currentUserId ? `ID: ${currentUserId.slice(0, 8)}...` : "Mitglied seit Sept. 2026"}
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

        {/* Main Stats Grid */}
        <div className="grid grid-cols-3 gap-3 font-mono">
          <div className="bg-white/[0.02] border border-white/5 p-4 rounded-2xl text-center space-y-1">
            <span className="text-xs text-slate-400 block">ELO Rating</span>
            <span className="text-2xl font-black text-cyan-300">{user.elo || 1800}</span>
          </div>
          <div className="bg-white/[0.02] border border-white/5 p-4 rounded-2xl text-center space-y-1">
            <span className="text-xs text-slate-400 block">3-Dart Average</span>
            <span className="text-2xl font-black text-white">{user.avg || "57.8"}</span>
          </div>
          <div className="bg-white/[0.02] border border-white/5 p-4 rounded-2xl text-center space-y-1">
            <span className="text-xs text-slate-400 block">Checkout Rate</span>
            <span className="text-2xl font-black text-emerald-400">{user.checkout || "35.2%"}</span>
          </div>
        </div>

        {/* Extended Stats */}
        <div className="space-y-3 font-mono">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Karriere Highscores</h3>
          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            <div className="bg-black/40 border border-white/5 p-2 rounded-xl">
              <span className="text-slate-500 block text-[10px]">60+</span>
              <span className="font-bold text-white">{user.stats60 || 142}</span>
            </div>
            <div className="bg-black/40 border border-white/5 p-2 rounded-xl">
              <span className="text-slate-500 block text-[10px]">100+</span>
              <span className="font-bold text-white">{user.stats100 || 89}</span>
            </div>
            <div className="bg-black/40 border border-white/5 p-2 rounded-xl">
              <span className="text-slate-500 block text-[10px]">140+</span>
              <span className="font-bold text-white">{user.stats140 || 31}</span>
            </div>
            <div className="bg-black/40 border border-white/5 p-2 rounded-xl">
              <span className="text-cyan-400 block text-[10px]">180er</span>
              <span className="font-bold text-cyan-300">{user.stats180 || 12}</span>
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