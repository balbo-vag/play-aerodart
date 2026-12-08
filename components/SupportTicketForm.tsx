"use client";

import { useState } from "react";

export default function SupportTicketForm({ userEmail = "", userName = "" }: { userEmail?: string; userName?: string }) {
  const [category, setCategory] = useState("Bug");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<{ type: "idle" | "loading" | "success" | "error"; text?: string }>({
    type: "idle",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus({ type: "loading" });

    try {
      const res = await fetch("/api/support/ticket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: userName,
          email: userEmail,
          category,
          subject,
          message,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setStatus({ type: "error", text: data.message || "Fehler beim Senden." });
        return;
      }

      setStatus({ type: "success", text: "Dein Ticket wurde erfolgreich gesendet." });
      setSubject("");
      setMessage("");
    } catch {
      setStatus({ type: "error", text: "Verbindungsfehler. Bitte versuche es erneut." });
    }
  }

  const focusRing =
    "focus-visible:outline-none focus-visible:border-cyan-300/60 focus-visible:ring-2 focus-visible:ring-cyan-300/30";
  const fieldCls = `w-full rounded-2xl border border-white/[0.08] bg-white/[0.04] px-4 py-3 text-sm text-white transition-colors placeholder:text-slate-600 focus:bg-white/[0.06] ${focusRing}`;
  const labelCls = "mb-1.5 block text-xs font-medium text-slate-400";

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl sm:p-8"
    >
      <h3 className="text-lg font-semibold tracking-tight text-white">Support-Ticket erstellen</h3>

      <div>
        <label className={labelCls}>Kategorie</label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className={`${fieldCls} cursor-pointer [color-scheme:dark]`}
        >
          <option value="Bug" className="bg-[#0a0e1a] text-white">Fehler / Bug melden</option>
          <option value="Feedback" className="bg-[#0a0e1a] text-white">Feedback & Ideen</option>
          <option value="Account" className="bg-[#0a0e1a] text-white">Account & Login</option>
          <option value="Sonstiges" className="bg-[#0a0e1a] text-white">Sonstiges</option>
        </select>
      </div>

      <div>
        <label className={labelCls}>Betreff</label>
        <input
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Kurze Zusammenfassung..."
          className={fieldCls}
        />
      </div>

      <div>
        <label className={labelCls}>Nachricht</label>
        <textarea
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Beschreibe dein Anliegen..."
          className={`${fieldCls} resize-y`}
        />
      </div>

      <button
        type="submit"
        disabled={status.type === "loading"}
        className="w-full cursor-pointer rounded-full bg-white py-3 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0e1a] disabled:cursor-not-allowed disabled:opacity-50"
      >
        {status.type === "loading" ? "Wird gesendet..." : "Ticket absenden"}
      </button>

      {status.text && (
        <p
          role="status"
          className={`rounded-2xl px-4 py-3 text-sm ring-1 ring-inset ${
            status.type === "success"
              ? "bg-emerald-400/10 text-emerald-200 ring-emerald-300/25"
              : "bg-rose-400/10 text-rose-200 ring-rose-300/25"
          }`}
        >
          {status.text}
        </p>
      )}
    </form>
  );
}