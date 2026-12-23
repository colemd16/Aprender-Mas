import { listSessions } from "@/data/history";
import { getStepSkillProgress } from "@/data/practice";
import { getStepIntro } from "@/data/steps";
import { ApiError, api } from "@/lib/api";

// A step's page: its explanation, its forms, how far along it is and past sessions.
export const GET = api<{ id: string }>(async ({ user, params: { id } }) => {
  const [step, sessions, skills] = await Promise.all([getStepIntro(user.id, id), listSessions(user.id, { stepId: id }), getStepSkillProgress(user.id, id)]);
  if (!step || step.state === "upcoming") throw new ApiError(404, "That step isn't open yet.");
  return { step, sessions, skills };
});
