import type { LanguageCode } from "@/domain/languages";

// Words in the language being learned, not the learner's own: where the app speaks it
// as part of the practice (praise for a perfect answer, the answer box). Keyed by the
// course's target language.
// Home greets them in it too. `speech` is the dialect speech recognition listens for.
export type TargetVoice = {
  exact: string;
  typeHere: string;
  listening: string;
  askExample: string;
  speech: string;
  greeting: { hello: string; morning: string; afternoon: string; evening: string };
  whatToday: string;
  // Conjugations that cycle on the home screen's Verbs card.
  ticker: { verb: string; form: string }[];
};

export const TARGET_VOICE: Record<LanguageCode, TargetVoice> = {
  es: {
    exact: "¡Exacto!",
    typeHere: "Escribe en español…",
    listening: "Escuchando…",
    askExample: "estuvimos",
    // Latin American Spanish: recognizes accents from across the region.
    speech: "es-419",
    greeting: { hello: "Hola.", morning: "Buenos días.", afternoon: "Buenas tardes.", evening: "Buenas noches." },
    whatToday: "¿QUÉ PRACTICAMOS HOY?",
    ticker: [
      { verb: "tener", form: "tuvieron" },
      { verb: "ir", form: "iremos" },
      { verb: "decir", form: "dijiste" },
      { verb: "poner", form: "pusimos" },
    ],
  },
  en: {
    exact: "Exactly!",
    typeHere: "Type in English…",
    listening: "Listening…",
    askExample: "went",
    speech: "en-US",
    greeting: { hello: "Hello.", morning: "Good morning.", afternoon: "Good afternoon.", evening: "Good evening." },
    whatToday: "WHAT ARE WE PRACTICING TODAY?",
    ticker: [
      { verb: "go", form: "went" },
      { verb: "think", form: "thought" },
      { verb: "be", form: "were" },
      { verb: "buy", form: "bought" },
    ],
  },
};
