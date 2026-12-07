"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Sidebar from "@/components/Sidebar";
import BottomNav from "@/components/BottomNav";
import { supabase } from "@/lib/supabase";

interface Board {
  id: string;
  user_id?: string;
  name: string;
  is_active: boolean;
  local_url?: string;
  created_at?: string;
}

function Backdrop() {
  return (
    <>
      <style>{`
        .bd-card::before {
          content: ""; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
          background: radial-gradient(340px circle at var(--mx,50%) var(--my,50%), rgba(103,232,249,.10), transparent 60%);
          opacity: 0; transition: opacity .3s;
        }
        .bd-card:hover::before { opacity: 1 }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important }
        }
      `}</style>
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse 70% 55% at 50% 0%, black, transparent)",
          WebkitMaskImage: "radial-gradient(ellipse 70% 55% at 50% 0%, black, transparent)",
        }}
      />
      <div className="pointer-events-none absolute -top-40 left-1/3 h-[520px] w-[520px] rounded-full bg-indigo-600/20 blur-[160px]" />
    </>
  );
}

export default function BoardsPage() {
  const router = useRouter();
  const [userId, setUserId] = useState<string | null>(null);
  const [boards, setBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Neues Board registrieren
  const [showCreateForm, setShowCreateForm] = useState<boolean>(false);
  const [newBoardId, setNewBoardId] = useState<string>("");
  const [newBoardName, setNewBoardName] = useState<string>("");
  const [newLocalUrl, setNewLocalUrl] = useState<string>("http://localhost:1420/");
  const [savingNew, setSavingNew] = useState<boolean>(false);

  // Bestehendes Board bearbeiten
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

    // Falls noch kein Eintrag in "boards" existiert, aus "aerofly_devices" synchronisieren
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

  const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070f]";
  const fieldCls =
    "w-full rounded-2xl border border-white/[0.08] bg-white/[0.04] px-4 py-2.5 text-sm text-white outline-none transition-colors placeholder:text-slate-600 focus:border-cyan-300/60 focus:bg-white/[0.06] focus:ring-2 focus:ring-cyan-300/30";
  const labelCls = "mb-1.5 block text-xs font-medium text-slate-400";

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#05070f] pb-36 font-sans text-white selection:bg-cyan-300 selection:text-slate-950 lg:pl-64">
      <Backdrop />

      {/* Deine originale Sidebar */}
      <Sidebar />

      <main className="relative z-10 mx-auto max-w-6xl px-6 py-10">
        {loading ? (
          <div className="flex min-h-[65vh] flex-col items-center justify-center gap-4">
            <span className="h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-cyan-300" />
            <span className="text-sm text-slate-400">Lade Boards...</span>
          </div>
        ) : (
          <>
            {/* Header */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="mb-8 flex flex-col gap-5 border-b border-white/[0.06] pb-7 sm:flex-row sm:items-end sm:justify-between"
            >
              <div className="space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-slate-300 ring-1 ring-inset ring-white/10">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
                  AeroFLY Systeme
                </div>

                <h1 className="text-3xl font-semibold tracking-tight text-white lg:text-4xl">
                  Board Übersicht
                </h1>

                <p className="max-w-xl text-sm leading-relaxed text-slate-400">
                  Verwalte deine registrierten AeroFLY-Boards, ändere Board-ID & Namen und verbinde dich direkt.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
                <div className="hidden items-center gap-4 rounded-full border border-white/[0.08] bg-[#0a0e1a]/80 px-5 py-2.5 text-xs backdrop-blur-2xl md:flex">
                  <span className="text-slate-400">
                    Boards <strong className="ml-1 text-sm font-semibold text-white tabular-nums">{boards.length}</strong>
                  </span>
                  <span className="h-4 w-px bg-white/10" />
                  <span className="text-slate-400">
                    Aktiv <strong className="ml-1 text-sm font-semibold text-emerald-300 tabular-nums">{activeCount}</strong>
                  </span>
                </div>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setShowCreateForm((prev) => !prev)}
                  aria-pressed={showCreateForm}
                  className={`cursor-pointer rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 ${focusRing}`}
                >
                  {showCreateForm ? "✕ Schließen" : "+ Board registrieren"}
                </motion.button>
              </div>
            </motion.div>

            {/* Statusmeldung */}
            <AnimatePresence>
              {statusMsg && (
                <motion.div
                  key={statusMsg.text}
                  initial={{ opacity: 0, y: -10, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                  role="status"
                  className={`mb-6 flex items-center gap-3 rounded-2xl px-4 py-3 text-sm ring-1 ring-inset backdrop-blur-xl ${
                    statusMsg.type === "ok"
                      ? "bg-emerald-400/10 text-emerald-200 ring-emerald-300/25"
                      : "bg-rose-400/10 text-rose-200 ring-rose-300/25"
                  }`}
                >
                  <span
                    className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${
                      statusMsg.type === "ok" ? "bg-emerald-300/20 text-emerald-100" : "bg-rose-300/20 text-rose-100"
                    }`}
                  >
                    {statusMsg.type === "ok" ? "✓" : "!"}
                  </span>
                  {statusMsg.text}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Formular: Neues Board registrieren */}
            {showCreateForm && (
              <motion.form
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                onSubmit={handleCreateBoard}
                className="mb-8 rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl sm:p-8"
              >
                <div className="mb-5 flex items-center gap-3">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-cyan-400/10 text-sm font-semibold text-cyan-200 ring-1 ring-inset ring-cyan-300/25">
                    +
                  </span>
                  <h2 className="text-base font-semibold text-white">
                    Neues AeroFLY-Board hinzufügen
                  </h2>
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div>
                    <label className={labelCls}>Board Name</label>
                    <input
                      type="text"
                      required
                      value={newBoardName}
                      onChange={(e) => setNewBoardName(e.target.value)}
                      placeholder="z.B. AeroFLY Wohnzimmer"
                      className={fieldCls}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>Board ID (Kopplungs-ID)</label>
                    <input
                      type="text"
                      required
                      value={newBoardId}
                      onChange={(e) => setNewBoardId(e.target.value)}
                      placeholder="z.B. 8d61f8c0-..."
                      className={`${fieldCls} font-mono text-xs`}
                    />
                  </div>

                  <div>
                    <label className={labelCls}>Lokale Steuerungs-URL</label>
                    <input
                      type="text"
                      value={newLocalUrl}
                      onChange={(e) => setNewLocalUrl(e.target.value)}
                      placeholder="http://localhost:1420/"
                      className={`${fieldCls} font-mono text-xs`}
                    />
                  </div>
                </div>

                <div className="mt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className={`cursor-pointer rounded-full bg-white/[0.06] px-5 py-2.5 text-sm font-semibold text-slate-300 ring-1 ring-inset ring-white/10 transition-colors hover:bg-white/[0.12] hover:text-white ${focusRing}`}
                  >
                    Abbrechen
                  </button>
                  <button
                    type="submit"
                    disabled={savingNew}
                    className={`cursor-pointer rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 disabled:opacity-50 ${focusRing}`}
                  >
                    {savingNew ? "Speichere..." : "Board speichern"}
                  </button>
                </div>
              </motion.form>
            )}

            {/* Board-Karten */}
            {boards.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mx-auto mt-12 max-w-lg rounded-[2rem] border border-dashed border-white/[0.12] bg-[#0a0e1a]/60 p-12 text-center backdrop-blur-2xl"
              >
                <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-white/[0.04] text-3xl ring-1 ring-inset ring-white/10">📺</div>
                <h3 className="mb-1.5 text-lg font-semibold text-white">Noch kein Board registriert</h3>
                <p className="mb-6 text-sm leading-relaxed text-slate-400">
                  Registriere jetzt dein AeroFLY-Board, um deine Board-ID zu verwalten und dich direkt zu verbinden.
                </p>
                <button
                  type="button"
                  onClick={() => setShowCreateForm(true)}
                  className={`cursor-pointer rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 ${focusRing}`}
                >
                  + Erstes Board registrieren
                </button>
              </motion.div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {boards.map((board, i) => {
                  const isEditing = editingBoardOriginalId === board.id;

                  return (
                    <motion.div
                      key={board.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.06 * i, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                      whileHover={isEditing ? undefined : { y: -3 }}
                      onMouseMove={handleCardMove}
                      className={`bd-card group relative flex flex-col justify-between overflow-hidden rounded-3xl border p-6 backdrop-blur-2xl transition-colors duration-300 ${
                        board.is_active
                          ? "border-white/[0.08] bg-[#0a0e1a]/80 hover:border-cyan-300/30"
                          : "border-white/[0.06] bg-[#0a0e1a]/50 hover:border-white/15"
                      }`}
                    >
                      {isEditing ? (
                        <form onSubmit={handleSaveEdit} className="relative space-y-3.5">
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-semibold text-white">
                              Board bearbeiten
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteBoard(board.id)}
                              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-400/10 ${focusRing}`}
                            >
                              Löschen
                            </button>
                          </div>

                          <div>
                            <label className={labelCls}>Name</label>
                            <input
                              type="text"
                              required
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className={fieldCls}
                            />
                          </div>

                          <div>
                            <label className={labelCls}>Board ID</label>
                            <input
                              type="text"
                              required
                              value={editId}
                              onChange={(e) => setEditId(e.target.value)}
                              className={`${fieldCls} font-mono text-xs`}
                            />
                          </div>

                          <div>
                            <label className={labelCls}>Lokale URL</label>
                            <input
                              type="text"
                              value={editLocalUrl}
                              onChange={(e) => setEditLocalUrl(e.target.value)}
                              className={`${fieldCls} font-mono text-xs`}
                            />
                          </div>

                          <label className="flex cursor-pointer items-center gap-2.5 pt-1 text-sm text-slate-300">
                            <input
                              type="checkbox"
                              checked={editIsActive}
                              onChange={(e) => setEditIsActive(e.target.checked)}
                              className="h-4 w-4 accent-cyan-300"
                            />
                            Board ist aktiv (online)
                          </label>

                          <div className="flex justify-end gap-2 border-t border-white/[0.06] pt-4">
                            <button
                              type="button"
                              onClick={() => setEditingBoardOriginalId(null)}
                              className={`cursor-pointer rounded-full bg-white/[0.06] px-4 py-2 text-xs font-semibold text-slate-300 ring-1 ring-inset ring-white/10 transition-colors hover:bg-white/[0.12] hover:text-white ${focusRing}`}
                            >
                              Abbrechen
                            </button>
                            <button
                              type="submit"
                              disabled={savingEdit}
                              className={`cursor-pointer rounded-full bg-white px-5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300 disabled:opacity-50 ${focusRing}`}
                            >
                              {savingEdit ? "..." : "Speichern"}
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <div className="relative">
                            <div className="mb-5 flex items-start justify-between gap-3">
                              <div className="flex items-center gap-3">
                                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/[0.05] text-xl ring-1 ring-inset ring-white/10 transition-transform duration-300 group-hover:scale-105">
                                  📺
                                </div>
                                <div className="min-w-0">
                                  <h3 className="truncate text-base font-semibold text-white transition-colors group-hover:text-cyan-200">
                                    {board.name}
                                  </h3>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyId(board.id)}
                                    title="Board-ID kopieren"
                                    className="mt-0.5 flex max-w-[190px] cursor-pointer items-center gap-1.5 truncate font-mono text-[11px] text-slate-500 transition-colors hover:text-cyan-300"
                                  >
                                    <span className="truncate">ID: {board.id}</span>
                                    <span className="shrink-0 text-[10px] text-cyan-300">
                                      {copiedId === board.id ? "✓" : "📋"}
                                    </span>
                                  </button>
                                </div>
                              </div>

                              <span
                                className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 ring-inset ${
                                  board.is_active
                                    ? "bg-emerald-400/10 text-emerald-200 ring-emerald-300/25"
                                    : "bg-white/[0.04] text-slate-500 ring-white/10"
                                }`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    board.is_active ? "bg-emerald-300" : "bg-slate-500"
                                  }`}
                                />
                                {board.is_active ? "Aktiv" : "Offline"}
                              </span>
                            </div>

                            {/* Verbindungsinfo (nur Anzeige) */}
                            <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.03] px-3.5 py-2.5 font-mono text-[11px] text-slate-500">
                              <span className="truncate">🔗 {board.local_url || "http://localhost:1420/"}</span>
                              <span className="flex shrink-0 items-end gap-0.5" aria-hidden>
                                {[6, 9, 12, 15].map((h, k) => (
                                  <span
                                    key={k}
                                    className={`w-1 rounded-sm ${board.is_active ? "bg-emerald-300" : "bg-slate-700"}`}
                                    style={{ height: h, opacity: board.is_active ? 0.45 + k * 0.18 : 1 }}
                                  />
                                ))}
                              </span>
                            </div>
                          </div>

                          <div className="relative mt-5 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-5">
                            <button
                              type="button"
                              onClick={() => startEditing(board)}
                              className={`cursor-pointer rounded-full bg-white/[0.06] px-4 py-2 text-xs font-semibold text-slate-300 ring-1 ring-inset ring-white/10 transition-colors hover:bg-white/[0.12] hover:text-white ${focusRing}`}
                            >
                              ✏️ Bearbeiten
                            </button>

                            {board.is_active ? (
                              <a
                                href={board.local_url || "http://localhost:1420/"}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`flex items-center gap-1.5 rounded-full bg-white px-5 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300 ${focusRing}`}
                              >
                                Lokal öffnen ↗
                              </a>
                            ) : (
                              <button
                                disabled
                                className="cursor-not-allowed rounded-full bg-white/[0.04] px-5 py-2 text-xs font-semibold text-slate-600 ring-1 ring-inset ring-white/5"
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
          </>
        )}
      </main>

      {/* BottomNav nur auf Mobile anzeigen */}
      <div className="lg:hidden">
        <BottomNav />
      </div>
    </div>
  );
}