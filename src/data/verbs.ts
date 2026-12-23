import "server-only";
import { and, eq, inArray, sql } from "drizzle-orm";
import { courseContent } from "@/courses";
import { SPANISH_TENSE, SUBJECTS as ENGLISH_SUBJECTS, spanishMeaning, type CardSubject, type SpanishLookup } from "@/courses/en_for_es/meaning";
import { englishVerb } from "@/courses/en_for_es/verbs";
import { IMPERATIVE_PERSON_LABELS } from "@/courses/es_for_en/persons";
import { PAST_ENGLISH } from "@/courses/es_for_en/verb-past-english";
import { PERSONS, tenseName, type CourseContent, type Person, type TenseDef } from "@/courses/types";
import { verbDrill } from "@/courses/verb-drills";
import { db } from "@/db";
import { stepProgress, steps, verbForms, verbProgress, verbs } from "@/db/schema";
import { gradeForm, type FormExercise } from "@/domain/grading/form-grader";
import { findActiveStep } from "@/domain/progress/journey";
import { englishMeaning, firstSense, verbEnglish, type VerbEnglish } from "@/domain/verbs/english";
import type { GradeResult } from "@/domain/grading/types";
import type { SentenceTarget } from "@/domain/verbs/sentence-check";
import { levelFor, masteryShare, planVerbCards, verbLevel, type PlannedVerbCard, type VerbLevel } from "@/domain/verbs/mastery";
import {
  auxiliaryFramesFor,
  auxiliaryMeaning,
  gradeImpersonal,
  impersonalFor,
  isImpersonalOnly,
  specialCue,
  tenseMeaning,
} from "@/domain/verbs/usage";

// Reads and writes for the Verbs tab, in the course being practiced: Spanish drills
// conjugation, English its irregular forms and helper verbs. `userId` must come from
// getCurrentUser(): this connection bypasses RLS, so these filters are the protection.

export type VerbSet = "common" | "irregular" | "reflexive" | "started" | "all";
export const VERB_SETS: VerbSet[] = ["common", "irregular", "reflexive", "started", "all"];

type CatalogVerb = {
  infinitive: string;
  gloss: string; // what it means, in the learner's language
  rank: number | null;
  irregular: boolean;
  reflexive: boolean; // Spanish -se verbs: levantarse, irse
  tenses: { tenseId: string; persons: Person[]; irregular: boolean }[];
  // Spanish: the verb's English parts, for saying what each form means.
  parts?: VerbEnglish;
  // English: the Spanish verb a form's meaning is conjugated from.
  spanish?: { es: string; esLike?: boolean };
};

type Catalog = {
  course: CourseContent;
  tenses: Map<string, TenseDef>;
  verbs: Map<string, CatalogVerb>;
  spanish?: SpanishLookup; // English: Spanish forms, for meanings
};

const tensesOf = (course: CourseContent) => new Map<string, TenseDef>(course.tenses.map((t) => [t.id, t]));

// Every verb with the tenses and persons it has, per course. Content only changes when
// it's re-seeded, so each is read once per server process.
const catalogs = new Map<string, Promise<Catalog>>();

function getCatalog(courseId: string) {
  let catalog = catalogs.get(courseId);
  if (!catalog) {
    catalog = loadCatalog(courseContent(courseId)).catch((err) => {
      catalogs.delete(courseId);
      throw err;
    });
    catalogs.set(courseId, catalog);
  }
  return catalog;
}

