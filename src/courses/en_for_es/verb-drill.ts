import type { VerbDrill } from "../types";
import { LEVELS } from "./curriculum";
import { TENSE_GUIDES } from "./tense-guides";
import { TENSES } from "./tenses";

// The Verbs tab in English: irregular forms (go → went → gone), the helper verbs every
// tense is built with, and choosing the tense a cue calls for.
export const EN_VERB_DRILL: VerbDrill = {
  courseId: "en_for_es",
  from: "es",
  to: "en",
  tenses: TENSES,
  levels: LEVELS,
  defaultTense: "en_past_simple",
  groups: [
    { title: "Presente", tenses: ["en_present_simple", "en_present_continuous"] },
    { title: "Pasado", tenses: ["en_past_simple", "en_past_continuous"] },
    { title: "Futuro", tenses: ["en_going_to", "en_will"] },
    { title: "Tiempos perfectos", tenses: ["en_present_perfect", "en_present_perfect_continuous", "en_past_perfect"] },
    { title: "Condicional", tenses: ["en_would", "en_would_have"] },
  ],
  guides: TENSE_GUIDES,
  searchExample: "go, ir…",
};
