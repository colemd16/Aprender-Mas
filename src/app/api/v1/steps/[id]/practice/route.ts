import { startSession } from "@/data/attempts";
import { canOpenStep, getOwnedSession, getSessionPlan, getStepProgress } from "@/data/practice";
import { ApiError, api } from "@/lib/api";

// Starts a session on a step (or a checkpoint), with its first questions.
export const POST = api<{ id: string }>(async ({ user, params: { id } }) => {
  const step = await canOpenStep(user.id, id);
  if (!step) throw new ApiError(404, "That step isn't open yet.");
  const sessionId = await startSession(user.id, step.courseId, step.kind === "checkpoint" ? "checkpoint" : "learn", id);
  const session = await getOwnedSession(user.id, sessionId);
  if (!session) throw new ApiError(404, "That session isn't available.");
  const [items, progress] = await Promise.all([getSessionPlan(user.id, session), session.kind === "learn" ? getStepProgress(user.id, id) : null]);
  return { sessionId, kind: session.kind, stepId: id, stepTitle: session.stepTitle ?? "", levelId: session.levelId, items, progress };
});
