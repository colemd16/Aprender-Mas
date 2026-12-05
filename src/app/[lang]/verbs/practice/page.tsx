import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TENSES } from "@/courses/es_for_en/tenses";
import { practiceHref, setupHref } from "@/components/verbs/setup-links";
import { VerbChallenge } from "@/components/verbs/verb-challenge";
import { getTaughtTenses, getVerbDetail, planVerbChallenge, type ChallengeOptions, type VerbSet } from "@/data/verbs";
import { GOAL_MAX_VERBS, VERB_LEVELS } from "@/domain/verbs/mastery";
import { getT } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth";
import { readChallengeParams } from "../params";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getT()).titles.verbChallenge} · Morph` };
}

const SET_TITLES: Record<VerbSet, string> = { common: "Most common verbs", irregular: "Irregular verbs", started: "Verbs in progress", all: "All verbs" };

export default function VerbPracticePage({ searchParams }: PageProps<"/[lang]/verbs/practice">) {
  return (
    <Suspense fallback={<ChallengeSkeleton />}>
      <Challenge searchParams={searchParams} />
    </Suspense>
  );
}

async function Challenge({ searchParams }: { searchParams: PageProps<"/[lang]/verbs/practice">["searchParams"] }) {
  const { verbs, set, tense, tenses, goal: level } = readChallengeParams(await searchParams);
  const options: ChallengeOptions = {
    verb: verbs?.length === 1 ? verbs[0] : undefined,
    verbs: verbs && verbs.length > 1 ? verbs : undefined,
    set: verbs?.length ? undefined : set,
    tense,
    tenses,
    goal: verbs && verbs.length <= GOAL_MAX_VERBS ? level?.at : undefined,
  };
  const user = await getCurrentUser();
  const picked = verbs ?? [];
  const [cards, taught, details] = await Promise.all([
    planVerbChallenge(user.id, options),
    getTaughtTenses(user.id),
    options.goal ? Promise.all(picked.map((v) => getVerbDetail(user.id, v))) : Promise.resolve([]),
  ]);
  if (details.some((d) => !d)) notFound();

  // Working toward a goal: every picked verb in every chosen tense, and how far each is.
  const chosen = tense ? [tense] : tenses;
  const goal =
    options.goal && level
      ? {
          at: level.at,
          name: level.name,
          verbs: picked,
          items: details.flatMap((d) =>
            d!.tenses
              .filter((t) => !chosen?.length || chosen.includes(t.tenseId))
              .map((t) => ({ infinitive: d!.infinitive, tenseId: t.tenseId, nameEn: t.nameEn, correct: t.correct })),
          ),
        }
      : null;
  if (!cards.length && !goal) notFound();

  const tenseName = TENSES.find((t) => t.id === tense)?.nameEn;
  const who = picked.length === 1 ? picked[0] : picked.length ? `${picked.length} verbs` : SET_TITLES[set ?? "common"];
  const title = goal ? `${who} → ${goal.name}` : tenseName ? `${who} · ${tenseName}` : who;
  const backHref = picked.length === 1 ? `/verbs/${encodeURIComponent(picked[0])}` : "/verbs";
  const allTenses = chosen ?? [];
  const setup = { verbs: picked, set: picked.length ? null : (set ?? "common"), tenses: allTenses, goal: goal?.at ?? null };
  const changeHref = setupHref(setup, "verbs");
  // When the goal is reached: the same verbs and tenses, to the next level up.
  const higher = goal && VERB_LEVELS.find((l) => l.at > goal.at);
  const higherHref = goal && higher ? practiceHref({ ...setup, tenses: [...new Set(goal.items.map((i) => i.tenseId))], goal: higher.at }) : null;

  // Keyed by its options, so a new setup starts a fresh challenge.
  return (
    <VerbChallenge
      key={JSON.stringify(options)}
      options={options}
      cards={cards}
      title={title}
      backHref={backHref}
      changeHref={changeHref}
      higherHref={higherHref}
      taught={taught}
      goal={goal}
    />
  );
}

function ChallengeSkeleton() {
  return (
    <main
      aria-busy="true"
      aria-label="Shuffling verbs"
      className="mx-auto flex min-h-app w-full max-w-[760px] flex-col gap-6 px-4 pt-16 sm:justify-center sm:gap-8 sm:px-8 sm:pt-0"
    >
      <div className="h-7 w-48 animate-pulse rounded-full bg-white/75" />
      <div className="h-12 w-[min(420px,85%)] animate-pulse rounded-xl bg-white/75" />
      <div className="h-[68px] animate-pulse rounded-[22px] bg-white/65" />
    </main>
  );
}
