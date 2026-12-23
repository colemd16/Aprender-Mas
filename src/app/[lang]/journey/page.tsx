import Link from "next/link";
import { Suspense } from "react";
import { LevelTrack } from "@/components/journey/level-track";
import { StepCard } from "@/components/journey/step-card";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Pill } from "@/components/ui/pill";
import { getJourney } from "@/data/journey";
import { requireCourse } from "@/data/profile";
import { getT } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth";

export default function JourneyPage({ searchParams }: PageProps<"/[lang]/journey">) {
  return (
    <div className="flex min-h-app flex-col">
      <Suspense fallback={<JourneySkeleton />}>
        <Journey searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Journey({ searchParams }: { searchParams: PageProps<"/[lang]/journey">["searchParams"] }) {
  const { level } = await searchParams;
  const user = await getCurrentUser();
  const course = await requireCourse(user.id);
  const [journey, t] = await Promise.all([getJourney(user.id, course.id, Number(level) || undefined), getT()]);
  const { currentLevel, viewedLevel, steps, activeStep } = journey;
  if (!currentLevel || !viewedLevel) return <EmptyJourney title={t.journey.title} empty={t.journey} />;
  const learnSteps = steps.filter((s) => s.kind === "learn").length;
  const pastLevel = viewedLevel.id !== currentLevel.id;

  return (
    <main className="mx-auto flex w-full max-w-[720px] flex-col gap-5 px-5 pt-6 sm:gap-7 sm:px-8 sm:pt-10">
      <header className="flex animate-rise items-end justify-between gap-4">
        <h1 className="m-0 text-[38px] leading-none font-extrabold tracking-[-0.045em] sm:text-[52px]">{t.journey.title}</h1>
        <span className="pb-1 text-[13px] font-bold text-fg-muted">
          {t.common.levelOf(currentLevel.id, journey.levels.length)}
        </span>
      </header>

      <div className="animate-rise [animation-delay:60ms]">
        <LevelTrack levels={journey.levels} viewedId={viewedLevel.id} />
      </div>

      <section key={viewedLevel.id} aria-label={t.common.level(viewedLevel.id)} className="flex animate-rise flex-col gap-3 [animation-delay:120ms]">
        <div className="flex flex-col gap-1">
          <span className="text-[11px] font-extrabold tracking-[0.08em] text-accent">
            {t.journey.levelHeading(viewedLevel.id)}
            {pastLevel && t.journey.complete}
            {activeStep?.kind === "learn" && t.journey.stepOf(activeStep.position, learnSteps)}
            {activeStep?.kind === "checkpoint" && t.journey.checkpointTag}
          </span>
          <h2 className="m-0 text-[28px] leading-tight font-extrabold tracking-[-0.035em] sm:text-[34px]">{viewedLevel.title}</h2>
          <p className="m-0 text-[15px] leading-relaxed text-fg-soft">
            {viewedLevel.summary}
            {pastLevel && (
              <>
                {" "}
                <Link href="/journey" className="font-bold text-accent no-underline hover:text-accent-strong">
                  {t.journey.backToLevel(currentLevel.id)}
                </Link>
              </>
            )}
          </p>
        </div>
        <div aria-hidden="true" className="grid gap-[5px]" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
          {steps.map((s) => {
            const part = s.state === "done" ? 1 : s.state === "active" && s.skillCount ? journey.activeStepSolid / s.skillCount : 0;
            return (
              <span key={s.id} className="h-1.5 overflow-hidden rounded-full bg-accent/15">
                <span className="block h-full rounded-full bg-accent transition-[width] duration-1000 ease-liquid" style={{ width: `${part * 100}%` }} />
              </span>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2">
          <Pill>
            <span>
              <span className="text-fg">{journey.solidSkills}</span>
              {t.journey.solidOf(journey.totalSkills)}
            </span>
          </Pill>
          {journey.reviewsDue > 0 && (
            <Link href="/review" className="no-underline">
              <Pill tone="note">{t.journey.reviewsDue(journey.reviewsDue)}</Pill>
            </Link>
          )}
        </div>
      </section>

      <ol key={`steps-${viewedLevel.id}`} aria-label={t.journey.steps} className="m-0 flex list-none flex-col gap-3 p-0">
        {steps.map((step, i) => (
          <StepCard
            key={step.id}
            step={step}
            index={i}
            last={i === steps.length - 1}
            solid={step.state === "active" ? journey.activeStepSolid : 0}
            sessions={journey.sessionsByStep[step.id] ?? 0}
            lang={course.to}
          />
        ))}
      </ol>
    </main>
  );
}

// Shown for the moment it takes to read the session and load progress.
async function JourneySkeleton() {
  const t = await getT();
  const block = "animate-pulse bg-white/60";
  return (
    <main
      aria-busy="true"
      aria-label={t.journey.loading}
      className="mx-auto flex w-full max-w-[720px] flex-col gap-5 px-5 pt-6 sm:gap-7 sm:px-8 sm:pt-10"
    >
      <div className={cn(block, "h-10 w-44 rounded-xl")} />
      <div className="flex gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className={cn(block, "h-10 w-32 rounded-full")} />
        ))}
      </div>
      <div className={cn(block, "h-24 rounded-2xl")} />
      {[0, 1].map((i) => (
        <div key={i} className={cn(block, "h-[52px] rounded-2xl")} />
      ))}
      <div className={cn(block, "h-[180px] rounded-[26px]")} />
    </main>
  );
}

// A course whose levels aren't written yet: say so, and point to what's ready.
function EmptyJourney({ title, empty }: { title: string; empty: { emptyTitle: string; emptyBody: string; emptyCta: string } }) {
  return (
    <main className="mx-auto flex w-full max-w-[720px] flex-col gap-5 px-5 pt-6 sm:gap-7 sm:px-8 sm:pt-10">
      <h1 className="m-0 animate-rise text-[38px] leading-none font-extrabold tracking-[-0.045em] sm:text-[52px]">{title}</h1>
      <section className="glass flex animate-rise flex-col items-start gap-4 rounded-[28px] p-6 [animation-delay:60ms] sm:p-8">
        <h2 className="m-0 text-[26px] leading-tight font-extrabold tracking-[-0.035em]">{empty.emptyTitle}</h2>
        <p className="m-0 text-[15px] leading-relaxed text-fg-soft">{empty.emptyBody}</p>
        <ButtonLink href="/verbs" size="lg">
          {empty.emptyCta} <span aria-hidden="true">→</span>
        </ButtonLink>
      </section>
    </main>
  );
}
