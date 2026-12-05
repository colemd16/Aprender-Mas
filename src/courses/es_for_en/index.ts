import { regularForm } from "@/domain/conjugation/regular";
import { looksEnglish } from "@/domain/grading/accents";
import { accentKey } from "@/domain/grading/normalize";
import type { CourseContent } from "../types";
import { CONCEPTS } from "./concepts";
import { LEVELS } from "./curriculum";
import { ERROR_TYPES } from "./error-types";
import { IMPERATIVE_PERSON_LABELS, PERSON_LABELS, REFLEXIVE_PRONOUNS } from "./persons";
import { EXAMPLE_PROMPT, EXAMPLE_TOPICS, GENERATION_PROMPT, GRADING_PROMPT, SENTENCE_CHECK_PROMPT, TUTOR_PROMPT } from "./prompts";
import { TENSES, type TenseId } from "./tenses";

// Spanish for English speakers: everything the learner reads is in English.
export const ES_FOR_EN: CourseContent = {
  id: "es_for_en",
  from: "en",
  to: "es",
  levels: LEVELS,
  concepts: CONCEPTS,
  errorTypes: ERROR_TYPES,
  tenses: TENSES,
  personLabels: PERSON_LABELS,
  imperativePersonLabels: IMPERATIVE_PERSON_LABELS,
  subjectPronouns: new Set(["yo", "tú", "él", "ella", "nosotros", "nosotras", "ellos", "ellas", "usted", "ustedes"]),
  idPrefix: "",
  checkpointTitle: (level) => `Level ${level} checkpoint`,
  prompts: { grading: GRADING_PROMPT, tutor: TUTOR_PROMPT, generation: GENERATION_PROMPT, sentenceCheck: SENTENCE_CHECK_PROMPT, example: EXAMPLE_PROMPT },
  exampleTopics: EXAMPLE_TOPICS,
  feedback: {
    accent: (form) => `Written with its accent: *${form}*.`,
    watchAccents: "Watch the accent marks.",
    answerInTarget: "Answer in Spanish — here's one way to say it.",
    unverified: "This doesn't match what the prompt asks — compare it with the corrected sentence.",
    wrongPerson: (yours, yourPerson, person, want) => `${yours} is the ${yourPerson} form — for ${person} it's ${want}.`,
    wrongTense: (yours, yourTense, tense, want) => `${yours} is the ${yourTense.toLowerCase()} — this asks for the ${tense.toLowerCase()}: ${want}.`,
    madeRegular: (infinitive, regular, want) => `${infinitive} is irregular here — not *${regular}* but ${want}.`,
    formIs: (tense, person, infinitive, want) => `The ${tense.toLowerCase()} ${person} form of ${infinitive} is ${want}.`,
  },
  inLearnersLanguage: looksEnglish,
  regularForm: (infinitive, tenseId, person) => regularForm(infinitive, tenseId as TenseId, person),
  diagnoseForm({ form, person }, answer) {
    // Reflexive pronoun left out: "levanto" for "me levanto".
    const pronoun = REFLEXIVE_PRONOUNS[person];
    if (form.startsWith(`${pronoun} `) && accentKey(form.slice(pronoun.length + 1)) === accentKey(answer)) {
      return { type: "reflexive_error", explanation: `This verb is reflexive, so it needs its pronoun: *${form}*.` };
    }
    // "voy estar" for "voy a estar".
    if (form.includes(" a ") && accentKey(form.replace(" a ", " ")) === accentKey(answer)) {
      return { type: "periphrasis_error", explanation: `Ir always takes *a* before the infinitive: *${form}*.` };
    }
    return null;
  },
};
