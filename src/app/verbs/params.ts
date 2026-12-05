import { VERB_SETS, type VerbSet } from "@/data/verbs";
import { VERB_LEVELS } from "@/domain/verbs/mastery";

type Params = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);
const list = (v: string | string[] | undefined) =>
  one(v)
    ?.split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 400);

// A verb practice as its link describes it: ?verb= or ?verbs=a,b or ?set=, then
// tenses=…, goal=…, tense= (one tense, from a verb's page).
export function readChallengeParams(params: Params) {
  const set = one(params.set);
  const verbs = list(params.verbs) ?? (one(params.verb) ? [one(params.verb)!] : undefined);
  return {
    verbs,
    set: VERB_SETS.includes(set as VerbSet) ? (set as VerbSet) : undefined,
    tense: one(params.tense),
    tenses: list(params.tenses),
    goal: VERB_LEVELS.find((l) => l.at === Number(one(params.goal))),
  };
}
