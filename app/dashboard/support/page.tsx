"new-client"; // Falls Next.js App Router benutzt wird, standardmäßig "use client"

"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";

export default function SupportPage() {
  const router = useRouter();
  const [userName, setUserName] = useState<string>("Unbekannter Spieler");
  const [category, setCategory] = useState<string>("Fehler / Bug melden");
  const [message, setMessage] = useState<string>("");

  useEffect(() => {
    const savedProfile = localStorage.getItem("aerodart_profile");
    if (savedProfile) {
      try {
        const p = JSON.parse(savedProfile);
        if (p.name) setUserName(p.name);
      } catch (e) {}
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) {
      alert("Bitte gib eine Nachricht ein.");
      return;
    }

    const subject = encodeURIComponent(`[AeroDart Support] ${category} von ${userName}`);
    const body = encodeURIComponent(
      `Kategorie: ${category}\nBenutzername: ${userName}\n\nNachricht:\n${message}`
    );

    // Öffnet das E-Mail-Programm mit vorausgefüllten Daten an support@aerodart.de
    window.location.href = `mailto:support@aerodart.de?subject=${subject}&body=${body}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950/40 to-slate-900 text-slate-100 font-sans pb-32">
      <header className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-slate-950/60 sticky top-0 z-40 backdrop-blur-xl">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 w-auto object-contain drop-shadow-[0_0_10px_rgba(168,85,247,0.4)]" />
        </div>
        <button onClick={() => router.push("/dashboard")} className="text-xs font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-3.5 py-2 rounded-2xl hover:bg-cyan-500/20 transition-all shadow-lg">
          ← Zurück
        </button>
      </header>

      <main className="max-w-xl mx-auto px-4 py-8 space-y-6">
        <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
          
          <div>
            <h1 className="text-2xl font-black text-white tracking-wide">AeroDart Support</h1>
            <p className="text-xs text-slate-400 mt-1">
              Melde Bugs, schlage Features vor oder melde einen Spieler. Dein Benutzername (<strong className="text-cyan-400">{userName}</strong>) wird automatisch mitgesendet!
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Kategorie Dropdown */}
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase text-cyan-300 font-bold tracking-wider block">Anliegen wählen</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-2xl px-4 py-3 text-sm text-white focus:outline-none focus:border-cyan-400 transition-all cursor-pointer"
              >
                <option value="Fehler / Bug melden" className="bg-slate-900 text-white">Fehler / Bug melden</option>
                <option value="Vorschlag eines Features" className="bg-slate-900 text-white">Vorschlag eines Features (für Abzeichen!)</option>
                <option value="Spieler melden" className="bg-slate-900 text-white">Einen Spieler melden</option>
              </select>
            </div>

            {/* Nachricht */}
            <div className="space-y-2">
              <label className="text-xs font-mono uppercase text-cyan-300 font-bold tracking-wider block">Deine Nachricht</label>
              <textarea
                rows={5}
                required
                placeholder="Beschreibe dein Anliegen detailliert..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition-all resize-none"
              />
            </div>

            <div className="bg-cyan-500/10 border border-cyan-500/20 p-4 rounded-2xl text-[11px] text-cyan-300 space-y-1">
              <p className="font-bold">💡 Hinweis zu Feature-Vorschlägen:</p>
              <p>Gute Vorschläge werden direkt mit einem exklusiven Abzeichen für deinen Account belohnt!</p>
            </div>

            <button
              type="submit"
              className="w-full py-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-xl shadow-cyan-950/50 transition-all"
            >
              An support@aerodart.de senden ✉️
            </button>

          </form>

        </div>
      </main>

      <BottomNav />
    </div>
  );
}
