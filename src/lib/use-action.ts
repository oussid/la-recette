"use client";

import { useState, useTransition } from "react";

export type ActionIssue = { path: string; message: string };
type Result<T> = { ok: true; data: T } | { ok: false; error: string; issues?: ActionIssue[] };

/** Runs a server action with pending + error state. `issues` holds per-field validation errors. */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [issues, setIssues] = useState<ActionIssue[]>([]);

  function run<I, T>(
    action: (input: I) => Promise<Result<T>>,
    input: I,
    onSuccess?: (data: T) => void,
    onError?: (error: string, issues: ActionIssue[]) => void,
  ) {
    setError(null);
    setIssues([]);
    startTransition(async () => {
      const res = await action(input);
      if (!res.ok) {
        const where = res.issues?.[0]?.path;
        setError(where ? `${where}: ${res.error}` : res.error);
        setIssues(res.issues ?? []);
        onError?.(res.error, res.issues ?? []);
        return;
      }
      onSuccess?.(res.data);
    });
  }

  return { run, pending, error, issues, setError };
}
