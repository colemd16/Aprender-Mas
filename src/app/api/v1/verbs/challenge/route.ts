import { openVerbChallenge } from "@/data/verb-challenge";
import { getActionT } from "@/i18n/action";
import { ApiError, api, apiCourse, readBody } from "@/lib/api";
import { ChallengeRequest } from "../schemas";

// Opens a verb practice: its first cards and, when there's one, its goal.
export const POST = api(async ({ user, request }) => {
  const wanted = await readBody(request, ChallengeRequest);
  const challenge = await openVerbChallenge(user.id, (await apiCourse(user.id)).id, wanted);
  if (!challenge) throw new ApiError(404, (await getActionT()).verbs.noCards);
  return challenge;
});
