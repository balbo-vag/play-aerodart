"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { supabase } from "@/lib/supabase";

interface Board {
  id: string;
  user_id?: string;
  name: string;
  is_active: boolean;
  local_url?: string;
  created_at?: string;
}

const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: "⚡" },
  { label: "Online Match", href: "/dashboard/online", icon: "🎯" },
  { label: "AeroFLY Setup", href: "/dashboard/fly", icon: "📡" },
  { label: "Boards", href: "/dashboard/boards", icon: "📺" },
  { label: "Statistiken", href: "/dashboard/stats", icon: "📊" },
];

function Backdrop() {
  return (
    <>
      <style>{`
        @keyframes bd-aurora { 0%,100% { transform: translate(0,0) scale(1) } 33% { transform: translate(50px,-30px) scale(1.12) } 66% { transform: translate(-40px,25px) scale(.95) } }
        @keyframes bd-shimmer { to { background-position: 200% center } }
        @keyframes bd-ping { 0% { transform: scale(1); opacity: .7 } 100% { transform: scale(2.6); opacity: 0 } }
        .bd-card::before {
          content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
          background: radial-gradient(340px circle at var(--mx,50%) var(--my,50%), rgba(34,211,238,.16), transparent 60%);
          opacity: 0; transition: opacity .3s;
        }
        .bd-card:hover::before { opacity: 1 }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important }
        }
      `}</style>
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(148,163,184,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.08) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse at 50% 0%, black 20%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 0%, black 20%, transparent 75%)",
        }}
      />
      <div className="pointer-events-none absolute -top-40 left-1/4 h-[680px] w-[680px] rounded-full bg-cyan-500/15 blur-[170px]" style={{ animation: "bd-aurora 20s ease-in-out infinite" }} />
      <div className="pointer-events-none absolute right-[-10%] top-1/4 h-[620px] w-[620px] rounded-full bg-indigo-600/15 blur-[170px]" style={{ animation: "bd-aurora 25s ease-in-out infinite reverse" }} />
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,.6) 100%)" }} />
    </>
  );
}

