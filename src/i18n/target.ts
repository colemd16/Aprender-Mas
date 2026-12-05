import type { LanguageCode } from "@/domain/languages";

// Words in the language being learned, not the learner's own: where the app speaks it
// as part of the practice (praise for a perfect answer, the answer box). Keyed by the
// course's target language.
export const TARGET_VOICE: Record<LanguageCode, { exact: string; typeHere: string; listening: string; askExample: string }> = {
  es: { exact: "¡Exacto!", typeHere: "Escribe en español…", listening: "Escuchando…", askExample: "estuvimos" },
  en: { exact: "Exactly!", typeHere: "Type in English…", listening: "Listening…", askExample: "went" },
};
