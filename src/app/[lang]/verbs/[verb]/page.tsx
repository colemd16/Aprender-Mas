import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/button";
import { cn } from "@/components/ui/cn";
import { Dock } from "@/components/ui/dock";
import { Dot } from "@/components/ui/pill";
import { ProgressBar } from "@/components/ui/progress-bar";
import { ProgressRing } from "@/components/ui/progress-ring";
import { BackLink, TopBar } from "@/components/ui/top-bar";
import { Wordmark } from "@/components/ui/wordmark";
import { VerbsScope } from "@/components/verbs/drill-context";
import { levelTone, tenseGroups } from "@/components/verbs/levels";
import { setupHref } from "@/components/verbs/setup-links";
import { InfoIcon, TenseInfo } from "@/components/verbs/tense-guide";
import { verbDrill } from "@/courses/verb-drills";
import { requireCourse } from "@/data/profile";
import { getTaughtTenses, getVerbDetail } from "@/data/verbs";
import { MASTERED, nextLevel } from "@/domain/verbs/mastery";
import { getT } from "@/i18n/server";
import { getCurrentUser } from "@/lib/auth";

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${(await getT()).titles.verb} · Morph` };
}

export default async function VerbPage({ params }: PageProps<"/[lang]/verbs/[verb]">) {
  const t = await getT();
  return (
    <div className="flex min-h-app flex-col">
      <TopBar>
        <BackLink href="/verbs">{t.titles.verbs}</BackLink>
        <Wordmark />
      </TopBar>
      <Suspense fallback={<VerbSkeleton label={t.verbs.loadingVerb} />}>
        <Verb params={params} />
      </Suspense>
    </div>
  );
}

const decode = (s: string) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};

async function Verb({ params }: { params: PageProps<"/[lang]/verbs/[verb]">["params"] }) {
  const infinitive = decode((await params).verb);
  const user = await getCurrentUser();
  const course = await requireCourse(user.id);
  const [verb, taught, { verbs: t }] = await Promise.all([getVerbDetail(user.id, course.id, infinitive), getTaughtTenses(user.id, course.id), getT()]);
  if (!verb) notFound();
  const levelName = (name: string) => t.levels[name] ?? name;
  const byId = new Map(verb.tenses.map((t) => [t.tenseId, t]));
  const weakest = verb.tenses.reduce((a, b) => (b.correct < a.correct ? b : a));
  const practice = (tense?: string) => `/verbs/practice?verb=${encodeURIComponent(verb.infinitive)}${tense ? `&tense=${tense}` : ""}`;

  return (
    <VerbsScope courseId={course.id}>
      <main className="mx-auto flex w-full max-w-[880px] flex-col gap-6 px-4 pt-5 pb-32 sm:gap-8 sm:px-8 sm:pt-8 sm:pb-14">
        <div className="flex animate-rise flex-wrap items-center gap-5 sm:gap-7">
          <div className="relative size-[104px] flex-none">
            <ProgressRing value={verb.share} size={104} stroke={9} color={verb.level === "Mastered" ? "var(--color-ok)" : "var(--color-accent)"} />
            <span className="absolute inset-0 flex items-center justify-center text-[24px] font-extrabold tracking-[-0.035em]">
              {Math.round(verb.share * 100)}%
            </span>
          </div>
          <div className="flex min-w-0 flex-[1_1_240px] flex-col gap-1.5">
            <span className={cn("font-mono text-xs tracking-[0.06em] uppercase", levelTone(verb.level))}>
              {verb.level ? levelName(verb.level) : t.notStarted}
              {verb.irregular && <span className="text-fg-muted">{t.irregular}</span>}
            </span>
            <h1 lang={course.to} className="m-0 text-[40px] leading-none font-extrabold tracking-[-0.045em] sm:text-[56px]">
              {verb.infinitive}
            </h1>
            <p className="m-0 text-[15px] text-fg-muted">{verb.gloss}</p>
          </div>
        </div>

        <p className="m-0 -mt-2 animate-rise text-[15px] text-fg-soft [animation-delay:60ms]">
          {verb.level === "Mastered" ? (
            t.masteredNote(MASTERED)
          ) : (
            <>
              {t.weakest}
              <span className="text-fg">{weakest.name}</span> · {weakest.correct}/{nextLevel(weakest.correct)?.at ?? MASTERED}
              {t.weakestNote}
            </>
          )}
        </p>

        {tenseGroups(verbDrill(course.id)).map((g, gi) => {
          const rows = g.tenses.flatMap((x) => (byId.has(x.id) ? [byId.get(x.id)!] : []));
          if (!rows.length) return null;
          return (
            <section key={g.title} aria-label={g.title} className="flex animate-rise flex-col gap-2" style={{ animationDelay: `${100 + gi * 60}ms` }}>
              <h2 className="m-0 text-sm font-semibold">
                <TenseInfo
                  tenseIds={rows.map((x) => x.tenseId)}
                  title={g.title}
                  taught={taught}
                  className="flex cursor-pointer items-center gap-1.5 transition-colors hover:text-accent-strong"
                >
                  {g.title} <span className="text-fg-muted">{<InfoIcon />}</span>
                </TenseInfo>
              </h2>
              <ul className="m-0 flex list-none flex-col gap-2 p-0">
                {rows.map((row) => {
                  const next = nextLevel(row.correct);
                  return (
                    <li key={row.tenseId}>
                      <Link
                        href={practice(row.tenseId)}
                        className="glass-subtle flex flex-col gap-2.5 rounded-[16px] px-4 py-3.5 text-fg no-underline transition-[transform,border-color] duration-200 ease-spring hover:-translate-y-0.5 hover:bg-white/85 active:scale-[0.98]"
                      >
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="flex min-w-0 items-center gap-2">
                            {row.irregular && <Dot className="text-accent" />}
                            <span className="truncate text-[15px] font-semibold">{row.name}</span>
                            <span lang={course.to} className="hidden truncate text-[13px] text-fg-muted min-[420px]:inline">
                              {row.targetName}
                            </span>
                          </span>
                          <span className="flex-none font-mono text-xs text-fg-muted">
                            <span className={levelTone(row.level)}>{row.level ? levelName(row.level) : t.new}</span> · {row.correct}
                            {next ? `/${next.at}` : ""}
                          </span>
                        </span>
                        <span className="-mt-1.5 truncate text-[13px] text-fg-muted">“{row.meaning}”</span>
                        <ProgressBar value={row.correct / MASTERED} label={t.progressLabel(row.name, row.correct, MASTERED)} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        {verb.irregular && (
          <span className="inline-flex items-center gap-2 text-[13px] text-fg-muted">
            <Dot className="text-accent" />
            {t.irregularHere}
          </span>
        )}

        <Dock className="[animation-delay:200ms]">
          {/* Opens the practice setup with this verb picked, on the tenses step. The words
              share one span: in the button's flex row, separate pieces would each get its gap. */}
          <ButtonLink href={setupHref({ verbs: [verb.infinitive] }, "tenses")} size="lg" className="w-full sm:w-auto">
            <span className="min-w-0 truncate">
              {t.practice} <span lang={course.to}>{verb.infinitive}</span>
            </span>
            <span aria-hidden="true">→</span>
          </ButtonLink>
        </Dock>
      </main>
    </VerbsScope>
  );
}

function VerbSkeleton({ label }: { label: string }) {
  return (
    <main aria-busy="true" aria-label={label} className="mx-auto flex w-full max-w-[880px] flex-col gap-4 px-4 pt-5 sm:px-8 sm:pt-8">
      <div className="h-[104px] animate-pulse rounded-[22px] bg-white/65" />
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="h-[66px] animate-pulse rounded-[16px] bg-white/55" />
      ))}
    </main>
  );
}
