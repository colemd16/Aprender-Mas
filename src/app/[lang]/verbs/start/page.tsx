import type { Metadata } from "next";
import { Suspense } from "react";
import { VerbSetup } from "@/components/verbs/verb-setup";
import type { SetupStep } from "@/components/verbs/setup-links";
import { getTaughtTenses, getVerbOverview } from "@/data/verbs";
import { getT } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth";
import { readChallengeParams } from "../params";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getT()).titles.verbSetup} · Morph` };
}

const STEPS: SetupStep[] = ["verbs", "tenses", "goal"];

// Setting up a verb practice: which verbs, which tenses, how far. A link can hand over a
// starting point (a verb from its page, the challenge being changed) and the step to open on.
export default function VerbSetupPage({ searchParams }: PageProps<"/[lang]/verbs/start">) {
  return (
    <Suspense fallback={<SetupSkeleton />}>
      <Setup searchParams={searchParams} />
    </Suspense>
  );
}

async function Setup({ searchParams }: { searchParams: PageProps<"/[lang]/verbs/start">["searchParams"] }) {
  const params = await searchParams;
  const user = await getCurrentUser();
  const [overview, taught] = await Promise.all([getVerbOverview(user.id), getTaughtTenses(user.id)]);
  const { verbs, set, tenses, goal } = readChallengeParams(params);
  const step = STEPS.find((s) => s === params.step) ?? "verbs";
  return (
    <VerbSetup
      verbs={overview.verbs}
      taught={taught}
      initial={{ verbs, set: set ?? null, tenses, goal: goal?.at ?? null }}
      initialStep={verbs?.length || set ? step : "verbs"}
    />
  );
}

function SetupSkeleton() {
  return (
    <main aria-busy="true" aria-label="Loading verbs" className="mx-auto flex w-full max-w-[600px] flex-col gap-4 px-5 pt-6 sm:px-8">
      <div className="h-11 animate-pulse rounded-full bg-white/60" />
      <div className="h-10 w-56 animate-pulse rounded-xl bg-white/60" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="h-[62px] animate-pulse rounded-[20px] bg-white/55" />
      ))}
    </main>
  );
}
