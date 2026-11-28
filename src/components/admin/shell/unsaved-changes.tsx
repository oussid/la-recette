"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useRef, type ComponentProps, type ReactNode, type RefObject } from "react";

const LEAVE_MESSAGE = "Vous avez des modifications non enregistrées. Quitter cette page quand même ?";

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
  return (
    <Link
      {...props}
      onNavigate={(e) => {
        if (dirty.current && !window.confirm(LEAVE_MESSAGE)) e.preventDefault();
        onNavigate?.(e);
      }}
    />
  );
}