async function loadCatalog(course: CourseContent): Promise<Catalog> {
  const tenses = tensesOf(course);
  const order = new Map([...tenses.keys()].map((id, i) => [id, i]));
  const [verbRows, tenseRows] = await Promise.all([
    db
      .select({
        infinitive: verbs.infinitive,
        english: verbs.english,
        gerund: verbs.gerundEnglish,
        participle: verbs.pastParticipleEnglish,
        rank: verbs.frequencyRank,
      })
      .from(verbs)
      .where(eq(verbs.language, course.to)),
    db
      .select({
        infinitive: verbForms.infinitive,
        tenseId: verbForms.tenseId,
        persons: sql<Person[]>`array_agg(${verbForms.person}::text)`,
        irregular: sql<boolean>`bool_or(${verbForms.isIrregular})`,
      })
      .from(verbForms)
      .where(inArray(verbForms.tenseId, [...tenses.keys()]))
      .groupBy(verbForms.infinitive, verbForms.tenseId),
  ]);
  const map = new Map<string, CatalogVerb>();
  for (const v of verbRows) {
    const reflexive = course.to === "es" && v.infinitive.endsWith("se");
    const verb: CatalogVerb = { infinitive: v.infinitive, gloss: v.english, rank: v.rank, irregular: false, reflexive, tenses: [] };
    if (course.to === "es") verb.parts = verbEnglish({ english: v.english, gerund: v.gerund, participle: v.participle, past: PAST_ENGLISH[v.infinitive] });
    if (course.to === "en") {
      const data = englishVerb(v.infinitive);
      verb.spanish = { es: data?.es ?? firstSense(v.english), esLike: data?.esLike };
    }
    map.set(v.infinitive, verb);
  }
  for (const t of tenseRows) {
    const v = map.get(t.infinitive);
    if (!v) continue;
    v.tenses.push({ tenseId: t.tenseId, persons: PERSONS.filter((p) => t.persons.includes(p)), irregular: t.irregular });
    v.irregular ||= t.irregular;
  }
  for (const v of map.values()) v.tenses.sort((a, b) => order.get(a.tenseId)! - order.get(b.tenseId)!);
  // Most common first, then alphabetical.
  const sorted = [...map.values()].sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9) || a.infinitive.localeCompare(b.infinitive, course.to));
  const spanish = course.to === "en" ? await loadSpanish(sorted.flatMap((v) => (v.spanish ? [v.spanish.es] : []))) : undefined;
  return { course, tenses, verbs: new Map(sorted.map((v) => [v.infinitive, v])), spanish };
}

// Regular verbs of each ending, conjugated in place of a verb the Spanish data lacks
// (cantar is hablar with its stem swapped: "ha cantado", "está cantando").
const MODEL_VERBS: Record<string, string> = { ar: "hablar", er: "comer", ir: "vivir" };

// The Spanish forms English meanings are said with ("Ella fue"). A verb the Spanish data
// lacks is taken to be regular.
async function loadSpanish(infinitives: string[]): Promise<SpanishLookup> {
  const wanted = [...new Set([...infinitives, "estar", ...Object.values(MODEL_VERBS)])];
  const spanishTenses = [...new Set([...Object.values(SPANISH_TENSE).filter((t): t is string => !!t), "ind_present_perfect"])];
  const [forms, gerunds] = await Promise.all([
    db
      .select({ infinitive: verbForms.infinitive, tenseId: verbForms.tenseId, person: verbForms.person, form: verbForms.form })
      .from(verbForms)
      .where(and(inArray(verbForms.infinitive, wanted), inArray(verbForms.tenseId, spanishTenses))),
    db.select({ infinitive: verbs.infinitive, gerund: verbs.gerund }).from(verbs).where(inArray(verbs.infinitive, wanted)),
  ]);
  const byKey = new Map(forms.map((f) => [`${f.infinitive}|${f.tenseId}|${f.person}`, f.form]));
  const gerundOf = new Map(gerunds.map((g) => [g.infinitive, g.gerund]));
  // ("cantar", f) → f's hablar form with "cant" for "habl".
  const byModel = (infinitive: string, of: (model: string) => string | null | undefined) => {
    const model = MODEL_VERBS[infinitive.slice(-2)];
    const form = model && of(model);
    return form ? form.replaceAll(model.slice(0, -2), infinitive.slice(0, -2)) : null;
  };
  return {
    form: (infinitive, tenseId, person) => {
      const key = (i: string) => byKey.get(`${i}|${tenseId}|${person}`);
      return key(infinitive) ?? (gerundOf.has(infinitive) ? null : byModel(infinitive, key));
    },
    gerund: (infinitive) => gerundOf.get(infinitive) ?? byModel(infinitive, (m) => gerundOf.get(m)),
  };
}

