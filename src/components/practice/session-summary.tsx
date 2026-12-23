"use client";

import { startPractice, type SessionSummary } from "@/app/[lang]/practice/actions";
import { ButtonLink } from "@/components/ui/button";
import { Dock } from "@/components/ui/dock";
import { ProgressRing } from "@/components/ui/progress-ring";
import { SubmitButton } from "@/components/ui/submit-button";
import { TopBar } from "@/components/ui/top-bar";
import { Wordmark } from "@/components/ui/wordmark";
import { SkillProgress } from "@/components/steps/skill-progress";
import { CHECKPOINT_PASS } from "@/domain/progress/rules";
import { useT } from "@/i18n/client";
import { UpNextCard } from "./up-next-card";
import { useTargetLanguage } from "@/i18n/target-context";

type Props = {
  sessionId: string;
  summary: SessionSummary;
  kind: "learn" | "review" | "checkpoint";
  stepId: string | null;
  stepTitle: string;
  levelId: number | null;
};

export function SessionSummaryView({ sessionId, summary, kind, stepId, stepTitle, levelId }: Props) {
  const lang = useTargetLanguage();
  const t = useT();
  const pass = Math.round(CHECKPOINT_PASS * 100);
  const share = summary.answered ? summary.correct / summary.answered : 0;
  const toGo = summary.skills.reduce((n, s) => n + s.needed, 0);
  const { stepComplete, upNext } = summary;
  const cp = summary.checkpoint;
  const ringColor = cp ? (cp.passed ? "var(--color-ok)" : "var(--color-note)") : "var(--color-ok)";
  const value = cp ? cp.score : share;
  // When there's a next step, it's the headline; the score steps back a little.
  const ring = upNext ? 120 : 168;

  return (
    <div className="flex min-h-app flex-col">
      <TopBar>
        <Wordmark />
      </TopBar>
      <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col gap-6 px-4 pt-6 pb-40 sm:justify-center sm:gap-8 sm:px-8 sm:py-10">
        <div className="flex flex-wrap items-center gap-x-7 gap-y-5">
          <div className="relative flex-none" style={{ width: ring, height: ring }}>
            <ProgressRing value={value} size={ring} stroke={upNext ? 10 : 12} color={ringColor} />
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={upNext ? "text-[32px] font-extrabold tracking-[-0.045em]" : "text-[44px] font-extrabold tracking-[-0.045em]"}>
                {Math.round(value * 100)}%
              </span>
              <span className="font-mono text-xs text-fg-muted">
                {summary.correct} / {summary.answered}
              </span>
            </div>
          </div>
          <div className="flex min-w-0 flex-[1_1_240px] animate-rise flex-col gap-2.5 [animation-delay:300ms]">
            {cp ? (
              <>
                <span className={`self-start rounded-full px-3 py-1.5 text-[13px] font-semibold ${cp.passed ? "bg-ok/12 text-ok" : "bg-note/12 text-note"}`}>
                  {cp.passed ? t.summary.checkpointPassed : t.summary.notYet}
                </span>
                <h1 className="m-0 text-[32px] leading-[1.05] font-extrabold tracking-[-0.045em] sm:text-[40px]">
                  {cp.passed ? t.summary.levelComplete(levelId ?? 0) : t.review.levelCheckpoint(levelId ?? 0)}
                </h1>
                <p className="m-0 text-fg-muted">
                  {cp.passed ? t.summary.passedBody(pass, (levelId ?? 0) + 1) : t.summary.failedBody(pass)}
                </p>
              </>
            ) : (
              <>
                <span className="self-start rounded-full bg-ok/12 px-3 py-1.5 text-[13px] font-semibold text-ok">
                  {stepComplete ? t.summary.stepComplete : t.summary.sessionDone}
                </span>
                <h1 lang={lang} className="m-0 text-[32px] leading-[1.05] font-extrabold tracking-[-0.045em] sm:text-[40px]">
                  {stepTitle}
                </h1>
                <p className="m-0 text-fg-muted">
                  {summary.answered === 0
                    ? t.summary.noAnswers
                    : stepComplete
                      ? t.summary.allSolid(summary.correct, summary.answered)
                      : kind === "learn" && toGo > 0
                        ? t.summary.saved(summary.correct, summary.answered, toGo)
                        : t.summary.missedComeBack(summary.correct, summary.answered)}
                </p>
              </>
            )}
          </div>
        </div>

        {upNext && <UpNextCard next={upNext} />}

        {kind === "learn" && !stepComplete && summary.skills.length > 0 && (
          <SkillProgress skills={summary.skills} className="animate-rise [animation-delay:450ms]" />
        )}

        <Dock className="[animation-delay:550ms] sm:flex-wrap sm:gap-3">
          {!upNext && (
            <ButtonLink href="/journey" variant="primary" size="lg" className="w-full sm:w-auto">
              {t.practice.backToJourney} <span aria-hidden="true">→</span>
            </ButtonLink>
          )}
          <div className="flex gap-2.5 sm:contents">
            {summary.answered > 0 && (
              <ButtonLink href={`/sessions/${sessionId}`} variant="secondary" size="lg" className="flex-1 sm:flex-none">
                {t.summary.reviewAnswers}
                <span className="hidden min-[400px]:inline">{t.summary.reviewAnswersMore}</span>
              </ButtonLink>
            )}
            {upNext ? (
              <ButtonLink href="/journey" variant="secondary" size="lg" className="flex-1 sm:flex-none">
                {t.tabs.journey}
              </ButtonLink>
            ) : (
              stepId &&
              !cp?.passed && (
                <form action={startPractice.bind(null, stepId)} className="flex flex-1 sm:flex-none">
                  <SubmitButton variant="secondary" size="lg" pendingLabel={t.journey.starting} className="flex-1">
                    {kind === "checkpoint" ? t.summary.tryAgain : toGo > 0 ? t.journey.keepGoing : t.summary.practiceAgain}
                  </SubmitButton>
                </form>
              )
            )}
          </div>
        </Dock>
      </main>
    </div>
  );
}
