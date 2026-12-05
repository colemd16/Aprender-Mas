"use client";

import { createContext, useContext, type ReactNode } from "react";
import { DEFAULT_LOCALE, DICTIONARIES, type Locale } from "./index";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

// Set once in the root layout; every Client Component below reads it.
export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export const useLocale = () => useContext(LocaleContext);
export const useT = () => DICTIONARIES[useContext(LocaleContext)];
