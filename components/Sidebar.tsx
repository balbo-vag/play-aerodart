"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Sidebar() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  // Profil-State
  const [name, setName] = useState("Darter");
  const [email, setEmail] = useState("player@aerodart.de");
  const [password, setPassword] = useState("••••••••");

  // Einstellungen-State
  const [language, setLanguage] = useState("Deutsch");
  const [autoRejectFriends, setAutoRejectFriends] = useState(false);

  useEffect(() => {
    const profile = localStorage.getItem("aerodart_profile");
    if (profile) {
      try {
        const data = JSON.parse(profile);
        if (data.name) setName(data.name);
        if (data.email) setEmail(data.email);
        if (data.language) setLanguage(data.language);
        if (data.autoRejectFriends !== undefined) setAutoRejectFriends(data.autoRejectFriends);
      } catch (e) {}
    }
  }, []);

  const saveProfile = () => {
    const profileData = { name, email, language, autoRejectFriends };
    localStorage.setItem("aerodart_profile", JSON.stringify(profileData));
    alert("Einstellungen & Profil erfolgreich gespeichert!");
  };

  const handleLogout = () => {
    if (confirm("Möchtest du dich wirklich abmelden?")) {
      localStorage.removeItem("aerodart_profile");
      router.push("/");
    }
  };

  return (
    <>
      {/* Trigger Button am rechten oder linken Bildschirmrand */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed top-4 right-6 z-50 bg-white/10 hover:bg-white/20 border border-white/20 text-cyan-300 px-4 py-2.5 rounded-2xl backdrop-blur-xl font-mono font-bold text-xs shadow-2xl flex items-center gap-2 transition-all"
      >
        <span>⚙️ Profil & Einstellungen</span>
      </button>

      {/* Backdrop */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 transition-opacity"
        />
      )}

      {/* Drawer / Seitenleiste */}
      <div
        className={`fixed top-0 right-0 h-full w-full sm:w-[420px] bg-slate-950/95 border-l border-white/10 backdrop-blur-2xl z-50 p-6 sm:p-8 overflow-y-auto transition-transform duration-300 shadow-2xl ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between pb-6 border-b border-white/10">
          <h2 className="text-xl font-black text-white tracking-wide">Profil & Einstellungen</h2>
          <button
            onClick={() => setIsOpen(false)}
            className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white font-bold"
          >
            ✕
          </button>
        </div>

        <div className="space-y-6 py-6">
          
          {/* Sektion: Profil */}
          <div className="space-y-4 bg-white/[0.03] border border-white/10 p-5 rounded-3xl">
            <h3 className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">👤 Benutzerprofil</h3>
            
            <div className="space-y-1">
              <label className="text-[10px] font-mono text-slate-400">Benutzername</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-mono text-slate-400">E-Mail-Adresse</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-mono text-slate-400">Passwort ändern</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Neues Passwort..."
                className="w-full bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          {/* Sektion: App-Einstellungen */}
          <div className="space-y-4 bg-white/[0.03] border border-white/10 p-5 rounded-3xl">
            <h3 className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">🛠️ App-Einstellungen</h3>
            
            <div className="space-y-1">
              <label className="text-[10px] font-mono text-slate-400">Sprache</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 cursor-pointer"
              >
                <option value="Deutsch" className="bg-slate-900">Deutsch</option>
                <option value="English" className="bg-slate-900">English</option>
                <option value="Nederlands" className="bg-slate-900">Nederlands</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div>
                <span className="text-xs font-bold text-white block">Freundesanfragen ablehnen</span>
                <span className="text-[10px] text-slate-400">Automatisch eingehende Anfragen blockieren</span>
              </div>
              <input
                type="checkbox"
                checked={autoRejectFriends}
                onChange={(e) => setAutoRejectFriends(e.target.checked)}
                className="w-5 h-5 accent-cyan-400 cursor-pointer"
              />
            </div>
          </div>

          {/* Buttons */}
          <div className="space-y-3 pt-2">
            <button
              onClick={saveProfile}
              className="w-full py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-lg transition-all"
            >
              Änderungen speichern 💾
            </button>

            <button
              onClick={handleLogout}
              className="w-full py-3.5 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 font-bold text-xs uppercase tracking-widest rounded-2xl transition-all"
            >
              Abmelden 🚪
            </button>
          </div>

        </div>
      </div>
    </>
  );
}
