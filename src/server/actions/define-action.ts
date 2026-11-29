import "server-only";
import { headers } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import type { MessageKey } from "@/i18n/messages";
import { getRequestI18n } from "@/i18n/server";
import type { I18n } from "@/i18n/translator";
import { validate } from "@/i18n/zod";
import { getCurrentUser, type SessionUser } from "@/server/auth/session";
import { rateLimit } from "@/server/rate-limit";

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; issues?: { path: string; message: string }[] };

type ErrorValues = Record<string, string | number | ((i18n: I18n) => string)>;

/**
 * Throw from services for errors that are safe to show to the user. Thrown with a dictionary
 * key, said in the request's language by `defineAction`; values that depend on the language
 * (an amount, a status name) are functions of it. `ActionError.text` carries a message that
 * is already translated.
 */
export class ActionError extends Error {
  private constructor(
    private readonly say: (i18n: I18n) => string,
    debug: string,
  ) {
    super(debug);
  }

  static key(key: MessageKey, values: ErrorValues = {}) {
    return new ActionError((i18n) => {
      const resolved = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, typeof v === "function" ? v(i18n) : v]));
      return (i18n.t as (key: string, values: Record<string, string | number>) => string)(key, resolved);
    }, key);
  }

  static text(message: string) {
    return new ActionError(() => message, message);
  }

  messageIn(i18n: I18n) {
    return this.say(i18n);
  }
}

type Access = "public" | "user" | "admin";
type Ctx<A extends Access> = {
  user: A extends "public" ? SessionUser | null : SessionUser;
  /** The request's language (from the page the action was called on). */
  i18n: I18n;
};

type Options<S extends z.ZodType, A extends Access> = {
  schema: S;
  access: A;
  /** Requests per minute per user (or IP for guests). */
  rateLimitPerMinute?: number;
  name?: string;
};

/**
 * The single entry point for every Server Action:
 * session → role check → rate limit → zod validation → handler → safe error mapping,
 * every message in the request's language.
 */
export function defineAction<S extends z.ZodType, A extends Access, R>(
  opts: Options<S, A>,
  handler: (input: z.output<S>, ctx: Ctx<A>) => Promise<R>,
) {
  return async (raw: z.input<S>): Promise<ActionResult<R>> => {
    const i18n = await getRequestI18n();
    const { t } = i18n;
    try {
      const user = await getCurrentUser();
      if (opts.access !== "public" && !user) return { ok: false, error: t("errors.signInRequired") };
      if (opts.access === "admin" && user?.role !== "admin") return { ok: false, error: t("errors.forbidden") };

      if (opts.rateLimitPerMinute) {
        const who = user?.id ?? (await clientIp());
        if (!rateLimit(`${opts.name ?? "action"}:${who}`, opts.rateLimitPerMinute, 60_000)) {
          return { ok: false, error: t("errors.rateLimited") };
        }
      }

      const parsed = validate(opts.schema, raw, i18n);
      if (!parsed.success) return { ok: false, error: parsed.issues[0]?.message ?? t("errors.invalidData"), issues: parsed.issues };

      return { ok: true, data: await handler(parsed.data, { user, i18n } as Ctx<A>) };
    } catch (error) {
      unstable_rethrow(error); // let redirect()/notFound() through
      if (error instanceof ActionError) return { ok: false, error: error.messageIn(i18n) };
      const known = dbErrorKey(error);
      if (known) return { ok: false, error: t(known) };
      console.error("[action]", opts.name ?? "", error);
      return { ok: false, error: t("errors.unexpected") };
    }
  };
}

const DB_ERRORS = {
  "23505": "errors.alreadyExists",
  "23503": "errors.stillInUse",
  "23514": "errors.invalidValue",
} as const satisfies Record<string, MessageKey>;

function dbErrorKey(error: unknown): (typeof DB_ERRORS)[keyof typeof DB_ERRORS] | undefined {
  const code = pgCode(error) ?? pgCode((error as { cause?: unknown })?.cause);
  return code && code in DB_ERRORS ? DB_ERRORS[code as keyof typeof DB_ERRORS] : undefined;
}

function pgCode(e: unknown): string | undefined {
  return typeof e === "object" && e && "code" in e && typeof e.code === "string" ? e.code : undefined;
}

async function clientIp() {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}
