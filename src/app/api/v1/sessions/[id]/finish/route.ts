import { finishSession } from "@/app/[lang]/practice/actions";
import { getOwnedSession } from "@/data/practice";
import { ApiError, api } from "@/lib/api";

// Ends a session (scoring it, for a checkpoint) and sums it up.
export const POST = api<{ id: string }>(async ({ user, params: { id } }) => {
  if (!(await getOwnedSession(user.id, id))) throw new ApiError(404, "That session isn't available.");
  return finishSession(id);
});
