import "server-only";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { localizedRedirect } from "@/i18n/server";
import { auth } from "./auth";

export type Role = "customer" | "admin";
export type SessionUser = { id: string; name: string; email: string; role: Role };

/** Data Access Layer entry point: one validated session read per request. */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email, role } = session.user as typeof session.user & { role?: string };
  return { id, name, email, role: role === "admin" ? "admin" : "customer" };
});

export async function requireUser(next = "/"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) return localizedRedirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/** Non-admins get a 404 so the admin area isn't advertised. */
export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser("/admin");
  if (user.role !== "admin") notFound();
  return user;
}