// Right answers per verb and tense, in one catalog's verbs and tenses (progress in other
// courses is left out): Map<infinitive, Map<tenseId, correct>>, and the totals.
async function getProgress(userId: string, catalog: Catalog, infinitive?: string) {
  const rows = await db
    .select({ infinitive: verbProgress.infinitive, tenseId: verbProgress.tenseId, correct: verbProgress.correct, attempts: verbProgress.attempts })
    .from(verbProgress)
    .where(infinitive ? and(eq(verbProgress.userId, userId), eq(verbProgress.infinitive, infinitive)) : eq(verbProgress.userId, userId));
  const mine = rows.filter((r) => catalog.verbs.has(r.infinitive) && catalog.tenses.has(r.tenseId));
  const map = new Map<string, Map<string, number>>();
  for (const r of mine) {
    if (!map.has(r.infinitive)) map.set(r.infinitive, new Map());
    map.get(r.infinitive)!.set(r.tenseId, r.correct);
  }
  return { map, attempts: mine.reduce((n, r) => n + r.attempts, 0), correct: mine.reduce((n, r) => n + r.correct, 0) };
}

const countsFor = (verb: CatalogVerb, progress?: Map<string, number>) => verb.tenses.map((t) => progress?.get(t.tenseId) ?? 0);

// Who a card is about. `label` is said in the practiced language (shown on the card),
// `native` in the learner's (in what the form means). Each card picks one of the people
// a form covers: "she used to play" reads like something you'd say, where "he/she/you"
// reads like a grammar table.
type Subject = CardSubject;

// Spanish: él, ella and usted share a form (as do ellos, ellas and ustedes). Commands are
// to tú, usted, ustedes, or "let's" for nosotros.
const SPANISH_SUBJECTS: Record<Person, { en: string; es: string }[]> = {
  "1s": [{ en: "I", es: "yo" }],
  "2s": [{ en: "you", es: "tú" }],
  "3s": [
    { en: "he", es: "él" },
    { en: "she", es: "ella" },
    { en: "you", es: "usted" },
  ],
  "1p": [{ en: "we", es: "nosotros" }],
  "3p": [
    { en: "they", es: "ellos" },
    { en: "they", es: "ellas" },
    { en: "you all", es: "ustedes" },
  ],
};

const pick = <T>(items: T[]) => items[Math.floor(Math.random() * items.length)];

function subjectFor(course: CourseContent, person: Person, mood: string): Subject {
  if (course.to === "en") return pick(ENGLISH_SUBJECTS[person]);
  if (mood === "imperative") return { label: IMPERATIVE_PERSON_LABELS[person], native: person === "3p" ? "you all" : "you", nativePerson: person };
  const s = pick(SPANISH_SUBJECTS[person]);
  return { label: s.es, native: s.en, nativePerson: person };
}

// What a form means in the learner's language: "(if) she spoke", "Ella fue". Without a
// subject, a general one ("he/she", "yo").
function meaningOf(catalog: Catalog, verb: CatalogVerb, tenseId: string, person: Person, subject?: Subject) {
  if (verb.parts) return englishMeaning(verb.parts, tenseId, person, subject?.native);
  const who = subject ?? ENGLISH_SUBJECTS[person][0];
  const said = verb.spanish && catalog.spanish && spanishMeaning(verb.spanish, tenseId, who, catalog.spanish);
  return said || `${who.native.charAt(0).toUpperCase()}${who.native.slice(1)} (${firstSense(verb.gloss)})`;
}

export type VerbListItem = { infinitive: string; gloss: string; common: boolean; irregular: boolean; reflexive: boolean; started: boolean; level: string | null; share: number };

