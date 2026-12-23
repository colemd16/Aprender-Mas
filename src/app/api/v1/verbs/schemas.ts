import { z } from "zod";
import { PERSONS } from "@/courses/types";
import { VERB_SETS } from "@/data/verbs";

// What the verb routes are sent. A card is named by its verb, tense and person.
const name = z.string().max(60);

export const CardRef = z.object({ infinitive: name, tenseId: name, person: z.enum(PERSONS), impersonal: z.boolean().optional() });

const tenses = z.array(name).max(30).optional();
const verbs = z.array(name).max(400).optional();
const set = z.enum(VERB_SETS as [string, ...string[]]).optional() as z.ZodType<(typeof VERB_SETS)[number] | undefined>;

export const ChallengeRequest = z.object({ verbs, set, tense: name.optional(), tenses, goal: z.number().optional() });
export const ChallengeOptions = z.object({ verb: name.optional(), verbs, set, tense: name.optional(), tenses, goal: z.number().optional() });
