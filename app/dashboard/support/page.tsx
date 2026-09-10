"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import Sidebar from "@/components/Sidebar";

export default function SupportPage() {
  const router = useRouter();
  const [userName, setUserName] = useState("tim");
  const [userEmail, setUserEmail] = useState("ptim@mgr.aerodart.de");
  
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState("Allgemein");
  const [isSending, setIsSending] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const localAuth = localStorage.getItem("aerodart_profile") || localStorage.getItem("aerodart_user");
    if (localAuth) {
      try {
        const parsed = JSON.parse(localAuth);
        if (parsed.name) setUserName(parsed.name);
        if (parsed.email) setUserEmail(parsed.email);
      } catch (e) {}
    }
  }, []);

  const handleSendTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!subject.trim() || !message.trim()) {
      setErrorMsg("Bitte fülle Betreff und Nachricht aus.");
      return;
    }

    setIsSending(true);

    try {
      // Wir nutzen Web3Forms (Kostenlos, kein npm install nötig, leitet direkt an deine E-Mail weiter)
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // Trage hier deinen kostenlosen Access-Key von https://web3forms.com ein (dauert 1 Minute zu erstellen)
          access_key: "DEIN_WEB3FORMS_ACCESS_KEY_HIER_EINTRAGEN", 
          subject: `[AeroDart Ticket - ${category}] ${subject}`,
          from_name: userName,
          replyto: userEmail,
          message: `Kategorie: ${category}\nAbsender: ${userName} (${userEmail})\n\nNachricht:\n${message}`,
        }),
      });

      const result = await response.json();

      if (result.success) {
        setSuccessMsg("Dein Support-Ticket wurde erfolgreich abgesendet! Wir melden uns in Kürze per E-Mail.");
        setSubject("");
        setMessage("");
      } else {
        setErrorMsg("Fehler beim Senden. Bitte versuche es später noch einmal.");
      }
    } catch (err) {
      setErrorMsg("Netzwerkfehler. Bitte überprüfe deine Verbindung.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950/40 to-slate-900 text-slate-100 font-sans pb-32">
      <Sidebar />

      <header className="px-6 py-4 flex items-center justify-between border-b border-white/10 bg-slate-950/60 sticky top-0 z-40 backdrop-blur-xl">
        <div className="flex items-center cursor-pointer" onClick={() => router.push("/dashboard")}>
          <img src="/logo.png" alt="AeroDart Logo" className="h-10 w-auto object-contain drop-shadow-[0_0_10px_rgba(168,85,247,0.4)]" />
        </div>
        <button onClick={() => router.push("/dashboard")} className="text-xs font-mono font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 px-3.5 py-2 rounded-2xl hover:bg-cyan-500/20 transition-all shadow-lg">
          ← Dashboard
        </button>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <div>
          <h1 className="text-3xl font-black text-white tracking-wide">AeroDart Support</h1>
          <p className="text-xs text-slate-400 mt-1">Erstelle ein Support-Ticket. Unser Team antwortet direkt an deine E-Mail-Adresse.</p>
        </div>

        <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl">
          <form onSubmit={handleSendTicket} className="space-y-5">
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-mono text-slate-400">Dein Name</label>
                <input
                  type="text"
                  value={userName}
                  disabled
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-400 cursor-not-allowed"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-mono text-slate-400">Deine E-Mail-Adresse</label>
                <input
                  type="email"
                  value={userEmail}
                  disabled
                  className="w-full bg-black/50 border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-slate-400 cursor-not-allowed"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-mono text-slate-400">Kategorie</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 cursor-pointer"
              >
                <option value="Allgemein" className="bg-slate-900">Allgemeine Frage</option>
                <option value="Bug" className="bg-slate-900">Bug / Fehler melden</option>
                <option value="Account" className="bg-slate-900">Account & Login</option>
                <option value="Feature" className="bg-slate-900">Feature-Wunsch</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-mono text-slate-400">Betreff</label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Kurze Beschreibung des Anliegens..."
                className="w-full bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-mono text-slate-400">Nachricht</label>
              <textarea
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Beschreibe dein Problem oder dein Anliegen so detailliert wie möglich..."
                className="w-full bg-black/40 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400 resize-none"
              />
            </div>

            {errorMsg && <p className="text-xs text-rose-400 font-medium">{errorMsg}</p>}
            {successMsg && <p className="text-xs text-emerald-400 font-medium">{successMsg}</p>}

            <button
              type="submit"
              disabled={isSending}
              className="w-full py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-lg transition-all disabled:opacity-50"
            >
              {isSending ? "Ticket wird gesendet..." : "Support-Ticket absenden ✉️"}
            </button>

          </form>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
