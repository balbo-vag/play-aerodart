"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [licenseKey, setLicenseKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ licenseKey }),
      });

      const result = await res.json();

      if (result.success) {
        // Erfolgreich verifiziert -> Key lokal speichern & auf Dashboard leiten
        localStorage.setItem("aerodart_key", licenseKey);
        router.push("/dashboard");
      } else {
        setError(result.message || "Anmeldung fehlgeschlagen.");
      }
    } catch (err) {
      setError("Netzwerkfehler beim Anmelden.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-6 relative overflow-hidden font-sans">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-md bg-slate-900/90 border border-slate-800 rounded-2xl p-8 shadow-2xl backdrop-blur-xl">
        <div className="flex flex-col items-center mb-8">
          <img src="/logo.png" alt="AeroDart Logo" className="h-12 w-auto mb-3 object-contain" />
          <h1 className="text-xl font-bold tracking-wider text-white">AERODART PRO-TOUR</h1>
          <p className="text-xs text-slate-400 mt-1 uppercase tracking-widest">License Seat Terminal</p>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-xs text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-xs uppercase tracking-wider text-slate-400 mb-2 font-medium">
              Lizenzschlüssel
            </label>
            <input
              type="text"
              required
              placeholder="AERO-XXXX-XXXX-XXXX"
              value={licenseKey}
              onChange={(e) => setLicenseKey(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white placeholder-slate-600 focus:outline-none focus:border-emerald-500 transition-colors font-mono text-center tracking-widest text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-3.5 rounded-xl transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 text-sm tracking-wide uppercase"
          >
            {loading ? "Verifiziere Key..." : "Zugang Freischalten"}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-slate-800/80 text-center text-xs text-slate-500">
          Noch keinen Lizenzschlüssel?{" "}
          <a href="https://aerodart.de" className="text-emerald-400 hover:underline">
            Auf aerodart.de erwerben
          </a>
        </div>
      </div>
    </main>
  );
}
