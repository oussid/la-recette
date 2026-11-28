import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

const variants = {
  primary: "bg-orange-500 text-white hover:bg-orange-600",
  secondary: "bg-white border border-neutral-300 hover:bg-neutral-100",
  danger: "bg-red-600 text-white hover:bg-red-700",
  whatsapp: "bg-green-600 text-white hover:bg-green-700",
};
type Variant = keyof typeof variants;
export const buttonClass = (v: Variant) =>
  `inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold disabled:opacity-50 ${variants[v]}`;

export function Button({ variant = "primary", className = "", ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return <button type="button" className={`${buttonClass(variant)} ${className}`} {...props} />;
}

export function ButtonLink({ variant = "primary", className = "", ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={`${buttonClass(variant)} ${className}`} {...props} />;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl bg-white p-4 shadow-sm ${className}`}>{children}</div>;
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div className="space-y-1">
      <label>{label}</label>
      {children}
      {hint && <p className="text-xs text-neutral-500">{hint}</p>}
    </div>
  );
}

export function ErrorText({ children }: { children?: ReactNode }) {
  return children ? <p className="text-sm text-red-600" role="alert">{children}</p> : null;
}

export function Loading() {
  return <p className="p-4 text-neutral-500">Chargement…</p>;
}
