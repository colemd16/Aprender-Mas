"use server";

import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { courseContent, errorTypeName } from "@/courses";
import { db } from "@/db";
import { attempts } from "@/db/schema";
import { endSession, recordAttempt, restartCheckpoint, settleCheckpoint, startSession } from "@/data/attempts";
import { getAccentLexicon } from "@/data/lexicon";
import {
  canOpenStep,
  checkpointSize,
  getNextStep,
  getOwnedSession,
  getSessionPlan,
  getSkillTitles,
  getStepProgress,
  getStepSkillProgress,
  getStepTitle,
  loadFormExercise,
  loadSentenceExercise,
  type PracticeItem,
  type UpNext,
} from "@/data/practice";
import { diffAnswer, type DiffOp } from "@/domain/grading/diff";
import { gradeForm } from "@/domain/grading/form-grader";
import { gradeSentence, GradingUnavailableError } from "@/domain/grading/sentence/grade";
import type { Verdict } from "@/domain/grading/types";
import { getActionT } from "@/i18n/action";
import { getCurrentUser } from "@/lib/auth";
import { anthropic, GRADING_MODEL } from "@/lib/anthropic";

export async function startPractice(stepId: string) {
  const user = await getCurrentUser();
  const step = await canOpenStep(user.id, stepId);
  if (!step) redirect("/journey");
  const sessionId = await startSession(user.id, step.courseId, step.kind === "checkpoint" ? "checkpoint" : "learn", stepId);
  redirect(`/practice/${sessionId}`);
}

export type AnswerInput = {
  sessionId: string;
  item: { kind: "form"; skillId: string } | { kind: "sentence"; exerciseId: string };
  prompt: string;
  answer: string;
  inputMode: "typed" | "spoken";
  responseMs: number;
};

export type AnswerFeedback =
  | {
      ok: true;
      attemptId: string;
      verdict: Verdict;
      answer: string;
      corrected: string;
      diff: DiffOp[];
      errors: { label: string; explanation: string; counts: boolean }[];
      tip: string | null;
      newlySolid: string[];
      progress: { solid: number; total: number; needed: number } | null;
      stepCompleted: { title: string; next: UpNext | null } | null;
    }
  | { ok: false; message: string };

export async function submitAnswer(input: AnswerInput): Promise<AnswerFeedback> {
  const user = await getCurrentUser();
  const session = await getOwnedSession(user.id, input.sessionId);
  if (!session || session.endedAt) return { ok: false, message: (await getActionT()).errors.sessionEnded };
  const answer = input.answer.slice(0, 500);
  if (!answer.trim()) return { ok: false, message: (await getActionT()).errors.typeFirst };

  const course = courseContent(session.courseId);
  let result;
  try {
    if (input.item.kind === "form") {
      const exercise = await loadFormExercise(input.item.skillId);
      if (!exercise) return { ok: false, message: (await getActionT()).errors.questionGone };
      result = gradeForm(exercise, answer, course);
    } else {
      const exercise = await loadSentenceExercise(input.item.exerciseId);
      if (!exercise) return { ok: false, message: (await getActionT()).errors.sentenceGone };
      result = await gradeSentence(exercise, answer, { course, client: anthropic(), model: GRADING_MODEL, lexicon: await getAccentLexicon(course.to) });
    }
  } catch (err) {
    if (err instanceof GradingUnavailableError) return { ok: false, message: (await getActionT()).errors.gradeRetry };
    console.error("grading failed", err);
    return { ok: false, message: (await getActionT()).errors.gradingDown };
  }

  const outcome = await recordAttempt(user.id, {
    sessionId: session.id,
    kind: input.item.kind,
    exerciseId: input.item.kind === "sentence" ? input.item.exerciseId : undefined,
    prompt: input.prompt.slice(0, 500),
    inputMode: input.inputMode,
    responseMs: Math.max(0, Math.min(input.responseMs, 30 * 60_000)),
    result,
  });

  const titles = await getSkillTitles(outcome.newlySolid);
  let stepCompleted: Extract<AnswerFeedback, { ok: true }>["stepCompleted"] = null;
  if (outcome.completedStepId) {
    stepCompleted = { title: (await getStepTitle(outcome.completedStepId)) ?? "Step", next: await getNextStep(user.id, session.courseId) };
  }

  return {
    ok: true,
    attemptId: outcome.attemptId,
    verdict: result.verdict,
    answer: result.answer,
    corrected: result.corrected,
    diff: diffAnswer(result.answer, result.corrected),
    errors: result.errors.map((e) => ({ label: errorTypeName(session.courseId, e.type), explanation: e.explanation, counts: e.counts })),
    tip: result.tip ?? null,
    newlySolid: outcome.newlySolid.map((id) => titles.get(id) ?? id),
    progress: session.kind === "learn" && session.stepId ? await getStepProgress(user.id, session.stepId) : null,
    stepCompleted,
  };
}

