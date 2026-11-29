"use client";

import { createContext, useContext, useEffect, useRef, type ComponentProps, type ReactNode, type RefObject } from "react";
import { useI18n } from "@/i18n/client";
import { Link } from "@/i18n/navigation";

/** Whether a form on the page has unsaved edits. A ref: links read it on click, nothing re-renders. */
const DirtyContext = createContext<RefObject<boolean>>({ current: false });

export function UnsavedChangesProvider({ children }: { children: ReactNode }) {
  const dirty = useRef(false);
  return <DirtyContext value={dirty}>{children}</DirtyContext>;
}

/**
 * Marks the page as holding unsaved edits while `dirty`: in-app `GuardedLink`s ask before
 * leaving, and the browser asks before a reload or closing the tab.
 */
export function useUnsavedChanges(dirty: boolean) {
  const ref = useContext(DirtyContext);
  useEffect(() => {
    ref.current = dirty;
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => {
      ref.current = false;
      window.removeEventListener("beforeunload", warn);
    };
  }, [ref, dirty]);
}

/** A `Link` that asks for confirmation first when the page has unsaved edits. */
export function GuardedLink({ onNavigate, ...props }: ComponentProps<typeof Link>) {
  const dirty = useContext(DirtyContext);
  const { t } = useI18n();
  return (
    <Link
      {...props}
      onNavigate={(e) => {
        if (dirty.current && !window.confirm(t("admin.leaveWarning"))) e.preventDefault();
        onNavigate?.(e);
      }}
    />
  );
}
