import "server-only";
import { cookies, headers } from "next/headers";
import { DICTIONARIES, isLocale, LOCALE_COOKIE, LOCALE_COOKIE_OPTIONS, localeFromHeader, type Locale } from "./index";

// Server Actions and Route Handlers have no [lang] segment to read: their messages use
// the same choice the proxy made — the cookie, else the browser's language.
export async function getActionLocale(): Promise<Locale> {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(saved) ? saved : localeFromHeader((await headers()).get("accept-language"));
}

export async function getActionT() {
  return DICTIONARIES[await getActionLocale()];
}

// The interface follows the language someone says they speak, from the next page on.
export async function rememberLocale(locale: Locale) {
  (await cookies()).set(LOCALE_COOKIE, locale, LOCALE_COOKIE_OPTIONS);
}
