"use client";

/* ------------------------------------------------------------------ */
/*  CELEBRATION - AERODART                                             */
/*  Konfetti + "180!"-Banner. Beachtet "Checkout-Feier" in den         */
/*  Einstellungen und die Systemeinstellung "Bewegung reduzieren".     */
/* ------------------------------------------------------------------ */

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { readCachedPrefs } from "@/lib/userPrefs";

export type CelebrationKind = "confetti" | "oneEighty";
export interface CelebrationEvent {
  id: number;
  kind: CelebrationKind;
}

/** Kleiner Hook: `const [event, celebrate] = useCelebration();` */
export function useCelebration() {
  const [event, setEvent] = useState<CelebrationEvent | null>(null);
  const celebrate = useCallback((kind: CelebrationKind = "confetti") => {
    if (!readCachedPrefs().celebrationEffects) return;
    setEvent({ id: Date.now() + Math.random(), kind });
  }, []);
  return [event, celebrate] as const;
}

const COLORS = ["#67e8f9", "#818cf8", "#fbbf24", "#34d399", "#f472b6", "#ffffff"];

export default function Celebration({ event }: { event: CelebrationEvent | null }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!event) return;
    setVisible(true);
    const t = setTimeout(() => setVisible(false), event.kind === "oneEighty" ? 2400 : 3200);
    return () => clearTimeout(t);
  }, [event]);

  const particles = useMemo(() => {
    if (!event) return [];
    const count = event.kind === "oneEighty" ? 46 : 64;
    return Array.from({ length: count }, (_, i) => ({
      key: i,
      left: Math.random() * 100,
      delay: Math.random() * 0.5,
      duration: 1.8 + Math.random() * 1.6,
      size: 6 + Math.random() * 7,
      drift: (Math.random() - 0.5) * 220,
      spin: (Math.random() - 0.5) * 900,
      color: COLORS[i % COLORS.length],
      round: Math.random() > 0.55,
    }));
  }, [event]);

  if (!event || !visible) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-[70] overflow-hidden" aria-hidden="true">
      <style>{`
        @keyframes cel-fall {
          0%   { transform: translate3d(0,-8vh,0) rotate(0deg); opacity: 1 }
          85%  { opacity: 1 }
          100% { transform: translate3d(var(--dx),108vh,0) rotate(var(--rot)); opacity: 0 }
        }
        @keyframes cel-pop {
          0%   { transform: scale(.4); opacity: 0 }
          18%  { transform: scale(1.12); opacity: 1 }
          30%  { transform: scale(1) }
          82%  { opacity: 1 }
          100% { transform: scale(1.06); opacity: 0 }
        }
        @media (prefers-reduced-motion: reduce) { .cel-p { display: none } }
      `}</style>

      {particles.map((p) => (
        <span
          key={p.key}
          className="cel-p absolute top-0 block"
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.round ? p.size : p.size * 0.5,
              background: p.color,
              borderRadius: p.round ? "999px" : "2px",
              "--dx": `${p.drift}px`,
              "--rot": `${p.spin}deg`,
              animation: `cel-fall ${p.duration}s ${p.delay}s cubic-bezier(.2,.6,.4,1) forwards`,
              opacity: 0,
            } as React.CSSProperties
          }
        />
      ))}

      {event.kind === "oneEighty" && (
        <div className="absolute inset-0 grid place-items-center">
          <div
            className="rounded-[2rem] border border-white/15 bg-[#0a0e1a]/80 px-12 py-6 text-center backdrop-blur-xl"
            style={{ animation: "cel-pop 2.3s cubic-bezier(.16,1,.3,1) forwards" }}
          >
            <div className="text-7xl font-black tracking-tight text-white sm:text-8xl">180!</div>
            <div className="mt-1 text-sm font-medium text-amber-200">Maximum erreicht</div>
          </div>
        </div>
      )}
    </div>
  );
}
