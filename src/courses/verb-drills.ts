import type { CourseId } from "@/domain/languages";
import { EN_VERB_DRILL } from "./en_for_es/verb-drill";
import { ES_VERB_DRILL } from "./es_for_en/verb-drill";
import type { VerbDrill } from "./types";

// Each course's Verbs tab, by course id. Client-safe: the Verbs screens import it.
export const VERB_DRILLS: Record<CourseId, VerbDrill> = {
  es_for_en: ES_VERB_DRILL,
  en_for_es: EN_VERB_DRILL,
};

export const verbDrill = (id: string): VerbDrill => VERB_DRILLS[id as CourseId] ?? ES_VERB_DRILL;
