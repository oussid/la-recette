import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cx } from "@/lib/text";

const variants = {
  primary: "bg-brand text-ink hover:bg-brand-strong",
  secondary: "bg-surface-2 text-ink hover:bg-line",
  danger: "bg-red-600 text-white hover:bg-red-700",
  whatsapp: "bg-green-600 text-white hover:bg-green-700",
};
type Variant = keyof typeof variants;
export const buttonClass = (v: Variant) =>
  cx(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition",
    "active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
    variants[v],
  );

export function Button({ variant = "primary", className, ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button type="button" className={cx(buttonClass(variant), className)} {...props} />;
}

export function ButtonLink({ variant = "primary", className, ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={cx(buttonClass(variant), className)} {...props} />;
}

/** Round, icon-only control. `label` is required: it is the accessible name and the tooltip. */
const iconButtonClass =
  "relative inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink transition hover:bg-black/5 active:scale-95";

export function IconButton({ label, className, ...props }: ComponentProps<"button"> & { label: string }) {
  return <button type="button" aria-label={label} title={label} className={cx(iconButtonClass, className)} {...props} />;
}

export function IconLink({ label, className, ...props }: ComponentProps<typeof Link> & { label: string }) {
  return <Link aria-label={label} title={label} className={cx(iconButtonClass, className)} {...props} />;
}

const badgeTones = {
  neutral: "bg-surface-2 text-muted",
  brand: "bg-brand text-ink",
};

export function Badge({ tone = "neutral", className, children }: { tone?: keyof typeof badgeTones; className?: string; children: ReactNode }) {
  return (
    <span className={cx("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", badgeTones[tone], className)}>
      {children}
    </span>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("rounded-2xl bg-white p-4 shadow-sm ring-1 ring-line", className)}>{children}</div>;
}

/** Loading placeholder block; `onDark` for use on the ink hero. */
export function Skeleton({ className, onDark }: { className?: string; onDark?: boolean }) {
  return (
    <div
      aria-hidden
      className={cx("animate-pulse motion-reduce:animate-none", onDark ? "bg-white/10" : "bg-surface-2", className)}
    />
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div className="space-y-1">
      <label>{label}</label>
      {children}
      {hint && <p className="text-xs text-muted">{hint}</p>}
    </div>
  );
}

export function ErrorText({ children }: { children?: ReactNode }) {
  return children ? <p className="text-sm text-red-600" role="alert">{children}</p> : null;
}

export function Loading() {
  return <p className="p-4 text-muted">Chargement…</p>;
}
