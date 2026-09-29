"use client";

import React from "react";
import Sidebar from "@/components/Sidebar";

export default function InfluencerPage() {
  return (
    <div className="flex min-h-screen bg-[#030408] text-slate-100 font-sans selection:bg-slate-300/30">
      {/* Fest verankerte Sidebar */}
      <Sidebar />

      {/* Hauptinhaltsbereich */}
      <main className="flex-1 lg:ml-64 min-h-screen flex flex-col relative overflow-hidden">
        {/* Subtiler Silber-Glow im Hintergrund */}
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-slate-300/10 rounded-full blur-[120px] pointer-events-none" />

        {/* Header */}
        <header className="px-8 py-6 border-b border-white/[0.08] bg-[#030408]/60 sticky top-0 z-40 backdrop-blur-3xl flex items-center justify-between">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-2xl">💎</span>
              <h1 className="text-xl font-black font-mono text-white tracking-tight uppercase">
                Influencer Status
              </h1>
            </div>
            <p className="text-xs text-slate-400 font-mono mt-1">
              Informationen & Bedingungen für Content Creator & Markenbotschafter
            </p>
          </div>
          <span className="bg-slate-300/10 text-slate-200 border border-slate-300/30 text-xs px-3 py-1 rounded-full font-mono font-semibold shadow-[0_0_15px_rgba(226,232,240,0.15)]">
            Creator Partner
          </span>
        </header>

        {/* Content-Bereich */}
        <div className="p-8 max-w-5xl space-y-8 relative z-10">
          {/* Main Hero Card */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-300/15 via-slate-100/5 to-transparent border border-slate-300/30 p-8 shadow-[0_0_30px_rgba(226,232,240,0.1)] backdrop-blur-xl">
            <div className="flex items-start gap-5">
              <div className="w-16 h-16 rounded-2xl bg-slate-300/20 border border-slate-200/40 flex items-center justify-center text-3xl shadow-[0_0_20px_rgba(226,232,240,0.2)] shrink-0">
                💎
              </div>
              <div className="space-y-3">
                <h2 className="text-2xl font-black text-slate-100 tracking-wide font-mono">
                  AERO<span className="text-cyan-400">DART</span> INFLUENCER
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed font-normal">
                  Den Status <strong className="text-slate-100">Influencer</strong> erhältst du, wenn du vom <strong>AeroDart Team</strong> als offizielle öffentliche Person mit entsprechender Reichweite verifiziert wirst.
                </p>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Als Partner vertrittst und repräsentierst du die Werte sowie die Community der AeroDart Group auf Plattformen wie Twitch, YouTube, Instagram oder TikTok.
                </p>
              </div>
            </div>
          </div>

          {/* Grid mit Voraussetzungen & Vorteilen */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Box 1: Kriterien & Voraussetzungen */}
            <div className="bg-white/[0.02] border border-white/[0.08] hover:border-slate-300/30 rounded-2xl p-6 backdrop-blur-md transition-all">
              <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2 font-mono">
                <span className="text-slate-300">🎯</span> Voraussetzungen
              </h3>
              <ul className="space-y-3 text-xs text-slate-300 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="text-slate-300 font-bold">•</span>
                  <span><strong>Reichweite & Engagement:</strong> Aktive Content-Erstellung im Bereich Darts, Gaming oder Entertainment mit einer treuen Community.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-slate-300 font-bold">•</span>
                  <span><strong>Markenrepräsentation:</strong> Vorbildliches Auftreten in Streams/Videos und Einhaltung der AeroDart Community-Richtlinien.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-slate-300 font-bold">•</span>
                  <span><strong>Regelmäßige Aktivität:</strong> Präsentation von AeroDart in deinen Inhalten oder veranstalteten Community-Matches.</span>
                </li>
              </ul>
            </div>

            {/* Box 2: Benefits & Features */}
            <div className="bg-white/[0.02] border border-white/[0.08] hover:border-slate-300/30 rounded-2xl p-6 backdrop-blur-md transition-all">
              <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2 font-mono">
                <span className="text-slate-300">✨</span> Exklusive Vorteile
              </h3>
              <ul className="space-y-3 text-xs text-slate-300 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="text-slate-300 font-bold">•</span>
                  <span><strong>Silberner Creator Badge:</strong> Hervorhebung in der Sidebar sowie in Lobbies und Bestenlisten.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-slate-300 font-bold">•</span>
                  <span><strong>Community-Events:</strong> Durchführung von eigenen Turnieren mit Unterstützung durch das AeroDart-Team.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="text-slate-300 font-bold">•</span>
                  <span><strong>Early Access:</strong> Vorab-Zugriff auf neue Spielmodi, Updates und exklusive Beta-Tests.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Hinweis-Footer / Kontakt */}
          <div className="bg-white/[0.01] border border-white/[0.05] rounded-2xl p-5 text-center">
            <p className="text-xs text-slate-500 font-mono">
              Du bist Content Creator und möchtest AeroDart-Partner werden? Wende dich für Anfragen direkt an unser Support- oder Social-Media-Team.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}