// The verb library, with how far along each verb is.
export async function getVerbOverview(userId: string, courseId: string) {
  const catalog = await getCatalog(courseId);
  const { map: progress, attempts, correct } = await getProgress(userId, catalog);
  const items: VerbListItem[] = [...catalog.verbs.values()].map((v) => {
    const counts = countsFor(v, progress.get(v.infinitive));
    return {
      infinitive: v.infinitive,
      gloss: v.gloss,
      common: v.rank !== null,
      irregular: v.irregular,
      reflexive: v.reflexive,
      started: progress.has(v.infinitive),
      level: verbLevel(counts)?.name ?? null,
      share: masteryShare(counts),
    };
  });
  return {
    verbs: items,
    started: items.filter((v) => v.started).length,
    mastered: items.filter((v) => v.level === "Mastered").length,
    answered: attempts,
    correct,
  };
}

// One verb, tense by tense.
export async function getVerbDetail(userId: string, courseId: string, infinitive: string) {
  const catalog = await getCatalog(courseId);
  const verb = catalog.verbs.get(infinitive);
  if (!verb) return null;
  const progress = (await getProgress(userId, catalog, infinitive)).map.get(infinitive);
  const { course } = catalog;
  const tenses = verb.tenses.map((t) => {
    const correct = progress?.get(t.tenseId) ?? 0;
    const def = catalog.tenses.get(t.tenseId)!;
    // What the tense means with this verb, said for "I" (tú for commands, which have no yo).
    const person: Person = t.persons.includes("1s") ? "1s" : "2s";
    return {
      tenseId: t.tenseId,
      meaning: verb.parts ? tenseMeaning(verb.infinitive, verb.parts, t.tenseId, person) : meaningOf(catalog, verb, t.tenseId, person),
      name: tenseName(def, course.from),
      targetName: tenseName(def, course.to),
      irregular: t.irregular,
      correct,
      level: levelFor(correct)?.name ?? null,
    };
  });
  const counts = tenses.map((t) => t.correct);
  return {
    infinitive: verb.infinitive,
    gloss: verb.gloss,
    irregular: verb.irregular,
    tenses,
    level: verbLevel(counts)?.name ?? null,
    share: masteryShare(counts),
  };
}

// A challenge: verbs picked by hand (`verbs`), one verb (`verb`), or a set of them — in one
// tense, the chosen tenses, or all of them. With a goal, each verb-and-tense is practiced
// until it reaches `goal` right answers.
export type ChallengeOptions = { verb?: string; verbs?: string[]; tense?: string; set?: VerbSet; tenses?: string[]; goal?: number };

export type VerbCard = {
  key: string;
  infinitive: string;
  gloss: string;
  tenseId: string;
  tenseName: string; // in the learner's language
  person: Person;
  impersonal: boolean; // no subject: "there is" → hay (planned as the 3rd-person singular)
  personLabel: string; // the subject this card picked, in the practiced language: "ella", "she" ("" with no subject)
  meaning: string; // what the form means, for that subject: "(if) she spoke", "Ella fue"
  frame: string | null; // the card's own cue sentence, for verbs that need one (haber)
  correct: number; // right answers so far for this verb in this tense
};

// Which card a request is about. `impersonal` picks the no-subject card of that tense.
export type VerbCardRef = { infinitive: string; tenseId: string; person: Person; impersonal?: boolean };

