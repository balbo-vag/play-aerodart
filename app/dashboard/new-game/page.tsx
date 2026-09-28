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
          className="text-xs font-semibold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-4 py-2.5 rounded-2xl hover:bg-cyan-500/20 transition-all shadow-[0_0_20px_rgba(34,211,238,0.15)] backdrop-blur-xl"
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {gameModes.map((mode) => (
            <div
              key={mode.id}
              onClick={() => mode.active && mode.path && router.push(mode.path)}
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