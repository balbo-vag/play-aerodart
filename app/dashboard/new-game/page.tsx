"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

export default function X01ConfiguratorPage() {
  const router = useRouter();

  // Konfiguration-States
  const [startScore, setStartScore] = useState<number>(501);
  const [checkoutMode, setCheckoutMode] = useState<string>("Double Out");
  const [targetLegs, setTargetLegs] = useState<number>(3);
  const [isManualEnd, setIsManualEnd] = useState<boolean>(false);

  // Beispiel-Startfunktion für das Match
  const handleStartMatch = () => {
    const matchId = `match_${Date.now()}`;
    const newMatch = {
      matchId,
      startScore,
      checkoutMode,
      targetLegs: isManualEnd ? null : targetLegs,
      isManualEnd, // <-- Wichtig für die InGame-Logik!
      players: ["Spieler 1", "Bot 60"],
      scores: { "Spieler 1": startScore, "Bot 60": startScore },
      legWins: { "Spieler 1": 0, "Bot 60": 0 },
      status: "active",
    };

    const history = JSON.parse(localStorage.getItem("aerodart_match_history") || "[]");
    localStorage.setItem("aerodart_match_history", JSON.stringify([...history, newMatch]));

    router.push(`/dashboard/new-game/x01/${matchId}`);
  };

  return (
    <div className="max-w-xl mx-auto p-6 space-y-6 bg-[#030408] text-white">
      {/* --- MODUS & ZIEL-LEGS BEREICH --- */}
      <div 
        className={`transition-all duration-300 ${
          isManualEnd ? "opacity-30 pointer-events-none grayscale" : "opacity-100"
        }`}
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-black text-cyan-400 uppercase tracking-widest">Modus</h3>
          <h3 className="text-xs font-black text-cyan-400 uppercase tracking-widest">
            Ziel-Legs: {targetLegs}
          </h3>
        </div>

        <div className="flex gap-2">
          {[1, 3, 5, 7].map((leg) => (
            <button
              key={leg}
              onClick={() => setTargetLegs(leg)}
              className={`flex-1 py-3 rounded-xl border text-sm font-bold transition-all ${
                targetLegs === leg
                  ? "bg-cyan-900/40 border-cyan-500 text-cyan-100 shadow-[0_0_15px_rgba(34,211,238,0.15)]"
                  : "bg-[#11131a] border-white/[0.05] text-slate-400"
              }`}
            >
              {leg}
            </button>
          ))}
        </div>
      </div>

      {/* --- MANUELLES MATCH-ENDE CHECKBOX --- */}
      <div
        onClick={() => setIsManualEnd(!isManualEnd)}
        className={`p-5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
          isManualEnd
            ? "bg-cyan-500/10 border-cyan-500/40 shadow-[0_0_15px_rgba(34,211,238,0.1)]"
            : "bg-white/[0.02] border-white/[0.08] hover:border-white/[0.15]"
        }`}
      >
        <div className="pr-4">
          <h4 className={`text-sm font-bold ${isManualEnd ? "text-cyan-300" : "text-white"}`}>
            Manuelles Match-Ende per Finish-Button
          </h4>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
            {isManualEnd
              ? "Ziel-Legs deaktiviert. Nach jedem Checkout wirst du gefragt: 'Match abschließen' oder 'Nächstes Leg?'."
              : "Match läuft so lange weiter, bis nach dem letzten Leg manuell gedrückt wird."}
          </p>
        </div>

        <div
          className={`w-6 h-6 shrink-0 rounded flex items-center justify-center transition-all ${
            isManualEnd ? "bg-cyan-500 text-white" : "bg-[#030408] border-2 border-slate-600"
          }`}
        >
          {isManualEnd && (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          )}
        </div>
      </div>

      <button
        onClick={handleStartMatch}
        className="w-full py-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black rounded-2xl uppercase tracking-wider transition-all"
      >
        Match starten 🎯
      </button>
    </div>
  );
}