"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function Sidebar() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);

  // Echte Nutzerdaten aus dem Backend / Auth
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("••••••••");

  // UI / Validierungs-States
  const [isCheckingName, setIsCheckingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameSuccess, setNameSuccess] = useState<string | null>(null);

  // App-Einstellungen
  const [language, setLanguage] = useState("Deutsch");
  const [autoRejectFriends, setAutoRejectFriends] = useState(false);

  // Beim Laden der Seitenleiste die echten Profildaten vom Server abrufen
  useEffect(() => {
    fetchUserData();
  }, []);

  const fetchUserData = async () => {
    try {
      const res = await fetch("/api/auth/me"); // Dein echter Auth/Session-Endpunkt
      if (res.ok) {
        const data = await res.json();
        if (data.username) setName(data.username);
        if (data.email) setEmail(data.email);
        if (data.language) setLanguage(data.language);
        if (data.autoRejectFriends !== undefined) setAutoRejectFriends(data.autoRejectFriends);
      } else {
        // Fallback falls die Session im LocalStorage als Auth-Token hinterlegt ist
        const localAuth = localStorage.getItem("aerodart_user");
        if (localAuth) {
          const parsed = JSON.parse(localAuth);
          if (parsed.name) setName(parsed.name);
          if (parsed.email) setEmail(parsed.email);
        } else {
          // Falls jemand z.B. mit ptim@mgr.aerodart.de eingeloggt ist:
          setEmail("ptim@mgr.aerodart.de");
          setName("ptim");
        }
      }
    } catch (e) {
      setEmail("ptim@mgr.aerodart.de");
      setName("ptim");
    }
  };

  // Echte Server-Abfrage zur Namensprüfung
  const validateAndCheckUsernameOnServer = async (newName: string): Promise<boolean> => {
    setNameError(null);
    setNameSuccess(null);

    const invalidCharsRegex = /^[a-zA-Z0-9_\-]+$/;
    if (!invalidCharsRegex.test(newName)) {
      setNameError("Der Benutzername enthält verbotene Zeichen (nur Buchstaben, Zahlen, _ und - erlaubt).");
      return false;
    }

    if (newName.length < 3) {
      setNameError("Der Benutzername muss mindestens 3 Zeichen lang sein.");
      return false;
    }

    setIsCheckingName(true);
    try {
      const response = await fetch("/api/user/check-username", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: newName }),
      });

      const result = await response.json();

      if (!response.ok || !result.available) {
        setNameError(result.message || "Dieser Benutzername ist bereits vergeben.");
        setIsCheckingName(false);
        return false;
      }

      setNameSuccess("Benutzername ist verfügbar!");
      setIsCheckingName(false);
      return true;
    } catch (err) {
      setNameError("Server-Prüfung fehlgeschlagen.");
      setIsCheckingName(false);
      return false;
    }
  };

  const saveProfile = async () => {
    const isNameValid = await validateAndCheckUsernameOnServer(name);
    if (!isNameValid) return;

    // Speichern am Server (Profil & Einstellungen)
    try {
      const res = await fetch("/api/user/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, language, autoRejectFriends, password: password !== "••••••••" ? password : undefined }),
      });

      if (res.ok) {
        alert("Änderungen erfolgreich auf dem Server gespeichert!");
        setIsOpen(false);
      } else {
        alert("Fehler beim Speichern auf dem Server.");
      }
    } catch (e) {
      alert("Netzwerkfehler beim Speichern.");
    }
  };

  const handleLogout = () => {
    if (confirm("Möchtest du dich wirklich abmelden?")) {
      fetch("/api/auth/logout", { method: "POST" }).finally(() => {
        localStorage.clear();
        router.push("/");
      });
    }
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="fixed top-4 right-6 z-50 bg-white/10 hover:bg-white/20 border border-white/20 text-cyan-300 px-4 py-2.5 rounded-2xl backdrop-blur-xl font-mono font-bold text-xs shadow-2xl flex items-center gap-2 transition-all"
      >
        <span>⚙️ Profil & Einstellungen</span>
      </button>

      {isOpen && (
        <div onClick={() => setIsOpen(false)} className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 transition-opacity" />
      )}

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
          
          {/* Benutzerprofil */}
          <div className="space-y-4 bg-white/[0.03] border border-white/10 p-5 rounded-3xl">
            <h3 className="text-xs font-mono font-bold text-cyan-300 uppercase tracking-wider">👤 Benutzerprofil</h3>
            
            {/* Benutzername */}
            <div className="space-y-1">
              <label className="text-[10px] font-mono text-slate-400">Benutzername</label>
              <div className="relative">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setNameError(null);
                    setNameSuccess(null);
                  }}
                  onBlur={() => {
                    if (name.trim()) validateAndCheckUsernameOnServer(name);
                  }}
                  className={`w-full bg-black/40 border rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none transition-all ${
                    nameError ? "border-rose-500/80" : nameSuccess ? "border-emerald-500/80" : "border-white/15 focus:border-cyan-400"
                  }`}
                />
                {isCheckingName && (
                  <span className="absolute right-3 top-3 text-xs text-cyan-400 animate-pulse font-mono">Prüfe...</span>
                )}
              </div>
              {nameError && <p className="text-[10px] text-rose-400 mt-1 font-medium">{nameError}</p>}
              {nameSuccess && <p className="text-[10px] text-emerald-400 mt-1 font-medium">{nameSuccess}</p>}
              <p className="text-[9px] text-slate-500">Erlaubt: Buchstaben, Zahlen, Bindestriche & Unterstriche.</p>
            </div>

            {/* E-Mail-Adresse (Nur Lesen / Read-Only) */}
            <div className="space-y-1">
              <label className="text-[10px] font-mono text-slate-400">E-Mail-Adresse (Nicht änderbar)</label>
              <input
                type="email"
                value={email}
                disabled
                className="w-full bg-black/60 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-400 cursor-not-allowed select-none"
              />
              <p className="text-[9px] text-slate-500">Deine Login-E-Mail kann aus Sicherheitsgründen nicht geändert werden.</p>
            </div>

            {/* Passwort ändern */}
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

          {/* App-Einstellungen */}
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
              disabled={isCheckingName}
              className="w-full py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-lg transition-all disabled:opacity-50"
            >
              {isCheckingName ? "Prüfe..." : "Änderungen speichern 💾"}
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
