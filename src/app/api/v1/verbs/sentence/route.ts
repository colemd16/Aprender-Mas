import { z } from "zod";
import { checkVerbSentence } from "@/app/[lang]/verbs/actions";
import { api, apiCourse, readBody, unwrap } from "@/lib/api";
import { CardRef } from "../schemas";

// "Use it in a sentence": checks the learner's own sentence. When the form isn't in it,
// the answer is { missing: form } and nothing was checked (unless `anyway`).
export const POST = api(async ({ user, request }) => {
  const { card, sentence, anyway } = await readBody(request, z.object({ card: CardRef, sentence: z.string(), anyway: z.boolean().optional() }));
  await apiCourse(user.id);
  const result = await checkVerbSentence(card, sentence, anyway);
  if (!result.ok && result.missing) return { missing: result.form, check: null };
  return { missing: null, check: unwrap(result) };
});
