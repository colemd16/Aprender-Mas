import type { Metadata } from "next";
import { Suspense } from "react";
import { startPractice } from "@/app/practice/actions";
import { cn } from "@/components/ui/cn";
import { SessionList } from "@/components/review/session-list";
import { ButtonLink } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { listSessions } from "@/data/history";
import { getJourney } from "@/data/journey";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Review · Morph" };

// Review: what's due to refresh, and every past session — each opens to show every
// answer, its correction and why.
export default function ReviewPage() {
  return (
    <main className="mx-auto flex w-full max-w-[720px] flex-col gap-5 px-5 pt-6 sm:gap-7 sm:px-8 sm:pt-10">
      <h1 className="m-0 animate-rise text-[38px] leading-none font-extrabold tracking-[-0.045em] sm:text-[52px]">Review</h1>
      <Suspense fallback={<ReviewSkeleton />}>
        <Review />
      </Suspense>
    </main>
  );
}

async function Review() {
  const user = await getCurrentUser();
  const [journey, sessions] = await Promise.all([getJourney(user.id), listSessions(user.id, { limit: 40 })]);
  const { reviewsDue, activeStep } = journey;
  const resume = activeStep?.kind === "learn";

  return (
    <>
      <section
        aria-label="Reviews due"
        className={cn(
          "relative flex animate-rise flex-col gap-4 overflow-hidden rounded-[30px] p-[22px] [animation-delay:60ms] sm:p-7",
          reviewsDue > 0 ? "bg-accent text-white shadow-[0_22px_44px_-14px_rgb(51_70_255/0.6)]" : "glass",
        )}
      >
        <div className="flex flex-col gap-1.5">
          <span className={cn("text-[11px] font-extrabold tracking-[0.08em]", reviewsDue > 0 ? "text-white/85" : "text-accent")}>SPACED REVIEW</span>
          <span className="text-[30px] leading-[1.05] font-extrabold tracking-[-0.035em]">
            {reviewsDue > 0 ? `${reviewsDue} skill${reviewsDue === 1 ? "" : "s"} to refresh` : "All caught up"}
          </span>
          <span className={cn("text-sm", reviewsDue > 0 ? "text-white/85" : "text-fg-muted")}>
            {reviewsDue > 0
              ? "Skills come back just before you'd forget them, mixed into your next session."
              : "Nothing is due right now. Skills come back on their own just before you'd forget them."}
          </span>
        </div>
        {reviewsDue > 0 &&
          activeStep &&
          (resume ? (
            <form action={startPractice.bind(null, activeStep.id)}>
              <SubmitButton variant="white" size="lg" pendingLabel="Starting" className="w-full sm:w-auto">
                Practice now <span aria-hidden="true">→</span>
              </SubmitButton>
            </form>
          ) : (
            <ButtonLink href={`/steps/${activeStep.id}`} variant="white" size="lg" className="w-full sm:w-auto sm:self-start">
              Practice now <span aria-hidden="true">→</span>
            </ButtonLink>
          ))}
      </section>

      <section aria-label="Past sessions" className="flex animate-rise flex-col gap-3 [animation-delay:120ms]">
        <h2 className="m-0 flex items-baseline justify-between text-[17px] font-extrabold tracking-[-0.02em]">
          Past sessions <span className="text-[13px] font-bold text-fg-muted">{sessions.length}</span>
        </h2>
        {sessions.length ? (
          <SessionList showStep fromReview sessions={sessions.map((s) => ({ ...s, startedAt: s.startedAt.toISOString(), lastAnswerAt: s.lastAnswerAt.toISOString() }))} />
        ) : (
          <p className="glass-subtle m-0 rounded-[22px] p-5 text-fg-muted">Your sessions will show up here — every answer, its correction and why.</p>
        )}
      </section>
    </>
  );
}

function ReviewSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-4">
      <div className="h-[170px] animate-pulse rounded-[30px] bg-accent/20" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-[72px] animate-pulse rounded-[20px] bg-white/60" />
      ))}
    </div>
  );
}
