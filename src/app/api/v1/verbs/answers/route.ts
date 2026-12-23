import { z } from "zod";
import { checkVerbAnswer } from "@/app/[lang]/verbs/actions";
import { api, apiCourse, readBody, unwrap } from "@/lib/api";
import { CardRef } from "../schemas";

// Grades one card and counts it.
export const POST = api(async ({ user, request }) => {
  const { card, answer } = await readBody(request, z.object({ card: CardRef, answer: z.string() }));
  await apiCourse(user.id);
  return unwrap(await checkVerbAnswer(card, answer));
});
