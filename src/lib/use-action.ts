"use client";

import { useState, useTransition } from "react";

type Result<T> = { ok: true; data: T } | { ok: false; error: string; issues?: { path: string; message: string }[] };

/** Runs a server action with pending + error state. */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function run<I, T>(action: (input: I) => Promise<Result<T>>, input: I, onSuccess?: (data: T) => void) {
    setError(null);
    startTransition(async () => {
      const res = await action(input);
      if (!res.ok) {
        const where = res.issues?.[0]?.path;
        setError(where ? `${where}: ${res.error}` : res.error);
        return;
      }
      onSuccess?.(res.data);
    });
  }

  return { run, pending, error, setError };
}
