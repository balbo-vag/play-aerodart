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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#02030a] font-mono text-xs uppercase tracking-[0.3em] text-slate-300">
        Prüfe Admin-Zugang...
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-[#02030a] font-sans text-slate-100 selection:bg-cyan-400 selection:text-black">
      <Sidebar />

      <main className="relative z-10 mx-auto max-w-5xl flex-1 space-y-7 p-6 pb-28 lg:ml-64 lg:p-10">
        {/* HEADER */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="border-b border-white/[0.08] pb-6"
        >
          <h1 className="flex items-center gap-3 font-mono text-3xl font-black tracking-tight text-white">
            <span>🛡️</span>
            <span className="bg-gradient-to-r from-white via-cyan-300 to-white bg-clip-text text-transparent">
              ADMIN PORTAL
            </span>
          </h1>
          <p className="mt-1 font-mono text-xs text-slate-400">
            Closed-Beta Einladungscodes generieren, per E-Mail versenden & verwalten
          </p>
        </motion.div>

        {/* NEUE EINLADUNG ERSTELLEN */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-white/[0.12] via-white/[0.03] to-cyan-500/20 p-px shadow-xl">
          <div className="relative space-y-5 rounded-[1.45rem] bg-[#070b14]/95 p-6 backdrop-blur-2xl">
            <h2 className="font-mono text-sm font-bold uppercase tracking-[0.16em] text-cyan-300">
              Neue Einladung erstellen
            </h2>

            <form onSubmit={handleCreateInvite} className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="E-Mail des Testspielers (leer lassen für freien Code)"
                  className="flex-1 rounded-xl border border-white/[0.1] bg-black/40 px-4 py-3 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="cursor-pointer rounded-xl bg-cyan-400 px-6 py-3 font-mono text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_0_24px_rgba(34,211,238,0.35)] hover:bg-cyan-300 disabled:opacity-50"
                >
                  {submitting ? "Wird erstellt..." : email.trim() && sendEmail ? "Code erstellen & mailen" : "Code generieren"}
                </button>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={sendEmail}
                  onChange={(e) => setSendEmail(e.target.checked)}
                  className="h-4 w-4 accent-cyan-400"
                />
                <span>Einladung direkt per E-Mail über no-reply@aerodart.de versenden (wenn E-Mail angegeben)</span>
              </label>
            </form>

            {feedback && (
              <div
                className={`rounded-xl border p-3 font-mono text-xs ${
                  feedback.type === "success"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border-rose-500/30 bg-rose-500/10 text-rose-400"
                }`}
              >
                {feedback.text}
              </div>
            )}
          </div>
        </section>

        {/* LISTE ALLER CODES */}
        <section className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#070b14]/95 p-6 backdrop-blur-2xl space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-mono text-sm font-bold uppercase tracking-[0.16em] text-cyan-300">
              Alle Einladungscodes ({invites.length})
            </h2>
          </div>

          {invites.length === 0 ? (
            <p className="font-mono text-xs text-slate-500">Noch keine Einladungscodes vorhanden.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[10px] uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-4">Code</th>
                    <th className="py-3 pr-4">E-Mail</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3 pr-4">Erstellt</th>
                    <th className="py-3 text-right">Aktionen</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {invites.map((inv) => {
                    const isUsed = Boolean(inv.used_by);
                    return (
                      <tr key={inv.id} className="hover:bg-white/[0.02]">
                        <td className="py-3 pr-4 font-bold text-cyan-300">{inv.code}</td>
                        <td className="py-3 pr-4 text-slate-300">{inv.email || "— (Frei)"}</td>
                        <td className="py-3 pr-4">
                          {isUsed ? (
                            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] text-emerald-300">
                              Eingelöst
                            </span>
                          ) : (
                            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[10px] text-amber-300">
                              Offen
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-slate-500">
                          {new Date(inv.created_at).toLocaleDateString("de-DE")}
                        </td>
                        <td className="py-3 text-right space-x-2 whitespace-nowrap">
                          {!isUsed && (
                            <>
                              <button
                                type="button"
                                onClick={() => copyLink(inv)}
                                className="cursor-pointer rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] text-slate-200 hover:border-cyan-400/40 hover:text-cyan-300"
                              >
                                {copiedId === inv.id ? "✓ Kopiert" : "Link kopieren"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(inv.id)}
                                className="cursor-pointer rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[10px] text-rose-400 hover:bg-rose-500/20"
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