function PermanentSidebar({ userEmail }: { userEmail?: string }) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  return (
    <aside className="sticky top-0 z-20 flex h-screen w-64 shrink-0 flex-col justify-between border-r border-white/[0.08] bg-[#040711]/95 p-5 backdrop-blur-2xl">
      <div>
        <Link href="/dashboard" className="mb-8 flex items-center gap-3 px-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl border border-cyan-400/30 bg-cyan-500/10 font-mono text-base font-black text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.2)]">
            A
          </div>
          <div>
            <div className="font-mono text-sm font-black tracking-wider text-white">
              AERODART <span className="text-cyan-400">FLY</span>
            </div>
            <div className="font-mono text-[10px] text-slate-500">AUTOSCORING OS</div>
          </div>
        </Link>

        <nav className="space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs font-semibold transition-all ${
                  active
                    ? "border border-cyan-400/30 bg-cyan-500/15 text-cyan-300 shadow-[0_0_20px_rgba(34,211,238,0.15)]"
                    : "border border-transparent text-slate-400 hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                <span className="text-sm">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3 border-t border-white/[0.08] pt-4">
        {userEmail && (
          <div className="truncate px-2 font-mono text-[11px] text-slate-400" title={userEmail}>
            {userEmail}
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full cursor-pointer rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-left font-mono text-xs font-semibold text-slate-300 transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
        >
          Abmelden
        </button>
      </div>
    </aside>
  );
}

export default function BoardsPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState<string | undefined>(undefined);
  const [boards, setBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [showCreateForm, setShowCreateForm] = useState<boolean>(false);
  const [newBoardId, setNewBoardId] = useState<string>("");
  const [newBoardName, setNewBoardName] = useState<string>("");
  const [newLocalUrl, setNewLocalUrl] = useState<string>("http://localhost:1420/");
  const [savingNew, setSavingNew] = useState<boolean>(false);

  const [editingBoardOriginalId, setEditingBoardOriginalId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string>("");
  const [editName, setEditName] = useState<string>("");
  const [editLocalUrl, setEditLocalUrl] = useState<string>("");
  const [editIsActive, setEditIsActive] = useState<boolean>(true);
  const [savingEdit, setSavingEdit] = useState<boolean>(false);

  useEffect(() => {
    async function init() {
      setLoading(true);
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const currentUser = session?.user;
      if (!currentUser) {
        router.push("/login");
        return;
      }

      setUserId(currentUser.id);
      setUserEmail(currentUser.email);
      setNewBoardId(currentUser.id);
      await fetchBoards(currentUser.id);
      setLoading(false);
    }

    init();
  }, [router]);

  async function fetchBoards(uid: string) {
    const { data, error } = await supabase
      .from("boards")
      .select("*")
      .eq("user_id", uid)
      .order("created_at", { ascending: false });

    if (error) {
      setStatusMsg({ type: "err", text: `Fehler beim Laden: ${error.message}` });
      return;
    }

    if (!data || data.length === 0) {
      const { data: deviceData } = await supabase
        .from("aerofly_devices")
        .select("*")
        .eq("user_id", uid)
        .maybeSingle();

      if (deviceData) {
        const syncedBoard: Board = {
          id: deviceData.id || uid,
          user_id: uid,
          name: deviceData.device_name || "AeroFLY Board #1",
          is_active: deviceData.is_online ?? true,
          local_url: "http://localhost:1420/",
        };
        await supabase.from("boards").upsert(syncedBoard);
        setBoards([syncedBoard]);
        return;
      }
    }

    setBoards(data || []);
  }

  const handleCardMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  const handleCopyId = async (id: string) => {
    await navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCreateBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId) return;

    const cleanedId = newBoardId.trim() || crypto.randomUUID();
    const cleanedName = newBoardName.trim() || "Mein AeroFLY Board";
    const cleanedUrl = newLocalUrl.trim() || "http://localhost:1420/";

    setSavingNew(true);
    setStatusMsg(null);

    const { error } = await supabase.from("boards").insert({
      id: cleanedId,
      user_id: userId,
      name: cleanedName,
      local_url: cleanedUrl,
      is_active: true,
    });

    setSavingNew(false);

    if (error) {
      setStatusMsg({ type: "err", text: `Speichern fehlgeschlagen: ${error.message}` });
      return;
    }

    setNewBoardName("");
    setNewBoardId(crypto.randomUUID());
    setShowCreateForm(false);
    setStatusMsg({ type: "ok", text: "Board erfolgreich registriert!" });
    await fetchBoards(userId);
  };

  const startEditing = (board: Board) => {
    setEditingBoardOriginalId(board.id);
    setEditId(board.id);
    setEditName(board.name);
    setEditLocalUrl(board.local_url || "http://localhost:1420/");
    setEditIsActive(board.is_active);
    setStatusMsg(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !editingBoardOriginalId) return;

    const cleanedId = editId.trim();
    const cleanedName = editName.trim();
    const cleanedUrl = editLocalUrl.trim() || "http://localhost:1420/";

    if (!cleanedId || !cleanedName) {
      setStatusMsg({ type: "err", text: "Board-ID und Name dürfen nicht leer sein." });
      return;
    }

    setSavingEdit(true);
    setStatusMsg(null);

    const { error } = await supabase
      .from("boards")
      .update({
        id: cleanedId,
        name: cleanedName,
        local_url: cleanedUrl,
        is_active: editIsActive,
      })
      .eq("id", editingBoardOriginalId)
      .eq("user_id", userId);

    setSavingEdit(false);

    if (error) {
      setStatusMsg({ type: "err", text: `Änderung fehlgeschlagen: ${error.message}` });
      return;
    }

    setEditingBoardOriginalId(null);
    setStatusMsg({ type: "ok", text: "Board-Daten aktualisiert." });
    await fetchBoards(userId);
  };

  const handleDeleteBoard = async (boardId: string) => {
    if (!userId) return;
    const { error } = await supabase
      .from("boards")
      .delete()
      .eq("id", boardId)
      .eq("user_id", userId);

    if (error) {
      setStatusMsg({ type: "err", text: `Löschen fehlgeschlagen: ${error.message}` });
      return;
    }

    setStatusMsg({ type: "ok", text: "Board entfernt." });
    await fetchBoards(userId);
  };

  const activeCount = boards.filter((b) => b.is_active).length;

  return (
    <div className="flex min-h-screen bg-[#02030a] text-white selection:bg-cyan-400 selection:text-black">
      {/* Dauerhaft sichtbare linke Sidebar */}
      <PermanentSidebar userEmail={userEmail} />

      {/* Hauptbereich */}
      <main className="relative flex-1 overflow-x-hidden p-6 lg:p-10">
        <Backdrop />

        {loading ? (
          <div className="relative z-10 flex h-[70vh] flex-col items-center justify-center gap-4">
            <div className="relative h-12 w-12">
              <span className="absolute inset-0 animate-ping rounded-full bg-cyan-400/30" />
              <span className="absolute inset-2 animate-spin rounded-full border-2 border-cyan-400/20 border-t-cyan-300" />
            </div>
            <span className="font-mono text-xs uppercase tracking-[0.3em] text-cyan-300">Lade Boards...</span>
          </div>
        ) : (
          <div className="relative z-10 mx-auto max-w-6xl">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
              className="mb-8 flex flex-col gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-300 backdrop-blur-xl">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-cyan-400" style={{ animation: "bd-ping 1.8s ease-out infinite" }} />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-300" />
                  </span>
                  AeroFLY Systeme
                </div>
                <h1 className="text-3xl font-black tracking-tight text-white lg:text-4xl">
                  Board{" "}
                  <span
                    className="bg-clip-text text-transparent"
                    style={{
                      backgroundImage: "linear-gradient(90deg,#67e8f9,#3b82f6,#a78bfa,#67e8f9)",
                      backgroundSize: "200% auto",
                      animation: "bd-shimmer 6s linear infinite",
                    }}
                  >
                    Übersicht
                  </span>
                </h1>
                <p className="text-xs text-slate-400 lg:text-sm">
                  Verwalte deine registrierten AeroFLY-Boards, passe Board-ID & Namen an und starte die lokale Steuerung.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
                <div className="hidden items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2.5 font-mono text-[11px] backdrop-blur-xl md:flex">
                  <span className="text-slate-400">
                    Boards <strong className="text-white tabular-nums">{boards.length}</strong>
                  </span>
                  <span className="h-4 w-px bg-white/10" />
                  <span className="text-slate-400">
                    Aktiv <strong className="text-emerald-400 tabular-nums">{activeCount}</strong>
                  </span>
                </div>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowCreateForm((prev) => !prev)}
                  className="cursor-pointer rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.25)] transition-all hover:shadow-[0_0_30px_rgba(34,211,238,0.45)]"
                >
                  {showCreateForm ? "✕ Schließen" : "+ Board registrieren"}
                </motion.button>
              </div>
            </motion.div>

            {statusMsg && (
              <div
                className={`mb-6 rounded-2xl border px-4 py-3 font-mono text-xs ${
                  statusMsg.type === "ok"
                    ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                    : "border-rose-500/30 bg-rose-500/10 text-rose-300"
                }`}
              >
                {statusMsg.text}
              </div>
            )}

            {showCreateForm && (
              <motion.form
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                onSubmit={handleCreateBoard}
                className="mb-8 rounded-3xl border border-cyan-500/30 bg-[#070b14]/90 p-6 shadow-2xl backdrop-blur-2xl"
              >
                <h2 className="mb-4 font-mono text-xs font-bold uppercase tracking-widest text-cyan-300">
                  Neues AeroFLY-Board hinzufügen
                </h2>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block font-mono text-[11px] text-slate-400">Board Name</label>
                    <input
                      type="text"
                      required
                      value={newBoardName}
                      onChange={(e) => setNewBoardName(e.target.value)}
                      placeholder="z.B. Wohnzimmer Board"
                      className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 text-xs text-white outline-none focus:border-cyan-400"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block font-mono text-[11px] text-slate-400">Board ID (Kopplungs-ID)</label>
                    <input
                      type="text"
                      required
                      value={newBoardId}
                      onChange={(e) => setNewBoardId(e.target.value)}
                      placeholder="z.B. 8d61f8c0-..."
                      className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 font-mono text-xs text-white outline-none focus:border-cyan-400"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block font-mono text-[11px] text-slate-400">Lokale Steuerungs-URL</label>
                    <input
                      type="text"
                      value={newLocalUrl}
                      onChange={(e) => setNewLocalUrl(e.target.value)}
                      placeholder="http://localhost:1420/"
                      className="w-full rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 font-mono text-xs text-white outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>

                <div className="mt-4 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10"
                  >
                    Abbrechen
                  </button>
                  <button
                    type="submit"
                    disabled={savingNew}
                    className="cursor-pointer rounded-xl bg-cyan-400 px-5 py-2 text-xs font-extrabold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"
                  >
                    {savingNew ? "Speichere..." : "Board speichern"}
                  </button>
                </div>
              </motion.form>
            )}

            {boards.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mx-auto mt-12 max-w-lg rounded-3xl border border-dashed border-white/[0.12] bg-white/[0.03] p-12 text-center backdrop-blur-2xl"
              >
                <div className="mb-3 text-4xl">📺</div>
                <h3 className="mb-1 text-lg font-bold text-white">Noch kein Board registriert</h3>
                <p className="mb-6 text-xs text-slate-400">
                  Registriere jetzt dein AeroFLY-System, um deine Board-ID zu verwalten und dich direkt zu verbinden.
                </p>
                <button
                  type="button"
                  onClick={() => setShowCreateForm(true)}
                  className="cursor-pointer rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 px-5 py-2.5 text-xs font-extrabold text-slate-950"
                >
                  + Erstes Board registrieren
                </button>
              </motion.div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {boards.map((board, i) => {
                  const isEditing = editingBoardOriginalId === board.id;

                  return (
                    <motion.div
                      key={board.id}
                      initial={{ opacity: 0, y: 24 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.07 * i, duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                      whileHover={isEditing ? undefined : { y: -4 }}
                      onMouseMove={handleCardMove}
                      className={`bd-card group relative flex flex-col justify-between overflow-hidden rounded-3xl border p-6 shadow-xl backdrop-blur-2xl transition-colors duration-300 ${
                        board.is_active
                          ? "border-white/[0.1] bg-white/[0.04] hover:border-cyan-400/40"
                          : "border-white/[0.06] bg-white/[0.02] hover:border-white/15"
                      }`}
                    >
                      <span className="pointer-events-none absolute -right-2 -top-4 select-none text-7xl font-black text-white/[0.03] transition-colors group-hover:text-cyan-300/[0.07]">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={`absolute inset-y-0 left-0 w-1 ${
                          board.is_active ? "bg-gradient-to-b from-emerald-300 to-cyan-500" : "bg-slate-700"
                        }`}
                      />

                      {isEditing ? (
                        <form onSubmit={handleSaveEdit} className="relative space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                              Board bearbeiten
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteBoard(board.id)}
                              className="cursor-pointer font-mono text-[10px] text-rose-400 hover:underline"
                            >
                              Löschen
                            </button>
                          </div>

                          <div>
                            <label className="mb-1 block font-mono text-[10px] text-slate-400">Name</label>
                            <input
                              type="text"
                              required
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 text-xs text-white outline-none focus:border-cyan-400"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block font-mono text-[10px] text-slate-400">Board ID</label>
                            <input
                              type="text"
                              required
                              value={editId}
                              onChange={(e) => setEditId(e.target.value)}
                              className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 font-mono text-xs text-white outline-none focus:border-cyan-400"
                            />
                          </div>

                          <div>
                            <label className="mb-1 block font-mono text-[10px] text-slate-400">Lokale URL</label>
                            <input
                              type="text"
                              value={editLocalUrl}
                              onChange={(e) => setEditLocalUrl(e.target.value)}
                              className="w-full rounded-xl border border-white/15 bg-black/60 px-3 py-2 font-mono text-xs text-white outline-none focus:border-cyan-400"
                            />
                          </div>

                          <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs text-slate-300">
                            <input
                              type="checkbox"
                              checked={editIsActive}
                              onChange={(e) => setEditIsActive(e.target.checked)}
                              className="h-4 w-4 accent-cyan-400"
                            />
                            Board ist aktiv (online)
                          </label>

                          <div className="flex justify-end gap-2 border-t border-white/10 pt-3">
                            <button
                              type="button"
                              onClick={() => setEditingBoardOriginalId(null)}
                              className="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-300 hover:bg-white/10"
                            >
                              Abbrechen
                            </button>
                            <button
                              type="submit"
                              disabled={savingEdit}
                              className="cursor-pointer rounded-xl bg-cyan-400 px-4 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-cyan-300 disabled:opacity-50"
                            >
                              {savingEdit ? "..." : "Speichern"}
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <div className="relative">
                            <div className="mb-4 flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border border-cyan-500/25 bg-cyan-500/10 text-lg text-cyan-400 shadow-[0_0_22px_rgba(34,211,238,0.15)] transition-transform duration-300 group-hover:scale-110">
                                  📺
                                </div>
                                <div className="min-w-0">
                                  <h3 className="text-base font-bold text-white transition-colors group-hover:text-cyan-300">
                                    {board.name}
                                  </h3>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyId(board.id)}
                                    title="Board-ID kopieren"
                                    className="mt-0.5 flex max-w-[190px] cursor-pointer items-center gap-1.5 truncate font-mono text-[10px] text-slate-400 hover:text-cyan-300"
                                  >
                                    <span className="truncate">ID: {board.id}</span>
                                    <span className="shrink-0 text-[9px] text-cyan-400">
                                      {copiedId === board.id ? "✓" : "📋"}
                                    </span>
                                  </button>
                                </div>
                              </div>

                              <span
                                className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${
                                  board.is_active
                                    ? "border border-emerald-500/30 bg-emerald-500/15 text-emerald-400 shadow-[0_0_18px_rgba(52,211,153,0.2)]"
                                    : "border border-slate-700/50 bg-slate-800/80 text-slate-500"
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    board.is_active ? "animate-pulse bg-emerald-400 shadow-[0_0_8px_#34d399]" : "bg-slate-500"
                                  }`}
                                />
                                {board.is_active ? "Aktiv" : "Offline"}
                              </span>
                            </div>
                          </div>

                          <div className="relative mt-4 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-5">
                            <button
                              type="button"
                              onClick={() => startEditing(board)}
                              className="cursor-pointer rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-cyan-400/40 hover:text-white"
                            >
                              ✏️ Bearbeiten
                            </button>

                            {board.is_active ? (
                              <a
                                href={board.local_url || "http://localhost:1420/"}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group/btn relative flex items-center gap-1.5 overflow-hidden rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-[0_0_20px_rgba(34,211,238,0.3)] transition-shadow hover:shadow-[0_0_32px_rgba(34,211,238,0.55)]"
                              >
                                <span className="relative z-10">Lokal öffnen ↗</span>
                                <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/40 to-transparent transition-transform duration-700 group-hover/btn:translate-x-full" />
                              </a>
                            ) : (
                              <button
                                disabled
                                className="cursor-not-allowed rounded-xl border border-white/5 bg-white/5 px-4 py-2 text-xs font-bold text-slate-600"
                              >
                                Offline
                              </button>
                            )}
                          </div>
                        </>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}