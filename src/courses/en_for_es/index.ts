import { looksSpanish } from "@/domain/grading/accents";
import { compareKey } from "@/domain/grading/normalize";
import type { CourseContent, Person } from "../types";
import { CONCEPTS } from "./concepts";
import { LEVELS } from "./curriculum";
import { ERROR_TYPES } from "./error-types";
import { EXAMPLE_PROMPT, EXAMPLE_TOPICS, GENERATION_PROMPT, GRADING_PROMPT, SENTENCE_CHECK_PROMPT, TUTOR_PROMPT } from "./prompts";
import { TENSES } from "./tenses";
import { englishForm, englishVerb, regularEnglishForm } from "./verbs";

const PERSON_LABELS: Record<Person, string> = { "1s": "I", "2s": "you", "3s": "he / she / it", "1p": "we", "3p": "they" };
// "she's been" → "she has been", "I'm" → "I am", "didn't" → "did not". "'s" before
// anything else is read as "is" and "'d" as "would"; both are guesses (a possessive,
// "she'd left"), good enough for comparing answers and spotting verb forms.
function expandContractions(text: string) {
  return text
    .replace(/[’‘]/g, "'")
    .replace(/\bwon't\b/gi, "will not")
    .replace(/\bcan't\b/gi, "can not")
    .replace(/\bcannot\b/gi, "can not")
    .replace(/\b(\w+)n't\b/gi, "$1 not")
    .replace(/\b(\w+)'s (been|got|gotten|had|done|gone)\b/gi, "$1 has $2")
    .replace(/\b(\w+)'d (been|had|done|gone|already|never|just)\b/gi, "$1 had $2")
    .replace(/\b(i)'m\b/gi, "$1 am")
    .replace(/\b(\w+)'re\b/gi, "$1 are")
    .replace(/\b(\w+)'ve\b/gi, "$1 have")
    .replace(/\b(\w+)'ll\b/gi, "$1 will")
    .replace(/\b(\w+)'d\b/gi, "$1 would")
    .replace(/\b(he|she|it|that|what|where|who|there|here|how)'s\b/gi, "$1 is");
}

const PERFECT = new Set(["en_present_perfect", "en_past_perfect", "en_would_have"]);

// English for Spanish speakers: everything the learner reads is in Latin American Spanish.
export const EN_FOR_ES: CourseContent = {
  id: "en_for_es",
  from: "es",
  to: "en",
  levels: LEVELS,
  concepts: CONCEPTS,
  errorTypes: ERROR_TYPES,
  tenses: TENSES,
  personLabels: PERSON_LABELS,
  imperativePersonLabels: PERSON_LABELS,
  subjectPronouns: new Set(["i", "you", "he", "she", "it", "we", "they"]),
  idPrefix: "en-",
  checkpointTitle: (level) => `Prueba del nivel ${level}`,
  prompts: { grading: GRADING_PROMPT, tutor: TUTOR_PROMPT, generation: GENERATION_PROMPT, sentenceCheck: SENTENCE_CHECK_PROMPT, example: EXAMPLE_PROMPT },
  exampleTopics: EXAMPLE_TOPICS,
  feedback: {
    accent: (form) => `Se escribe así: *${form}*.`,
    watchAccents: "Revisa la ortografía.",
    answerInTarget: "Respóndelo en inglés. Esta es una forma de decirlo.",
    unverified: "Esto no coincide con lo que pide el enunciado. Compáralo con la oración corregida.",
    wrongPerson: (yours, yourPerson, person, want) => `${yours} va con *${yourPerson}*; con *${person}* es ${want}.`,
    wrongTense: (yours, yourTense, tense, want) => `${yours} es ${yourTense.toLowerCase()}; aquí se pide ${tense.toLowerCase()}: ${want}.`,
    madeRegular: (infinitive, regular, want) => `*${infinitive}* es irregular: no es *${regular}* sino ${want}.`,
    formIs: (tense, person, infinitive, want) => `En ${tense.toLowerCase()}, *${infinitive}* con *${person}* es ${want}.`,
  },
  inLearnersLanguage: looksSpanish,
  expandContractions,
  formsNeedTargets: true,
  regularForm: regularEnglishForm,
  diagnoseForm({ infinitive, tenseId, person, form }, answer) {
    const key = compareKey(answer);
    const want = `*${form}*`;

    // The -s of the present simple: "she work", "I works".
    if (tenseId === "en_present_simple" && infinitive !== "be") {
      if (person === "3s" && key === compareKey(infinitive)) {
        return { type: "third_person_s", explanation: `Con *he*, *she* e *it*, el presente simple lleva -s: ${want}.` };
      }
      const third = englishForm(infinitive, tenseId, "3s");
      if (person !== "3s" && third && key === compareKey(third)) {
        return { type: "third_person_s", explanation: `La -s solo va con *he*, *she* e *it*: ${want}.` };
      }
    }

    // The auxiliary left out: "working" for "is working", "gone" for "has gone".
    const words = form.split(" ");
    for (let i = 1; i < words.length; i++) {
      if (compareKey(words.slice(i).join(" ")) === key) return { type: "auxiliary_error", explanation: `Falta el auxiliar: ${want}.` };
    }

    // The past where the participle goes: "has went".
    const verb = englishVerb(infinitive);
    if (PERFECT.has(tenseId) && verb?.past && verb.participle && verb.past !== verb.participle) {
      if (key === compareKey(form.replace(new RegExp(`${verb.participle}$`), verb.past))) {
        return { type: "irregular_form", explanation: `Después de *have* va el participio (*${verb.participle}*), no el pasado: ${want}.` };
      }
    }

    // "will to go", "would to go".
    const modal = form.match(/^(will|would) (.+)$/);
    if (modal && key === compareKey(`${modal[1]} to ${modal[2]}`)) {
      return { type: "modal_error", explanation: `Después de *${modal[1]}* va el verbo sin *to*: ${want}.` };
    }
    return null;
  },
};
