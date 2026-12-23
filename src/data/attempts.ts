import { and, asc, eq, inArray, isNotNull, isNull, ne, or, sql } from "drizzle-orm";
import type { Grade } from "ts-fsrs";
import { db } from "@/db";
import { attemptErrors, attempts, attemptSkillResults, checkpointAttempts, sessions, skillStates, stepProgress, stepSkills, steps } from "@/db/schema";
import type { GradeResult } from "@/domain/grading/types";
import { applyRating, isSolid, isStepComplete, ratingsFor, type SkillState } from "@/domain/learner/skill-state";
import { scoreCheckpoint } from "@/domain/progress/checkpoint";
import { findActiveStep } from "@/domain/progress/journey";

// Writes for practice. Every function takes the user id from getCurrentUser(): this
// connection bypasses RLS, so these filters are the protection. `tx` lets a caller (or
// a test) run them inside its own transaction.
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Executor = typeof db | Tx;

// A checkpoint counts only once every question is answered. Until then nothing it did may
// show anywhere (it may have been abandoned by closing the tab or the app), so whatever
// lists sessions leaves unfinished ones out.
export const countsAsSession = or(ne(sessions.kind, "checkpoint"), isNotNull(sessions.endedAt));

export async function startSession(userId: string, courseId: string, kind: "learn" | "review" | "checkpoint", stepId: string | null, tx: Executor = db) {
  return tx.transaction(async (t) => {
    // Starting a checkpoint over: whatever was left of an unfinished one goes.
    if (kind === "checkpoint" && stepId) {
      await t
        .delete(sessions)
        .where(and(eq(sessions.userId, userId), eq(sessions.kind, "checkpoint"), eq(sessions.stepId, stepId), isNull(sessions.endedAt)));
    }
    const [session] = await t.insert(sessions).values({ userId, courseId, kind, stepId }).returning({ id: sessions.id });
    if (stepId) await t.insert(stepProgress).values({ userId, stepId }).onConflictDoNothing();
    return session.id;
  });
}

export type AttemptInput = {
  sessionId: string;
  kind: "form" | "sentence";
  exerciseId?: string;
  prompt: string;
  inputMode: "typed" | "spoken";
  responseMs?: number;
  result: GradeResult;
};

export type AttemptOutcome = {
  attemptId: string;
  newlySolid: string[]; // skills that became solid with this answer
  completedStepId: string | null; // the step this answer completed, if any
};

const toRow = (userId: string, skillId: string, s: SkillState) => ({
  userId,
  skillId,
  due: s.due,
  stability: s.stability,
  difficulty: s.difficulty,
  elapsedDays: s.elapsed_days,
  scheduledDays: s.scheduled_days,
  learningSteps: s.learning_steps,
  reps: s.reps,
  lapses: s.lapses,
  state: s.state,
  lastReview: s.last_review ?? null,
  correctCount: s.correctCount,
  streak: s.streak,
  solidAt: s.solidAt,
  updatedAt: new Date(),
});

const fromRow = (r: typeof skillStates.$inferSelect): SkillState => ({
  due: r.due,
  stability: r.stability,
  difficulty: r.difficulty,
  elapsed_days: r.elapsedDays,
  scheduled_days: r.scheduledDays,
  learning_steps: r.learningSteps,
  reps: r.reps,
  lapses: r.lapses,
  state: r.state,
  last_review: r.lastReview ?? undefined,
  correctCount: r.correctCount,
  streak: r.streak,
  solidAt: r.solidAt,
});

async function loadStates(t: Executor, userId: string, skillIds: string[]) {
  if (!skillIds.length) return new Map<string, SkillState>();
  const rows = await t.select().from(skillStates).where(and(eq(skillStates.userId, userId), inArray(skillStates.skillId, skillIds)));
  return new Map(rows.map((r) => [r.skillId, fromRow(r)]));
}

export async function recordAttempt(userId: string, input: AttemptInput, tx: Executor = db, now = new Date()): Promise<AttemptOutcome> {
  const { result } = input;
  return tx.transaction(async (t) => {
    const [{ courseId, kind }] = await t.select({ courseId: sessions.courseId, kind: sessions.kind }).from(sessions).where(and(eq(sessions.id, input.sessionId), eq(sessions.userId, userId)));
    const [attempt] = await t
      .insert(attempts)
      .values({
        userId,
        sessionId: input.sessionId,
        kind: input.kind,
        exerciseId: input.exerciseId ?? null,
        prompt: input.prompt,
        answer: result.answer,
        inputMode: input.inputMode,
        verdict: result.verdict,
        corrected: result.corrected,
        tip: result.tip ?? null,
        grader: result.grader,
        model: result.model ?? null,
        inputTokens: result.usage ? result.usage.inputTokens + result.usage.cacheReadTokens + result.usage.cacheWriteTokens : null,
        outputTokens: result.usage?.outputTokens ?? null,
        responseMs: input.responseMs ?? null,
        createdAt: now,
      })
      .returning({ id: attempts.id });

    const ratings = ratingsFor(result);
    if (ratings.size) {
      await t.insert(attemptSkillResults).values(
        result.skillResults.map((r) => ({ attemptId: attempt.id, userId, skillId: r.skillId, passed: r.passed, rating: ratings.get(r.skillId)! })),
      );
    }
    if (result.errors.length) {
      await t.insert(attemptErrors).values(
        result.errors.map((e) => ({
          attemptId: attempt.id,
          userId,
          courseId,
          errorTypeId: e.type,
          skillId: e.skillId,
          wrong: e.wrong,
          right: e.right,
          explanation: e.explanation,
          counts: e.counts,
        })),
      );
    }

    // A checkpoint's answers wait: they only count if it's finished (see settleCheckpoint).
    if (kind === "checkpoint") return { attemptId: attempt.id, newlySolid: [], completedStepId: null };

    const newlySolid = await applyRatings(t, userId, ratings, now);
    const completedStepId = await completeActiveStepIfSolid(t, userId, courseId, now);
    return { attemptId: attempt.id, newlySolid, completedStepId };
  });
}

