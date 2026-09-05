"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function LoginPage() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  // Validation States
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

  // Live-Verfügbarkeits-Check für den Nutzernamen
  useEffect(() => {
    if (!isSignUp) return;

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
  }, [username, isSignUp]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (isSignUp) {
      // REGISTRIERUNG
      if (!isAvailable) {
        setLoading(false);
        return;
      }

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
      } else {
        setSuccess(true);
      }
    } else {
      // LOGIN
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setError(error.message);
      } else {
        router.push("/dashboard");
      }
    }
    setLoading(false);
  };

  if (success) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-6 font-sans">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl text-center">
          <h1 className="text-xl font-bold tracking-wider text-emerald-400 mb-2">KONTO ERSTELLT!</h1>
          <p className="text-sm text-slate-300 mb-6">
            Wir haben eine Bestätigungs-E-Mail an <span className="text-white font-mono">{email}</span> gesendet.
          </p>
          <button
            onClick={() => {
              setSuccess(false);
              setIsSignUp(false);
            }}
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
        
        {/* Header mit Logo */}
        <div className="text-center mb-6 flex flex-col items-center">
          <img 
            src="/logo.png" 
            alt="AeroDart Logo" 
            className="h-12 w-auto mb-3 object-contain"
          />
          <h1 className="text-2xl font-black tracking-widest text-white">AERODART</h1>
          <p className="text-xs text-slate-400 tracking-wider uppercase mt-1">
            {isSignUp ? "Konto Erstellen" : "AeroDart Pro-Tour"}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-slate-400 mb-2 font-medium">
              E-Mail Adresse
            </label>
            <input
              type="email"
              required
              placeholder="darts@aerodart.de"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-500 transition-colors font-mono text-sm"
            />
          </div>

          {/* Nutzername-Feld erscheint NUR beim Registrieren */}
          {isSignUp && (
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
          )}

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
            disabled={loading || (isSignUp && !isAvailable)}
            className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-3.5 rounded-xl transition-all text-sm uppercase tracking-wide disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading
              ? "Lade..."
              : isSignUp
              ? "Konto Erstellen"
              : "Anmelden"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => {
              setIsSignUp(!isSignUp);
              setError("");
              setStatusMessage("");
            }}
            className="text-xs text-slate-400 hover:text-white transition-colors underline"
          >
            {isSignUp
              ? "Bereits ein Konto? Hier anmelden"
              : "Noch kein Konto? Konto erstellen"}
          </button>
        </div>
      </div>
    </main>
  );
}
