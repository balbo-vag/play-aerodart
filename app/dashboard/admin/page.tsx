"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import Sidebar from "@/components/Sidebar";
import { supabase } from "@/lib/supabase";

type InviteRow = {
  id: string;
  code: string;
  email: string | null;
  used_by: string | null;
  used_at: string | null;
  created_at: string;
};

export default function AdminPanelPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [invites, setInvites] = useState<InviteRow[]>([]);

  const [email, setEmail] = useState("");
  const [sendEmail, setSendEmail] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadInvites = async (accessToken: string) => {
    const res = await fetch("/api/admin/invites", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      setInvites(data.invites || []);
    }
  };

  useEffect(() => {
    async function init() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push("/login");
        return;
      }

      // Admin-Status prüfen
      const { data: profile } = await supabase
        .from("profiles")
        .select("is_admin")
        .eq("id", session.user.id)
        .single();

      if (!profile?.is_admin) {
        router.push("/dashboard");
        return;
      }

      setToken(session.access_token);
      await loadInvites(session.access_token);
      setLoading(false);
    }

    init();
  }, [router]);

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;

    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/invites", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: email.trim() || null,
          sendEmail: Boolean(email.trim() && sendEmail),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setFeedback({ type: "error", text: data.error || "Fehler beim Erstellen." });
      } else {
        setEmail("");
        await loadInvites(token);
        setFeedback({
          type: "success",
          text: data.emailSent
            ? `Code ${data.invite.code} erstellt & Einladung per E-Mail gesendet!`
            : `Code ${data.invite.code} erfolgreich erstellt!`,
        });
      }
    } catch {
      setFeedback({ type: "error", text: "Verbindungsfehler." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!token) return;
    const res = await fetch("/api/admin/invites", {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ id }),
    });

    if (res.ok) {
      setInvites((prev) => prev.filter((item) => item.id !== id));
    }
  };

  const copyLink = (invite: InviteRow) => {
    const url = `https://play.aerodart.de/login?code=${invite.code}`;
    navigator.clipboard.writeText(url);
    setCopiedId(invite.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070f]";

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-3 bg-[#05070f] text-sm text-slate-400">
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/10 border-t-cyan-300" />
        Prüfe Admin-Zugang...
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-[#05070f] font-sans text-slate-100 selection:bg-cyan-300 selection:text-slate-950">
      {/* Hintergrund: feines Raster + weicher Glow */}
      <div
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_70%_55%_at_50%_0%,black,transparent)]"
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute -top-40 left-1/3 h-[520px] w-[520px] rounded-full bg-indigo-600/20 blur-[160px]" aria-hidden="true" />

      <Sidebar />

      <main className="relative z-10 mx-auto max-w-5xl flex-1 space-y-6 p-6 pb-28 lg:ml-64 lg:p-10">
        {/* HEADER */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="border-b border-white/[0.06] pb-7"
        >
          <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/[0.05] text-xl ring-1 ring-inset ring-white/10">🛡️</span>
            <span>
              ADMIN PORTAL
            </span>
          </h1>
          <p className="mt-3 text-sm text-slate-400">
            Closed-Beta Einladungscodes generieren, per E-Mail versenden & verwalten
          </p>
        </motion.div>

        {/* NEUE EINLADUNG ERSTELLEN */}
        <section className="relative overflow-hidden rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl sm:p-8">
          <div className="relative space-y-5">
            <h2 className="text-base font-semibold text-white">
              Neue Einladung erstellen
            </h2>

            <form onSubmit={handleCreateInvite} className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="E-Mail des Testspielers (leer lassen für freien Code)"
                  className="flex-1 rounded-full border border-white/[0.08] bg-white/[0.04] px-5 py-3 text-sm text-white transition-colors placeholder:text-slate-600 focus:border-cyan-300/60 focus:bg-white/[0.06] focus:outline-none focus:ring-2 focus:ring-cyan-300/30"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className={`cursor-pointer rounded-full bg-white px-7 py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50 ${focusRing}`}
                >
                  {submitting ? "Wird erstellt..." : email.trim() && sendEmail ? "Code erstellen & mailen" : "Code generieren"}
                </button>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={sendEmail}
                  onChange={(e) => setSendEmail(e.target.checked)}
                  className="h-4 w-4 accent-cyan-300"
                />
                <span>Einladung direkt per E-Mail über no-reply@aerodart.de versenden (wenn E-Mail angegeben)</span>
              </label>
            </form>

            {feedback && (
              <div
                role="status"
                className={`rounded-2xl px-4 py-3 text-sm ring-1 ring-inset ${
                  feedback.type === "success"
                    ? "bg-emerald-400/10 text-emerald-200 ring-emerald-300/25"
                    : "bg-rose-400/10 text-rose-200 ring-rose-300/25"
                }`}
              >
                {feedback.text}
              </div>
            )}
          </div>
        </section>

        {/* LISTE ALLER CODES */}
        <section className="relative overflow-hidden rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl sm:p-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">
              Alle Einladungscodes ({invites.length})
            </h2>
          </div>

          {invites.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-white/[0.08] py-10 text-center text-sm text-slate-500">Noch keine Einladungscodes vorhanden.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] text-xs font-medium text-slate-500">
                    <th className="py-3 pr-4 font-medium">Code</th>
                    <th className="py-3 pr-4 font-medium">E-Mail</th>
                    <th className="py-3 pr-4 font-medium">Status</th>
                    <th className="py-3 pr-4 font-medium">Erstellt</th>
                    <th className="py-3 text-right font-medium">Aktionen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {invites.map((inv) => {
                    const isUsed = Boolean(inv.used_by);
                    return (
                      <tr key={inv.id} className="transition-colors hover:bg-white/[0.03]">
                        <td className="py-3.5 pr-4 font-mono text-xs font-semibold text-cyan-200">{inv.code}</td>
                        <td className="py-3.5 pr-4 text-slate-300">{inv.email || "— (Frei)"}</td>
                        <td className="py-3.5 pr-4">
                          {isUsed ? (
                            <span className="rounded-full bg-emerald-400/10 px-2.5 py-0.5 text-xs font-medium text-emerald-200 ring-1 ring-inset ring-emerald-300/25">
                              Eingelöst
                            </span>
                          ) : (
                            <span className="rounded-full bg-amber-400/10 px-2.5 py-0.5 text-xs font-medium text-amber-200 ring-1 ring-inset ring-amber-300/25">
                              Offen
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 pr-4 text-slate-500 tabular-nums">
                          {new Date(inv.created_at).toLocaleDateString("de-DE")}
                        </td>
                        <td className="py-3.5 text-right space-x-2 whitespace-nowrap">
                          {!isUsed && (
                            <>
                              <button
                                type="button"
                                onClick={() => copyLink(inv)}
                                className={`cursor-pointer rounded-full bg-white/[0.06] px-3.5 py-1.5 text-xs font-semibold text-slate-200 ring-1 ring-inset ring-white/10 transition-colors hover:bg-white/[0.12] hover:text-cyan-200 ${focusRing}`}
                              >
                                {copiedId === inv.id ? "✓ Kopiert" : "Link kopieren"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(inv.id)}
                                className={`cursor-pointer rounded-full bg-rose-400/10 px-3.5 py-1.5 text-xs font-semibold text-rose-200 ring-1 ring-inset ring-rose-300/25 transition-colors hover:bg-rose-400/20 ${focusRing}`}
                              >
                                Löschen
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}