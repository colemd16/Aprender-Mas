import { isLanguage, type LanguageCode } from "@/domain/languages";

// The interface speaks the learner's own language (the one they speak, not the one
// they're learning). Course content (explanations, step titles) is written in it already.
export type Locale = LanguageCode;
export const LOCALES: readonly Locale[] = ["en", "es"];
export const DEFAULT_LOCALE: Locale = "en";
export const isLocale = isLanguage;

// For dates and numbers (Intl): Latin American Spanish.
export const INTL_LOCALE: Record<Locale, string> = { en: "en", es: "es-419" };

// Each page is prerendered once per locale; this cookie tells the proxy which to serve.
export const LOCALE_COOKIE = "lang";
export const LOCALE_COOKIE_OPTIONS = { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" as const };

// The first supported language in an Accept-Language header, for visitors who haven't
// said which language they speak.
export function localeFromHeader(header: string | null): Locale {
  for (const part of (header ?? "").split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (isLocale(code)) return code;
  }
  return DEFAULT_LOCALE;
}
