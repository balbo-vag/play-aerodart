"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // "login" | "invite" | "register"
  const [mode, setMode] = useState<"login" | "invite" | "register">("login");

  const [inviteCode, setInviteCode] = useState("");
  const [verifiedCode, setVerifiedCode] = useState<string | null>(null);
  const [lockedEmail, setLockedEmail] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkingCode, setCheckingCode] = useState(false);

  // Code über API prüfen
  const verifyInviteCode = async (codeToVerify: string) => {
    const cleaned = codeToVerify.trim().toUpperCase();
    if (!cleaned) {
      setError("Bitte gib einen Einladungscode ein.");
      return;
    }

    setError(null);
    setInfo(null);
    setCheckingCode(true);

    try {
      const res = await fetch("/api/invite/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: cleaned }),
      });

      const data = await res.json();

      if (data.valid) {
        setVerifiedCode(cleaned);
        if (data.email) {
          setEmail(data.email);
          setLockedEmail(true);
        } else {
          setLockedEmail(false);
        }
        setMode("register");
      } else if (data.alreadyUsed) {
        setMode("login");
        setInfo("Dieser Einladungscode wurde bereits verwendet. Bitte melde dich mit deinem Konto an.");
      } else {
        setError(data.reason || "Ungültiger Einladungscode.");
      }
    } catch {
      setError("Verbindungsfehler bei der Code-Prüfung.");
    } finally {
      setCheckingCode(false);
    }
  };

  // Automatische Prüfung, wenn ?code=... in der URL steht (Klick aus der E-Mail)
  useEffect(() => {
    const urlCode = searchParams.get("code");
    if (urlCode) {
      setInviteCode(urlCode);
      verifyInviteCode(urlCode);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    try {
      if (mode === "register") {
        if (!verifiedCode) {
          setError("Für die Registrierung ist ein gültiger Einladungscode erforderlich.");
          setLoading(false);
          return;
        }

        if (!username.trim()) {
          setError("Bitte gib einen Benutzernamen ein.");
          setLoading(false);
          return;
        }

        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { username: username.trim() },
          },
        });

        if (signUpError) throw signUpError;

        if (data.user) {
          // Profil anlegen
          await supabase.from("profiles").upsert({
            id: data.user.id,
            username: username.trim(),
            elo: 1000,
            games_played: 0,
          });

          // Einladungscode serverseitig als genutzt markieren & is_tester setzen
          await fetch("/api/invite/claim", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              code: verifiedCode,
              userId: data.user.id,
            }),
          });
        }

        router.push("/dashboard");
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (signInError) throw signInError;
        router.push("/dashboard");
      }
    } catch (err: any) {
      setError(err.message || "Ein Fehler ist aufgetreten.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#030408] text-slate-100 font-sans flex flex-col justify-center items-center p-4 selection:bg-cyan-500 selection:text-black relative overflow-hidden">
      {/* Liquid Glass Ambient Background Blobs */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-cyan-600/10 rounded-full blur-[180px] pointer-events-none animate-pulse duration-1000" />
      <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 translate-y-1/2 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[180px] pointer-events-none" />

      <main className="w-full max-w-md relative z-10 space-y-6">
        {/* LOGO HEADER */}
        <div className="text-center flex justify-center">
          <div className="relative w-44 h-12">
            <Image src="/logo.png" alt="AeroDart Logo" fill className="object-contain" priority />
          </div>
        </div>

        {/* LOGIN / CLOSED-BETA CARD */}
        <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-6 md:p-8 shadow-2xl space-y-6">
          {/* Closed Beta Banner */}
          <div className="rounded-2xl border border-cyan-500/25 bg-cyan-500/[0.07] p-3.5 text-center space-y-1">
            <span className="inline-block rounded-full bg-cyan-500/20 px-2.5 py-0.5 text-[10px] font-mono font-bold uppercase tracking-widest text-cyan-300">
              Closed Beta
            </span>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              {mode === "register"
                ? "Testspieler-Einladung aktiv – richte jetzt dein Profil ein."
                : "Die öffentliche Registrierung ist derzeit nicht verfügbar."}
            </p>
          </div>

          {checkingCode && (
            <div className="bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 p-3 rounded-xl text-xs font-mono text-center">
              Einladungscode wird geprüft...
            </div>
          )}

          {info && (
            <div className="bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 p-3 rounded-xl text-xs font-mono text-center">
              {info}
            </div>
          )}

          {error && (
            <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 p-3 rounded-xl text-xs font-mono text-center">
              {error}
            </div>
          )}

          {/* ANSICHT 1: EINLADUNGSCODE EINGEBEN */}
          {mode === "invite" && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                  Einladungscode
                </label>
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="z.B. AERO-8K4M-9X2P"
                  className="w-full bg-black/40 border border-white/[0.08] focus:border-cyan-500 rounded-2xl px-4 py-3 text-xs text-white focus:outline-none transition-colors font-mono uppercase tracking-wider"
                />
              </div>

              <button
                type="button"
                disabled={checkingCode}
                onClick={() => verifyInviteCode(inviteCode)}
                className="w-full py-3.5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all duration-200 bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.2)] cursor-pointer disabled:opacity-50"
              >
                {checkingCode ? "Prüfe Code..." : "Code prüfen & weiter"}
              </button>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError(null);
                  }}
                  className="text-[11px] font-mono text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  ← Zurück zum Login
                </button>
              </div>
            </div>
          )}

          {/* ANSICHT 2 & 3: LOGIN ODER REGISTRIERUNG (NUR MIT GÜLTIGEM CODE) */}
          {mode !== "invite" && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "register" && verifiedCode && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-[11px] font-mono text-emerald-300">
                  <span>Code: {verifiedCode}</span>
                  <span>✓ Gültig</span>
                </div>
              )}

              {mode === "register" && (
                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                    Benutzername
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="z.B. DartMaster99"
                    className="w-full bg-black/40 border border-white/[0.08] focus:border-cyan-500 rounded-2xl px-4 py-3 text-xs text-white focus:outline-none transition-colors font-mono"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                  E-Mail Adresse
                </label>
                <input
                  type="email"
                  required
                  readOnly={mode === "register" && lockedEmail}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@beispiel.de"
                  className={`w-full bg-black/40 border border-white/[0.08] focus:border-cyan-500 rounded-2xl px-4 py-3 text-xs text-white focus:outline-none transition-colors font-mono ${
                    mode === "register" && lockedEmail ? "opacity-70 cursor-not-allowed" : ""
                  }`}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">
                  Passwort
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-black/40 border border-white/[0.08] focus:border-cyan-500 rounded-2xl px-4 py-3 text-xs text-white focus:outline-none transition-colors font-mono"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-2xl text-xs font-black uppercase tracking-wider transition-all duration-200 mt-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.2)] active:scale-98 cursor-pointer disabled:opacity-50"
              >
                {loading
                  ? "Wird geladen..."
                  : mode === "register"
                  ? "Testspieler-Konto erstellen"
                  : "Jetzt Einloggen"}
              </button>

              {/* Kleiner Link unten drunter */}
              <div className="pt-2 text-center border-t border-white/[0.06]">
                {mode === "login" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("invite");
                      setError(null);
                      setInfo(null);
                    }}
                    className="text-[11px] font-mono text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    Per Einladungscode beitreten
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("login");
                      setVerifiedCode(null);
                      setLockedEmail(false);
                      setError(null);
                    }}
                    className="text-[11px] font-mono text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    Bereits registriert? Zum Login
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#030408] flex items-center justify-center font-mono text-xs text-slate-400">
          Lade Login...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}