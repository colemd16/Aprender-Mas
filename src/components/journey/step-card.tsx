import Link from "next/link";
import type { JourneyStep } from "@/domain/progress/journey";
import { startPractice } from "@/app/[lang]/practice/actions";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { SubmitButton } from "@/components/ui/submit-button";
import { CHECKPOINT_PASS, CHECKPOINT_SIZE } from "@/domain/progress/rules";
import type { Dictionary } from "@/i18n";
import { getT } from "@/i18n/server";
import type { LanguageCode } from "@/domain/languages";

const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

// A stop on the journey's path: a node on the line, and the step beside it. Completed
// steps open the step page (its explanation, forms and past sessions); the step you're
// on opens up into a card with its progress and the way in; upcoming ones are locked.
export async function StepCard({
  step,
  index,
  last,
  solid,
  sessions,
  lang,
}: {
  step: JourneyStep;
  index: number;
  last: boolean;
  solid: number;
  sessions: number;
  lang: LanguageCode; // the practiced language, which step titles are written in
}) {
  const t = await getT();
  const label = step.kind === "checkpoint" ? t.journey.checkpoint : t.journey.step(step.position);
  return (
    <li className="relative flex animate-rise items-start gap-3.5" style={{ animationDelay: `${120 + index * 60}ms` }}>
      {!last && (
        <span
          aria-hidden="true"
          className={cn(
            "absolute top-[26px] left-[17px] h-[calc(100%+12px)] w-1 origin-top animate-fill-down rounded-full",
            step.state === "done" ? "bg-accent" : "bg-ink/[0.08]",
          )}
          style={{ animationDelay: `${300 + index * 120}ms` }}
        />
      )}
      <Node step={step} />
      {step.state === "active" ? (
        <ActiveStep step={step} label={label} solid={solid} sessions={sessions} t={t} lang={lang} />
      ) : step.state === "done" ? (
        <Link
          href={`/steps/${step.id}`}
          className="flex min-h-[52px] min-w-0 flex-1 items-center justify-between gap-3 rounded-2xl px-1 text-fg no-underline transition-transform duration-200 ease-spring hover:translate-x-1 active:scale-[0.98]"
        >
          <span className="flex min-w-0 flex-col">
            <span lang={lang} className="truncate text-[16px] font-bold tracking-[-0.01em]">
              {step.title}
            </span>
            <span className="text-xs text-fg-muted">
              {label}
              {sessions > 0 && ` · ${t.journey.sessions(sessions)}`}
            </span>
          </span>
          <span className="flex-none text-xs font-bold text-ok">{t.journey.solid}</span>
        </Link>
      ) : (
        <div aria-disabled="true" className="flex min-h-[52px] min-w-0 flex-1 flex-col justify-center px-1 text-fg-subtle">
          <span lang={lang} className="truncate text-[16px] font-bold tracking-[-0.01em]">
            {step.title}
          </span>
          <span className="text-xs">{label}</span>
        </div>
      )}
    </li>
  );
}

// What a step holds: its forms and usage skills, or how its checkpoint works.
function stepMeta(step: JourneyStep, t: Dictionary) {
  if (step.kind === "checkpoint") return t.journey.checkpointMeta(CHECKPOINT_SIZE, Math.round(CHECKPOINT_PASS * 100));
  const parts: string[] = [];
  if (step.formSkills) parts.push(t.journey.forms(step.formSkills));
  if (step.usageSkills) parts.push(t.journey.usageSkills(step.usageSkills));
  return parts.join(" · ");
}

function Node({ step }: { step: JourneyStep }) {
  if (step.state === "done") {
    return (
      <span aria-hidden="true" className="relative z-10 mt-[7px] grid size-[38px] flex-none place-items-center rounded-full border-[3px] border-ground bg-accent text-white">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m5 12 5 5 9-10" />
        </svg>
      </span>
    );
  }
  if (step.state === "active") {
    return (
      <span aria-hidden="true" className="relative z-10 mt-[7px] grid size-[38px] flex-none animate-glow-pulse place-items-center rounded-full border-4 border-accent bg-white">
        <span className="size-2.5 rounded-full bg-accent" />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      className="relative z-10 mt-[7px] grid size-[38px] flex-none place-items-center rounded-full border-[3px] border-ground bg-[#e4e6ec] text-[13px] font-extrabold text-fg-subtle"
    >
      {step.kind === "checkpoint" ? "✓" : step.position}
    </span>
  );
}

function ActiveStep({
  step,
  label,
  solid,
  sessions,
  t,
  lang,
}: {
  step: JourneyStep;
  label: string;
  solid: number;
  sessions: number;
  t: Dictionary;
  lang: LanguageCode;
}) {
  // Picking up where you left off is one tap; a first visit to a step opens its intro.
  const resume = step.kind === "learn" && sessions > 0;
  const dots = step.kind === "learn" ? Math.min(step.skillCount, 12) : 0;
  const filled = step.skillCount ? Math.round((solid / step.skillCount) * dots) : 0;
  return (
    <div className="glass flex min-w-0 flex-1 flex-col gap-3 rounded-[26px] p-[18px] sm:p-6">
      <div className="flex flex-col gap-1">
        <span className="text-[11px] font-extrabold tracking-[0.08em] text-accent">{label.toUpperCase()} · {t.journey.upNext}</span>
        <Link href={`/steps/${step.id}`} lang={lang} className="text-[22px] leading-tight font-extrabold tracking-[-0.03em] text-fg no-underline hover:text-accent sm:text-[26px]">
          {step.title}
        </Link>
        <span className="text-[13px] text-fg-muted">{stepMeta(step, t)}</span>
      </div>
      {dots > 0 && (
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className="flex flex-wrap gap-1">
            {Array.from({ length: dots }, (_, i) => (
              <span
                key={i}
                className={cn("size-3.5 animate-cell-in rounded-[5px]", i < filled ? "bg-accent" : "bg-accent-soft")}
                style={{ animationDelay: `${500 + i * 40}ms` }}
              />
            ))}
          </span>
          <span className="text-xs font-bold text-fg-soft">
            {t.journey.skillsProgress(solid, step.skillCount)}
          </span>
        </div>
      )}
      {resume ? (
        <form action={startPractice.bind(null, step.id)}>
          <SubmitButton size="lg" pendingLabel={t.journey.starting} className="w-full sm:w-auto">
            {t.journey.keepGoing} <Arrow />
          </SubmitButton>
        </form>
      ) : (
        <ButtonLink href={`/steps/${step.id}`} size="lg" className="w-full sm:w-auto sm:self-start">
          {step.kind === "checkpoint" ? t.journey.takeCheckpoint : t.journey.startStep} <Arrow />
        </ButtonLink>
      )}
    </div>
  );
}
