import "server-only";
import type { CourseId } from "@/domain/languages";
import { GOAL_MAX_VERBS, VERB_LEVELS } from "@/domain/verbs/mastery";
import { getVerbDetail, planVerbChallenge, type ChallengeOptions, type VerbCard, type VerbSet } from "./verbs";

// A verb practice as it was asked for: verbs picked by hand or a whole set, one tense or
// several, and maybe a goal level (its number of right answers).
export type ChallengeRequest = { verbs?: string[]; set?: VerbSet; tense?: string; tenses?: string[]; goal?: number };

// Working toward a goal: every picked verb in every chosen tense, and how far each is.
export type ChallengeGoal = {
  at: number;
  name: string;
  verbs: string[];
  items: { infinitive: string; tenseId: string; name: string; correct: number }[];
};

export type Challenge = { options: ChallengeOptions; cards: VerbCard[]; goal: ChallengeGoal | null };

// The first cards of a challenge, and its goal. Null when there's nothing to practice (an
// unknown verb, or no verb with those tenses).
export async function openVerbChallenge(userId: string, courseId: CourseId, { verbs, set, tense, tenses, goal: at }: ChallengeRequest): Promise<Challenge | null> {
  const picked = verbs ?? [];
  const level = picked.length && picked.length <= GOAL_MAX_VERBS ? VERB_LEVELS.find((l) => l.at === at) : undefined;
  const options: ChallengeOptions = {
    verb: picked.length === 1 ? picked[0] : undefined,
    verbs: picked.length > 1 ? picked : undefined,
    set: picked.length ? undefined : set,
    tense,
    tenses,
    goal: level?.at,
  };
  const [cards, details] = await Promise.all([
    planVerbChallenge(userId, courseId, options),
    level ? Promise.all(picked.map((v) => getVerbDetail(userId, courseId, v))) : Promise.resolve([]),
  ]);
  if (details.some((d) => !d)) return null;

  const chosen = tense ? [tense] : tenses;
  const goal = level
    ? {
        at: level.at,
        name: level.name,
        verbs: picked,
        items: details.flatMap((d) =>
          d!.tenses
            .filter((x) => !chosen?.length || chosen.includes(x.tenseId))
            .map((x) => ({ infinitive: d!.infinitive, tenseId: x.tenseId, name: x.name, correct: x.correct })),
        ),
      }
    : null;
  return cards.length || goal ? { options, cards, goal } : null;
}
