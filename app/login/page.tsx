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

  const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0e1a]";
  const fieldCls =
    "w-full rounded-full border border-white/[0.08] bg-white/[0.04] px-5 py-3 text-sm text-white transition-colors placeholder:text-slate-600 focus:border-cyan-300/60 focus:bg-white/[0.06] focus:outline-none focus:ring-2 focus:ring-cyan-300/30";
  const labelCls = "ml-1 text-xs font-medium text-slate-400";
  const primaryBtn = `w-full cursor-pointer rounded-full bg-white py-3.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`;
  const linkBtn = `cursor-pointer rounded-full px-3 py-1 text-xs font-medium text-slate-400 transition-colors hover:text-cyan-300 ${focusRing}`;

  return (
    <div className="min-h-screen bg-[#05070f] text-slate-100 font-sans flex flex-col justify-center items-center p-4 selection:bg-cyan-300 selection:text-slate-950 relative overflow-hidden">
      {/* Hintergrund: feines Raster + weicher Glow */}
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_40%,black,transparent)]"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute left-1/2 top-1/3 h-[480px] w-[480px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-indigo-600/20 blur-[160px]" aria-hidden="true" />

      <main className="w-full max-w-md relative z-10 space-y-6">
        {/* LOGO HEADER */}
        <div className="text-center flex justify-center">
          <div className="relative w-44 h-12">
            <Image src="/logo.png" alt="AeroDart Logo" fill className="object-contain" priority />
          </div>
        </div>

        {/* LOGIN / CLOSED-BETA CARD */}
        <div className="rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-6 md:p-8 shadow-2xl shadow-black/50 backdrop-blur-2xl space-y-6">
          {/* Closed Beta Banner */}
          <div className="rounded-2xl border border-white/[0.06] bg-white/[0.03] p-4 text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-200 ring-1 ring-inset ring-cyan-300/25">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
              Closed Beta
            </span>
            <p className="text-xs text-slate-400 leading-relaxed">
              {mode === "register"
                ? "Testspieler-Einladung aktiv – richte jetzt dein Profil ein."
                : "Die öffentliche Registrierung ist derzeit nicht verfügbar."}
            </p>
          </div>

          {checkingCode && (
            <div role="status" className="rounded-2xl bg-cyan-400/10 px-4 py-3 text-center text-sm text-cyan-200 ring-1 ring-inset ring-cyan-300/25">
              Einladungscode wird geprüft...
            </div>
          )}

          {info && (
            <div role="status" className="rounded-2xl bg-cyan-400/10 px-4 py-3 text-center text-sm text-cyan-200 ring-1 ring-inset ring-cyan-300/25">
              {info}
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-2xl bg-rose-400/10 px-4 py-3 text-center text-sm text-rose-200 ring-1 ring-inset ring-rose-300/25">
              {error}
            </div>
          )}

          {/* ANSICHT 1: EINLADUNGSCODE EINGEBEN */}
          {mode === "invite" && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className={labelCls}>
                  Einladungscode
                </label>
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="z.B. AERO-8K4M-9X2P"
                  className={`${fieldCls} font-mono uppercase tracking-wider`}
                />
              </div>

              <button
                type="button"
                disabled={checkingCode}
                onClick={() => verifyInviteCode(inviteCode)}
                className={primaryBtn}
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
                  className={linkBtn}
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
                <div className="flex items-center justify-between rounded-2xl bg-emerald-400/10 px-4 py-2.5 text-xs text-emerald-200 ring-1 ring-inset ring-emerald-300/25">
                  <span className="font-mono">Code: {verifiedCode}</span>
                  <span>✓ Gültig</span>
                </div>
              )}

              {mode === "register" && (
                <div className="space-y-1.5">
                  <label className={labelCls}>
                    Benutzername
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="z.B. DartMaster99"
                    className={fieldCls}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label className={labelCls}>
                  E-Mail Adresse
                </label>
                <input
                  type="email"
                  required
                  readOnly={mode === "register" && lockedEmail}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@beispiel.de"
                  className={`${fieldCls} ${
                    mode === "register" && lockedEmail ? "opacity-70 cursor-not-allowed" : ""
                  }`}
                />
              </div>

              <div className="space-y-1.5">
                <label className={labelCls}>
                  Passwort
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={fieldCls}
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`${primaryBtn} mt-2 active:scale-[0.98]`}
              >
                {loading
                  ? "Wird geladen..."
                  : mode === "register"
                  ? "Testspieler-Konto erstellen"
                  : "Jetzt Einloggen"}
              </button>

              {/* Kleiner Link unten drunter */}
              <div className="pt-3 text-center border-t border-white/[0.06]">
                {mode === "login" ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("invite");
                      setError(null);
                      setInfo(null);
                    }}
                    className={linkBtn}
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
                    className={linkBtn}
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
        <div className="min-h-screen bg-[#05070f] flex items-center justify-center gap-3 text-sm text-slate-400">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/10 border-t-cyan-300" />
          Lade Login...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}