import { getJourney } from "@/data/journey";
import { api, apiCourse } from "@/lib/api";

// The journey, showing one level's steps: ?level= (any unlocked one), else the current one.
export const GET = api(async ({ user, request }) => {
  const course = await apiCourse(user.id);
  return getJourney(user.id, course.id, Number(new URL(request.url).searchParams.get("level")) || undefined);
});
