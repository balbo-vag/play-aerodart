"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (isSignUp) {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) setError(error.message);
      else setError("Registrierung erfolgreich! Bitte E-Mails/Login prüfen.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setError(error.message);
      else router.push("/dashboard");
    }
    setLoading(false);
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-6 relative font-sans">
      <div className="w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-2xl p-8 shadow-2xl backdrop-blur-xl">
        <div className="flex flex-col items-center mb-6">
          <img src="/logo.png" alt="AeroDart" className="w-48 max-w-[200px] h-auto mb-3 object-contain" />
          <h1 className="text-xl font-bold tracking-wider">AERODART PRO-TOUR</h1>
          <p className="text-xs text-slate-400 uppercase tracking-widest mt-1">
            {isSignUp ? "Konto Erstellen" : "System Anmelden"}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs text-emerald-400 text-center font-mono">
            {error}
          </div>
        )}

        <form onSubmit={handleAuth} className="space-y-4">
          <div>
            <label className="block text-xs uppercase text-slate-400 mb-1">E-Mail Adresse</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-emerald-500"
              placeholder="darts@aerodart.de"
            />
          </div>

          <div>
            <label className="block text-xs uppercase text-slate-400 mb-1">Passwort</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-emerald-500"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-3.5 rounded-xl uppercase text-xs tracking-wider transition-all shadow-lg shadow-emerald-500/20"
          >
            {loading ? "Verarbeite..." : isSignUp ? "Konto Erstellen" : "Einloggen"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-xs text-slate-400 hover:text-emerald-400 underline"
          >
            {isSignUp ? "Bereits ein Konto? Hier anmelden" : "Noch kein Konto? Jetzt registrieren"}
          </button>
        </div>
      </div>
    </main>
  );
}
