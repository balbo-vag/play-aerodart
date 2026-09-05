"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function RegisterUsernamePage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const [statusMessage, setStatusMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  // Eingabe bereinigen (keine Leerzeichen zulassen)
  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleanValue = e.target.value.replace(/\s+/g, "");
    setUsername(cleanValue);
  };

  // Live-Verfügbarkeits-Check mit kleiner Verzögerung (Debounce)
  useEffect(() => {
    if (username.length < 4) {
      setIsAvailable(null);
      setStatusMessage(username.length > 0 ? "Mindestens 4 Zeichen erforderlich." : "");
      return;
    }

    const timer = setTimeout(async () => {
      const res = await fetch("/api/check-username", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const data = await res.json();
      setIsAvailable(data.available);
      setStatusMessage(data.message);
    }, 400);

    return () => clearTimeout(timer);
  }, [username]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAvailable) return;

    setLoading(true);

    // Nutzerdaten inklusive Username in Supabase speichern
    const { error } = await supabase.auth.updateUser({
      password,
      data: { username: username.toLowerCase() },
    });

    if (error) {
      setStatusMessage(error.message);
      setLoading(false);
    } else {
      router.push("/dashboard");
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-6 font-sans">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">
        <h1 className="text-xl font-bold tracking-wider text-white text-center mb-2">PROFIL VERVOLLSTÄNDIGEN</h1>
        <p className="text-xs text-slate-400 text-center mb-6">Wähle deinen eindeutigen Spielernamen.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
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
            {loading ? "Speichere..." : "Account Aktivieren"}
          </button>
        </form>
      </div>
    </main>
  );
}