// The next cards of a challenge: one verb (one tense, or all its tenses, weakest first),
// or a mix from a set of verbs in the chosen tenses. No answers are sent.
export async function planVerbChallenge(
  userId: string,
  courseId: string,
  options: ChallengeOptions,
  previous?: PlannedVerbCard,
  count = 20,
): Promise<VerbCard[]> {
  const catalog = await getCatalog(courseId);
  const { map: progress } = await getProgress(userId, catalog, options.verb);
  const chosen = options.tense ? [options.tense] : options.tenses?.length ? options.tenses : null;
  const picked = options.verbs?.length ? options.verbs : options.verb ? [options.verb] : null;
  // Verbs picked by hand default to all their tenses; a whole set to the course's default.
  const tenseFilter = picked ? chosen : (chosen ?? [verbDrill(courseId).defaultTense]);
  let pool: CatalogVerb[];
  if (picked) pool = picked.flatMap((v) => (catalog.verbs.has(v) ? [catalog.verbs.get(v)!] : []));
  else {
    const set = options.set ?? "common";
    pool = [...catalog.verbs.values()].filter((v) =>
      set === "common"
        ? v.rank !== null
        : set === "irregular"
          ? v.irregular
          : set === "reflexive"
            ? v.reflexive
            : set === "started"
              ? progress.has(v.infinitive)
              : true,
    );
  }

  const plan = planVerbCards(
    pool.map((v) => ({
      infinitive: v.infinitive,
      tenses: v.tenses
        .filter((t) => !tenseFilter || tenseFilter.includes(t.tenseId))
        .map((t) => ({
          tenseId: t.tenseId,
          // Tenses with only a no-subject use (hubo, va a haber) deal only that card.
          persons: isImpersonalOnly(v.infinitive, t.tenseId) ? [] : t.persons,
          impersonal: !!impersonalFor(v.infinitive, t.tenseId),
          correct: progress.get(v.infinitive)?.get(t.tenseId) ?? 0,
        }))
        // Working toward a goal: tenses that have reached it are done.
        .filter((t) => !options.goal || t.correct < options.goal),
    })),
    count,
    Math.random,
    previous,
  );
  const { course } = catalog;
  return plan.map((c, i) => {
    const def = catalog.tenses.get(c.tenseId)!;
    const verb = catalog.verbs.get(c.infinitive)!;
    const subject = subjectFor(course, c.person, def.mood);
    const impersonal = !!c.impersonal;
    // Spanish verbs with cards of their own (haber); English has none.
    const special = verb.parts ? specialCue(c.infinitive, c.tenseId, c.person, impersonal, { en: subject.native, es: subject.label }) : null;
    return {
      key: `${Date.now().toString(36)}-${i}`,
      infinitive: c.infinitive,
      gloss: verb.gloss,
      tenseId: c.tenseId,
      tenseName: tenseName(def, course.from),
      person: c.person,
      impersonal,
      personLabel: impersonal ? "" : subject.label,
      meaning: special?.meaning ?? meaningOf(catalog, verb, c.tenseId, c.person, subject),
      frame: special?.frame ?? null,
      correct: progress.get(c.infinitive)?.get(c.tenseId) ?? 0,
    };
  });
}

export type VerbGrade = { result: GradeResult; correct: number; tenseLevelUp: VerbLevel | null; verbLevelUp: VerbLevel | null };

type FormRow = typeof verbForms.$inferSelect;

// An ordinary card: the form for its person, checked against every form of the verb.
function gradePersonal(course: CourseContent, card: VerbCardRef, forms: FormRow[], known: FormExercise["verbForms"], answer: string) {
  const expected = forms.find((f) => f.tenseId === card.tenseId && f.person === card.person);
  if (!expected) return null;
  const exercise: FormExercise = {
    skillId: `verb:${card.infinitive}:${card.tenseId}:${card.person}`,
    infinitive: card.infinitive,
    expected: {
      tenseId: expected.tenseId,
      person: expected.person,
      form: expected.form,
      alternates: expected.alternates,
      isIrregular: expected.isIrregular,
    },
    verbForms: known,
  };
  return gradeForm(exercise, answer, course);
}

