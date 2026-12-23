import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Greeting } from "@/components/ui/greeting";
import { ProgressRing } from "@/components/ui/progress-ring";
import { SettingsButton } from "@/components/ui/settings-button";
import { TopBar } from "@/components/ui/top-bar";
import { Wordmark } from "@/components/ui/wordmark";
import { getJourney } from "@/data/journey";
import { activeCourse, getProfile } from "@/data/profile";
import { getVerbOverview } from "@/data/verbs";
import { MASTERED } from "@/domain/verbs/mastery";
import { getT } from "@/i18n/server";
import { TARGET_VOICE } from "@/i18n/target";
import { getCurrentUser } from "@/lib/auth";

const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

// Home: the two ways to practice — the journey (grammar fundamentals, step by step) and
// the verb challenge (conjugation by repetition) — as two big color cards.
export default function HomePage() {
  return (
    <div className="flex min-h-app flex-col">
      <TopBar>
        <Wordmark />
        <Suspense fallback={<SettingsButton />}>
          <ProfileButton />
        </Suspense>
      </TopBar>
      <main className="mx-auto flex w-full max-w-[1000px] flex-1 flex-col gap-4 px-5 pt-3 sm:justify-center sm:gap-7 sm:px-8 sm:pb-8">
        <Suspense fallback={<div className="h-[62px] sm:h-[82px]" />}>
          <Hello />
        </Suspense>
        <Suspense fallback={<PathsSkeleton />}>
          <Paths />
        </Suspense>
      </main>
    </div>
  );
}

// A greeting in the language they're learning.
async function Hello() {
  const user = await getCurrentUser();
  const course = activeCourse(await getProfile(user.id));
  const lang = course?.to ?? "es";
  return (
    <div className="flex animate-rise flex-col gap-1">
      <span lang={lang} className="text-xs font-bold tracking-[0.08em] text-fg-muted">
        {TARGET_VOICE[lang].whatToday}
      </span>
      <Greeting lang={lang} className="m-0 text-[40px] leading-[1.02] font-extrabold tracking-[-0.045em] sm:text-[60px]" />
    </div>
  );
}

async function ProfileButton() {
  const user = await getCurrentUser();
  const { country, avatarUrl } = await getProfile(user.id);
  return <SettingsButton country={country} avatarUrl={avatarUrl} />;
}

