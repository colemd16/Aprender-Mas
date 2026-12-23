import type { Metadata } from "next";
import { Suspense } from "react";
import { startPractice } from "@/app/[lang]/practice/actions";
import { cn } from "@/components/ui/cn";
import { SessionList } from "@/components/review/session-list";
import { ButtonLink } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { listSessions } from "@/data/history";
import { getJourney } from "@/data/journey";
import { requireCourse } from "@/data/profile";
import { getT } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth";
import { TargetLanguage } from "@/i18n/target-context";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getT()).titles.review} · Morph` };
}

// Review: what's due to refresh, and every past session — each opens to show every
// answer, its correction and why.
export default async function ReviewPage() {
  const t = await getT();
  return (
    <main className="mx-auto flex w-full max-w-[720px] flex-col gap-5 px-5 pt-6 sm:gap-7 sm:px-8 sm:pt-10">
      <h1 className="m-0 animate-rise text-[38px] leading-none font-extrabold tracking-[-0.045em] sm:text-[52px]">{t.review.title}</h1>
      <Suspense fallback={<ReviewSkeleton />}>
        <Review />
      </Suspense>
    </main>
  );
}

async function Review() {
  const user = await getCurrentUser();
  const course = await requireCourse(user.id);
  const [journey, sessions, t] = await Promise.all([getJourney(user.id, course.id), listSessions(user.id, { courseId: course.id, limit: 40 }), getT()]);
  const { reviewsDue, activeStep } = journey;
  const resume = activeStep?.kind === "learn";

  return (
    <TargetLanguage language={course.to}>
      <section
        aria-label={t.review.due}
        className={cn(
          "relative flex animate-rise flex-col gap-4 overflow-hidden rounded-[30px] p-[22px] [animation-delay:60ms] sm:p-7",
          reviewsDue > 0 ? "bg-accent text-white shadow-[0_22px_44px_-14px_rgb(51_70_255/0.6)]" : "glass",
        )}
      >
        <div className="flex flex-col gap-1.5">
          <span className={cn("text-[11px] font-extrabold tracking-[0.08em]", reviewsDue > 0 ? "text-white/85" : "text-accent")}>{t.review.badge}</span>
          <span className="text-[30px] leading-[1.05] font-extrabold tracking-[-0.035em]">
            {reviewsDue > 0 ? t.review.toRefresh(reviewsDue) : t.review.caughtUp}
          </span>
          <span className={cn("text-sm", reviewsDue > 0 ? "text-white/85" : "text-fg-muted")}>
            {reviewsDue > 0 ? t.review.dueHint : t.review.caughtUpHint}
          </span>
        </div>
        {reviewsDue > 0 &&
          activeStep &&
          (resume ? (
            <form action={startPractice.bind(null, activeStep.id)}>
              <SubmitButton variant="white" size="lg" pendingLabel={t.journey.starting} className="w-full sm:w-auto">
                {t.review.practiceNow} <span aria-hidden="true">→</span>
              </SubmitButton>
            </form>
          ) : (
            <ButtonLink href={`/steps/${activeStep.id}`} variant="white" size="lg" className="w-full sm:w-auto sm:self-start">
              {t.review.practiceNow} <span aria-hidden="true">→</span>
            </ButtonLink>
          ))}
      </section>

      <section aria-label={t.review.past} className="flex animate-rise flex-col gap-3 [animation-delay:120ms]">
        <h2 className="m-0 flex items-baseline justify-between text-[17px] font-extrabold tracking-[-0.02em]">
          {t.review.past} <span className="text-[13px] font-bold text-fg-muted">{sessions.length}</span>
        </h2>
        {sessions.length ? (
          <SessionList showStep fromReview sessions={sessions.map((s) => ({ ...s, startedAt: s.startedAt.toISOString(), lastAnswerAt: s.lastAnswerAt.toISOString() }))} />
        ) : (
          <p className="glass-subtle m-0 rounded-[22px] p-5 text-fg-muted">{t.review.noSessions}</p>
        )}
      </section>
    </TargetLanguage>
  );
}

async function ReviewSkeleton() {
  const t = await getT();
  return (
    <div aria-busy="true" aria-label={t.common.loading} className="flex flex-col gap-4">
      <div className="h-[170px] animate-pulse rounded-[30px] bg-accent/20" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-[72px] animate-pulse rounded-[20px] bg-white/60" />
      ))}
    </div>
  );
}
