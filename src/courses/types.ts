import type { CourseId, LanguageCode } from "@/domain/languages";

// What every course provides. A course is a pair of languages (see COURSES in
// src/domain/languages.ts): `from`, the one the learner speaks, is the language of every
// title, explanation and piece of feedback; `to` is the one they practice. Each course
// lives in its own folder here (src/courses/<course id>/) and is loaded by scripts/seed.ts.

// Grammatical persons, the same slots in every language: I, you, he/she, we, they.
// Some courses don't use all of them (Spanish has no vosotros slot).
export const PERSONS = ["1s", "2s", "3s", "1p", "3p"] as const;
export type Person = (typeof PERSONS)[number];

export type Mood = "indicative" | "subjunctive" | "imperative";
export type TenseKind = "simple" | "compound" | "periphrastic";

export type TenseDef = {
  id: string; // unique across courses
  mood: Mood;
  kind: TenseKind;
  // Its name in Spanish and in English: the learner sees the one in their language.
  nameEs: string;
  nameEn: string;
  // How the tense reads, shown with a reference verb ("I am", "he sido").
  example: string;
};

export type UsageSkillDef = { id: string; title: string };

export type ConceptDef = {
  id: string;
  title: string;
  summary: string;
  explanation: string; // Markdown
  usageSkills?: UsageSkillDef[];
};

// A learn step teaches form skills (every verb × tense × person listed) and/or usage
// skills (from the course's concepts). A step is complete once all its skills are solid.
export type LearnStepDef = {
  id: string;
  title: string;
  concept?: string;
  forms?: { verbs: string[]; tenses: string[]; persons?: Person[] };
  usage?: string[];
};

export type LevelDef = {
  number: number;
  title: string;
  summary: string;
  steps: LearnStepDef[];
};

// The closed list the grader labels mistakes with. countsAsError: false means the issue
// is pointed out but the answer still passes. Ids are unique within a course; the engine
// relies on a few being in every course (see REQUIRED_ERROR_TYPES).
export type ErrorTypeDef = {
  id: string;
  name: string;
  description: string;
  conceptId?: string;
  countsAsError: boolean;
};

export const REQUIRED_ERROR_TYPES = [
  "wrong_tense",
  "wrong_mood",
  "wrong_person",
  "regular_ending",
  "irregular_form",
  "meaning_mismatch",
  "missing_accent",
] as const;

// Feedback the engine writes itself (no model involved), in the learner's language.
// Verb forms and words from the practiced language come in already *asterisked*.
export type FeedbackCopy = {
  accent: (form: string) => string; // missing accent on one word or form
  watchAccents: string; // missing accents in a whole sentence
  answerInTarget: string; // the answer was written in the learner's own language
  unverified: string; // the grader couldn't settle on a verdict
  wrongPerson: (yours: string, yourPerson: string, person: string, want: string) => string;
  wrongTense: (yours: string, yourTense: string, tense: string, want: string) => string;
  madeRegular: (infinitive: string, regular: string, want: string) => string;
  formIs: (tense: string, person: string, infinitive: string, want: string) => string;
};

// A form drill's expected answer, for course-specific diagnoses.
export type ExpectedForm = { infinitive: string; tenseId: string; person: Person; form: string };

export type CourseContent = {
  id: CourseId;
  from: LanguageCode;
  to: LanguageCode;
  levels: LevelDef[];
  concepts: ConceptDef[];
  errorTypes: ErrorTypeDef[];
  tenses: readonly TenseDef[];
  // How each person is said in the practiced language, and when giving commands.
  personLabels: Record<Person, string>;
  imperativePersonLabels: Record<Person, string>;
  // Every subject pronoun, lowercase: an answer may add or drop one.
  subjectPronouns: ReadonlySet<string>;
  // Content ids (steps, skills, concepts) share one namespace across courses; generated
  // ones (checkpoints) get this prefix so courses can't collide.
  idPrefix: string;
  checkpointTitle: (level: number) => string;
  prompts: {
    grading: string; // system prompt for grading a sentence (the error catalog is appended)
    tutor: string; // system prompt for follow-up questions about feedback
    generation: string; // system prompt for writing practice sentences
    sentenceCheck: string; // the Verbs tab: checking a sentence the learner wrote with a form
    example: string; // the Verbs tab: writing an example sentence with a form
  };
  // Everyday scenes an example sentence is set in, picked at random.
  exampleTopics: string[];
  feedback: FeedbackCopy;
  // True when an answer is written in the learner's own language rather than the one
  // being practiced, so it can be marked without asking the model.
  inLearnersLanguage: (text: string) => boolean;
  // Generated sentences: whether a verb form found in one only counts when the model also
  // named it as a target. In English a base form (work) or an auxiliary (did) usually
  // isn't the form being drilled, so finding it proves nothing on its own.
  formsNeedTargets?: boolean;
  // Spells a sentence out the way the verb data writes forms ("I'm" → "I am"), so
  // contracted and full answers compare equal and verb forms are found inside them.
  expandContractions?: (text: string) => string;
  // Form drills: the form a learner would produce by treating the verb as regular
  // ("goed", "tení"), and mistakes only this language has ("levanto" for "me levanto").
  regularForm: (infinitive: string, tenseId: string, person: Person) => string | null;
  diagnoseForm?: (expected: ExpectedForm, answer: string) => { type: string; explanation: string } | null;
};

// The learner-facing name of a tense.
export const tenseName = (t: Pick<TenseDef, "nameEn" | "nameEs">, reader: LanguageCode) => (reader === "es" ? t.nameEs : t.nameEn);

// ─── The Verbs tab ───────────────────────────────────────────────────────────

// When a tense is used, the words that call for it, how it's built and an example, shown
// in the verb challenge. `when` and `build` are in the learner's language; `signals`,
// `example.target` and `frames` in the one practiced. `frames` are cues that call for the
// tense: "___" is the answer, {p} the card's subject and {P} the same, capitalized. They
// must read naturally with any verb, so they only set the scene.
export type TenseGuide = {
  when: string[];
  signals: string[];
  build: string;
  example: { target: string; native: string };
  frames: string[];
};

// What a course's Verbs tab drills. Client-safe (no prompts): the Verbs screens read it.
export type VerbDrill = {
  courseId: CourseId;
  from: LanguageCode;
  to: LanguageCode;
  tenses: readonly TenseDef[];
  // The journey's levels, to say where a tense is taught.
  levels: LevelDef[];
  // The tense a whole set of verbs is practiced in when none is picked.
  defaultTense: string;
  // Tenses grouped the way they're learned, titled in the learner's language.
  groups: { title: string; tenses: string[] }[];
  guides: Partial<Record<string, TenseGuide>>;
  // The verb search's placeholder: a verb and its meaning ("tener, to have…").
  searchExample: string;
};

// A cue sentence with the card's subject filled in: "Si tú ___, todo sería distinto".
export function fillFrame(frame: string, subject: string) {
  return frame.replaceAll("{p}", subject).replaceAll("{P}", subject.charAt(0).toUpperCase() + subject.slice(1));
}
