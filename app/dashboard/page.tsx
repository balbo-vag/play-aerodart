"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function DashboardPage() {
  const router = useRouter();
  const [session, setSession] = useState<any>(null);

  useEffect(() => {
    const stored = localStorage.getItem("aerodart_key");
    if (!stored) {
      router.push("/login");
    } else {
      setSession(JSON.parse(stored));
    }
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("aerodart_key");
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Navigation */}
      <header className="border-b border-slate-800 bg-slate-900/60 px-6 py-4 flex justify-between items-center backdrop-blur-md">
        <div className="flex items-center gap-3">
          <img src="/logo.png" alt="AeroDart" className="h-8 w-auto object-contain" />
          <span className="font-bold tracking-wider text-sm text-slate-300">
            PLAY<span className="text-emerald-500">.AERODART</span>
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1 bg-slate-900 border border-slate-800 rounded-full text-xs font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-slate-400">MMR:</span>
            <span className="text-emerald-400 font-bold">2,450 (MASTER III)</span>
          </div>

          <button
            onClick={handleLogout}
            className="text-xs text-slate-400 hover:text-white bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-lg transition-colors"
          >
            Abmelden
          </button>
        </div>
      </header>

      {/* Main Content Layout */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 max-w-7xl mx-auto w-full">
        {/* Left / Center: Main HUD & Match Area */}
        <main className="lg:col-span-8 flex flex-col gap-6">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden">
            <div className="flex justify-between items-center text-xs text-slate-400 mb-6 font-mono border-b border-slate-800/80 pb-4">
              <span>MATCH: 501 DOUBLE OUT</span>
              <span className="text-emerald-400 font-bold">LEG 3 / SET 1</span>
              <span>AUTO-DETECTION: ACTIVE</span>
            </div>

            {/* Score HUD Display */}
            <div className="grid grid-cols-2 gap-4 text-center my-4">
              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-6">
                <span className="text-xs uppercase text-slate-400 tracking-wider">Du (SGP)</span>
                <div className="text-6xl font-extrabold font-mono text-emerald-400 my-2">141</div>
                <div className="text-xs font-mono text-slate-500">AVG: 88.4 | 180s: 2</div>
                <div className="mt-4 text-xs font-mono text-emerald-500 bg-emerald-500/10 py-1.5 rounded-lg border border-emerald-500/20">
                  FINISH: T20 - T19 - D12
                </div>
              </div>

              <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-6 opacity-80">
                <span className="text-xs uppercase text-slate-400 tracking-wider">Gegner (DartPro_99)</span>
                <div className="text-6xl font-extrabold font-mono text-slate-200 my-2">204</div>
                <div className="text-xs font-mono text-slate-500">AVG: 81.2 | 180s: 1</div>
                <div className="mt-4 text-xs font-mono text-slate-600 bg-slate-900 py-1.5 rounded-lg border border-slate-800">
                  NO CHECKOUT
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-center gap-3">
              <button className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-6 py-3 rounded-xl transition-all text-sm uppercase tracking-wider">
                Neues Match Suchen
              </button>
            </div>
          </div>
        </main>

        {/* Right Sidebar: Social / Friends */}
        <aside className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 flex flex-col">
            <h2 className="text-xs uppercase tracking-widest text-slate-400 font-bold mb-4">
              Online Freunde (2/12)
            </h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-slate-950 rounded-xl border border-slate-800/80">
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <div>
                    <div className="text-sm font-semibold text-slate-200">FlightMaster</div>
                    <div className="text-xs text-slate-500 font-mono">In Match (Leg 2)</div>
                  </div>
                </div>
                <button className="text-xs text-slate-400 hover:text-white bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800">
                  Zusehen
                </button>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-950 rounded-xl border border-slate-800/80">
                <div className="flex items-center gap-3">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <div>
                    <div className="text-sm font-semibold text-slate-200">Bullseye_Max</div>
                    <div className="text-xs text-slate-500 font-mono">Hauptmenü</div>
                  </div>
                </div>
                <button className="text-xs text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 px-2.5 py-1 rounded-lg border border-emerald-500/20">
                  Einladen
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
