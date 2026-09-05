"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  // Leerzeichen automatisch entfernen
  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleanValue = e.target.value.replace(/\s+/g, "");
    setUsername(cleanValue);
  };

  // Echtzeit-Prüfung des Nutzernamens
  useEffect(() => {
    if (username.length < 4) {
      setIsAvailable(null);
      setStatusMessage(username.length > 0 ? "Mindestens 4 Zeichen erforderlich." : "");
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetch("/api/check-username", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username }),
        });
        const data = await res.json();
        setIsAvailable(data.available);
        setStatusMessage(data.message);
      } catch (err) {
        setIsAvailable(false);
        setStatusMessage("Fehler bei der Verfügbarkeitsprüfung.");
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [username]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAvailable) return;

    setLoading(true);
    setError("");

    // Registriert den User und speichert den Nutzernamen in den Metadaten
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { username: username.toLowerCase() },
        emailRedirectTo: "https://play.aerodart.de/auth/callback?next=/dashboard",
      },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      setSuccess(true);
      setLoading(false);
    }
  };

  if (success) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-6 font-sans">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl text-center">
          <h1 className="text-xl font-bold tracking-wider text-emerald-400 mb-2">KONTO ERSTELLT!</h1>
          <p className="text-sm text-slate-300 mb-6">
            Wir haben dir eine Bestätigungs-E-Mail an <span className="text-white font-mono">{email}</span> gesendet. Bitte klicke auf den Link in der E-Mail, um deinen Account zu aktivieren.
          </p>
          <button
            onClick={() => router.push("/login")}
            className="w-full bg-slate-800 hover:bg-slate-700 text-white font-semibold py-3 rounded-xl transition-all text-sm uppercase tracking-wide"
          >
            Zurück zum Login
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-6 font-sans">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">
        <h1 className="text-xl font-bold tracking-wider text-white text-center mb-2">AERODART PRO-TOUR</h1>
        <p className="text-xs text-slate-400 text-center mb-6">Erstelle deinen Account und sichere dir deinen Spielernamen.</p>

        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-slate-400 mb-2 font-medium">
              E-Mail Adresse
            </label>
            <input
              type="email"
              required
              placeholder="spieler@aerodart.de"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors font-mono text-sm"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-slate-400 mb-2 font-medium">
              Nutzername
            </label>
            <input
              type="text"
              required
              minLength={4}
              placeholder="dart-pro-99"
              value={username}
              onChange={handleUsernameChange}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors font-mono text-sm"
            />
            {statusMessage && (
              <p className={`text-xs mt-2 ${isAvailable ? "text-emerald-400" : "text-red-400"}`}>
                {statusMessage}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-slate-400 mb-2 font-medium">
              Passwort
            </label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors font-mono text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={!isAvailable || loading}
            className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-3.5 rounded-xl transition-all text-sm uppercase tracking-wide disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Erstelle Account..." : "Jetzt Registrieren"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => router.push("/login")}
            className="text-xs text-slate-400 hover:text-white transition-colors"
          >
            Du hast schon einen Account? Hier anmelden
          </button>
        </div>
      </div>
    </main>
  );
}
