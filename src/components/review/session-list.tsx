"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import type { SessionListItem } from "@/data/history";
import { ProgressRing } from "@/components/ui/progress-ring";
import { useLocale, useT } from "@/i18n/client";
import { INTL_LOCALE } from "@/i18n/locale";
import { useTargetLanguage } from "@/i18n/target-context";

const subscribe = () => () => {};

export type SessionRow = Omit<SessionListItem, "startedAt" | "lastAnswerAt"> & { startedAt: string; lastAnswerAt: string };

// Sessions as rows that open their review. `fromReview` marks the links as opened from the
// Review tab, so the session's Back returns there rather than to its step. Dates are shown in the viewer's own time
// zone — so this renders in the browser, after the page arrives.
export function SessionList({ sessions, showStep = false, fromReview = false }: { sessions: SessionRow[]; showStep?: boolean; fromReview?: boolean }) {
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  if (!ready) return <div aria-busy="true" className="h-[72px] animate-pulse rounded-[20px] bg-white/55" />;
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {sessions.map((s) => (
        <li key={s.id}>
          <SessionRowLink session={s} showStep={showStep} fromReview={fromReview} />
        </li>
      ))}
    </ul>
  );
}

function SessionRowLink({ session: s, showStep, fromReview }: { session: SessionRow; showStep: boolean; fromReview: boolean }) {
  const lang = useTargetLanguage();
  const t = useT();
  const intl = INTL_LOCALE[useLocale()];
  const start = new Date(s.startedAt);
  const share = s.answered ? s.correct / s.answered : 0;
  const minutes = Math.max(1, Math.round((new Date(s.lastAnswerAt).getTime() - start.getTime()) / 60_000));
  const sameYear = start.getFullYear() === new Date().getFullYear();
  return (
    <Link
      href={`/sessions/${s.id}${fromReview ? "?from=review" : ""}`}
      className="glass-subtle flex items-center gap-3.5 rounded-[18px] p-4 text-fg sm:gap-4 sm:px-5 no-underline transition-[transform,border-color] duration-200 ease-spring hover:-translate-y-0.5 hover:bg-white/85 active:scale-[0.98]"
    >
      <ProgressRing value={share} size={36} stroke={4} color={share >= 0.85 ? "var(--color-ok)" : "var(--color-accent)"} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[15px] font-semibold">
          {start.toLocaleDateString(intl, { weekday: "short", month: "short", day: "numeric", year: sameYear ? undefined : "numeric" })}
          <span className="font-normal text-fg-muted"> · {start.toLocaleTimeString(intl, { hour: "numeric", minute: "2-digit" })}</span>
        </span>
        <span className="truncate text-[13px] text-fg-muted">
          {showStep && (
            <>
              <span lang={lang} className="font-semibold text-fg-soft">
                {s.kind === "checkpoint" ? t.review.levelCheckpoint(s.levelId ?? 0) : (s.stepTitle ?? t.review.reviewSession)}
              </span>
              {" · "}
            </>
          )}
          {t.review.sessionStats(minutes, s.correct, s.answered)}
        </span>
      </div>
      <span className="text-sm font-bold text-fg-soft">{Math.round(share * 100)}%</span>
      <span aria-hidden="true" className="text-fg-subtle">
        →
      </span>
    </Link>
  );
}
