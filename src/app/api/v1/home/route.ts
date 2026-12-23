import { getJourney } from "@/data/journey";
import { getVerbOverview } from "@/data/verbs";
import { api, apiCourse } from "@/lib/api";

// The home screen: where the journey is, how the verbs are going, what's due.
export const GET = api(async ({ user }) => {
  const course = await apiCourse(user.id);
  const [journey, verbs] = await Promise.all([getJourney(user.id, course.id), getVerbOverview(user.id, course.id)]);
  return {
    journey,
    verbs: { total: verbs.verbs.length, started: verbs.started, mastered: verbs.mastered, answered: verbs.answered, correct: verbs.correct },
  };
});
