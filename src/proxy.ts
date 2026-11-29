import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";
import { LOCALE_COOKIE, LOCALE_HEADER, type Locale } from "@/i18n/config";
import { localizePath, stripLocale } from "@/i18n/paths";
import { routeLocale } from "@/i18n/routing";

/** Pages that need an account; the redirect is optimistic, see below. */
const PROTECTED = ["/admin", "/orders", "/account"];
const isProtected = (path: string) => PROTECTED.some((p) => path === p || path.startsWith(`${p}/`));

const YEAR = 60 * 60 * 24 * 365;

/**
 * Every page request: picks its locale (see `routeLocale`), tells the server which one it is
 * (the `x-locale` header, for Server Actions), and sends guests away from account pages.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const route = routeLocale({
    pathname,
    method: request.method,
    cookie: request.cookies.get(LOCALE_COOKIE)?.value,
    acceptLanguage: request.headers.get("accept-language"),
  });

  if (route.action === "redirect") {
    return remember(NextResponse.redirect(new URL(route.to + search, request.url)), route.remember);
  }

  // Optimistic redirect only (cookie presence) for nicer UX.
  // NOT a security boundary: every page, service and action re-validates the session.
  const path = stripLocale(pathname);
  if (isProtected(path) && !getSessionCookie(request)) {
    const login = new URL(localizePath("/login", route.locale), request.url);
    login.searchParams.set("next", path);
    return NextResponse.redirect(login);
  }

  const headers = new Headers(request.headers);
  headers.set(LOCALE_HEADER, route.locale); // overwrites anything the client sent
  const response = route.rewrite
    ? NextResponse.rewrite(new URL(route.rewrite + search, request.url), { request: { headers } })
    : NextResponse.next({ request: { headers } });
  return remember(response, route.remember);
}

function remember(response: NextResponse, locale: Locale | undefined) {
  if (locale) response.cookies.set(LOCALE_COOKIE, locale, { path: "/", maxAge: YEAR, sameSite: "lax" });
  return response;
}

export const config = {
  // Pages only: not the API, Next's assets or files with an extension.
  matcher: ["/((?!api/|_next/|.*\\..*).*)"],
};
