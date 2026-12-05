import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { startPractice } from "@/app/[lang]/practice/actions";
import { UpNextCard } from "@/components/practice/up-next-card";
import { ReviewList } from "@/components/review/review-list";
import { SessionDate } from "@/components/review/session-date";
import { ProgressRing } from "@/components/ui/progress-ring";
import { SubmitButton } from "@/components/ui/submit-button";
import { BackLink, TopBar } from "@/components/ui/top-bar";
import { Wordmark } from "@/components/ui/wordmark";
import { getSessionReview } from "@/data/history";
import { courseTarget } from "@/domain/languages";
import { TargetLanguage } from "@/i18n/target-context";
import { getNextStep, getStepProgress } from "@/data/practice";
import { getT } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getT()).titles.sessionReview} · Morph` };
}

export default function SessionReviewPage({ params, searchParams }: PageProps<"/[lang]/sessions/[sessionId]">) {
  return (
    <div className="flex min-h-app flex-col">
      <Suspense fallback={<ReviewSkeleton />}>
        <Review params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Review({
  params,
  searchParams,
}: {
  params: PageProps<"/[lang]/sessions/[sessionId]">["params"];
  searchParams: PageProps<"/[lang]/sessions/[sessionId]">["searchParams"];
}) {
  const [{ sessionId }, { from }] = await Promise.all([params, searchParams]);
  const user = await getCurrentUser();
  const [review, t] = await Promise.all([getSessionReview(user.id, sessionId), getT()]);
  if (!review) notFound();

  const share = review.answered ? review.correct / review.answered : 0;
  const title = review.kind === "checkpoint" ? t.review.levelCheckpoint(review.levelId ?? 0) : (review.stepTitle ?? t.session.practice);
  const asked = review.attempts.reduce((n, a) => n + a.followUps.length, 0);
  // Once this session's step is complete (or its checkpoint passed), the way forward is
  // right here too — whichever screen a finished session lands on.
  const stepDone = review.kind === "checkpoint" ? !!review.checkpoint?.passed : !!review.stepId && (await getStepProgress(user.id, review.stepId)).needed === 0;
  const upNext = stepDone ? await getNextStep(user.id, review.courseId) : null;
  const lang = courseTarget(review.courseId);

  return (
    <TargetLanguage language={lang}>
      <ReviewBar
        back={
          from === "review"
            ? { href: "/review", label: t.tabs.review }
            : review.stepId
              ? { href: `/steps/${review.stepId}`, label: t.session.step }
              : { href: "/journey", label: t.tabs.journey }
        }
      />
      <main className="mx-auto flex w-full max-w-[760px] flex-col gap-6 px-4 pt-5 pb-14 sm:gap-8 sm:px-8 sm:pt-8">
        <div className="flex animate-rise flex-wrap items-center gap-5 sm:gap-6">
          <div className="relative size-[104px] flex-none">
            <ProgressRing value={share} size={104} stroke={9} color={share >= 0.85 ? "var(--color-ok)" : "var(--color-accent)"} />
            <span className="absolute inset-0 flex items-center justify-center text-[26px] font-extrabold tracking-[-0.035em]">{Math.round(share * 100)}%</span>
          </div>
          <div className="flex min-w-0 flex-col gap-2">
            <span className="font-mono text-xs tracking-[0.06em] text-fg-muted uppercase">
              {t.common.level(review.levelId ?? 0)} · <SessionDate iso={review.startedAt.toISOString()} />
            </span>
            <h1 lang={lang} className="m-0 text-[30px] leading-[1.05] font-extrabold tracking-[-0.045em] sm:text-[44px]">
              {title}
            </h1>
            <p className="m-0 text-fg-muted">
              {t.session.summary(review.correct, review.answered, review.minutes)}
              {asked > 0 && t.session.asked(asked)}
              {review.checkpoint && (review.checkpoint.passed ? t.session.passed : t.session.notPassed)}
            </p>
          </div>
        </div>

        {upNext && <UpNextCard next={upNext} delay={120} />}

        {review.attempts.length ? <ReviewList attempts={review.attempts} /> : <p className="m-0 text-fg-muted">{t.session.noAnswers}</p>}

        {review.stepId && (
          <form action={startPractice.bind(null, review.stepId)} className="flex justify-center pt-2">
            <SubmitButton variant="secondary" size="lg" pendingLabel={t.journey.starting} className="w-full sm:w-auto">
              {t.session.again}
            </SubmitButton>
          </form>
        )}
      </main>
    </TargetLanguage>
  );
}

// Back goes where the session was opened from: the Review tab, or else (within the journey)
// the step the session was in — the journey itself, for a checkpoint. While loading, where
// that is isn't known yet, so there's no Back.
function ReviewBar({ back }: { back?: { href: string; label: string } }) {
  return (
    <TopBar>
      {back ? <BackLink href={back.href}>{back.label}</BackLink> : <span aria-hidden="true" className="h-10" />}
      <Wordmark />
    </TopBar>
  );
}

async function ReviewSkeleton() {
  const t = await getT();
  return (
    <>
      <ReviewBar />
      <main aria-busy="true" aria-label={t.session.loading} className="mx-auto flex w-full max-w-[760px] flex-col gap-6 px-4 pt-5 sm:px-8 sm:pt-8">
        <div className="h-[104px] animate-pulse rounded-[22px] bg-white/65" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-[180px] animate-pulse rounded-[22px] bg-white/55" />
        ))}
      </main>
    </>
  );
}
