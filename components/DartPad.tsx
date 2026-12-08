"use client";

import React, { useState } from "react";
import type { Throw } from "@/lib/dartEngine";

/* ------------------------------------------------------------------ */
/*  DART PAD - AERODART                                                */
/*  Eingabe eines einzelnen Darts: Multiplikator wählen, dann Zahl.    */
/* ------------------------------------------------------------------ */

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300/70";

const MULTS: { val: 1 | 2 | 3; label: string; active: string }[] = [
  { val: 1, label: "Single", active: "bg-white font-bold text-slate-950" },
  { val: 2, label: "Double", active: "bg-cyan-300 font-bold text-slate-950" },
  { val: 3, label: "Triple", active: "bg-amber-400 font-bold text-slate-950" },
];

const KEY = `flex cursor-pointer items-center justify-center rounded-2xl bg-white/[0.04] py-3 text-base font-bold tabular-nums text-white ring-1 ring-inset ring-white/10 transition-all hover:bg-cyan-400/15 hover:ring-cyan-300/50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white/[0.04] disabled:hover:ring-white/10 ${FOCUS}`;

export default function DartPad({
  onThrow,
  onUndo,
  canUndo,
  disabled,
}: {
  onThrow: (t: Throw) => void;
  onUndo: () => void;
  canUndo: boolean;
  disabled?: boolean;
}) {
  const [mult, setMult] = useState<1 | 2 | 3>(1);

  const send = (base: number) => {
    if (disabled) return;
    onThrow({ base, mult: base === 0 ? 1 : mult });
    setMult(1);
  };

  return (
    <div className="space-y-3">
      <div role="group" aria-label="Multiplikator" className="grid grid-cols-3 gap-1.5 rounded-full bg-white/[0.04] p-1.5 ring-1 ring-inset ring-white/10">
        {MULTS.map((m) => (
          <button
            type="button"
            key={m.val}
            disabled={disabled}
            aria-pressed={mult === m.val}
            onClick={() => setMult(m.val)}
            className={`cursor-pointer rounded-full py-2 text-xs font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS} ${
              mult === m.val ? m.active : "text-slate-400 hover:text-white"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-5 gap-1.5">
        {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
          <button type="button" key={n} disabled={disabled} onClick={() => send(n)} className={KEY}>
            {n}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          disabled={disabled || mult === 3}
          onClick={() => send(25)}
          aria-label="Bull"
          className={KEY}
        >
          Bull
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => send(0)}
          className={`cursor-pointer rounded-2xl bg-rose-500/10 py-3 text-sm font-semibold text-rose-200 ring-1 ring-inset ring-rose-300/25 transition-colors hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS}`}
        >
          Fehlwurf
        </button>
        <button
          type="button"
          disabled={!canUndo}
          onClick={onUndo}
          className={`cursor-pointer rounded-2xl bg-white/[0.06] py-3 text-sm font-semibold text-slate-200 ring-1 ring-inset ring-white/10 transition-colors hover:bg-white/[0.12] disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS}`}
        >
          ↩ Zurück
        </button>
      </div>
    </div>
  );
}
