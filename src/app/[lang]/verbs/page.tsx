import type { Metadata } from "next";
import { Suspense } from "react";
import { VerbsScope } from "@/components/verbs/drill-context";
import { VerbsHub } from "@/components/verbs/verbs-hub";
import { requireCourse } from "@/data/profile";
import { getVerbOverview } from "@/data/verbs";
import { MASTERED } from "@/domain/verbs/mastery";
import { getCurrentUser } from "@/lib/auth";
import { getT } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getT()).titles.verbs} · Morph` };
}

export default async function VerbsPage() {
  const t = await getT();
  return (
    <main className="mx-auto flex w-full max-w-[720px] flex-col gap-5 px-5 pt-6 sm:gap-6 sm:px-8 sm:pt-10">
      <div className="flex animate-rise flex-col gap-1.5">
        <h1 className="m-0 text-[38px] leading-none font-extrabold tracking-[-0.045em] sm:text-[52px]">{t.titles.verbs}</h1>
        <p className="m-0 text-[15px] leading-relaxed text-fg-muted">{t.verbs.intro(MASTERED)}</p>
      </div>
      <Suspense fallback={<HubSkeleton label={t.verbs.loading} />}>
        <Hub />
      </Suspense>
    </main>
  );
}

async function Hub() {
  const user = await getCurrentUser();
  const course = await requireCourse(user.id);
  const overview = await getVerbOverview(user.id, course.id);
  return (
    <VerbsScope courseId={course.id}>
      <VerbsHub
        verbs={overview.verbs}
        stats={{ started: overview.started, mastered: overview.mastered, correct: overview.correct, answered: overview.answered }}
      />
    </VerbsScope>
  );
}

function HubSkeleton({ label }: { label: string }) {
  return (
    <div aria-busy="true" aria-label={label} className="flex flex-col gap-4">
      <div className="h-[200px] animate-pulse rounded-[30px] bg-tangerine/20" />
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-[62px] animate-pulse rounded-[20px] bg-white/55" />
      ))}
    </div>
  );
}
