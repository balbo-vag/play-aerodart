/* ------------------------------------------------------------------ */
/*  SETTINGS PAGE - AERODART                                          */
/* ------------------------------------------------------------------ */

"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Sidebar from "@/components/Sidebar";
import SupportTicketForm from "@/components/SupportTicketForm";
import { supabase } from "@/lib/supabase";
import { DEFAULT_PREFS, mergePrefs, writeCachedPrefs } from "@/lib/userPrefs";
import type { BotSpeed, CheckoutMode, LegMode } from "@/lib/userPrefs";
import { playSound } from "@/lib/sound";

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

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070f]";

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative h-7 w-12 shrink-0 cursor-pointer rounded-full transition-colors duration-300 ${FOCUS_RING} ${
        checked ? "bg-cyan-400" : "bg-white/[0.12]"
      }`}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 500, damping: 32 }}
        className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow-md ${checked ? "right-1" : "left-1"}`}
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
      className={`flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4 transition-colors duration-200 hover:border-white/[0.16] sm:flex-row sm:items-center sm:justify-between ${
        disabled ? "opacity-45" : ""
      }`}
    >
      <div className="flex items-start gap-3.5">
        {icon && (
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-lg ring-1 ring-white/10">
            {icon}
          </span>
        )}
        <div>
          <span className="block text-sm font-semibold text-white">{title}</span>
          <span className="mt-0.5 block text-sm leading-relaxed text-slate-400">{desc}</span>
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
    <div className="flex gap-1 rounded-2xl bg-white/[0.03] p-1 ring-1 ring-white/[0.06]">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            type="button"
            key={String(o.value)}
            aria-pressed={active}
            onClick={() => onChange(o.value)}
            className={`relative cursor-pointer rounded-xl px-3.5 py-2 text-sm font-semibold tabular-nums transition-colors ${FOCUS_RING} ${
              active ? "text-slate-950" : "text-slate-400 hover:text-white"
            }`}
          >
            {active && (
              <motion.span
                layoutId={`seg-${idPrefix}`}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-xl bg-white shadow-[0_6px_20px_-8px_rgba(255,255,255,0.5)]"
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
    <section className="relative overflow-hidden rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl sm:p-7">
      <div className="relative space-y-6">
        <div className="flex items-center gap-3.5">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/[0.06] text-xl ring-1 ring-white/10">
            {icon}
          </span>
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-white">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
          </div>
        </div>
        <div className="space-y-3">{children}</div>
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

  // Neu: Lautstärke und weitere Match-Voreinstellungen
  const [volume, setVolume] = useState<number>(DEFAULT_PREFS.volume);
  const [defaultCheckout, setDefaultCheckout] = useState<CheckoutMode>(DEFAULT_PREFS.defaultCheckout);
  const [defaultLegMode, setDefaultLegMode] = useState<LegMode>(DEFAULT_PREFS.defaultLegMode);
  const [defaultTargetLegs, setDefaultTargetLegs] = useState<number>(DEFAULT_PREFS.defaultTargetLegs);
  const [defaultCricketVariant, setDefaultCricketVariant] = useState<"standard" | "cutthroat">(DEFAULT_PREFS.defaultCricketVariant);
  const [defaultBotAvg, setDefaultBotAvg] = useState<number>(DEFAULT_PREFS.defaultBotAvg);
  const [defaultAddBot, setDefaultAddBot] = useState<boolean>(DEFAULT_PREFS.defaultAddBot);
  const [botSpeed, setBotSpeed] = useState<BotSpeed>(DEFAULT_PREFS.botSpeed);
  const [defaultInputMode, setDefaultInputMode] = useState<"darts" | "total">(DEFAULT_PREFS.defaultInputMode);
  const [showCheckoutHints, setShowCheckoutHints] = useState<boolean>(DEFAULT_PREFS.showCheckoutHints);
  const [aeroFlyDefault, setAeroFlyDefault] = useState<boolean>(DEFAULT_PREFS.aeroFlyDefault);
  // Bereits gespeicherte Einstellungen (z. B. Akzentfarbe) bleiben beim Speichern erhalten
  const rawSettingsRef = useRef<any>({});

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
        .select("username, accepts_friend_requests")
        .eq("id", session.user.id)
        .single();

      if (profile) {
        if (profile.username) setUsername(profile.username);
        if (profile.accepts_friend_requests !== null) setAcceptRequests(profile.accepts_friend_requests);
      }

      // Eigener Status (nur für dich und deine Freunde lesbar)
      const { data: presenceRow } = await supabase
        .from("user_presence")
        .select("status")
        .eq("user_id", session.user.id)
        .maybeSingle();
      if (presenceRow?.status) setUserStatus(presenceRow.status);

      // Settings aus user_settings (JSONB settings_data)
      const { data: settingsRow } = await supabase
        .from("user_settings")
        .select("settings_data")
        .eq("user_id", session.user.id)
        .maybeSingle();

      if (settingsRow?.settings_data) {
        const s = settingsRow.settings_data;
        if (s.status && !presenceRow?.status) setUserStatus(s.status);
        if (s.soundEnabled !== undefined) setSoundEnabled(s.soundEnabled);
        if (s.celebrationEffects !== undefined) setCelebrationEffects(s.celebrationEffects);
        if (s.defaultStartScore) setDefaultStartScore(s.defaultStartScore);

        rawSettingsRef.current = s;
        const p = mergePrefs(s);
        setVolume(p.volume);
        setDefaultCheckout(p.defaultCheckout);
        setDefaultLegMode(p.defaultLegMode);
        setDefaultTargetLegs(p.defaultTargetLegs);
        setDefaultCricketVariant(p.defaultCricketVariant);
        setDefaultBotAvg(p.defaultBotAvg);
        setDefaultAddBot(p.defaultAddBot);
        setBotSpeed(p.botSpeed);
        setDefaultInputMode(p.defaultInputMode);
        setShowCheckoutHints(p.showCheckoutHints);
        setAeroFlyDefault(p.aeroFlyDefault);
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
        })
        .eq("id", userId);

      await supabase
        .from("user_presence")
        .upsert(
          { user_id: userId, status: userStatus, last_seen: new Date().toISOString() },
          { onConflict: "user_id" }
        );

      const settingsPayload = {
        ...rawSettingsRef.current,
        status: userStatus,
        soundEnabled,
        celebrationEffects,
        defaultStartScore,
        volume,
        defaultCheckout,
        defaultLegMode,
        defaultTargetLegs,
        defaultCricketVariant,
        defaultBotAvg,
        defaultAddBot,
        botSpeed,
        defaultInputMode,
        showCheckoutHints,
        aeroFlyDefault,
      };
      rawSettingsRef.current = settingsPayload;
      writeCachedPrefs(mergePrefs(settingsPayload));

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
      <div className="flex min-h-screen items-center justify-center bg-[#05070f] font-sans text-slate-300">
        <div className="flex flex-col items-center gap-4">
          <span className="h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-cyan-400 motion-reduce:animate-none" />
          <span className="text-sm font-medium tracking-wide">Lade Einstellungen...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-[#05070f] font-sans text-slate-100 antialiased selection:bg-cyan-400 selection:text-black">
      {/* Hintergrund: feines Raster + ein ruhiger Lichtschein */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse at top, black 30%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at top, black 30%, transparent 75%)",
        }}
      />
      <div className="pointer-events-none absolute -top-56 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-indigo-600/20 blur-[160px]" />

      <Sidebar />

      <main className="relative z-10 mx-auto max-w-5xl flex-1 space-y-8 p-5 pb-28 sm:p-8 lg:ml-64 lg:p-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between"
        >
          <div className="space-y-3">
            <h1 className="flex items-center gap-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/[0.06] text-2xl ring-1 ring-white/10">⚙️</span>
              EINSTELLUNGEN
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-slate-400">
              Verwalte deine Profil-Optionen, Status & Match-Präferenzen
            </p>
          </div>

          {activeTab !== "support" && (
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleSaveAll}
              className={`cursor-pointer rounded-full bg-white px-8 py-3 text-sm font-semibold text-slate-950 shadow-[0_16px_40px_-14px_rgba(255,255,255,0.55)] transition-colors hover:bg-cyan-300 ${FOCUS_RING}`}
            >
              Speichern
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
              <div role="status" className="flex items-center gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-400/[0.08] px-4 py-3.5 text-sm text-emerald-200">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-400/20">✓</span>
                Einstellungen erfolgreich gespeichert!
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex gap-1 overflow-x-auto rounded-2xl bg-white/[0.03] p-1 ring-1 ring-white/[0.06]">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                type="button"
                key={tab.id}
                aria-pressed={active}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${FOCUS_RING} ${
                  active ? "text-slate-950" : "text-slate-400 hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="settings-tab-pill"
                    className="absolute inset-0 rounded-xl bg-white shadow-[0_6px_20px_-8px_rgba(255,255,255,0.5)]"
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
                <div className="relative overflow-hidden rounded-[2rem] border border-white/[0.08] bg-[#0a0e1a]/80 p-6 backdrop-blur-2xl sm:p-7">
                  <div className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-indigo-500/20 blur-[90px]" />
                  <div className="relative flex items-center gap-5">
                    <div className="relative shrink-0">
                      <div
                        className="relative grid h-20 w-20 place-items-center rounded-3xl text-3xl font-bold uppercase text-slate-950"
                        style={{ background: "linear-gradient(135deg, #22d3ee, #818cf8)" }}
                      >
                        {username?.[0] || "U"}
                      </div>
                      <span
                        className={`absolute -bottom-1 -right-1 h-5 w-5 rounded-full border-[3px] border-[#0a0e1a] ${currentStatus.dot}`}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-2xl font-bold tracking-tight text-white">{username || "Spieler"}</div>
                      <div className="mt-1 text-sm text-slate-400">
                        {currentStatus.icon} {currentStatus.label}
                      </div>
                    </div>
                  </div>
                </div>

                <Card title="Spieler-Profil & Status" subtitle="Wird in Supabase gespeichert" icon="👤">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate-300">Benutzername</label>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-base text-white transition-colors focus:border-cyan-300/60 focus:bg-white/[0.05] focus:outline-none focus:ring-2 focus:ring-cyan-300/20"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate-300">Online-Status</label>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {STATUS_OPTIONS.map((s) => {
                        const active = userStatus === s.value;
                        return (
                          <button
                            type="button"
                            key={s.value}
                            aria-pressed={active}
                            onClick={() => setUserStatus(s.value)}
                            className={`cursor-pointer rounded-2xl border px-3 py-3 text-sm font-semibold transition-colors ${FOCUS_RING} ${
                              active
                                ? "border-cyan-300/70 bg-cyan-400/[0.14] text-white shadow-[inset_0_0_0_1px_rgba(103,232,249,0.25)]"
                                : "border-white/[0.08] bg-white/[0.02] text-slate-400 hover:border-white/20 hover:text-white"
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
              <Card title="Sound & Effekte" subtitle="Gilt für alle Spiele und Benachrichtigungen" icon="🔊">
                <Row title="Soundeffekte" desc="Treffer-, Bust-, 180- und Sieges-Sounds sowie der Ping bei Einladungen" icon="🔔">
                  <Toggle
                    checked={soundEnabled}
                    onChange={() => setSoundEnabled(!soundEnabled)}
                    label="Soundeffekte"
                  />
                </Row>
                <Row title="Lautstärke" desc="Gesamtlautstärke aller Soundeffekte" icon="🎚️" disabled={!soundEnabled}>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={volume}
                      onChange={(e) => setVolume(Number(e.target.value))}
                      aria-label="Lautstärke"
                      className="w-40 cursor-pointer accent-cyan-300"
                    />
                    <span className="w-12 text-right text-sm font-semibold tabular-nums text-slate-300">{volume}%</span>
                  </div>
                </Row>
                <Row title="Sound testen" desc="Höre dir die Effekte mit der gewählten Lautstärke an" icon="🎧">
                  <div className="flex flex-wrap gap-2">
                    {([
                      { name: "triple", label: "Treffer" },
                      { name: "oneEighty", label: "180" },
                      { name: "legWin", label: "Leg-Sieg" },
                      { name: "bust", label: "Bust" },
                      { name: "invite", label: "Einladung" },
                    ] as const).map((s) => (
                      <button
                        type="button"
                        key={s.name}
                        onClick={() => playSound(s.name, { force: true, volume })}
                        className={`cursor-pointer rounded-full bg-white/[0.06] px-3.5 py-1.5 text-xs font-semibold text-slate-200 ring-1 ring-inset ring-white/10 transition-colors hover:bg-white/[0.12] hover:text-white ${FOCUS_RING}`}
                      >
                        ▶ {s.label}
                      </button>
                    ))}
                  </div>
                </Row>
                <Row title="Checkout-Feier" desc="Konfetti bei Leg- und Match-Sieg und ein großes „180!“ bei Maximum" icon="🎆">
                  <Toggle
                    checked={celebrationEffects}
                    onChange={() => setCelebrationEffects(!celebrationEffects)}
                    label="Checkout-Feier"
                  />
                </Row>
              </Card>
            )}

            {activeTab === "match" && (
              <>
                <Card title="X01" subtitle="Wird beim Anlegen eines neuen Spiels vorausgewählt" icon="🎯">
                  <Row title="Start Score" desc="Vorausgewählter Startwert" icon="🔢">
                    <Segmented
                      idPrefix="score"
                      value={defaultStartScore}
                      onChange={setDefaultStartScore}
                      options={[301, 501, 701, 1001].map((n) => ({ value: n, label: String(n) }))}
                    />
                  </Row>
                  <Row title="Checkout-Modus" desc="Wie ein Leg beendet werden muss" icon="🏁">
                    <Segmented<CheckoutMode>
                      idPrefix="checkout"
                      value={defaultCheckout}
                      onChange={setDefaultCheckout}
                      options={[
                        { value: "Straight Out", label: "Straight" },
                        { value: "Double Out", label: "Double" },
                        { value: "Master Out", label: "Master" },
                      ]}
                    />
                  </Row>
                  <Row title="Leg-Modus" desc="Fester Sieg-Wert oder Entscheidung nach jedem Leg" icon="🔁">
                    <Segmented<LegMode>
                      idPrefix="legmode"
                      value={defaultLegMode}
                      onChange={setDefaultLegMode}
                      options={[
                        { value: "First to", label: "First to" },
                        { value: "Individuelle Legs", label: "Individuell" },
                      ]}
                    />
                  </Row>
                  <Row title="Legs zum Sieg" desc="Gilt für den Modus „First to“" icon="🏆" disabled={defaultLegMode !== "First to"}>
                    <Segmented
                      idPrefix="legs"
                      value={defaultTargetLegs}
                      onChange={setDefaultTargetLegs}
                      options={[1, 2, 3, 5, 7].map((n) => ({ value: n, label: String(n) }))}
                    />
                  </Row>
                </Card>

                <Card title="Cricket" icon="🎲">
                  <Row title="Cricket-Variante" desc="Vorausgewählte Regelvariante" icon="📋">
                    <Segmented<"standard" | "cutthroat">
                      idPrefix="cricket"
                      value={defaultCricketVariant}
                      onChange={setDefaultCricketVariant}
                      options={[
                        { value: "standard", label: "Standard" },
                        { value: "cutthroat", label: "Cut-Throat" },
                      ]}
                    />
                  </Row>
                </Card>

                <Card title="Bots" subtitle="Dein Standard-Gegner für schnelle Spiele" icon="🤖">
                  <Row title="Bot automatisch hinzufügen" desc="Neue Spiele starten gleich mit einem Bot als Gegner" icon="⚡">
                    <Toggle
                      checked={defaultAddBot}
                      onChange={() => setDefaultAddBot(!defaultAddBot)}
                      label="Bot automatisch hinzufügen"
                    />
                  </Row>
                  <Row title="Bot-Stärke" desc="Durchschnitt (AVG) des Standard-Bots" icon="📈">
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={20}
                        max={120}
                        step={5}
                        value={defaultBotAvg}
                        onChange={(e) => setDefaultBotAvg(Number(e.target.value))}
                        aria-label="Bot-Stärke"
                        className="w-40 cursor-pointer accent-cyan-300"
                      />
                      <span className="w-10 text-right text-sm font-semibold tabular-nums text-slate-300">{defaultBotAvg}</span>
                    </div>
                  </Row>
                  <Row title="Bot-Tempo" desc="Wie schnell der Bot seine Würfe macht" icon="⏱️">
                    <Segmented<BotSpeed>
                      idPrefix="botspeed"
                      value={botSpeed}
                      onChange={setBotSpeed}
                      options={[
                        { value: "fast", label: "Schnell" },
                        { value: "normal", label: "Normal" },
                        { value: "slow", label: "Ruhig" },
                      ]}
                    />
                  </Row>
                </Card>

                <Card title="Spielgefühl" subtitle="Komfort-Optionen während des Spiels" icon="✨">
                  <Row title="Standard-Eingabe" desc="Wie du Würfe im X01-Match einträgst" icon="⌨️">
                    <Segmented<"darts" | "total">
                      idPrefix="input"
                      value={defaultInputMode}
                      onChange={setDefaultInputMode}
                      options={[
                        { value: "darts", label: "Einzelne Darts" },
                        { value: "total", label: "Aufnahme" },
                      ]}
                    />
                  </Row>
                  <Row title="Checkout-Hinweise" desc="Zeigt den Finish-Weg an, sobald ein Rest checkbar ist" icon="💡">
                    <Toggle
                      checked={showCheckoutHints}
                      onChange={() => setShowCheckoutHints(!showCheckoutHints)}
                      label="Checkout-Hinweise"
                    />
                  </Row>
                  <Row title="AeroFLY automatisch aktiv" desc="Autoscoring ist beim Start eines X01-Matches eingeschaltet" icon="⚡">
                    <Toggle
                      checked={aeroFlyDefault}
                      onChange={() => setAeroFlyDefault(!aeroFlyDefault)}
                      label="AeroFLY automatisch aktiv"
                    />
                  </Row>
                </Card>
              </>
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
