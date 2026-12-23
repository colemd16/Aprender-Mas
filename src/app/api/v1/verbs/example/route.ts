import { z } from "zod";
import { verbExample } from "@/app/[lang]/verbs/actions";
import { api, apiCourse, readBody, unwrap } from "@/lib/api";
import { CardRef } from "../schemas";

// An example sentence with a form, different from the ones already seen.
export const POST = api(async ({ user, request }) => {
  const { card, avoid } = await readBody(request, z.object({ card: CardRef, avoid: z.array(z.string()).optional() }));
  await apiCourse(user.id);
  return unwrap(await verbExample(card, avoid));
});
