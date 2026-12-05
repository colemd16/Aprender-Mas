import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isLocale, LOCALE_COOKIE, LOCALE_COOKIE_OPTIONS, localeFromHeader, type Locale } from "@/i18n/locale";
import { supabaseEnv } from "@/lib/supabase/env";

const PUBLIC_PATHS = ["/login"];
const LOCALE_PREFIX = /^\/(en|es)(?=\/|$)/;

type CookieToSet = { name: string; value: string; options?: Parameters<NextResponse["cookies"]["set"]>[2] };

// Runs before every page. It refreshes the Supabase session cookie, sends signed-out
// visitors to /login, and serves each page in the visitor's language: /journey is
// rendered from /en/journey or /es/journey (the URL in the address bar doesn't change).
// The language is the `lang` cookie; else, for someone signed in, the language their
// profile says they speak (then remembered in the cookie); else the browser's.
// Auth here is a convenience, not the security boundary — every Server Action and data
// read checks the user again (src/lib/auth.ts).
export async function proxy(request: NextRequest) {
  const cookies: CookieToSet[] = [];
  const headers: Record<string, string> = {};
  const { url, key } = supabaseEnv();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, cacheHeaders) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        cookies.push(...cookiesToSet);
        Object.assign(headers, cacheHeaders);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const userId = typeof data?.claims.sub === "string" ? data.claims.sub : null;
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/api/")) return finish(NextResponse.next({ request }), cookies, headers);

  // A URL that already names its language (/es/journey) is served as it is.
  const prefix = pathname.match(LOCALE_PREFIX)?.[1] as Locale | undefined;
  const path = prefix ? pathname.slice(prefix.length + 1) || "/" : pathname;
  const isPublic = PUBLIC_PATHS.some((p) => path === p || path.startsWith(`${p}/`));
  if (!userId && !isPublic) return finish(NextResponse.redirect(new URL("/login", request.url)), cookies, headers);
  if (userId && isPublic) return finish(NextResponse.redirect(new URL("/", request.url)), cookies, headers);

  let locale = prefix;
  if (!locale) {
    const saved = request.cookies.get(LOCALE_COOKIE)?.value;
    if (isLocale(saved)) locale = saved;
    else if (userId && (locale = (await spokenLanguage(supabase, userId)) ?? undefined)) {
      cookies.push({ name: LOCALE_COOKIE, value: locale, options: LOCALE_COOKIE_OPTIONS });
    } else locale = localeFromHeader(request.headers.get("accept-language"));
  }

  const response = prefix
    ? NextResponse.next({ request })
    : NextResponse.rewrite(new URL(`/${locale}${pathname === "/" ? "" : pathname}${search}`, request.url), { request });
  return finish(response, cookies, headers);
}

async function spokenLanguage(supabase: ReturnType<typeof createServerClient>, userId: string): Promise<Locale | null> {
  const { data } = await supabase.from("profiles").select("native_language").eq("id", userId).maybeSingle();
  const code = data?.native_language;
  return isLocale(code) ? code : null;
}

// Every response carries the refreshed session cookies (or the user gets signed out).
function finish(response: NextResponse, cookies: CookieToSet[], headers: Record<string, string>) {
  for (const { name, value, options } of cookies) response.cookies.set(name, value, options);
  for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
