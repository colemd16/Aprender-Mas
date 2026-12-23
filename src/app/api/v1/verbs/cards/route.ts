import { z } from "zod";
import { moreVerbCards } from "@/app/[lang]/verbs/actions";
import { api, apiCourse, readBody } from "@/lib/api";
import { CardRef, ChallengeOptions } from "../schemas";

// More cards for a practice under way.
export const POST = api(async ({ user, request }) => {
  const { options, previous } = await readBody(request, z.object({ options: ChallengeOptions, previous: CardRef.optional() }));
  await apiCourse(user.id);
  return { cards: await moreVerbCards(options, previous) };
});
