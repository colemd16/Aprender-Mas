import { getSessionReview } from "@/data/history";
import { getNextStep, getStepProgress } from "@/data/practice";
import { ApiError, api } from "@/lib/api";

// A past session: every answer, its correction and why. Once its step is complete (or its
// checkpoint passed), the next step comes along too.
export const GET = api<{ id: string }>(async ({ user, params: { id } }) => {
  const review = await getSessionReview(user.id, id);
  if (!review) throw new ApiError(404, "That session isn't available.");
  const done = review.kind === "checkpoint" ? !!review.checkpoint?.passed : !!review.stepId && (await getStepProgress(user.id, review.stepId)).needed === 0;
  return { review, upNext: done ? await getNextStep(user.id, review.courseId) : null };
});
