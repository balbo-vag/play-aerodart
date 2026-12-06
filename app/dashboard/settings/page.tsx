/* ------------------------------------------------------------------ */
/*  SETTINGS PAGE - AERODART                                          */
/* ------------------------------------------------------------------ */

"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Sidebar from "@/components/Sidebar";
import SupportTicketForm from "@/components/SupportTicketForm";
import { supabase } from "@/lib/supabase";

const STATUS_OPTIONS: { value: string; label: string; icon: string; dot: string }[] = [
  { value: "online", label: "Online", icon: "🟢", dot: "bg-emerald-400" },
  { value: "away", label: "Abwesend", icon: "🟡", dot: "bg-amber-400" },
  { value: "dnd", label: "Nicht stören", icon: "🔴", dot: "bg-rose-400" },
  { value: "invisible", label: "Unsichtbar", icon: "⚪", dot: "bg-slate-400" },
];

const TABS = [
  { id: "profile", label: "Profil", icon: "👤" },
  { id: "sound", label: "Sound & Effekte", icon: "🔊" },
  { id: "match", label: "Match", icon: "🎯" },
  { id: "support", label: "Support", icon: "🎫" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full border transition-all duration-300 ${
        checked
          ? "border-transparent bg-cyan-400 shadow-[0_0_22px_rgba(34,211,238,0.5)]"
          : "border-white/10 bg-white/10"
      }`}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 500, damping: 32 }}
        className={`absolute top-1 h-5 w-5 rounded-full bg-slate-950 shadow-md ${checked ? "right-1" : "left-1"}`}
      />
    </button>
  );
}

function Row({
  title,
  desc,
  children,
  icon,
  disabled = false,
}: {
  title: string;
  desc: string;
  children: React.ReactNode;
  icon?: string;
  disabled?: boolean;
}) {
  return (
    <div
      className={`group flex flex-col gap-3 rounded-2xl border border-white/[0.06] bg-black/30 p-4 transition-all duration-300 hover:border-cyan-500/30 hover:bg-black/40 sm:flex-row sm:items-center sm:justify-between ${
        disabled ? "opacity-45" : ""
      }`}
    >
      <div className="flex items-start gap-3">
        {icon && (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-base transition-colors group-hover:border-cyan-500/35 group-hover:bg-cyan-500/10">
            {icon}
          </span>
        )}
        <div>
          <span className="block text-xs font-bold text-white">{title}</span>
          <span className="mt-0.5 block text-[11px] leading-relaxed text-slate-400">{desc}</span>
        </div>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  idPrefix,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  idPrefix: string;
}) {
  return (
    <div className="flex gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            type="button"
            key={String(o.value)}
            onClick={() => onChange(o.value)}
            className={`relative cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              active ? "text-slate-950" : "text-slate-400 hover:text-white"
            }`}
          >
            {active && (
              <motion.span
                layoutId={`seg-${idPrefix}`}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-lg bg-cyan-400 shadow-[0_0_18px_rgba(34,211,238,0.5)]"
              />
            )}
            <span className="relative">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function Card({
  title,
  subtitle,
  icon,
  children,
}: {
  title: string;
  subtitle?: string;
  icon: string;
  children: React.ReactNode;
}) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-white/[0.12] via-white/[0.03] to-cyan-500/20 p-px shadow-xl">
      <div className="relative space-y-5 rounded-[1.45rem] bg-[#070b14]/95 p-6 backdrop-blur-2xl">
        <div className="pointer-events-none absolute -right-20 -top-20 h-52 w-52 rounded-full bg-cyan-500/10 blur-[80px]" />
        <div className="relative flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-2xl border border-cyan-500/35 bg-cyan-500/10 text-lg shadow-[0_0_22px_rgba(34,211,238,0.25)]">
            {icon}
          </span>
          <div>
            <h2 className="font-mono text-sm font-bold uppercase tracking-[0.16em] text-cyan-300">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[11px] text-slate-500">{subtitle}</p>}
          </div>
        </div>
        <div className="relative space-y-3">{children}</div>
      </div>
    </section>
  );
}

export default function SettingsPage() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState("");
  const [username, setUsername] = useState("Spieler");
  const [acceptRequests, setAcceptRequests] = useState(true);
  const [userStatus, setUserStatus] = useState("online");

  const [soundEnabled, setSoundEnabled] = useState(true);
  const [celebrationEffects, setCelebrationEffects] = useState(true);
  const [defaultStartScore, setDefaultStartScore] = useState<number>(501);

  const [activeTab, setActiveTab] = useState<TabId>("profile");
  const [savedMessage, setSavedMessage] = useState(false);

  useEffect(() => {
    async function loadSettings() {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      }
      setUserId(session.user.id);
      if (session.user.email) setUserEmail(session.user.email);

      // Profil-Daten aus Supabase abrufen
      const { data: profile } = await supabase
        .from("profiles")
        .select("username, accepts_friend_requests, status")
        .eq("id", session.user.id)
        .single();

      if (profile) {
        if (profile.username) setUsername(profile.username);
        if (profile.accepts_friend_requests !== null) setAcceptRequests(profile.accepts_friend_requests);
        if (profile.status) setUserStatus(profile.status);
      }

      // Settings aus user_settings (JSONB settings_data)
      const { data: settingsRow } = await supabase
        .from("user_settings")
        .select("settings_data")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (settingsRow?.settings_data) {
        const s = settingsRow.settings_data;
        if (s.status) setUserStatus(s.status);
        if (s.soundEnabled !== undefined) setSoundEnabled(s.soundEnabled);
        if (s.celebrationEffects !== undefined) setCelebrationEffects(s.celebrationEffects);
        if (s.defaultStartScore) setDefaultStartScore(s.defaultStartScore);
      }

      setLoading(false);
    }

    loadSettings();
  }, [router]);

  // Speichern in Supabase (user_settings & profiles)
  const handleSaveAll = async () => {
    setLoading(true);

    if (userId) {
      await supabase
        .from("profiles")
        .update({
          username: username,
          accepts_friend_requests: acceptRequests,
          status: userStatus,
        })
        .eq("id", userId);

      const settingsPayload = {
        status: userStatus,
        soundEnabled,
        celebrationEffects,
        defaultStartScore,
      };

      await supabase
        .from("user_settings")
        .upsert(
          {
            user_id: userId,
            settings_data: settingsPayload,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "user_id" }
        );
    }

    setLoading(false);
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 2500);
  };

  const currentStatus = STATUS_OPTIONS.find((s) => s.value === userStatus) || STATUS_OPTIONS[0];

  if (loading) {
    return (
      <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#02030a] font-mono text-slate-100">
        <span className="text-xs uppercase tracking-[0.3em] text-slate-300">Lade Einstellungen...</span>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-[#02030a] font-sans text-slate-100 selection:bg-cyan-400 selection:text-black">
      <Sidebar />

      <main className="relative z-10 mx-auto max-w-5xl flex-1 space-y-7 p-6 pb-28 lg:ml-64 lg:p-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-5 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <h1 className="flex items-center gap-3 font-mono text-3xl font-black tracking-tight text-white">
              <span>⚙️</span>
              <span className="bg-gradient-to-r from-white via-cyan-300 to-white bg-clip-text text-transparent">
                EINSTELLUNGEN
              </span>
            </h1>
            <p className="mt-1 font-mono text-xs text-slate-400">
              Verwalte deine Profil-Optionen, Status & Match-Präferenzen
            </p>
          </div>

          {activeTab !== "support" && (
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleSaveAll}
              className="group relative cursor-pointer overflow-hidden rounded-xl bg-cyan-400 px-7 py-3 font-mono text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_0_30px_rgba(34,211,238,0.4)]"
            >
              <span className="relative z-10">Speichern</span>
            </motion.button>
          )}
        </motion.div>

        <AnimatePresence>
          {savedMessage && (
            <motion.div
              initial={{ opacity: 0, y: -12, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, y: -12, height: 0 }}
            >
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 font-mono text-xs text-emerald-300 backdrop-blur-xl">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-400/20">✓</span>
                Einstellungen erfolgreich gespeichert!
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex gap-1.5 overflow-x-auto rounded-2xl border border-white/[0.08] bg-white/[0.03] p-1.5 backdrop-blur-2xl">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 font-mono text-xs font-bold transition-colors ${
                  active ? "text-cyan-300" : "text-slate-400 hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="settings-tab-pill"
                    className="absolute inset-0 rounded-xl border border-cyan-400/35 bg-cyan-400/10 shadow-[0_0_25px_rgba(34,211,238,0.18)]"
                  />
                )}
                <span className="relative">{tab.icon}</span>
                <span className="relative">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="space-y-6"
          >
            {activeTab === "profile" && (
              <>
                <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-white/[0.06] to-transparent p-6 backdrop-blur-2xl">
                  <div className="relative flex items-center gap-5">
                    <div className="relative shrink-0">
                      <div className="relative grid h-16 w-16 place-items-center rounded-full bg-gradient-to-tr from-cyan-400 to-blue-600 text-2xl font-black uppercase text-slate-950">
                        {username?.[0] || "U"}
                      </div>
                      <span
                        className={`absolute bottom-0 right-0 h-4 w-4 rounded-full border-[3px] border-[#070b14] ${currentStatus.dot}`}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xl font-black text-white">{username || "Spieler"}</div>
                      <div className="mt-1 font-mono text-xs text-slate-400">
                        {currentStatus.icon} {currentStatus.label}
                      </div>
                    </div>
                  </div>
                </div>

                <Card title="Spieler-Profil & Status" subtitle="Wird in Supabase gespeichert" icon="👤">
                  <div className="space-y-1.5">
                    <label className="block font-mono text-xs text-slate-400">Benutzername</label>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.1] bg-black/40 px-4 py-3 font-mono text-sm text-white focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block font-mono text-xs text-slate-400">Online-Status</label>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {STATUS_OPTIONS.map((s) => {
                        const active = userStatus === s.value;
                        return (
                          <button
                            type="button"
                            key={s.value}
                            onClick={() => setUserStatus(s.value)}
                            className={`cursor-pointer rounded-xl border px-3 py-3 font-mono text-xs font-bold transition-all ${
                              active
                                ? "border-cyan-400 bg-cyan-500/20 text-white shadow-[0_0_22px_rgba(34,211,238,0.25)]"
                                : "border-white/10 bg-black/30 text-slate-400"
                            }`}
                          >
                            {s.icon} {s.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <Row title="Freundschaftsanfragen" desc="Anfragen von anderen Spielern erlauben" icon="🤝">
                    <Toggle
                      checked={acceptRequests}
                      onChange={() => setAcceptRequests(!acceptRequests)}
                      label="Freundschaftsanfragen"
                    />
                  </Row>
                </Card>
              </>
            )}

            {activeTab === "sound" && (
              <Card title="Sound & Effekte" icon="🔊">
                <Row title="Soundeffekte" desc="Treffer- und Klick-Sounds abspielen" icon="🔔">
                  <Toggle
                    checked={soundEnabled}
                    onChange={() => setSoundEnabled(!soundEnabled)}
                    label="Soundeffekte"
                  />
                </Row>
                <Row title="Checkout-Feier" desc="Animation und Effekt bei 180 und Checkout" icon="🎆">
                  <Toggle
                    checked={celebrationEffects}
                    onChange={() => setCelebrationEffects(!celebrationEffects)}
                    label="Checkout-Feier"
                  />
                </Row>
              </Card>
            )}

            {activeTab === "match" && (
              <Card title="Match-Voreinstellungen" icon="🎯">
                <Row title="Start Score" desc="Vorausgewählter Startwert" icon="🔢">
                  <Segmented
                    idPrefix="score"
                    value={defaultStartScore}
                    onChange={setDefaultStartScore}
                    options={[301, 501, 701, 1001].map((n) => ({ value: n, label: String(n) }))}
                  />
                </Row>
              </Card>
            )}

            {activeTab === "support" && (
              <Card title="Support & Tickets" subtitle="Melde Fehler oder sende uns Feedback" icon="🎫">
                <SupportTicketForm userEmail={userEmail} userName={username} />
              </Card>
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}