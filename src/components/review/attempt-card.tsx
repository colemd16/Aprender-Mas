"use client";

import type { ReviewedAttempt } from "@/data/history";
import { cn } from "@/components/ui/cn";
import { Dot, Pill } from "@/components/ui/pill";
import { Explanation } from "@/components/practice/explanation";
import { useLocale, useT } from "@/i18n/client";
import { useTargetLanguage, useTargetVoice } from "@/i18n/target-context";
import { TrackedChanges } from "./tracked-changes";

const verdictStyle = {
  correct: "bg-ok/12 text-ok",
  acceptable: "bg-ok/12 text-ok",
  incorrect: "bg-bad/12 text-bad",
} as const;

// One question from a past session: what was asked, what you wrote, the correction,
// why, and anything you asked about it afterwards.
export function AttemptCard({ attempt, number }: { attempt: ReviewedAttempt; number: number }) {
  const lang = useTargetLanguage();
  const locale = useLocale();
  const t = useT();
  // A perfect answer is praised in the language being learned ("¡Exacto!", "Exactly!").
  const verdict = { correct: useTargetVoice().exact, acceptable: t.attempt.acceptable, incorrect: t.attempt.missed }[attempt.verdict];
  const changed = attempt.diff.some((d) => d.op !== "same");

  return (
    <article className="glass-subtle flex flex-col gap-4 rounded-[22px] p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-xs text-fg-subtle">{String(number).padStart(2, "0")}</span>
          <Pill className="py-1 text-xs">{attempt.kind === "form" ? t.attempt.drill : t.attempt.sentence}</Pill>
          {attempt.inputMode === "spoken" && <Pill className="py-1 text-xs">{t.attempt.spoken}</Pill>}
        </div>
        <span className={cn("rounded-full px-3 py-1 text-xs font-semibold", verdictStyle[attempt.verdict])}>{verdict}</span>
      </header>

      {/* A drill asks in the language practiced; a sentence prompt is in the learner's own. */}
      <h3 lang={attempt.kind === "form" ? lang : locale} className="m-0 text-lg leading-snug font-semibold tracking-[-0.01em]">
        {attempt.prompt}
      </h3>

      <div className="flex flex-col gap-1.5">
        <TrackedChanges ops={attempt.diff} corrected={attempt.corrected} className="text-xl leading-relaxed font-medium sm:text-2xl" />
        {changed && (
          <p className="m-0 text-[13px] text-fg-muted">
            {t.attempt.youWrote}{" "}
            <span lang={lang} className="text-fg-soft">
              {attempt.answer}
            </span>
          </p>
        )}
      </div>

      {(attempt.errors.length > 0 || attempt.tip) && (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {attempt.errors.map((e, i) => (
            <li key={i} className="flex flex-col gap-1">
              <span className={cn("flex items-center gap-2 text-[13px] font-semibold", e.counts ? "text-bad" : "text-note")}>
                <Dot className={e.counts ? "text-bad" : "text-note"} />
                {e.label}
              </span>
              <Explanation text={e.explanation} />
            </li>
          ))}
          {attempt.tip && (
            <li className="flex flex-col gap-1">
              <span className="flex items-center gap-2 text-[13px] font-semibold text-accent">
                <Dot className="text-accent" />
                {t.attempt.tip}
              </span>
              <Explanation text={attempt.tip} />
            </li>
          )}
        </ul>
      )}

      {attempt.followUps.length > 0 && (
        <section aria-label={t.attempt.yourQuestions} className="flex flex-col gap-3 border-t border-ink/[0.08] pt-4">
          {attempt.followUps.map((f, i) => (
            <div key={i} className="flex flex-col gap-2.5">
              <p className="m-0 self-end rounded-2xl rounded-br-md bg-accent/12 px-4 py-2.5 text-[15px] text-accent-strong">{f.question}</p>
              <div className="rounded-[18px] bg-white/55 p-4 sm:px-5">
                <Explanation text={f.answer} />
              </div>
            </div>
          ))}
        </section>
      )}
    </article>
  );
}
