import type { VerbDrill } from "../types";
import { LEVELS } from "./curriculum";
import { TENSE_GUIDES } from "./tense-guides";
import { TENSES } from "./tenses";

const ids = (filter: (t: (typeof TENSES)[number]) => boolean) => TENSES.filter(filter).map((t) => t.id);

// The Verbs tab in Spanish: conjugation, every verb in every tense and person.
export const ES_VERB_DRILL: VerbDrill = {
  courseId: "es_for_en",
  from: "en",
  to: "es",
  tenses: TENSES,
  levels: LEVELS,
  defaultTense: "ind_present",
  groups: [
    { title: "Indicative", tenses: ids((t) => t.mood === "indicative" && t.kind === "simple") },
    { title: "Progressive & going to", tenses: ids((t) => t.kind === "periphrastic") },
    { title: "Perfect", tenses: ids((t) => t.mood === "indicative" && t.kind === "compound") },
    { title: "Subjunctive", tenses: ids((t) => t.mood === "subjunctive") },
    { title: "Commands", tenses: ids((t) => t.mood === "imperative") },
  ],
  guides: TENSE_GUIDES,
  searchExample: "tener, to have…",
};
