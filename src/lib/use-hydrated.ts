"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/**
 * False during SSR and hydration, true after. For UI that depends on browser-only state
 * (the localStorage cart), so the server HTML shows a placeholder, not a wrong empty state.
 */
export const useHydrated = () =>
  useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
