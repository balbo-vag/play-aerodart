"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";
import UserProfileModal from "@/components/UserProfileModal";

export default function NewGamePage() {
  const router = useRouter();
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // X01 Konfigurations-States
  const [selectedMode, setSelectedMode] = useState<string | null>(null);
  const [startScore, setStartScore] = useState<number>(501);
  const [checkoutMode, setCheckoutMode] = useState<string>("Double Out");
  const [targetLegs, setTargetLegs] = useState<number>(3);
  const [isManualEnd, setIsManualEnd] = useState<boolean>(false);

  const gameModes = [
    { id: "x01", title: "X01 MATCH", tag: "Klassisch", desc: "Der Standard. Herunterzählen von Startpunkten bis auf Punkt Null mit Checkout.", active: true, path: "/dashboard/new-game/x01" },
    { id: "bob", title: "BOB'S 27", tag: "Training", desc: "Starte mit 27 Punkten. Treffe die geforderten Doppel um Punkte zu sammeln.", active: false },
    { id: "cricket", title: "CRICKET", tag: "Taktik", desc: "Besetze die Felder 15 bis 20 und das Bullseye vor deinem Gegner.", active: false },
    { id: "atc", title: "AROUND THE CLOCK", tag: "Präzision", desc: "Treffe nacheinander alle Segmente von 1 bis 20 und schließe mit Bull ab.", active: false },
    { id: "halve", title: "HALVE IT / SHANGHAI", tag: "Party", desc: "Sammle Punkte auf vorgegebene Ziele. Bei Fehlschuss halbiert sich dein Score.", active: false },
    { id: "high", title: "HIGH SCORE", tag: "Power", desc: "Wer erzielt in 7 Runden (21 Darts) die höchste Punktzahl?", active: false },
    { id: "elim", title: "ELIMINATION", tag: "Party", desc: "Erreiche die genaue Punktzahl des Gegners, um ihn wieder auf 0 zu werfen.", active: false },
    { id: "170", title: "170 / CHECKOUT TRAINER", tag: "Pro Training", desc: "Trainiere spezifische High-Finish-Wege ab 170 unter Zeitdruck.", active: false },
  ];

  const handleStartMatch = () => {
    const matchId = `match_${Date.now()}`;
    const newMatch = {
      matchId,
      startScore,
      checkoutMode,
      targetLegs: isManualEnd ? null : targetLegs,
      isManualEnd, // Speichert den Zustand für das InGame checkout modal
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
    <div className="min-h-screen bg-[#030408] text-slate-100 font-sans pb-36 lg:pl-64 relative overflow-hidden selection:bg-cyan-500 selection:text-black">
      
      {/* 🌊 Liquid Glass Ambient Background Blobs */}
      <div className="absolute -top-32 left-1/4 w-[700px] h-[700px] bg-cyan-600/10 rounded-full blur-[180px] pointer-events-none animate-pulse duration-1000" />
      <div className="absolute top-1/4 right-[-10%] w-[600px] h-[600px] bg-indigo-600/10 rounded-full blur-[180px] pointer-events-none" />

      {/* Seitenleiste */}
      <Sidebar onOpenProfile={() => setIsProfileOpen(true)} />

      {/* 🌟 Liquid Glass Header */}
      <header className="px-8 py-5 flex items-center justify-between border-b border-white/[0.08] bg-[#030408]/60 sticky top-0 z-40 backdrop-blur-3xl shadow-[0_4px_30px_rgba(0,0,0,0.3)]">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <div className="relative w-36 h-10">
            <Image 
              src="/logo.png" 
              alt="AeroDart Logo" 
              fill 
              className="object-contain object-left" 
              priority 
            />
          </div>
        </div>
        <button 
          onClick={() => router.push("/dashboard")} 
          className="text-xs font-semibold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-4 py-2.5 rounded-2xl hover:bg-cyan-500/20 transition-all shadow-[0_0_20px_rgba(34,211,238,0.15)] backdrop-blur-xl cursor-pointer"
        >
          ← Dashboard
        </button>
      </header>

      {/* 🚀 Main Grid Content */}
      <main className="max-w-5xl mx-auto px-6 py-10 space-y-8 relative z-10">
        <div>
          <h1 className="text-3xl font-black text-white tracking-tight">Wähle deinen Spielmodus</h1>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">Klicke auf einen Modus, um ihn im nächsten Schritt anzupassen.</p>
        </div>

        {/* X01 KONFIGURATOR MODAL / INLINE PANEL */}
        {selectedMode === "x01" && (
          <div className="bg-white/[0.03] backdrop-blur-2xl border border-cyan-500/30 rounded-3xl p-6 space-y-6 shadow-[0_0_30px_rgba(34,211,238,0.1)] transition-all">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div>
                <h2 className="text-xl font-extrabold text-white">X01 Match Konfiguration</h2>
                <p className="text-xs text-slate-400">Passe deine Spielregeln an</p>
              </div>
              <button 
                onClick={() => setSelectedMode(null)}
                className="text-xs text-slate-400 hover:text-white bg-white/5 px-3 py-1.5 rounded-xl border border-white/10"
              >
                Schließen ✕
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Startscore */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-cyan-400 uppercase tracking-widest block">Startpunkte</label>
                <div className="flex gap-2">
                  {[301, 501, 701].map((score) => (
                    <button
                      key={score}
                      onClick={() => setStartScore(score)}
                      className={`flex-1 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        startScore === score
                          ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                          : "bg-black/40 border-white/10 text-slate-400"
                      }`}
                    >
                      {score}
                    </button>
                  ))}
                </div>
              </div>

              {/* Checkout Mode */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-cyan-400 uppercase tracking-widest block">Checkout Modus</label>
                <div className="flex gap-2">
                  {["Straight Out", "Double Out", "Master Out"].map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setCheckoutMode(mode)}
                      className={`flex-1 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                        checkoutMode === mode
                          ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                          : "bg-black/40 border-white/10 text-slate-400"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              {/* Ziel-Legs (deaktiviert sich automatisch bei isManualEnd) */}
              <div className={`space-y-2 transition-all duration-300 ${isManualEnd ? "opacity-30 pointer-events-none grayscale" : "opacity-100"}`}>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-cyan-400 uppercase tracking-widest">Modus</label>
                  <span className="text-xs font-bold text-cyan-400 uppercase tracking-widest">Ziel-Legs: {targetLegs}</span>
                </div>
                <div className="flex gap-2">
                  {[1, 3, 5, 7].map((leg) => (
                    <button
                      key={leg}
                      onClick={() => setTargetLegs(leg)}
                      className={`flex-1 py-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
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

              {/* Manuelles Match-Ende Button / Checkbox */}
              <div
                onClick={() => setIsManualEnd(!isManualEnd)}
                className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                  isManualEnd
                    ? "bg-cyan-500/10 border-cyan-500/40 shadow-[0_0_15px_rgba(34,211,238,0.1)]"
                    : "bg-white/[0.02] border-white/[0.08] hover:border-white/[0.15]"
                }`}
              >
                <div className="pr-4">
                  <h4 className={`text-xs font-bold ${isManualEnd ? "text-cyan-300" : "text-white"}`}>
                    Manuelles Match-Ende per Finish-Button
                  </h4>
                  <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                    {isManualEnd
                      ? "Ziel-Legs deaktiviert. Nach jedem Checkout wirst du gefragt: 'Match abschließen' oder 'Nächstes Leg?'."
                      : "Match läuft so lange weiter, bis nach dem letzten Leg manuell gedrückt wird."}
                  </p>
                </div>

                <div
                  className={`w-5 h-5 shrink-0 rounded flex items-center justify-center transition-all ${
                    isManualEnd ? "bg-cyan-500 text-white" : "bg-[#030408] border-2 border-slate-600"
                  }`}
                >
                  {isManualEnd && (
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
              </div>
            </div>

            <button
              onClick={handleStartMatch}
              className="w-full py-3.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black rounded-2xl uppercase tracking-wider transition-all text-xs cursor-pointer"
            >
              Match starten 🎯
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {gameModes.map((mode) => (
            <div
              key={mode.id}
              onClick={() => {
                if (mode.active) {
                  if (mode.id === "x01") {
                    setSelectedMode(selectedMode === "x01" ? null : "x01");
                  } else if (mode.path) {
                    router.push(mode.path);
                  }
                }
              }}
              className={`bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-7 transition-all shadow-xl flex flex-col justify-between ${
                mode.active
                  ? "hover:border-cyan-400/40 hover:shadow-[0_8px_32px_0_rgba(34,211,238,0.15)] cursor-pointer group hover:bg-white/[0.05]"
                  : "opacity-60 cursor-not-allowed"
              }`}
            >
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-white group-hover:text-cyan-300 transition-colors tracking-tight">
                    {mode.title}
                  </h3>
                  <span className="text-[10px] font-semibold bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 px-3 py-1 rounded-xl uppercase tracking-wider">
                    {mode.tag}
                  </span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{mode.desc}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-white/[0.06] flex items-center justify-between text-xs font-medium">
                <span className="text-slate-500">{mode.active ? "Verfügbar" : "Demnächst"}</span>
                <span className={mode.active ? "text-cyan-400 font-semibold group-hover:translate-x-1.5 transition-transform duration-300" : "text-slate-600"}>
                  {mode.active ? "Konfigurieren →" : "Gesperrt"}
                </span>
              </div>
            </div>
          ))}
        </div>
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