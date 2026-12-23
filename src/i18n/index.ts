import { en } from "./en";
import { es } from "./es";
import type { Locale } from "./locale";

export * from "./locale";

export type Dictionary = typeof en;
export const DICTIONARIES: Record<Locale, Dictionary> = { en, es };