// More questions for a learn session that has run through its plan without finishing
// its step — planned from where the skills stand now. None once the step is complete
// (or the session has ended), and the session wraps up.
export async function moreQuestions(sessionId: string): Promise<PracticeItem[]> {
  const user = await getCurrentUser();
  const session = await getOwnedSession(user.id, sessionId);
  if (!session || session.endedAt || session.kind !== "learn" || !session.stepId) return [];
  const { needed } = await getStepProgress(user.id, session.stepId);
  if (needed === 0) return [];
  return getSessionPlan(user.id, session, { continuing: true });
}

// A checkpoint is taken in one sitting: opened again before it's finished, it starts over.
// False if it can't be, because it was left or it's finished.
export async function reopenCheckpoint(sessionId: string): Promise<boolean> {
  const user = await getCurrentUser();
  const session = await getOwnedSession(user.id, sessionId);
  return !!session && restartCheckpoint(user.id, session.id);
}

export type { UpNext };

export type SessionSummary = {
  answered: number;
  correct: number; // correct or acceptable
  skills: { id: string; title: string; needed: number; solid: boolean }[]; // the step's skills, for learn sessions
  checkpoint: { score: number; passed: boolean; nextLevelUnlocked: boolean } | null;
  stepComplete: boolean; // a learn session's step has every skill solid
  upNext: UpNext | null; // where to go next, once this session's step (or checkpoint) is behind you
};

export async function finishSession(sessionId: string): Promise<SessionSummary> {
  const user = await getCurrentUser();
  const session = await getOwnedSession(user.id, sessionId);
  if (!session) redirect("/journey");

  // Left before its last question, a checkpoint is thrown away, answers and all.
  const result = session.kind === "checkpoint" && !session.endedAt ? await settleCheckpoint(user.id, session.id, await checkpointSize(user.id, session)) : null;
  const checkpoint = result && { ...result, nextLevelUnlocked: result.passed };

  const rows = await db
    .select({ verdict: attempts.verdict })
    .from(attempts)
    .where(and(eq(attempts.sessionId, session.id), eq(attempts.userId, user.id)));
  const correct = rows.filter((r) => r.verdict !== "incorrect").length;

  // No revalidatePath here: nothing is cached (every page reads fresh), and revalidating
  // from an action re-renders the page you're on — which sent a just-ended session to its
  // review page instead of letting the summary (and its Up next) show.
  if (!session.endedAt && session.kind !== "checkpoint") await endSession(user.id, session.id);
  const skills = session.kind === "learn" && session.stepId ? await getStepSkillProgress(user.id, session.stepId) : [];
  // Decided here, from the saved progress — not from what the screen happened to see — so
  // a finished step always leads to the next one, however it was finished.
  const stepComplete = skills.length > 0 && skills.every((s) => s.solid);
  const upNext = stepComplete || checkpoint?.passed ? await getNextStep(user.id, session.courseId) : null;
  return { answered: rows.length, correct, checkpoint, skills, stepComplete, upNext };
}
