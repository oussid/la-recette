"use client";

import { useSyncExternalStore } from "react";

const STEP_MS = 30_000;

const subscribe = (onTick: () => void) => {
  const timer = setInterval(onTick, STEP_MS);
  return () => clearInterval(timer);
};
// Whole steps, so the snapshot stays the same between ticks.
const getStep = () => Math.floor(Date.now() / STEP_MS);
const getServerStep = () => null;

/**
 * The current time, to the half-minute, kept up to date; null during SSR and hydration so
 * time-dependent UI doesn't mismatch the server HTML.
 */
export function useNow(): Date | null {
  const step = useSyncExternalStore(subscribe, getStep, getServerStep);
  return step === null ? null : new Date(step * STEP_MS);
}
