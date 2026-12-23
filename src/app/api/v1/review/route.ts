import { listSessions } from "@/data/history";
import { getJourney } from "@/data/journey";
import { api, apiCourse } from "@/lib/api";

// The Review tab: what's due, where reviews get practiced (the step in progress), and
// past sessions.
export const GET = api(async ({ user }) => {
  const course = await apiCourse(user.id);
  const [{ reviewsDue, activeStep }, sessions] = await Promise.all([getJourney(user.id, course.id), listSessions(user.id, { courseId: course.id, limit: 40 })]);
  return { reviewsDue, activeStep, sessions };
});
