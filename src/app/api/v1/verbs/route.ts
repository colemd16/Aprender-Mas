import { getVerbOverview } from "@/data/verbs";
import { api, apiCourse } from "@/lib/api";

// The verb library, with how far along each verb is.
export const GET = api(async ({ user }) => getVerbOverview(user.id, (await apiCourse(user.id)).id));
