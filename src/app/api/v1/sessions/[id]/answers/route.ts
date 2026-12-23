import { z } from "zod";
import { submitAnswer } from "@/app/[lang]/practice/actions";
import { api, readBody, unwrap } from "@/lib/api";

const Answer = z.object({
  item: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("form"), skillId: z.string() }),
    z.object({ kind: z.literal("sentence"), exerciseId: z.string() }),
  ]),
  prompt: z.string(),
  answer: z.string(),
  inputMode: z.enum(["typed", "spoken"]),
  responseMs: z.number().finite(),
});

// Grades one answer and saves it.
export const POST = api<{ id: string }>(async ({ request, params: { id } }) => {
  const answer = await readBody(request, Answer);
  return unwrap(await submitAnswer({ ...answer, responseMs: Math.round(answer.responseMs), sessionId: id }));
});
