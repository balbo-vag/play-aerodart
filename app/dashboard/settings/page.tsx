"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { motion, AnimatePresence } from "framer-motion";
import Sidebar from "@/components/Sidebar";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

/* ------------------------------------------------------------------ */
/*  Konstanten                                                         */
/* ------------------------------------------------------------------ */

const ACCENTS: { id: string; label: string; rgb: string }[] = [
  { id: "cyan", label: "Cyan", rgb: "34,211,238" },
  { id: "violet", label: "Violett", rgb: "167,139,250" },
  { id: "emerald", label: "Smaragd", rgb: "52,211,153" },
  { id: "amber", label: "Amber", rgb: "251,191,36" },
  { id: "rose", label: "Rose", rgb: "251,113,133" },
];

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
  { id: "design", label: "Darstellung", icon: "🎨" },
] as const;

type TabId = (typeof TABS)[number]["id"];

/* ------------------------------------------------------------------ */
/*  UI-Bausteine                                                       */
/* ------------------------------------------------------------------ */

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
          ? "border-transparent bg-[rgb(var(--ac))] shadow-[0_0_22px_rgba(var(--ac),0.5)]"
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
      className={`group flex flex-col gap-3 rounded-2xl border border-white/[0.06] bg-black/30 p-4 transition-all duration-300 hover:border-[rgba(var(--ac),0.3)] hover:bg-black/40 sm:flex-row sm:items-center sm:justify-between ${
        disabled ? "opacity-45" : ""
      }`}
    >
      <div className="flex items-start gap-3">
        {icon && (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-base transition-colors group-hover:border-[rgba(var(--ac),0.35)] group-hover:bg-[rgba(var(--ac),0.08)]">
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
                className="absolute inset-0 rounded-lg bg-[rgb(var(--ac))] shadow-[0_0_18px_rgba(var(--ac),0.5)]"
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
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-white/[0.12] via-white/[0.03] to-[rgba(var(--ac),0.25)] p-px shadow-xl">
      <div className="relative space-y-5 rounded-[1.45rem] bg-[#070b14]/95 p-6 backdrop-blur-2xl">
        <div className="pointer-events-none absolute -right-20 -top-20 h-52 w-52 rounded-full bg-[rgba(var(--ac),0.1)] blur-[80px]" />
        <div className="relative flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-2xl border border-[rgba(var(--ac),0.35)] bg-[rgba(var(--ac),0.1)] text-lg shadow-[0_0_22px_rgba(var(--ac),0.25)]">
            {icon}
          </span>
          <div>
            <h2 className="font-mono text-sm font-bold uppercase tracking-[0.16em] text-[rgb(var(--ac))]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-[11px] text-slate-500">{subtitle}</p>}
          </div>
        </div>
        <div className="relative space-y-3">{children}</div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/*  Seite                                                              */
/* ------------------------------------------------------------------ */

export default function SettingsPage() {
  const router = useRouter();

  // Supabase & Profile States
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);
  const [username, setUsername] = useState("tim");
  const [acceptRequests, setAcceptRequests] = useState(true);
  const [userStatus, setUserStatus] = useState("online");

  // Local/Game Settings States
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [inputModeDefault, setInputModeDefault] = useState<"darts" | "total">("darts");
  const [autoNextTurn, setAutoNextTurn] = useState(false);

  // Neue lokale Einstellungen
  const [soundVolume, setSoundVolume] = useState(70);
  const [celebrationEffects, setCelebrationEffects] = useState(true);
  const [hapticFeedback, setHapticFeedback] = useState(true);
  const [checkoutHints, setCheckoutHints] = useState(true);
  const [keepAwake, setKeepAwake] = useState(true);
  const [defaultStartScore, setDefaultStartScore] = useState<number>(501);
  const [defaultCheckout, setDefaultCheckout] = useState<string>("Double Out");
  const [defaultTargetLegs, setDefaultTargetLegs] = useState<number>(3);
  const [accent, setAccent] = useState<string>("cyan");
  const [reduceMotion, setReduceMotion] = useState(false);

  const [activeTab, setActiveTab] = useState<TabId>("profile");
  const [savedMessage, setSavedMessage] = useState(false);

  useEffect(() => {
    async function loadSettings() {
      // 1. Supabase Session laden
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push("/login");
        return;
      }
      setUserId(session.user.id);

      // 2. Profil-Daten aus Supabase abrufen
      const { data } = await supabase
        .from("profiles")
        .select("username, accepts_friend_requests, status")
        .eq("id", session.user.id)
        .single();

      if (data) {
        if (data.username) setUsername(data.username);
        if (data.accepts_friend_requests !== null)
          setAcceptRequests(data.accepts_friend_requests);
        if (data.status) setUserStatus(data.status);
      }

      // 3. Lokale Spieleinstellungen laden
      const savedSettings = localStorage.getItem("aerodart_user_settings");
      if (savedSettings) {
        try {
          const parsed = JSON.parse(savedSettings);
          if (parsed.soundEnabled !== undefined) setSoundEnabled(parsed.soundEnabled);
          if (parsed.inputModeDefault) setInputModeDefault(parsed.inputModeDefault);
          if (parsed.autoNextTurn !== undefined) setAutoNextTurn(parsed.autoNextTurn);

          if (parsed.soundVolume !== undefined) setSoundVolume(parsed.soundVolume);
          if (parsed.celebrationEffects !== undefined) setCelebrationEffects(parsed.celebrationEffects);
          if (parsed.hapticFeedback !== undefined) setHapticFeedback(parsed.hapticFeedback);
          if (parsed.checkoutHints !== undefined) setCheckoutHints(parsed.checkoutHints);
          if (parsed.keepAwake !== undefined) setKeepAwake(parsed.keepAwake);
          if (parsed.defaultStartScore) setDefaultStartScore(parsed.defaultStartScore);
          if (parsed.defaultCheckout) setDefaultCheckout(parsed.defaultCheckout);
          if (parsed.defaultTargetLegs) setDefaultTargetLegs(parsed.defaultTargetLegs);
          if (parsed.accent) setAccent(parsed.accent);
          if (parsed.reduceMotion !== undefined) setReduceMotion(parsed.reduceMotion);
        } catch (e) {
          console.error(e);
        }
      }

      setLoading(false);
    }

    loadSettings();
  }, [router]);

  // Speichern in Supabase & LocalStorage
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
    }

    const localSettings = {
      soundEnabled,
      inputModeDefault,
      autoNextTurn,
      soundVolume,
      celebrationEffects,
      hapticFeedback,
      checkoutHints,
      keepAwake,
      defaultStartScore,
      defaultCheckout,
      defaultTargetLegs,
      accent,
      reduceMotion,
    };
    localStorage.setItem("aerodart_user_settings", JSON.stringify(localSettings));

    const profileData = JSON.parse(localStorage.getItem("aerodart_user_profile") || "{}");
    localStorage.setItem(
      "aerodart_user_profile",
      JSON.stringify({ ...profileData, username, status: userStatus })
    );

    setLoading(false);
    setSavedMessage(true);
    setTimeout(() => setSavedMessage(false), 2500);
  };

  const accentRgb = (ACCENTS.find((a) => a.id === accent) || ACCENTS[0]).rgb;
  const themeVars = { "--ac": accentRgb } as React.CSSProperties;
  const currentStatus = STATUS_OPTIONS.find((s) => s.value === userStatus) || STATUS_OPTIONS[0];

  if (loading) {
    return (
      <div
        style={themeVars}
        className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#02030a] font-mono text-slate-100"
      >
        <style>{`
          @keyframes st-spin { to { transform: rotate(360deg) } }
          @keyframes st-spin-rev { to { transform: rotate(-360deg) } }
          @keyframes st-pulse { 0%,100% { opacity: .5 } 50% { opacity: 1 } }
        `}</style>
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[rgba(var(--ac),0.15)] blur-[110px]" style={{ animation: "st-pulse 3s ease-in-out infinite" }} />
        <div className="relative flex flex-col items-center gap-6">
          <div className="relative h-16 w-16">
            <div className="absolute inset-0 rounded-full border-2 border-transparent border-r-[rgba(var(--ac),0.4)] border-t-[rgb(var(--ac))]" style={{ animation: "st-spin 1.1s linear infinite" }} />
            <div className="absolute inset-2.5 rounded-full border-2 border-transparent border-b-indigo-400 border-l-indigo-400/40" style={{ animation: "st-spin-rev 1.6s linear infinite" }} />
            <div className="absolute inset-[26px] rounded-full bg-[rgb(var(--ac))] shadow-[0_0_20px_rgba(var(--ac),0.9)]" style={{ animation: "st-pulse 1.4s ease-in-out infinite" }} />
          </div>
          <span className="text-xs uppercase tracking-[0.3em] text-slate-300">Lade Einstellungen...</span>
        </div>
      </div>
    );
  }

  return (
    <div
      style={themeVars}
      data-rm={reduceMotion ? "true" : "false"}
      className="relative flex min-h-screen overflow-hidden bg-[#02030a] font-sans text-slate-100 selection:bg-[rgb(var(--ac))] selection:text-black"
    >
      <style>{`
        @keyframes st-aurora { 0%,100% { transform: translate(0,0) scale(1) } 33% { transform: translate(50px,-30px) scale(1.12) } 66% { transform: translate(-40px,25px) scale(.95) } }
        @keyframes st-shimmer { to { background-position: 200% center } }
        [data-rm="true"] *, [data-rm="true"] *::before, [data-rm="true"] *::after { animation: none !important; transition-duration: .01ms !important }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important }
        }
      `}</style>

      {/* Hintergrund */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.3]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(148,163,184,.08) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.08) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse at 50% 0%, black 20%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 0%, black 20%, transparent 75%)",
        }}
      />
      <div className="pointer-events-none fixed left-1/3 top-0 h-[640px] w-[640px] rounded-full bg-[rgba(var(--ac),0.14)] blur-[160px] transition-colors duration-700" style={{ animation: "st-aurora 22s ease-in-out infinite" }} />
      <div className="pointer-events-none fixed bottom-0 right-0 h-[520px] w-[520px] rounded-full bg-indigo-600/15 blur-[160px]" style={{ animation: "st-aurora 28s ease-in-out infinite reverse" }} />
      <div className="pointer-events-none fixed inset-0" style={{ background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,.6) 100%)" }} />

      {/* Sidebar Integration */}
      <Sidebar />

      {/* Hauptbereich */}
      <main className="relative z-10 mx-auto max-w-5xl flex-1 space-y-7 p-6 pb-28 lg:ml-64 lg:p-10">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col gap-5 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <h1 className="flex items-center gap-3 font-mono text-3xl font-black tracking-tight text-white">
              <span>⚙️</span>
              <span
                className="bg-clip-text text-transparent"
                style={{
                  backgroundImage: "linear-gradient(90deg,#ffffff,rgb(var(--ac)),#ffffff)",
                  backgroundSize: "200% auto",
                  animation: "st-shimmer 6s linear infinite",
                }}
              >
                EINSTELLUNGEN
              </span>
            </h1>
            <p className="mt-1 font-mono text-xs text-slate-400">
              Verwalte deine Profil-Optionen, Status, Sound & Match-Präferenzen
            </p>
          </div>

          <motion.button
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.95 }}
            onClick={handleSaveAll}
            className="group relative cursor-pointer overflow-hidden rounded-xl bg-[rgb(var(--ac))] px-7 py-3 font-mono text-xs font-black uppercase tracking-wider text-slate-950 shadow-[0_0_30px_rgba(var(--ac),0.4)] transition-shadow hover:shadow-[0_0_45px_rgba(var(--ac),0.6)]"
          >
            <span className="relative z-10">Speichern</span>
            <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/50 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
          </motion.button>
        </motion.div>

        {/* Erfolgsmeldung Banner */}
        <AnimatePresence>
          {savedMessage && (
            <motion.div
              initial={{ opacity: 0, y: -12, height: 0 }}
              animate={{ opacity: 1, y: 0, height: "auto" }}
              exit={{ opacity: 0, y: -12, height: 0 }}
              className="overflow-hidden"
            >
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 font-mono text-xs text-emerald-300 shadow-[0_0_30px_rgba(52,211,153,0.15)] backdrop-blur-xl">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-emerald-400/20">✓</span>
                Einstellungen erfolgreich aktualisiert!
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tabs */}
        <div className="flex gap-1.5 overflow-x-auto rounded-2xl border border-white/[0.08] bg-white/[0.03] p-1.5 backdrop-blur-2xl">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 font-mono text-xs font-bold transition-colors ${
                  active ? "text-[rgb(var(--ac))]" : "text-slate-400 hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="settings-tab-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-xl border border-[rgba(var(--ac),0.35)] bg-[rgba(var(--ac),0.12)] shadow-[0_0_25px_rgba(var(--ac),0.18)]"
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
            transition={{ duration: 0.25 }}
            className="space-y-6"
          >
            {/* ============ PROFIL ============ */}
            {activeTab === "profile" && (
              <>
                {/* Profil-Vorschau */}
                <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-white/[0.06] to-transparent p-6 backdrop-blur-2xl">
                  <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[rgba(var(--ac),0.15)] blur-[70px]" />
                  <div className="relative flex items-center gap-5">
                    <div className="relative shrink-0">
                      <div className="absolute -inset-1.5 rounded-full bg-gradient-to-tr from-[rgb(var(--ac))] to-indigo-500 opacity-70 blur-md" />
                      <div className="relative grid h-16 w-16 place-items-center rounded-full bg-gradient-to-tr from-[rgb(var(--ac))] to-blue-600 text-2xl font-black uppercase text-slate-950">
                        {username?.[0] || "U"}
                      </div>
                      <span className={`absolute bottom-0 right-0 h-4 w-4 rounded-full border-[3px] border-[#070b14] ${currentStatus.dot}`} />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-xl font-black text-white">{username || "Spieler"}</div>
                      <div className="mt-1 font-mono text-xs text-slate-400">
                        {currentStatus.icon} {currentStatus.label}
                        <span className="mx-2 text-slate-600">•</span>
                        {acceptRequests ? "Freundschaftsanfragen offen" : "Keine Freundschaftsanfragen"}
                      </div>
                    </div>
                  </div>
                </div>

                <Card title="Spieler-Profil & Status" subtitle="Wird in deinem Profil gespeichert" icon="👤">
                  <div className="space-y-1.5">
                    <label className="block font-mono text-xs text-slate-400">Benutzername</label>
                    <input
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.1] bg-black/40 px-4 py-3 font-mono text-sm text-white transition-all focus:border-[rgba(var(--ac),0.7)] focus:shadow-[0_0_25px_rgba(var(--ac),0.18)] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block font-mono text-xs text-slate-400">Online-Status</label>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {STATUS_OPTIONS.map((s) => {
                        const active = userStatus === s.value;
                        return (
                          <motion.button
                            type="button"
                            key={s.value}
                            whileHover={{ y: -2 }}
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setUserStatus(s.value)}
                            className={`cursor-pointer rounded-xl border px-3 py-3 font-mono text-xs font-bold transition-all ${
                              active
                                ? "border-[rgba(var(--ac),0.6)] bg-[rgba(var(--ac),0.12)] text-white shadow-[0_0_22px_rgba(var(--ac),0.25)]"
                                : "border-white/10 bg-black/30 text-slate-400 hover:border-white/20 hover:text-white"
                            }`}
                          >
                            {s.icon} {s.label}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  <Row title="Freundschaftsanfragen" desc="Anfragen von anderen Spielern erlauben" icon="🤝">
                    <Toggle checked={acceptRequests} onChange={() => setAcceptRequests(!acceptRequests)} label="Freundschaftsanfragen" />
                  </Row>
                </Card>
              </>
            )}

            {/* ============ SOUND & EFFEKTE ============ */}
            {activeTab === "sound" && (
              <Card title="Sound & Effekte" subtitle="Wird auf diesem Gerät gespeichert" icon="🔊">
                <Row title="Soundeffekte" desc="Treffer- und Klick-Sounds abspielen" icon="🔔">
                  <Toggle checked={soundEnabled} onChange={() => setSoundEnabled(!soundEnabled)} label="Soundeffekte" />
                </Row>

                <Row title="Lautstärke" desc={`Gesamtlautstärke der Effekte: ${soundVolume}%`} icon="🎚️" disabled={!soundEnabled}>
                  <div className="flex w-48 items-center gap-3">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      step="5"
                      value={soundVolume}
                      disabled={!soundEnabled}
                      onChange={(e) => setSoundVolume(Number(e.target.value))}
                      style={{ accentColor: `rgb(${accentRgb})` }}
                      className="w-full cursor-pointer"
                    />
                    <span className="w-9 text-right font-mono text-xs font-bold tabular-nums text-[rgb(var(--ac))]">{soundVolume}</span>
                  </div>
                </Row>

                <Row title="Checkout-Feier" desc="Animation und Effekt bei 180, Checkout und Leg-Gewinn" icon="🎆">
                  <Toggle checked={celebrationEffects} onChange={() => setCelebrationEffects(!celebrationEffects)} label="Checkout-Feier" />
                </Row>

                <Row title="Haptisches Feedback" desc="Kurze Vibration bei Eingaben (nur Mobilgeräte)" icon="📳">
                  <Toggle checked={hapticFeedback} onChange={() => setHapticFeedback(!hapticFeedback)} label="Haptisches Feedback" />
                </Row>
              </Card>
            )}

            {/* ============ MATCH ============ */}
            {activeTab === "match" && (
              <>
                <Card title="Eingabe-Optionen" subtitle="Wird auf diesem Gerät gespeichert" icon="🎯">
                  <Row title="Standard-Eingabemodus" desc="Sollen beim Match-Start einzelne Darts oder Aufnahmen gewählt sein?" icon="✍️">
                    <Segmented
                      idPrefix="input"
                      value={inputModeDefault}
                      onChange={setInputModeDefault}
                      options={[
                        { value: "darts", label: "Darts" },
                        { value: "total", label: "Gesamt" },
                      ]}
                    />
                  </Row>

                  <Row title="Automatischer Turn-Wechsel" desc="Nach 3 geworfenen Darts automatisch den nächsten Spieler aufrufen." icon="⏭️">
                    <Toggle checked={autoNextTurn} onChange={() => setAutoNextTurn(!autoNextTurn)} label="Automatischer Turn-Wechsel" />
                  </Row>

                  <Row title="Checkout-Vorschläge" desc="Mögliche Finish-Wege anzeigen, sobald ein Checkout möglich ist" icon="💡">
                    <Toggle checked={checkoutHints} onChange={() => setCheckoutHints(!checkoutHints)} label="Checkout-Vorschläge" />
                  </Row>

                  <Row title="Bildschirm aktiv lassen" desc="Verhindert, dass das Display während eines Matches ausgeht" icon="🔆">
                    <Toggle checked={keepAwake} onChange={() => setKeepAwake(!keepAwake)} label="Bildschirm aktiv lassen" />
                  </Row>
                </Card>

                <Card title="Match-Voreinstellungen" subtitle="Dein Standard für neue X01-Matches" icon="🏁">
                  <Row title="Start Score" desc="Vorausgewählter Startwert" icon="🔢">
                    <Segmented
                      idPrefix="score"
                      value={defaultStartScore}
                      onChange={setDefaultStartScore}
                      options={[301, 501, 701, 1001].map((n) => ({ value: n, label: String(n) }))}
                    />
                  </Row>

                  <Row title="Checkout-Modus" desc="Vorausgewählte Finish-Regel" icon="🎬">
                    <Segmented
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

                  <Row title="Benötigte Legs" desc="Vorausgewähltes „First to“" icon="🏆">
                    <Segmented
                      idPrefix="legs"
                      value={defaultTargetLegs}
                      onChange={setDefaultTargetLegs}
                      options={[1, 2, 3, 5, 7].map((n) => ({ value: n, label: String(n) }))}
                    />
                  </Row>
                </Card>
              </>
            )}

            {/* ============ DARSTELLUNG ============ */}
            {activeTab === "design" && (
              <Card title="Darstellung" subtitle="Wird auf diesem Gerät gespeichert" icon="🎨">
                <div className="space-y-2.5">
                  <div>
                    <span className="block text-xs font-bold text-white">Akzentfarbe</span>
                    <span className="mt-0.5 block text-[11px] text-slate-400">Vorschau gilt sofort auf dieser Seite</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                    {ACCENTS.map((a) => {
                      const active = accent === a.id;
                      return (
                        <motion.button
                          type="button"
                          key={a.id}
                          whileHover={{ y: -3 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setAccent(a.id)}
                          className={`relative cursor-pointer overflow-hidden rounded-2xl border p-4 text-center transition-all ${
                            active ? "border-white/40 bg-white/[0.06]" : "border-white/10 bg-black/30 hover:border-white/25"
                          }`}
                          style={active ? { boxShadow: `0 0 30px rgba(${a.rgb},0.35)` } : undefined}
                        >
                          <span
                            className="mx-auto mb-2 block h-8 w-8 rounded-full"
                            style={{
                              background: `radial-gradient(circle at 30% 30%, rgba(255,255,255,.6), rgb(${a.rgb}) 55%)`,
                              boxShadow: `0 0 20px rgba(${a.rgb},0.6)`,
                            }}
                          />
                          <span className="font-mono text-[11px] font-bold text-slate-200">{a.label}</span>
                          {active && <span className="absolute right-2 top-2 text-[10px] text-white">✓</span>}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                <Row title="Animationen reduzieren" desc="Weniger Bewegung und Leuchteffekte, schont Akku und Augen" icon="🌙">
                  <Toggle checked={reduceMotion} onChange={() => setReduceMotion(!reduceMotion)} label="Animationen reduzieren" />
                </Row>
              </Card>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Erweiterungen Platzhalter */}
        <div className="space-y-1 rounded-3xl border border-dashed border-white/10 p-6 text-center">
          <span className="block font-mono text-xs uppercase text-slate-500">🚀 Zukünftige Updates</span>
          <p className="font-mono text-[11px] text-slate-600">
            Autodarts Hardware-Anbindung, Kamera-Kalibrierung & Benachrichtigungen.
          </p>
        </div>
      </main>
    </div>
  );
}
