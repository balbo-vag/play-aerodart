"use client";

import React from "react";
import Sidebar from "@/components/Sidebar";

export default function ManagerPage() {
  return (
    <div className="relative flex min-h-screen overflow-hidden bg-[#05070f] font-sans text-slate-100 antialiased selection:bg-amber-400/30">
      {/* Hintergrund: feines Raster + ein ruhiger Gold-Schein */}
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
      <div className="pointer-events-none absolute -top-56 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-amber-500/15 blur-[160px]" />

      {/* Fest verankerte Sidebar */}
      <Sidebar />

      {/* Hauptinhaltsbereich mit Zentrierung */}
      <main className="relative z-10 flex min-h-screen flex-1 flex-col items-center lg:ml-64">
        {/* Header - Volle Breite */}
        <header className="sticky top-0 z-40 w-full border-b border-white/[0.06] bg-[#05070f]/70 backdrop-blur-2xl">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
            <div className="min-w-0">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-2xl bg-amber-300/10 text-xl ring-1 ring-amber-300/25">👑</span>
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  Manager Status
                </h1>
              </div>
              <p className="mt-2 text-sm text-slate-400">
                Informationen & Details zu administrativen Rollen bei AeroDart
              </p>
            </div>
            <span className="shrink-0 rounded-full border border-amber-300/25 bg-amber-300/10 px-3.5 py-1.5 text-xs font-semibold text-amber-200">
              Offizieller Status
            </span>
          </div>
        </header>

        {/* Content-Bereich - Durch mx-auto zentriert */}
        <div className="relative z-10 mx-auto w-full max-w-5xl space-y-6 px-5 py-8 pb-16 sm:px-8 sm:py-10">
          {/* Main Hero Card */}
          <div className="relative overflow-hidden rounded-[2rem] border border-amber-300/20 bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl sm:p-10">
            <div className="pointer-events-none absolute -right-20 -top-28 h-64 w-64 rounded-full bg-amber-400/20 blur-[100px]" />
            <div className="relative flex flex-col items-start gap-6 sm:flex-row sm:gap-8">
              <div className="grid h-20 w-20 shrink-0 place-items-center rounded-3xl bg-gradient-to-br from-amber-300 to-orange-400 text-4xl shadow-[0_16px_40px_-14px_rgba(251,146,60,0.8)]">
                👑
              </div>
              <div className="space-y-4">
                <h2 className="text-3xl font-bold tracking-tight text-amber-200 sm:text-4xl">
                  AERO<span className="text-white">DART</span> MANAGER
                </h2>
                <p className="max-w-2xl text-base leading-relaxed text-slate-300">
                  Den Status <strong className="font-semibold text-amber-200">Manager</strong> erhalten ausschließlich verifizierte Mitarbeitende und Führungskräfte der <strong className="font-semibold text-white">AeroDart Group</strong>.
                </p>
                <p className="max-w-2xl text-base leading-relaxed text-slate-400">
                  In dieser Rolle fungierst du als Teil des Kernteams und übernimmst administrative Verantwortung, moderierst die Plattform oder steuerst operative Entwicklungen.
                </p>
              </div>
            </div>
          </div>

          {/* Grid mit Verantwortlichkeiten & Privilegien */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Box 1: Aufgabenbereiche */}
            <div className="rounded-3xl border border-white/[0.08] bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl transition-colors hover:border-white/20 sm:p-7">
              <h3 className="mb-5 flex items-center gap-3 text-xl font-semibold tracking-tight text-white">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.05] text-lg ring-1 ring-white/10">⚡</span> Aufgabenbereiche
              </h3>
              <ul className="list-disc space-y-4 pl-5 text-sm leading-relaxed text-slate-300 marker:text-amber-300">
                <li>
                  <strong className="font-semibold text-white">Administration & Support:</strong> Betreuung der Community, Bearbeitung von Systemmeldungen und Sicherstellung des fairen Spielbetriebs.
                </li>
                <li>
                  <strong className="font-semibold text-white">Turnier-Management:</strong> Erstellung, Freigabe und Aufsicht von offiziellen AeroDart-Turnieren und Ligen.
                </li>
                <li>
                  <strong className="font-semibold text-white">Systemmoderation:</strong> Einhaltung der Verhaltensregeln auf der Plattform und in Multiplayer-Lobbies.
                </li>
              </ul>
            </div>

            {/* Box 2: Systemrechte & Verifizierung */}
            <div className="rounded-3xl border border-white/[0.08] bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl transition-colors hover:border-white/20 sm:p-7">
              <h3 className="mb-5 flex items-center gap-3 text-xl font-semibold tracking-tight text-white">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.05] text-lg ring-1 ring-white/10">🛡️</span> Privilegien & Status
              </h3>
              <ul className="list-disc space-y-4 pl-5 text-sm leading-relaxed text-slate-300 marker:text-amber-300">
                <li>
                  <strong className="font-semibold text-white">Exklusiver Badge:</strong> Verifizierung im System durch den golden glänzenden Manager-Indikator in der Sidebar und im Profil.
                </li>
                <li>
                  <strong className="font-semibold text-white">Interne Systemzugänge:</strong> Zugriff auf administrative Kontrollbereiche zur Verwaltung der Plattform.
                </li>
                <li>
                  <strong className="font-semibold text-white">Direkter Draht zur Entwicklung:</strong> Mitgestaltung von neuen Features und direkter Einfluss auf kommende Updates.
                </li>
              </ul>
            </div>
          </div>

          {/* Hinweis-Footer */}
          <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-5 text-center">
            <p className="mx-auto max-w-2xl text-sm leading-relaxed text-slate-500">
              Interesse an einer Mitarbeit bei AeroDart? Bewerbungen werden bei Bedarf über die offiziellen Kommunikationskanäle angekündigt.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}