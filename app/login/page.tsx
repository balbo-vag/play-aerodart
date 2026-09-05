"use client";

import { useState } from "react";
import { loginUser } from "@/app/actions/auth";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData(event.currentTarget);
    const result = await loginUser(formData);

    setLoading(false);

    if (result.success) {
      alert(`Willkommen zurück, ${result.session?.username}!`);
    } else {
      setError(result.message || "Anmeldung fehlgeschlagen.");
    }
  }

  return (
    <div className="min-h-screen bg-[#080B11] flex items-center justify-center p-4 font-sans text-white">
      <div className="w-full max-w-md bg-[#111622] rounded-2xl border border-white/5 p-8 shadow-2xl flex flex-col items-center">
        {/* Aerodart Header & Subtitle */}
        <div className="flex flex-col items-center mb-8">
          <h1 className="text-2xl font-black tracking-widest text-white italic">
            AERODART
          </h1>
          <p className="text-[10px] text-gray-500 tracking-[0.2em] font-semibold mt-1 uppercase">
            KeyAuth Access Terminal
          </p>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="w-full mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs text-center font-medium leading-relaxed">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="w-full space-y-5">
          <div>
            <label className="block text-[10px] font-bold text-gray-400 tracking-wider mb-2 uppercase">
              Benutzername
            </label>
            <input
              type="text"
              name="username"
              defaultValue="webuser-4421"
              required
              className="w-full bg-[#1A202C] border border-white/5 rounded-xl px-4 py-3 text-sm font-medium text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-gray-400 tracking-wider mb-2 uppercase">
              Passwort
            </label>
            <input
              type="password"
              name="password"
              required
              className="w-full bg-[#1A202C] border border-white/5 rounded-xl px-4 py-3 text-sm font-medium text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-[#4ade80] hover:bg-[#22c55e] text-[#080B11] font-bold text-xs tracking-wider py-4 rounded-xl transition-all shadow-lg shadow-emerald-500/10 disabled:opacity-50 uppercase"
          >
            {loading ? "PRÜFE..." : "ANMELDEN & SPIELEN"}
          </button>
        </form>

        {/* Footer */}
        <p className="mt-8 text-xs text-gray-500">
          Noch keinen Account?{" "}
          <a href="https://aerodart.de" className="text-gray-300 hover:underline font-medium">
            Auf aerodart.de registrieren
          </a>
        </p>
      </div>
    </div>
  );
}
