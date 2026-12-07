"use client";

import React from "react";
import Sidebar from "@/components/Sidebar";

export default function InfluencerPage() {
  return (
    <div className="relative flex min-h-screen overflow-hidden bg-[#05070f] font-sans text-slate-100 antialiased selection:bg-slate-300/30">
      {/* Hintergrund: feines Raster + ein ruhiger Silber-Schein */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse at top, black 30%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at top, black 30%, transparent 75%)",
        }}
      />
      <div className="pointer-events-none absolute -top-56 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-indigo-500/20 blur-[160px]" />

      {/* Fest verankerte Sidebar */}
      <Sidebar />

      {/* Hauptinhaltsbereich mit Zentrierung */}
      <main className="relative z-10 flex min-h-screen flex-1 flex-col items-center lg:ml-64">
        {/* Header - Volle Breite */}
        <header className="sticky top-0 z-40 w-full border-b border-white/[0.06] bg-[#05070f]/70 backdrop-blur-2xl">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
            <div className="min-w-0">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-2xl bg-slate-200/10 text-xl ring-1 ring-slate-200/20">💎</span>
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  Influencer Status
                </h1>
              </div>
              <p className="mt-2 text-sm text-slate-400">
                Informationen & Bedingungen für Content Creator & Markenbotschafter
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-slate-200/20 bg-slate-200/10 px-3.5 py-1.5 text-xs font-semibold text-slate-100">
              Creator Partner
            </span>
          </div>
        </header>

        {/* Content-Bereich - Durch mx-auto zentriert */}
        <div className="relative z-10 mx-auto w-full max-w-5xl space-y-6 px-5 py-8 pb-16 sm:px-8 sm:py-10">
          {/* Main Hero Card */}
          <div className="relative overflow-hidden rounded-[2rem] border border-slate-200/15 bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl sm:p-10">
            <div className="pointer-events-none absolute -right-20 -top-28 h-64 w-64 rounded-full bg-cyan-400/15 blur-[100px]" />
            <div className="relative flex flex-col items-start gap-6 sm:flex-row sm:gap-8">
              <div className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl bg-gradient-to-br from-slate-100 to-slate-400 text-4xl shadow-[0_16px_40px_-14px_rgba(226,232,240,0.5)]">
                💎
              </div>
              <div className="space-y-4">
                <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  AERO<span className="text-cyan-300">DART</span> INFLUENCER
                </h2>
                <p className="max-w-2xl text-base leading-relaxed text-slate-300">
                  Den Status <strong className="font-semibold text-white">Influencer</strong> erhältst du, wenn du vom <strong className="font-semibold text-white">AeroDart Team</strong> als offizielle öffentliche Person mit entsprechender Reichweite verifiziert wirst.
                </p>
                <p className="max-w-2xl text-base leading-relaxed text-slate-400">
                  Als Partner vertrittst und repräsentierst du die Werte sowie die Community der AeroDart Group auf Plattformen wie Twitch, YouTube, Instagram oder TikTok.
                </p>
              </div>
            </div>
          </div>

          {/* Grid mit Voraussetzungen & Vorteilen */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Box 1: Kriterien & Voraussetzungen */}
            <div className="rounded-3xl border border-white/[0.08] bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl transition-colors hover:border-white/20 sm:p-7">
              <h3 className="mb-5 flex items-center gap-3 text-xl font-semibold tracking-tight text-white">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.05] text-lg ring-1 ring-white/10">🎯</span> Voraussetzungen
              </h3>
              <ul className="list-disc space-y-4 pl-5 text-sm leading-relaxed text-slate-300 marker:text-cyan-300">
                <li>
                  <strong className="font-semibold text-white">Reichweite & Engagement:</strong> Aktive Content-Erstellung im Bereich Darts, Gaming oder Entertainment mit einer treuen Community.
                </li>
                <li>
                  <strong className="font-semibold text-white">Markenrepräsentation:</strong> Vorbildliches Auftreten in Streams/Videos und Einhaltung der AeroDart Community-Richtlinien.
                </li>
                <li>
                  <strong className="font-semibold text-white">Regelmäßige Aktivität:</strong> Präsentation von AeroDart in deinen Inhalten oder veranstalteten Community-Matches.
                </li>
              </ul>
            </div>

            {/* Box 2: Benefits & Features */}
            <div className="rounded-3xl border border-white/[0.08] bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl transition-colors hover:border-white/20 sm:p-7">
              <h3 className="mb-5 flex items-center gap-3 text-xl font-semibold tracking-tight text-white">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.05] text-lg ring-1 ring-white/10">✨</span> Exklusive Vorteile
              </h3>
              <ul className="list-disc space-y-4 pl-5 text-sm leading-relaxed text-slate-300 marker:text-cyan-300">
                <li>
                  <strong className="font-semibold text-white">Silberner Creator Badge:</strong> Hervorhebung in der Sidebar sowie in Lobbies und Bestenlisten.
                </li>
                <li>
                  <strong className="font-semibold text-white">Community-Events:</strong> Durchführung von eigenen Turnieren mit Unterstützung durch das AeroDart-Team.
                </li>
                <li>
                  <strong className="font-semibold text-white">Early Access:</strong> Vorab-Zugriff auf neue Spielmodi, Updates und exklusive Beta-Tests.
                </li>
                <li>
                  <strong className="font-semibold text-white">Individuelles Namensrecht</strong> Dein Markenzeichen auf Social Media? Wir sichern dir deinen Wunsch-Namen - auch wenn er besetzt ist.
                </li>
              </ul>
            </div>
          </div>

          {/* Hinweis-Footer / Kontakt */}
          <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-5 text-center">
            <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-500">
              Du bist Content Creator und möchtest AeroDart-Partner werden? Wende dich für Anfragen direkt an unser Support- oder Social-Media-Team.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}