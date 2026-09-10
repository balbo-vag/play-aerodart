"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import { supabase } from "@/lib/supabase";

export default function ProfilePage() {
  const router = useRouter();

  // Nutzerdaten State
  const [username, setUsername] = useState("Tim");
  const [newUsername, setNewUsername] = useState("Tim");
  const [email, setEmail] = useState("Wird geladen...");
  const [role, setRole] = useState("Darter");
  const [createdAt, setCreatedAt] = useState<string>("-");

  // Passwort ändern State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Feedback Messages
  const [usernameStatus, setUsernameStatus] = useState<{ success?: boolean; msg?: string } | null>(null);
  const [passwordStatus, setPasswordStatus] = useState<{ success?: boolean; msg?: string } | null>(null);

  useEffect(() => {
    async function loadUserProfile() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session && session.user) {
        const user = session.user;
        const userEmail = user.email || "";
        setEmail(userEmail);

        const uid = user.id;
        if (uid.trim() === "8d61f8c0-5a0c-4558-8c49-4ec0af66aecd" || userEmail.toLowerCase().includes("ptim")) {
          setUsername("Tim");
          setNewUsername("Tim");
          setRole("Manager");
        } else {
          const name = user.user_metadata?.full_name || userEmail.split("@")[0] || "Darter";
          const formattedName = name.charAt(0).toUpperCase() + name.slice(1);
          setUsername(formattedName);
          setNewUsername(formattedName);
          setRole("Darter");
        }

        // Genaues Datum der Registrierung aus Supabase formatieren (z.B. "10.09.2026")
        if (user.created_at) {
          const dateObj = new Date(user.created_at);
          setCreatedAt(dateObj.toLocaleDateString("de-DE", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric"
          }));
        }
      }

      // Lokale überschriebene Änderungen laden (falls vorhanden)
      const savedProfile = localStorage.getItem("aerodart_user_profile");
      if (savedProfile) {
        const data = JSON.parse(savedProfile);
        if (data.username) {
          setUsername(data.username);
          setNewUsername(data.username);
        }
      }
    }

    loadUserProfile();
  }, []);

  // Nutzername auf Verfügbarkeit prüfen & speichern
  const handleUpdateUsername = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newUsername.trim();

    if (!trimmed) {
      setUsernameStatus({ success: false, msg: "Der Nutzername darf nicht leer sein." });
      return;
    }

    if (trimmed === username) {
      setUsernameStatus({ success: false, msg: "Das ist bereits dein aktueller Nutzername." });
      return;
    }

    // Verfügbarkeitsprüfung simulieren / prüfen
    const existingUsers = JSON.parse(localStorage.getItem("aerodart_all_users") || '["Tim", "Admin", "Player1"]');
    
    if (existingUsers.map((u: string) => u.toLowerCase()).includes(trimmed.toLowerCase())) {
      setUsernameStatus({ 
        success: false, 
        msg: `❌ Der Nutzername "${trimmed}" ist bereits vergeben.` 
      });
      return;
    }

    // Verfügbar -> Speichern
    setUsername(trimmed);
    setUsernameStatus({ 
      success: true, 
      msg: `✅ Nutzername erfolgreich auf "${trimmed}" geändert!` 
    });

    // Im LocalStorage aktualisieren
    const profileData = { username: trimmed, email, role };
    localStorage.setItem("aerodart_user_profile", JSON.stringify(profileData));
  };

  // Passwort über Supabase ändern
  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newPassword || !confirmPassword) {
      setPasswordStatus({ success: false, msg: "Bitte fülle alle Passwort-Felder aus." });
      return;
    }

    if (newPassword.length < 6) {
      setPasswordStatus({ success: false, msg: "Das neue Passwort muss mindestens 6 Zeichen lang sein." });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordStatus({ success: false, msg: "Die neuen Passwörter stimmen nicht überein." });
      return;
    }

    // Über Supabase das Passwort aktualisieren
    const { error } = await supabase.auth.updateUser({
      password: newPassword
    });

    if (error) {
      setPasswordStatus({ success: false, msg: `❌ Fehler: ${error.message}` });
    } else {
      setPasswordStatus({ success: true, msg: "✅ Passwort erfolgreich via Supabase aktualisiert!" });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950/40 to-slate-900 text-slate-100 font-sans pb-32">
      
      {/* Header */}
      <header className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-slate-950/60 sticky top-0 z-40 backdrop-blur-xl">
        <div className="flex items-center cursor-pointer py-1" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 md:h-12 w-auto object-contain drop-shadow-[0_0_10px_rgba(168,85,247,0.4)]" />
        </div>
        <button 
          onClick={() => router.push("/dashboard")} 
          className="text-xs font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-3.5 py-2 rounded-2xl hover:bg-cyan-500/20 transition-all shadow-lg"
        >
          ← Dashboard
        </button>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        
        {/* Profil Header Karte */}
        <div className="bg-white/[0.04] backdrop-blur-xl border border-white/10 rounded-3xl p-6 flex flex-col sm:flex-row items-center gap-6 shadow-2xl">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-500 to-indigo-600 flex items-center justify-center text-3xl font-black text-white shadow-lg shadow-cyan-500/20">
            {username.substring(0, 2).toUpperCase()}
          </div>
          <div className="text-center sm:text-left space-y-1">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <h1 className="text-2xl font-black text-white uppercase tracking-wide">{username}</h1>
              <span className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full uppercase border ${
                role === "Manager" 
                  ? "text-amber-300 bg-amber-500/20 border-amber-500/40" 
                  : "text-cyan-300 bg-cyan-500/20 border-cyan-500/40"
              }`}>
                {role}
              </span>
            </div>
            <p className="text-xs font-mono text-slate-400">{email}</p>
            <p className="text-[11px] text-cyan-400 font-mono pt-1">
              AeroDart Mitglied seit: <strong className="text-white">{createdAt}</strong>
            </p>
          </div>
        </div>

        {/* Nutzername ändern */}
        <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-3xl p-6 space-y-4 shadow-2xl">
          <div>
            <h2 className="text-base font-bold text-white uppercase">Nutzername ändern</h2>
            <p className="text-xs text-slate-400">Ändere deinen Anzeigenamen. Dieser wird auf Verfügbarkeit geprüft.</p>
          </div>

          <form onSubmit={handleUpdateUsername} className="space-y-4">
            <div>
              <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">Neuer Nutzername</label>
              <input
                type="text"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                className="w-full bg-black/40 border border-white/10 focus:border-cyan-400 rounded-2xl px-4 py-3 text-sm text-white font-mono outline-none transition-all"
                placeholder="Gib einen neuen Benutzernamen ein"
              />
            </div>

            {usernameStatus && (
              <div className={`p-3 rounded-2xl text-xs font-mono border ${usernameStatus.success ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'}`}>
                {usernameStatus.msg}
              </div>
            )}

            <button
              type="submit"
              className="py-3 px-6 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-300 font-mono font-bold text-xs uppercase rounded-2xl transition-all shadow-lg"
            >
              Nutzername prüfen & speichern
            </button>
          </form>
        </div>

        {/* E-Mail-Adresse (Nicht änderbar - aus Supabase API) */}
        <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-3xl p-6 space-y-3 shadow-2xl">
          <div>
            <h2 className="text-base font-bold text-white uppercase">E-Mail-Adresse</h2>
            <p className="text-xs text-slate-400">Deine echte Supabase-E-Mail-Adresse (aus Sicherheitsgründen nicht änderbar).</p>
          </div>

          <div>
            <input
              type="email"
              disabled
              value={email}
              className="w-full bg-black/60 border border-white/5 rounded-2xl px-4 py-3 text-sm text-slate-400 font-mono cursor-not-allowed select-none"
            />
          </div>
        </div>

        {/* Passwort ändern */}
        <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-3xl p-6 space-y-4 shadow-2xl">
          <div>
            <h2 className="text-base font-bold text-white uppercase">Passwort ändern</h2>
            <p className="text-xs text-slate-400">Verwende ein sicheres Passwort mit mindestens 6 Zeichen.</p>
          </div>

          <form onSubmit={handleUpdatePassword} className="space-y-4">
            <div>
              <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">Aktuelles Passwort (optional)</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full bg-black/40 border border-white/10 focus:border-cyan-400 rounded-2xl px-4 py-3 text-sm text-white font-mono outline-none transition-all"
                placeholder="••••••••"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">Neues Passwort</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 focus:border-cyan-400 rounded-2xl px-4 py-3 text-sm text-white font-mono outline-none transition-all"
                  placeholder="••••••••"
                />
              </div>
              <div>
                <label className="block text-[11px] font-mono text-slate-400 uppercase mb-1">Passwort bestätigen</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 focus:border-cyan-400 rounded-2xl px-4 py-3 text-sm text-white font-mono outline-none transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>

            {passwordStatus && (
              <div className={`p-3 rounded-2xl text-xs font-mono border ${passwordStatus.success ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-rose-500/10 border-rose-500/30 text-rose-300'}`}>
                {passwordStatus.msg}
              </div>
            )}

            <button
              type="submit"
              className="py-3 px-6 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-cyan-300 font-mono font-bold text-xs uppercase rounded-2xl transition-all shadow-lg"
            >
              Passwort in Supabase aktualisieren
            </button>
          </form>
        </div>

      </main>

      <BottomNav />
    </div>
  );
}
