"use client";

import React from "react";
import Sidebar from "@/components/Sidebar";

export default function ManagerPage() {
  return (
    <div className="flex min-h-screen bg-[#030408] text-slate-100 font-sans selection:bg-amber-500/30">
      {/* Fest verankerte Sidebar */}
      <Sidebar />

      {/* Hauptinhaltsbereich */}
      <main className="flex-1 lg:ml-64 min-h-screen flex flex-col relative overflow-hidden">
        {/* Subtiler Gold-Glow im Hintergrund */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-amber-500/10 rounded-full blur-[120px] pointer-events-none" />

        {/* Header */}
        <header className="px-8 py-6 border-b border-white/[0.08] bg-[#030408]/60 sticky top-0 z-40 backdrop-blur-3xl flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-2xl">👑</span>
              <h1 className="text-xl font-black font-mono text-white tracking-tight uppercase">
                Manager Status
              </h1>
            </div>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Informationen & Details zu administrativen Rollen bei AeroDart
            </p>
          </div>
          <span className="bg-amber-500/10 text-amber-300 border border-amber-500/30 text-xs px-3 py-1 rounded-full font-mono font-semibold shadow-[0_0_15px_rgba(251,191,36,0.2)]">
            Offizieller Status
          </span>
        </header>

        {/* Content-Bereich */}
        <div className="p-8 max-w-5xl space-y-8 relative z-10">
          {/* Main Hero Card */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-500/15 via-yellow-500/5 to-transparent border border-amber-500/30 p-8 shadow-[0_0_30px_rgba(251,191,36,0.15)] backdrop-blur-xl">
            <div className="flex items-start gap-5">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-3xl shadow-[0_0_20px_rgba(251,191,36,0.3)] shrink-0">
                👑
              </div>
              <div className="space-y-3">
                <h2 className="text-2xl font-black text-amber-300 tracking-wide font-mono">
                  AERO<span className="text-white">DART</span> MANAGER
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed font-normal">
                  Den Status <strong className="text-amber-300">Manager</strong> erhalten ausschließlich verifizierte Mitarbeitende und Führungskräfte der <strong>AeroDart Group</strong>.
                </p>
                <p className="text-sm text-slate-400 leading-relaxed">
                  In dieser Rolle fungierst du als Teil des Kernteams und übernahmst administrative Verantwortung, moderierst die Plattform oder steuerst operative Entwicklungen.
                </p>
              </div>
            </div>
          </div>

          {/* Grid mit Verantwortlichkeiten & Privilegien */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Box 1: Aufgabenbereiche */}
            <div className="bg-white/[0.02] border border-white/[0.08] hover:border-amber-500/30 rounded-2xl p-6 backdrop-blur-md transition-all">
              <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2 font-mono">
                <span className="text-amber-400">⚡</span> Aufgabenbereiche
              </h3>
              <ul className="space-y-3 text-xs text-slate-300 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="text-amber-400 font-bold">•</span>
                  <span><strong>Administration & Support:</strong> Betreuung der Community, Bearbeitung von Systemmeldungen und Sicherstellung des fairen Spielbetriebs.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-amber-400 font-bold">•</span>
                  <span><strong>Turnier-Management:</strong> Erstellung, Freigabe und Aufsicht von offiziellen AeroDart-Turnieren und Ligen.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-amber-400 font-bold">•</span>
                  <span><strong>Systemmoderation:</strong> Einhaltung der Verhaltensregeln auf der Plattform und in Multiplayer-Lobbies.</span>
                </li>
              </ul>
            </div>

            {/* Box 2: Systemrechte & Verifizierung */}
            <div className="bg-white/[0.02] border border-white/[0.08] hover:border-amber-500/30 rounded-2xl p-6 backdrop-blur-md transition-all">
              <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2 font-mono">
                <span className="text-amber-400">🛡️</span> Privilegien & Status
              </h3>
              <ul className="space-y-3 text-xs text-slate-300 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="text-amber-400 font-bold">•</span>
                  <span><strong>Exklusiver Badge:</strong> Verifizierung im System durch den golden glänzenden Manager-Indikator in der Sidebar und im Profil.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-amber-400 font-bold">•</span>
                  <span><strong>Interne Systemzugänge:</strong> Zugriff auf administrative Kontrollbereiche zur Verwaltung der Plattform.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-amber-400 font-bold">•</span>
                  <span><strong>Direkter Draht zur Entwicklung:</strong> Mitgestaltung von neuen Features und direkter Einfluss auf kommende Updates.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Hinweis-Footer */}
          <div className="bg-white/[0.01] border border-white/[0.05] rounded-2xl p-5 text-center">
            <p className="text-xs text-slate-500 font-mono">
              Interesse an einer Mitarbeit bei AeroDart? Bewerbungen werden bei Bedarf über die offiziellen Kommunikationskanäle angekündigt.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}