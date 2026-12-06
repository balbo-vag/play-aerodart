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

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-white/10 bg-white/5 p-6">
      <h3 className="text-lg font-semibold text-white">Support-Ticket erstellen</h3>

      <div>
        <label className="mb-1 block text-xs uppercase text-gray-400">Kategorie</label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="w-full rounded-lg border border-white/10 bg-black/40 p-2.5 text-sm text-white"
        >
          <option value="Bug">Fehler / Bug melden</option>
          <option value="Feedback">Feedback & Ideen</option>
          <option value="Account">Account & Login</option>
          <option value="Sonstiges">Sonstiges</option>
        </select>
      </div>

      <div>
        <label className="mb-1 block text-xs uppercase text-gray-400">Betreff</label>
        <input
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Kurze Zusammenfassung..."
          className="w-full rounded-lg border border-white/10 bg-black/40 p-2.5 text-sm text-white"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs uppercase text-gray-400">Nachricht</label>
        <textarea
          required
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Beschreibe dein Anliegen..."
          className="w-full rounded-lg border border-white/10 bg-black/40 p-2.5 text-sm text-white"
        />
      </div>

      <button
        type="submit"
        disabled={status.type === "loading"}
        className="w-full rounded-lg bg-cyan-500 py-2.5 text-sm font-semibold text-black hover:bg-cyan-400 disabled:opacity-50"
      >
        {status.type === "loading" ? "Wird gesendet..." : "Ticket absenden"}
      </button>

      {status.text && (
        <p className={`text-sm ${status.type === "success" ? "text-emerald-400" : "text-red-400"}`}>
          {status.text}
        </p>
      )}
    </form>
  );
}