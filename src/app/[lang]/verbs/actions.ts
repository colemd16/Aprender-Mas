"use server";

import { courseContent, errorTypeName } from "@/courses";
import { PERSONS } from "@/courses/types";
import { requireCourse } from "@/data/profile";
import { getSentenceTarget, gradeVerbAnswer, planVerbChallenge, VERB_SETS, type ChallengeOptions, type VerbCard, type VerbCardRef } from "@/data/verbs";
import { diffAnswer, type DiffOp } from "@/domain/grading/diff";
import type { Verdict } from "@/domain/grading/types";
import { VERB_LEVELS } from "@/domain/verbs/mastery";
import { checkSentence, exampleSentence, findForm, SentenceCheckUnavailableError, type SentenceCheck } from "@/domain/verbs/sentence-check";
import { getActionT } from "@/i18n/action";
import { anthropic, GRADING_MODEL } from "@/lib/anthropic";
import { getCurrentUser } from "@/lib/auth";

// Everything here is about the course being practiced.
async function practicing() {
  const user = await getCurrentUser();
  const course = await requireCourse(user.id);
  return { user, course };
}

// Only the fields a challenge is defined by, whatever the client sends.
function cleanOptions(o: ChallengeOptions): ChallengeOptions {
  return {
    verb: typeof o.verb === "string" ? o.verb.slice(0, 60) : undefined,
    verbs: Array.isArray(o.verbs) ? o.verbs.filter((v) => typeof v === "string").slice(0, 400).map((v) => v.slice(0, 60)) : undefined,
    tense: typeof o.tense === "string" ? o.tense.slice(0, 60) : undefined,
    set: VERB_SETS.includes(o.set as never) ? o.set : undefined,
    tenses: Array.isArray(o.tenses) ? o.tenses.filter((t) => typeof t === "string").slice(0, 30) : undefined,
    goal: VERB_LEVELS.some((l) => l.at === o.goal) ? o.goal : undefined,
  };
}

// Only the fields a card is named by.
const cleanCard = (c: VerbCardRef): VerbCardRef => ({ infinitive: c.infinitive, tenseId: c.tenseId, person: c.person, impersonal: c.impersonal === true });

export async function moreVerbCards(options: ChallengeOptions, previous?: VerbCardRef): Promise<VerbCard[]> {
  const { user, course } = await practicing();
  return planVerbChallenge(user.id, course.id, cleanOptions(options), previous && cleanCard(previous));
}

export type VerbFeedback =
  | {
      ok: true;
      verdict: Verdict;
      answer: string;
      corrected: string;
      diff: DiffOp[];
      note: { label: string; explanation: string } | null; // what was wrong (or the missing accent)
      correct: number; // right answers now, for this verb in this tense
      tenseLevelUp: string | null;
      verbLevelUp: string | null;
    }
  | { ok: false; message: string };

export async function checkVerbAnswer(card: VerbCardRef, answer: string): Promise<VerbFeedback> {
  const [{ user, course }, t] = await Promise.all([practicing(), getActionT()]);
  if (!PERSONS.includes(card.person) || !answer.trim()) return { ok: false, message: t.verbs.errors.typeFirst };
  const graded = await gradeVerbAnswer(user.id, course.id, cleanCard(card), answer.slice(0, 100));
  if (!graded) return { ok: false, message: t.verbs.errors.cardGone };
  const { result } = graded;
  const error = result.errors[0];
  return {
    ok: true,
    verdict: result.verdict,
    answer: result.answer,
    corrected: result.corrected,
    diff: diffAnswer(result.answer, result.corrected),
    note: error ? { label: errorTypeName(course.id, error.type), explanation: error.explanation } : null,
    correct: graded.correct,
    tenseLevelUp: graded.tenseLevelUp?.name ?? null,
    verbLevelUp: graded.verbLevelUp?.name ?? null,
  };
}

export type SentenceFeedback =
  | ({ ok: true; sentence: string; diff: DiffOp[] } & SentenceCheck)
  | { ok: false; missing: true; form: string } // the form isn't in the sentence (checked without the model)
  | { ok: false; missing?: false; message: string };

// "Use it in a sentence": a friendly check of the learner's own sentence. Not scored or
// saved. Unless `anyway`, a sentence without the form is turned back before any model call.
export async function checkVerbSentence(card: VerbCardRef, rawSentence: string, anyway = false): Promise<SentenceFeedback> {
  const [{ course }, t] = await Promise.all([practicing(), getActionT()]);
  const content = courseContent(course.id);
  const sentence = rawSentence.replace(/\s+/g, " ").trim().slice(0, 300);
  if (!PERSONS.includes(card.person) || !sentence) return { ok: false, message: t.verbs.errors.writeFirst };
  const target = await getSentenceTarget(course.id, cleanCard(card));
  if (!target) return { ok: false, message: t.verbs.errors.formGone };
  if (!anyway && !findForm(sentence, target, content.expandContractions)) return { ok: false, missing: true, form: target.form };
  try {
    const check = await checkSentence(anthropic(), GRADING_MODEL, content, target, sentence);
    return { ok: true, sentence, diff: diffAnswer(sentence, check.corrected), ...check };
  } catch (err) {
    if (!(err instanceof SentenceCheckUnavailableError)) console.error("sentence check failed", err);
    return { ok: false, message: err instanceof SentenceCheckUnavailableError ? t.verbs.errors[err.reason] : t.verbs.errors.checkRetry };
  }
}

export async function verbExample(
  card: VerbCardRef,
  avoid: string[] = [],
): Promise<{ ok: true; sentence: string; translation: string } | { ok: false; message: string }> {
  const [{ course }, t] = await Promise.all([practicing(), getActionT()]);
  if (!PERSONS.includes(card.person)) return { ok: false, message: t.verbs.errors.formGone };
  const target = await getSentenceTarget(course.id, cleanCard(card));
  if (!target) return { ok: false, message: t.verbs.errors.formGone };
  try {
    const previous = (Array.isArray(avoid) ? avoid : [])
      .filter((x) => typeof x === "string")
      .slice(-5)
      .map((x) => x.slice(0, 200));
    return { ok: true, ...(await exampleSentence(anthropic(), GRADING_MODEL, courseContent(course.id), target, previous)) };
  } catch (err) {
    if (!(err instanceof SentenceCheckUnavailableError)) console.error("example failed", err);
    return { ok: false, message: err instanceof SentenceCheckUnavailableError ? t.verbs.errors[err.reason] : t.verbs.errors.exampleRetry };
  }
}
