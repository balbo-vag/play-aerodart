"use client";

import { useEffect, useState, useRef } from "react";
import { supabase } from "@/lib/supabase";

export type AeroFlyDartEvent = {
  type: "DART_HIT" | "TAKEOUT" | "STATUS";
  segment?: number;
  multiplier?: 1 | 2 | 3;
  label?: string;
  dartIndex?: 1 | 2 | 3;
  confidence?: number;
  timestamp: number;
};

type UseAeroFlyOptions = {
  userId: string | null;
  enabled: boolean;
  onDartHit: (segment: number, multiplier: 1 | 2 | 3, event: AeroFlyDartEvent) => void;
  onTakeout?: () => void;
};

export function useAeroFlyBridge({
  userId,
  enabled,
  onDartHit,
  onTakeout,
}: UseAeroFlyOptions) {
  const [isConnected, setIsConnected] = useState(false);
  const [lastEvent, setLastEvent] = useState<AeroFlyDartEvent | null>(null);

  const onDartHitRef = useRef(onDartHit);
  const onTakeoutRef = useRef(onTakeout);

  useEffect(() => {
    onDartHitRef.current = onDartHit;
    onTakeoutRef.current = onTakeout;
  }, [onDartHit, onTakeout]);

  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`aerofly-live:${userId}`, {
        config: { broadcast: { self: true } }, // self: true erlaubt auch Test-Buttons im Browser
      })
      .on("broadcast", { event: "aerofly_event" }, ({ payload }) => {
        const evt = payload as AeroFlyDartEvent;
        if (!evt) return;

        setLastEvent(evt);
        if (!enabled) return;

        if (evt.type === "DART_HIT" && evt.segment !== undefined) {
          onDartHitRef.current(evt.segment, evt.multiplier || 1, evt);
        } else if (evt.type === "TAKEOUT" && onTakeoutRef.current) {
          onTakeoutRef.current();
        }
      })
      .subscribe((status) => {
        setIsConnected(status === "SUBSCRIBED");
      });

    return () => {
      supabase.removeChannel(channel);
      setIsConnected(false);
    };
  }, [userId, enabled]);

  return { isConnected, lastEvent };
}