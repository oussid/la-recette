import "server-only";
import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { z } from "zod";
import { getCurrentUser, type SessionUser } from "@/server/auth/session";
import { rateLimit } from "@/server/rate-limit";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; issues?: { path: string; message: string }[] };

/** Throw from services for errors that are safe to show to the user. */
export class ActionError extends Error {}

type Access = "public" | "user" | "admin";
type Ctx<A extends Access> = { user: A extends "public" ? SessionUser | null : SessionUser };

type Options<S extends z.ZodType, A extends Access> = {
  schema: S;
  access: A;
  /** Requests per minute per user (or IP for guests). */
  rateLimitPerMinute?: number;
  name?: string;
};

/**
 * The single entry point for every Server Action:
 * session → role check → rate limit → zod validation → handler → safe error mapping.
 */
export function defineAction<S extends z.ZodType, A extends Access, R>(
  opts: Options<S, A>,
  handler: (input: z.output<S>, ctx: Ctx<A>) => Promise<R>,
) {
  return async (raw: z.input<S>): Promise<ActionResult<R>> => {
    try {
      const user = await getCurrentUser();
      if (opts.access !== "public" && !user) return { ok: false, error: "Veuillez vous connecter" };
      if (opts.access === "admin" && user?.role !== "admin") return { ok: false, error: "Accès refusé" };

      if (opts.rateLimitPerMinute) {
        const who = user?.id ?? (await clientIp());
        if (!rateLimit(`${opts.name ?? "action"}:${who}`, opts.rateLimitPerMinute, 60_000)) {
          return { ok: false, error: "Trop de requêtes, réessayez dans un instant" };
        }
      }

      const parsed = opts.schema.safeParse(raw);
      if (!parsed.success) {
        const issues = parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }));
        return { ok: false, error: issues[0]?.message ?? "Données invalides", issues };
      }

      return { ok: true, data: await handler(parsed.data, { user } as Ctx<A>) };
    } catch (error) {
      unstable_rethrow(error); // let redirect()/notFound() through
      if (error instanceof ActionError) return { ok: false, error: error.message };
      const known = mapDbError(error);
      if (known) return { ok: false, error: known };
      console.error("[action]", opts.name ?? "", error);
      return { ok: false, error: "Une erreur est survenue" };
    }
  };
}

function mapDbError(error: unknown): string | null {
  const code = pgCode(error) ?? pgCode((error as { cause?: unknown })?.cause);
  if (code === "23505") return "Existe déjà (le nom et le slug doivent être uniques)";
  if (code === "23503") return "Encore utilisé ailleurs, impossible de supprimer";
  if (code === "23514") return "Valeur invalide";
  return null;
}

function pgCode(e: unknown): string | undefined {
  return typeof e === "object" && e && "code" in e && typeof e.code === "string" ? e.code : undefined;
}

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}