// Updates each skill's card and solid counters. Returns the skills that became solid.
async function applyRatings(t: Executor, userId: string, ratings: Map<string, Grade>, now: Date) {
  const before = await loadStates(t, userId, [...ratings.keys()]);
  const newlySolid: string[] = [];
  for (const [skillId, rating] of ratings) {
    const next = applyRating(before.get(skillId), rating, now);
    if (isSolid(next) && !isSolid(before.get(skillId))) newlySolid.push(skillId);
    await t
      .insert(skillStates)
      .values(toRow(userId, skillId, next))
      .onConflictDoUpdate({ target: [skillStates.userId, skillStates.skillId], set: toRow(userId, skillId, next) });
  }
  return newlySolid;
}

// Ends a checkpoint. With every one of its `size` questions answered it's scored, and its
// answers finally count toward the skills. Left any earlier it never happened: the session
// goes, and its answers with it. Null then, or if it had already ended.
export async function settleCheckpoint(userId: string, sessionId: string, size: number, tx: Executor = db, now = new Date()) {
  return tx.transaction(async (t) => {
    // Locked, so ending it twice at once can't count it twice.
    const [session] = await t
      .select({ courseId: sessions.courseId, stepId: sessions.stepId })
      .from(sessions)
      .where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId), eq(sessions.kind, "checkpoint"), isNull(sessions.endedAt)))
      .for("update");
    if (!session?.stepId) return null;

    const answers = await t
      .select({ id: attempts.id, exerciseId: attempts.exerciseId, verdict: attempts.verdict })
      .from(attempts)
      .where(and(eq(attempts.sessionId, sessionId), eq(attempts.userId, userId)))
      .orderBy(asc(attempts.createdAt));
    const result = scoreCheckpoint(answers, size);
    if (!result) {
      await t.delete(sessions).where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId)));
      return null;
    }

    const rated = await t
      .select({ attemptId: attemptSkillResults.attemptId, skillId: attemptSkillResults.skillId, rating: attemptSkillResults.rating })
      .from(attemptSkillResults)
      .where(
        and(
          eq(attemptSkillResults.userId, userId),
          inArray(
            attemptSkillResults.attemptId,
            answers.map((a) => a.id),
          ),
        ),
      );
    for (const { id } of answers) {
      await applyRatings(t, userId, new Map(rated.filter((r) => r.attemptId === id).map((r) => [r.skillId, r.rating as Grade])), now);
    }
    await completeActiveStepIfSolid(t, userId, session.courseId, now);

    await t.insert(checkpointAttempts).values({ userId, stepId: session.stepId, ...result });
    if (result.passed) {
      await t
        .insert(stepProgress)
        .values({ userId, stepId: session.stepId, status: "completed", completedAt: now })
        .onConflictDoUpdate({ target: [stepProgress.userId, stepProgress.stepId], set: { status: "completed", completedAt: now } });
    }
    await endSession(userId, sessionId, t);
    return result;
  });
}

// A checkpoint opened again before it was finished (a refresh, the back button) starts
// over. False if there's nothing to open: it was left, or it's finished.
export async function restartCheckpoint(userId: string, sessionId: string, tx: Executor = db) {
  return tx.transaction(async (t) => {
    const [session] = await t
      .select({ id: sessions.id })
      .from(sessions)
      .where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId), eq(sessions.kind, "checkpoint"), isNull(sessions.endedAt)))
      .for("update");
    if (!session) return false;
    await t.delete(attempts).where(and(eq(attempts.sessionId, sessionId), eq(attempts.userId, userId)));
    return true;
  });
}

// Completes the learner's active step in a course once every skill it teaches is solid.
// Checkpoints aren't completed this way — passing the checkpoint completes them.
async function completeActiveStepIfSolid(t: Executor, userId: string, courseId: string, now: Date) {
  const [allSteps, completedRows] = await Promise.all([
    t.select({ id: steps.id, levelId: steps.levelId, position: steps.position, kind: steps.kind }).from(steps).where(eq(steps.courseId, courseId)),
    t.select({ stepId: stepProgress.stepId }).from(stepProgress).where(and(eq(stepProgress.userId, userId), eq(stepProgress.status, "completed"))),
  ]);
  const active = findActiveStep(allSteps, new Set(completedRows.map((r) => r.stepId)));
  if (!active || active.kind !== "learn") return null;

  const skillIds = (await t.select({ skillId: stepSkills.skillId }).from(stepSkills).where(eq(stepSkills.stepId, active.id))).map((r) => r.skillId);
  if (!isStepComplete(skillIds, await loadStates(t, userId, skillIds))) return null;

  await t
    .insert(stepProgress)
    .values({ userId, stepId: active.id, status: "completed", startedAt: now, completedAt: now })
    .onConflictDoUpdate({ target: [stepProgress.userId, stepProgress.stepId], set: { status: "completed", completedAt: now } });
  return active.id;
}

export async function endSession(userId: string, sessionId: string, tx: Executor = db) {
  await tx
    .update(sessions)
    .set({ endedAt: sql`now()` })
    .where(and(eq(sessions.id, sessionId), eq(sessions.userId, userId)));
}