// Grades one answer and counts it. A right answer (or one only missing an accent) adds one to the verb's count in that tense.
export async function gradeVerbAnswer(userId: string, courseId: string, card: VerbCardRef, answer: string): Promise<VerbGrade | null> {
  const catalog = await getCatalog(courseId);
  const verb = catalog.verbs.get(card.infinitive);
  const tense = verb?.tenses.find((t) => t.tenseId === card.tenseId);
  if (!verb || !tense) return null;
  if (card.impersonal ? !impersonalFor(card.infinitive, card.tenseId) : !tense.persons.includes(card.person)) return null;

  const forms = await db.select().from(verbForms).where(eq(verbForms.infinitive, card.infinitive));
  const known = forms.map((f) => ({ tenseId: f.tenseId, person: f.person, form: f.form, alternates: f.alternates }));
  const result = card.impersonal
    ? gradeImpersonal(card.infinitive, card.tenseId, answer, known)
    : gradePersonal(catalog.course, card, forms, known, answer);
  if (!result) return null;
  const right = result.verdict !== "incorrect" ? 1 : 0;

  const before = (await getProgress(userId, catalog, card.infinitive)).map.get(card.infinitive);
  const [row] = await db
    .insert(verbProgress)
    .values({ userId, infinitive: card.infinitive, tenseId: card.tenseId, correct: right, attempts: 1 })
    .onConflictDoUpdate({
      target: [verbProgress.userId, verbProgress.infinitive, verbProgress.tenseId],
      set: { correct: sql`${verbProgress.correct} + ${right}`, attempts: sql`${verbProgress.attempts} + 1`, updatedAt: sql`now()` },
    })
    .returning({ correct: verbProgress.correct });

  const after = new Map(before);
  after.set(card.tenseId, row.correct);
  const was = levelFor(row.correct - right);
  const now = levelFor(row.correct);
  const verbWas = verbLevel(countsFor(verb, before));
  const verbNow = verbLevel(countsFor(verb, after));
  return {
    result,
    correct: row.correct,
    tenseLevelUp: now && now !== was ? now : null,
    verbLevelUp: verbNow && verbNow !== verbWas ? verbNow : null,
  };
}

// Tenses the journey has taught so far: those in completed steps and the step in progress.
export async function getTaughtTenses(userId: string, courseId: string): Promise<string[]> {
  const course = courseContent(courseId);
  const [allSteps, done] = await Promise.all([
    db.select({ id: steps.id, levelId: steps.levelId, position: steps.position }).from(steps).where(eq(steps.courseId, course.id)),
    db
      .select({ stepId: stepProgress.stepId })
      .from(stepProgress)
      .where(and(eq(stepProgress.userId, userId), eq(stepProgress.status, "completed"))),
  ]);
  const reached = new Set(done.map((d) => d.stepId));
  const active = findActiveStep(allSteps, reached);
  if (active) reached.add(active.id);
  const taught = new Set<string>();
  for (const level of course.levels) for (const step of level.steps) if (reached.has(step.id)) for (const t of step.forms?.tenses ?? []) taught.add(t);
  return course.tenses.map((t) => t.id).filter((id) => taught.has(id));
}

// Everything the sentence check needs about a card's form: the form itself and its labels.
export async function getSentenceTarget(courseId: string, card: VerbCardRef): Promise<SentenceTarget | null> {
  const catalog = await getCatalog(courseId);
  const verb = catalog.verbs.get(card.infinitive);
  const def = catalog.tenses.get(card.tenseId);
  if (!verb || !def) return null;
  const { course } = catalog;
  if (card.impersonal) {
    const impersonal = impersonalFor(card.infinitive, card.tenseId);
    if (!impersonal) return null;
    return {
      infinitive: verb.infinitive,
      gloss: "there to be (impersonal, no subject)",
      form: impersonal.form,
      alternates: [],
      tenseName: def.nameEn.toLowerCase(),
      personLabel: "no subject (impersonal)",
      meaning: impersonal.english,
    };
  }
  const [row] = await db
    .select({ form: verbForms.form, alternates: verbForms.alternates })
    .from(verbForms)
    .where(and(eq(verbForms.infinitive, card.infinitive), eq(verbForms.tenseId, card.tenseId), eq(verbForms.person, card.person)));
  if (!row) return null;
  const labels = def.mood === "imperative" ? course.imperativePersonLabels : course.personLabels;
  // Spanish glosses are English ("to speak"); English ones are Spanish ("ir").
  const gloss = course.to === "es" && firstSense(verb.gloss) ? `to ${firstSense(verb.gloss)}` : verb.gloss;
  const helper = verb.parts && auxiliaryFramesFor(card.infinitive, card.tenseId) && auxiliaryMeaning(card.tenseId, card.person, "+ participle");
  return {
    infinitive: verb.infinitive,
    gloss: helper ? `${gloss} (helper verb, before a participle)` : gloss,
    form: row.form,
    alternates: row.alternates,
    tenseName: def.nameEn.toLowerCase(),
    personLabel: labels[card.person],
    meaning: helper || meaningOf(catalog, verb, card.tenseId, card.person),
  };
}
