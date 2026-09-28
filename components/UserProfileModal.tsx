"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter } from "next/navigation";

interface UserProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  user?: any;          // Optional gemacht, um Fehler in anderen Seiten zu verhindern
  currentUserId?: string; // Optional gemacht
}

export function UserProfileModal({ isOpen, onClose, user }: UserProfileModalProps) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [elo, setElo] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen) {
      async function fetchProfile() {
        // Falls ein spezifisches user-Objekt übergeben wurde, nutzen wir dessen ID, sonst die Session
        const targetUserId = user?.id;
        
        if (targetUserId) {
          setEmail(user.email || "");
          setUsername(user.username || "");
          setElo(user.elo || 0);
        } else {
          const { data: { session } } = await supabase.auth.getSession();
          if (session && session.user) {
            setEmail(session.user.email || "");
            const { data } = await supabase
              .from("profiles")
              .select("username, elo")
              .eq("id", session.user.id)
              .maybeSingle();

            if (data) {
              setUsername(data.username || "");
              setElo(data.elo || 0);
            }
          }
        }
      }
      fetchProfile();
    }
  }, [isOpen, user]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { data: { session } } = await supabase.auth.getSession();
    if (session && session.user) {
      await supabase
        .from("profiles")
        .update({ username })
        .eq("id", session.user.id);
    }
    setSaving(false);
    onClose();
    window.location.reload();
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
      <div className="bg-[#070913] border border-white/15 rounded-3xl p-6 sm:p-8 w-full max-w-md space-y-6 shadow-2xl relative">
        
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <h3 className="text-lg font-bold text-white">Spielerprofil</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white text-sm font-mono">
            ✕
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-mono text-slate-400 mb-1">E-Mail</label>
            <input 
              type="text" 
              value={email} 
              disabled 
              className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 text-slate-400 text-xs font-mono cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-slate-400 mb-1">Benutzername (Anzeigename)</label>
            <input 
              type="text" 
              value={username} 
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Dein Spielername"
              className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 text-white text-xs focus:outline-none focus:border-cyan-400 transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-slate-400 mb-1">Aktuelles Elo-Rating</label>
            <input 
              type="text" 
              value={elo} 
              disabled 
              className="w-full px-4 py-3 rounded-2xl bg-white/5 border border-white/10 text-cyan-300 text-xs font-mono font-bold cursor-not-allowed"
            />
          </div>

          <div className="pt-4 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs font-bold hover:bg-rose-500/20 transition-all"
            >
              Abmelden
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-3 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 text-black font-bold text-xs hover:opacity-90 transition-all shadow-[0_0_20px_rgba(34,211,238,0.3)]"
            >
              {saving ? "Speichere..." : "Änderungen speichern"}
            </button>
          </div>
        </form>

      </div>
    </div>
  );
}

export default UserProfileModal;