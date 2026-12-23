import { getVerbDetail } from "@/data/verbs";
import { ApiError, api, apiCourse } from "@/lib/api";

// One verb, tense by tense: ?verb=
export const GET = api(async ({ user, request }) => {
  const course = await apiCourse(user.id);
  const verb = await getVerbDetail(user.id, course.id, new URL(request.url).searchParams.get("verb") ?? "");
  if (!verb) throw new ApiError(404, "That verb isn't available.");
  return verb;
});
