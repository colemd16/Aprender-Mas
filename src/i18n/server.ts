import { lang } from "next/root-params";
import { DEFAULT_LOCALE, DICTIONARIES, isLocale, type Locale } from "./index";

// The locale of the page being rendered: the [lang] segment the proxy routed to.
// Server Components only; Client Components use useT() from ./client.
export async function getLocale(): Promise<Locale> {
  const value = await lang();
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export async function getT() {
  return DICTIONARIES[await getLocale()];
}