async function Paths() {
  const user = await getCurrentUser();
  // A new account starts by picking its languages.
  const profile = await getProfile(user.id);
  const course = activeCourse(profile);
  if (!course) redirect("/welcome");
  const [journey, verbs, t] = await Promise.all([getJourney(user.id, course.id), getVerbOverview(user.id, course.id), getT()]);
  const { currentLevel, activeStep } = journey;
  const share = journey.totalSkills ? journey.solidSkills / journey.totalSkills : 0;
  const card =
    "relative flex animate-rise flex-col overflow-hidden rounded-[30px] p-[22px] no-underline transition-transform duration-300 ease-spring hover:-translate-y-1 active:scale-[0.97] sm:p-7";

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
      {currentLevel ? (
        <Link
          href="/journey"
          className={`${card} gap-4 bg-accent text-white shadow-[0_22px_44px_-14px_rgb(51_70_255/0.6)] [animation-delay:80ms]`}
        >
          <span aria-hidden="true" className="absolute -top-9 -right-2 text-[170px] leading-none font-extrabold tracking-[-0.08em] text-white/10">
            {String(currentLevel.id).padStart(2, "0")}
          </span>
          <div className="relative flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1.5">
              <span className="self-start rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold tracking-[0.08em]">{t.home.journeyBadge(currentLevel.id)}</span>
              <span className="text-[30px] leading-[1.05] font-extrabold tracking-[-0.035em]">{currentLevel.title}</span>
              <span className="text-sm text-white/85">
                {activeStep ? (
                  <>
                    {activeStep.kind === "checkpoint" ? t.home.nextCheckpoint : t.home.nextStep}
                    {activeStep.kind === "learn" && (
                      <span lang={course.to} className="font-bold text-white">
                        {activeStep.title}
                      </span>
                    )}
                  </>
                ) : (
                  t.home.allDone
                )}
              </span>
            </div>
            <div className="relative size-16 flex-none">
              <ProgressRing value={share} size={64} stroke={7} color="#fff" track="rgb(255 255 255 / 0.22)" label={t.common.skillsSolid(journey.solidSkills, journey.totalSkills)} />
              <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-[15px] font-extrabold">
                {Math.round(share * 100)}%
              </span>
            </div>
          </div>
          <div className="relative mt-auto flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-5 text-[15px] font-extrabold text-accent-strong">
              {t.home.continue} <Arrow />
            </span>
            <span className="text-[13px] font-semibold text-white/85">
              {t.home.solidCount(journey.solidSkills, journey.totalSkills)}
            </span>
          </div>
        </Link>
      ) : (
        // A course whose levels aren't written yet.
        <div className={`${card} gap-3 bg-accent/85 text-white shadow-[0_22px_44px_-14px_rgb(51_70_255/0.45)] [animation-delay:80ms]`}>
          <span className="self-start rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-bold tracking-[0.08em]">{t.home.journeySoonBadge}</span>
          <span className="text-[30px] leading-[1.05] font-extrabold tracking-[-0.035em]">{t.home.journeySoon}</span>
          <span className="text-sm text-white/85">{t.home.journeySoonBody}</span>
        </div>
      )}

      <Link
        href="/verbs"
        className={`${card} gap-3.5 bg-tangerine text-[#1c0c05] shadow-[0_22px_44px_-16px_rgb(255_107_61/0.65)] [animation-delay:160ms]`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-[#1c0c05]/10 px-2.5 py-1 text-[11px] font-bold tracking-[0.08em]">{t.home.verbsBadge}</span>
          <span className="text-[13px] font-bold">
            {verbs.started ? t.home.verbsProgress(verbs.started, verbs.mastered) : t.home.verbCount(verbs.verbs.length)}
          </span>
        </div>
        <span className="text-[26px] leading-[1.05] font-extrabold tracking-[-0.035em] sm:text-[30px]">{t.home.verbsTitle}</span>
        {/* Each conjugation gets a 3-second slot in a 12s loop. */}
        <div aria-hidden="true" lang={course.to} className="grid h-9 overflow-hidden text-[19px] font-bold">
          {TARGET_VOICE[course.to].ticker.map((t, i) => (
            <span key={t.verb} className="animate-phrase-cycle [grid-area:1/1] self-center opacity-0" style={{ animationDelay: `${i * 3}s` }}>
              {t.verb} <span className="opacity-50">→</span> <span className="text-white">{t.form}</span>
            </span>
          ))}
        </div>
        <span className="mt-auto flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex h-12 items-center gap-2 rounded-full bg-[#1c0c05] px-5 text-[15px] font-extrabold text-white">
            {verbs.started ? t.home.keepConjugating : t.home.startChallenge} <Arrow />
          </span>
          {!verbs.started && <span className="text-[13px] font-semibold">{t.home.masterOne(MASTERED)}</span>}
        </span>
      </Link>

      {journey.reviewsDue > 0 && (
        <Link
          href="/review"
          className="glass-subtle flex animate-rise items-center gap-3.5 rounded-[24px] px-4 py-3.5 text-fg no-underline transition-transform duration-300 ease-spring [animation-delay:240ms] hover:-translate-y-0.5 active:scale-[0.98] sm:col-span-2"
        >
          <span aria-hidden="true" className="grid size-10 flex-none place-items-center rounded-[13px] bg-accent-soft text-accent">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
              <path d="M12 7v5l3 2" />
            </svg>
          </span>
          <span className="flex flex-1 flex-col">
            <span className="text-[15px] font-bold">
              {t.home.reviewsDue(journey.reviewsDue)}
            </span>
            <span className="text-[13px] text-fg-muted">{t.home.reviewsHint}</span>
          </span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="text-fg-subtle">
            <path d="m9 6 6 6-6 6" />
          </svg>
        </Link>
      )}
    </div>
  );
}

async function PathsSkeleton() {
  const t = await getT();
  return (
    <div aria-busy="true" aria-label={t.common.loading} className="grid gap-3 sm:grid-cols-2 sm:gap-4">
      <div className="h-[220px] animate-pulse rounded-[30px] bg-accent/20" />
      <div className="h-[200px] animate-pulse rounded-[30px] bg-tangerine/20" />
    </div>
  );
}
