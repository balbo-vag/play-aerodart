"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";

export default function TournamentsPage() {
  const router = useRouter();
  const [selectedTournament, setSelectedTournament] = useState<any>(null);
  const [isRegistered, setIsRegistered] = useState<boolean>(false);
  const [participants, setParticipants] = useState<string[]>([
    "Tim (Du)",
    "DartMaster99",
    "BullseyeBob",
    "CheckoutCharlie"
  ]);
  const [newPlayerInput, setNewPlayerInput] = useState<string>("");

  const tournamentsList = [
    { id: "t1", title: "FlyHigh Sprint", tag: "Avg 0-50", status: "Start in 15 Min", playersCount: participants.length, max: 8, format: "501 • First to 3 Legs", modes: ["Single In", "Double Out", "Bull Off"] },
    { id: "t2", title: "AeroMasters Cup", tag: "Avg 50+", status: "Start in 45 Min", playersCount: 6, max: 16, format: "501 • Best of 5 Legs", modes: ["Straight Out", "Double Out", "Bull Off"] },
    { id: "t3", title: "Nightflight Open", tag: "Open Entry", status: "Start in 1h 15m", playersCount: 12, max: 32, format: "701 • First to 2 Legs", modes: ["Single In", "Double Out", "Bull Off"] },
    { id: "t4", title: "Bullseye Blitz", tag: "Fast Play", status: "Start in 2h", playersCount: 4, max: 8, format: "301 • Double Out", modes: ["Single In", "Double Out", "Bull Off"] },
  ];

  const handleRegister = () => {
    setIsRegistered(true);
    if (!participants.includes("Tim (Du)")) {
      setParticipants([...participants, "Tim (Du)"]);
    }
  };

  const addTestBot = () => {
    const bots = ["Bot Pro", "DartVader", "Triple20_King", "BullseyeKing"];
    const nextBot = bots[participants.length % bots.length];
    if (!participants.includes(nextBot)) {
      setParticipants([...participants, nextBot]);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950/40 to-slate-900 text-slate-100 font-sans pb-32">
      <Sidebar />
      
      <header className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-slate-950/60 sticky top-0 z-40 backdrop-blur-xl">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 w-auto object-contain drop-shadow-[0_0_10px_rgba(168,85,247,0.4)]" />
        </div>
        <button onClick={() => router.push("/dashboard")} className="text-xs font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-3.5 py-2 rounded-2xl hover:bg-cyan-500/20 transition-all shadow-lg">
          ← Dashboard
        </button>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-3xl font-black text-white tracking-wide">Live Turniere & Brackets</h1>
          <p className="text-xs text-slate-400 mt-1">Wähle ein Turnier aus, registriere dich und spiele im offiziellen K.O.-Turnierbaum.</p>
        </div>

        {selectedTournament ? (
          /* TURNIER DETAIL & TURNIERBAUM ANSICHT */
          <div className="bg-[#12141c] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-8 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <span className="text-xs font-mono text-cyan-400 font-bold uppercase">{selectedTournament.tag}</span>
                <h2 className="text-2xl font-black text-white mt-1">{selectedTournament.title}</h2>
              </div>
              <button 
                onClick={() => setSelectedTournament(null)}
                className="text-xs font-mono text-slate-400 hover:text-white bg-white/5 px-4 py-2 rounded-xl border border-white/10"
              >
                ← Zurück zur Übersicht
              </button>
            </div>

            {/* Registrierungs-Aktion */}
            <div className="bg-black/30 p-6 rounded-2xl border border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-white">Anmeldung zum Turnier</h3>
                <p className="text-xs text-slate-400 mt-0.5">Teilnehmer: <strong className="text-cyan-400">{participants.length}</strong> / {selectedTournament.max} Spieler</p>
              </div>

              <div className="flex gap-2 w-full md:w-auto">
                {!isRegistered ? (
                  <button 
                    onClick={handleRegister}
                    className="flex-1 md:flex-none py-3 px-6 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all"
                  >
                    Jetzt Anmelden 🎯
                  </button>
                ) : (
                  <span className="px-6 py-3 bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold text-xs rounded-xl font-mono">
                    ✓ Erfolgreich Angemeldet
                  </span>
                )}
                <button 
                  onClick={addTestBot}
                  className="py-3 px-4 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/10"
                >
                  + Bot hinzufügen
                </button>
              </div>
            </div>

            {/* INTERAKTIVER TURNIERBAUM (BRACKET) */}
            <div className="space-y-4 pt-4">
              <h3 className="text-sm font-mono uppercase tracking-wider text-cyan-300 font-bold">Offizieller Turnierbaum (K.O.-System)</h3>
              
              {participants.length < 4 ? (
                <div className="p-8 text-center bg-black/40 border border-dashed border-white/10 rounded-2xl">
                  <p className="text-sm text-slate-300 font-bold">Der Turnierbaum startet ab mindestens 4 Spielern.</p>
                  <p className="text-xs text-slate-500 mt-1">Aktuell angemeldet: {participants.length} Spieler. Füge weitere Spieler/Bots hinzu!</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* HALBFINALE */}
                  <div className="space-y-3 bg-black/40 p-4 rounded-2xl border border-white/10">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">Halbfinale</span>
                    
                    <div className="bg-[#1a1d26] p-3 rounded-xl border border-white/5 space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-white">{participants[0] || "TBD"}</span>
                        <span className="font-mono text-cyan-400 font-bold">3 Legs</span>
                      </div>
                      <div className="border-t border-white/5 pt-1 flex justify-between items-center text-xs">
                        <span className="font-bold text-white">{participants[1] || "TBD"}</span>
                        <span className="font-mono text-slate-500">1 Leg</span>
                      </div>
                    </div>

                    <div className="bg-[#1a1d26] p-3 rounded-xl border border-white/5 space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-white">{participants[2] || "TBD"}</span>
                        <span className="font-mono text-cyan-400 font-bold">3 Legs</span>
                      </div>
                      <div className="border-t border-white/5 pt-1 flex justify-between items-center text-xs">
                        <span className="font-bold text-white">{participants[3] || "TBD"}</span>
                        <span className="font-mono text-slate-500">2 Legs</span>
                      </div>
                    </div>
                  </div>

                  {/* FINALE */}
                  <div className="space-y-3 bg-black/40 p-4 rounded-2xl border border-white/10 flex flex-col justify-center">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 block font-bold">🏆 Finale</span>
                    
                    <div className="bg-gradient-to-r from-amber-500/10 to-yellow-500/10 p-4 rounded-xl border border-amber-500/30 space-y-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-amber-300">{participants[0] || "Sieger HF 1"}</span>
                        <span className="font-mono text-amber-400 font-bold">Startet um 21:00</span>
                      </div>
                      <div className="border-t border-amber-500/20 pt-2 flex justify-between items-center text-xs">
                        <span className="font-bold text-amber-300">{participants[2] || "Sieger HF 2"}</span>
                        <span className="font-mono text-slate-400">Best of 5</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

          </div>
        ) : (
          /* TURNIER LISTE */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tournamentsList.map((t) => (
              <div key={t.id} className="bg-[#12141c] border border-white/10 rounded-3xl p-6 shadow-2xl space-y-4 hover:border-cyan-400/40 transition-all flex flex-col justify-between">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 px-3 py-1 rounded-full font-mono text-[10px]">
                      {t.tag}
                    </span>
                    <span className="text-emerald-400 font-mono text-[10px] bg-black/30 px-3 py-1 rounded-full border border-white/5">
                      {t.status}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-white">{t.title}</h3>
                    <p className="text-xs text-slate-400 mt-1">{t.format}</p>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    {t.modes.map((m, idx) => (
                      <span key={idx} className="text-[10px] font-mono bg-black/40 text-slate-300 border border-white/5 px-2.5 py-1 rounded-lg">
                        {m}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/5 flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-400">👤 {t.playersCount} / {t.max} Spieler</span>
                  <button 
                    onClick={() => setSelectedTournament(t)}
                    className="py-2.5 px-5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg transition-all"
                  >
                    Anmelden / Tree ansehen →
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
