"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { tenseName } from "@/courses/types";
import type { VerbListItem, VerbSet } from "@/data/verbs";
import { cn } from "@/components/ui/cn";
import { ProgressRing } from "@/components/ui/progress-ring";
import { GOAL_MAX_VERBS, VERB_LEVELS } from "@/domain/verbs/mastery";
import { useT } from "@/i18n/client";
import { useVerbDrill } from "./drill-context";
import { levelTone, tenseGroups } from "./levels";
import { saveSetup, useSavedSetup } from "./setup";
import { practiceHref, type Setup, type SetupStep } from "./setup-links";
import { InfoIcon, TenseInfo } from "./tense-guide";

const STEPS: SetupStep[] = ["verbs", "tenses", "goal"];
const PAGE = 60;

const GROUPS: { id: VerbSet; test: (v: VerbListItem) => boolean }[] = [
  { id: "common", test: (v) => v.common },
  { id: "irregular", test: (v) => v.irregular },
  { id: "reflexive", test: (v) => v.reflexive },
  { id: "started", test: (v) => v.started },
  { id: "all", test: () => true },
];

// A level's name in the interface's language.
const levelName = (names: Record<string, string>, name: string | undefined) => (name ? (names[name] ?? name) : "");

// Search ignores accents and case: "oir" finds oír.
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const Check = ({ size = 13 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m5 12 5 5 9-10" />
  </svg>
);

const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

// The round tick at the end of a pickable row.
function Tick({ on }: { on: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-7 flex-none place-items-center rounded-full border-2 transition-[background,border-color,transform] duration-300 ease-spring",
        on ? "scale-100 border-accent bg-accent text-white" : "scale-90 border-ink/15 bg-white/70 text-transparent",
      )}
    >
      <Check />
    </span>
  );
}

const quickButton =
  "flex h-9 flex-none cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-bold whitespace-nowrap transition-[transform,background,color,border-color] duration-200 ease-spring active:scale-95";

// Setting up a verb practice, one question at a time, every time: which verbs, which
// tenses, and how far to take them. It opens on the last practice set up on this device
// (or on what the link hands over, like a verb from its page), so a repeat is three taps.
export function VerbSetup({
  verbs,
  taught,
  initial,
  initialStep,
}: {
  verbs: VerbListItem[];
  taught: string[];
  initial: Partial<Setup>;
  initialStep: SetupStep;
}) {
  const router = useRouter();
  const { verbs: t, common } = useT();
  const drill = useVerbDrill();
  const saved = useSavedSetup(drill.courseId);
  const byName = useMemo(() => new Map(verbs.map((v) => [v.infinitive, v])), [verbs]);
  const expand = (set: VerbSet) => verbs.filter(GROUPS.find((g) => g.id === set)!.test).map((v) => v.infinitive);
  // Each choice, field by field: made here, else the link's (a verb handed over from its
  // page keeps your usual tenses), else the last practice's, else a default.
  const [pickedEdit, setPicked] = useState<string[] | null>(null);
  const [tensesEdit, setTenses] = useState<string[] | null>(null);
  const [goalEdit, setGoal] = useState<number | null | undefined>(undefined);
  const known = (list: string[] | undefined) => (list ?? []).filter((v) => byName.has(v));
  const picked =
    pickedEdit ??
    (initial.set
      ? expand(initial.set)
      : initial.verbs?.length
        ? known(initial.verbs)
        : saved?.set
          ? expand(saved.set)
          : known(saved?.verbs));
  const tenses = tensesEdit ?? (initial.tenses?.length ? initial.tenses : saved?.tenses.length ? saved.tenses : taught.length ? taught : [drill.defaultTense]);
  const goal = goalEdit !== undefined ? goalEdit : (initial.goal ?? saved?.goal ?? null);

  const [step, setStep] = useState(STEPS.indexOf(initialStep));
  const [forward, setForward] = useState(true);
  const go = (to: number) => {
    setForward(to > step);
    setStep(to);
    window.scrollTo({ top: 0 });
  };

  const goalAllowed = picked.length > 0 && picked.length <= GOAL_MAX_VERBS;
  const finalGoal = goalAllowed ? goal : null;

  function start() {
    // A whole big group goes as its name, not hundreds of verbs. (Small picks, which can
    // have a goal, always go verb by verb.)
    const pickedSet = new Set(picked);
    const group =
      picked.length > GOAL_MAX_VERBS
        ? GROUPS.find((g) => {
            const members = verbs.filter(g.test);
            return members.length === picked.length && members.every((v) => pickedSet.has(v.infinitive));
          })
        : undefined;
    const setup: Setup = { verbs: group ? [] : picked, set: group?.id ?? null, tenses, goal: finalGoal };
    saveSetup(drill.courseId, setup);
    router.push(practiceHref(setup));
  }

  const questions = t.questions;

  return (
    <div className="mx-auto flex min-h-app w-full max-w-[600px] flex-col">
      <header className="sticky top-[env(safe-area-inset-top)] z-30 flex flex-col gap-3 bg-ground/75 px-5 pt-3 pb-3 backdrop-blur-xl sm:px-8 sm:pt-6">
        <div className="flex items-center justify-between gap-3">
          {step === 0 ? (
            <Link
              href="/verbs"
              aria-label={common.close}
              className="flex size-11 items-center justify-center rounded-full border border-white bg-white/70 text-fg-soft shadow-[0_6px_16px_-10px_rgb(20_24_60/0.35)] transition-transform duration-200 ease-spring active:scale-90"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => go(step - 1)}
              aria-label={common.back}
              className="flex size-11 cursor-pointer items-center justify-center rounded-full border border-white bg-white/70 text-fg-soft shadow-[0_6px_16px_-10px_rgb(20_24_60/0.35)] transition-transform duration-200 ease-spring active:scale-90"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </button>
          )}
          <div aria-hidden="true" className="flex flex-1 gap-1.5 px-2">
            {STEPS.map((s, i) => (
              <span key={s} className="h-1.5 flex-1 overflow-hidden rounded-full bg-accent/15">
                <span className={cn("block h-full rounded-full bg-accent transition-[width] duration-500 ease-liquid", i <= step ? "w-full" : "w-0")} />
              </span>
            ))}
          </div>
          <span className="w-11 text-right text-[13px] font-bold text-fg-muted">
            {step + 1}/{STEPS.length}
          </span>
        </div>
      </header>

      <main key={step} className={cn("flex flex-1 flex-col gap-5 px-5 pt-3 pb-36 sm:px-8", forward ? "animate-step-forward" : "animate-step-back")}>
        <div className="flex flex-col gap-1">
          <h1 className="m-0 text-[34px] leading-[1.05] font-extrabold tracking-[-0.045em] sm:text-[44px]">{questions[step].title}</h1>
          <p className="m-0 text-[15px] text-fg-muted">{questions[step].hint}</p>
        </div>

        {step === 0 && <PickVerbs verbs={verbs} picked={picked} onChange={setPicked} />}
        {step === 1 && <PickTenses taught={taught} tenses={tenses} onChange={setTenses} />}
        {step === 2 && (
          <PickGoal
            goal={finalGoal}
            allowed={goalAllowed}
            count={picked.length}
            onChange={setGoal}
            summary={<Summary picked={picked} tenses={tenses} verbs={verbs} onEdit={go} />}
          />
        )}
      </main>

      <footer className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(env(safe-area-inset-bottom)+14px)]">
        <div className="liquid mx-auto flex max-w-[560px] items-center gap-3 rounded-full p-2 pl-5">
          <span className="min-w-0 flex-1 truncate text-sm font-bold text-fg-soft">
            {step === 0 && (picked.length ? t.verbCount(picked.length) : t.noVerbsYet)}
            {step === 1 && (tenses.length ? t.tenseCount(tenses.length) : t.noTensesYet)}
            {step === 2 && (finalGoal ? t.goalIs(levelName(t.levels, VERB_LEVELS.find((l) => l.at === finalGoal)?.name)) : t.openPractice)}
          </span>
          {step < 2 ? (
            <button
              type="button"
              disabled={step === 0 ? !picked.length : !tenses.length}
              onClick={() => go(step + 1)}
              className="glow-accent inline-flex h-12 flex-none cursor-pointer items-center gap-2 rounded-full bg-accent px-6 text-[15px] font-extrabold text-white transition-[transform,opacity] duration-200 ease-spring active:scale-95 disabled:cursor-default disabled:opacity-40 disabled:shadow-none"
            >
              {common.next} <Arrow />
            </button>
          ) : (
            <button
              type="button"
              onClick={start}
              className="glow-accent inline-flex h-12 flex-none cursor-pointer items-center gap-2 rounded-full bg-accent px-6 text-[15px] font-extrabold text-white transition-transform duration-200 ease-spring active:scale-95"
            >
              {t.start} <Arrow />
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}

// Step 1: verbs. Whole groups in one tap, a search, and the list to pick from.
function PickVerbs({ verbs, picked, onChange }: { verbs: VerbListItem[]; picked: string[]; onChange: (list: string[]) => void }) {
  const t = useT().verbs;
  const drill = useVerbDrill();
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const pickedSet = useMemo(() => new Set(picked), [picked]);
  const q = fold(query.trim());
  const listed = useMemo(() => {
    if (!q) return verbs;
    // Verbs starting with the search come first.
    const hits = verbs.filter((v) => fold(v.infinitive).includes(q) || fold(v.gloss).includes(q));
    return hits.sort((a, b) => Number(!fold(a.infinitive).startsWith(q)) - Number(!fold(b.infinitive).startsWith(q)));
  }, [verbs, q]);

  const toggle = (name: string) => onChange(pickedSet.has(name) ? picked.filter((v) => v !== name) : [...picked, name]);
  const addAll = (names: string[]) => onChange([...picked, ...names.filter((n) => !pickedSet.has(n))]);
  const removeAll = (names: string[]) => {
    const drop = new Set(names);
    onChange(picked.filter((v) => !drop.has(v)));
  };
  const allListed = listed.length > 0 && listed.every((v) => pickedSet.has(v.infinitive));

  return (
    <div className="flex flex-col gap-4">
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 sm:-mx-8 sm:px-8">
        {GROUPS.map((g) => {
          const members = verbs.filter(g.test).map((v) => v.infinitive);
          if (!members.length) return null;
          const on = members.every((m) => pickedSet.has(m));
          return (
            <button
              key={g.id}
              type="button"
              aria-pressed={on}
              onClick={() => (on ? removeAll(members) : addAll(members))}
              className={cn(quickButton, on ? "border-accent bg-accent text-white" : "border-white bg-white/75 text-fg hover:-translate-y-0.5")}
            >
              {on && <Check size={12} />}
              {t.groups[g.id]}
              <span className={cn("text-xs", on ? "text-white/80" : "text-fg-muted")}>{members.length}</span>
            </button>
          );
        })}
      </div>

      {picked.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between">
            <span className="text-[13px] font-bold text-fg-soft">
              {t.picked} <span className="text-fg-muted">{picked.length}</span>
            </span>
            <button type="button" onClick={() => onChange([])} className="cursor-pointer text-[13px] font-bold text-accent">
              {t.clear}
            </button>
          </div>
          {picked.length <= 40 && (
            <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
              {picked.map((v) => (
                <li key={v} className="animate-cell-in">
                  <button
                    type="button"
                    onClick={() => toggle(v)}
                    aria-label={t.remove(v)}
                    className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-accent-soft pr-2.5 pl-3 text-[13px] font-bold text-accent-strong transition-transform duration-200 ease-spring active:scale-90"
                  >
                    <span lang={drill.to}>{v}</span>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="flex items-center gap-2">
        <label className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-full border border-white bg-white/75 px-4 transition-shadow duration-200 focus-within:shadow-[0_0_0_4px_rgb(51_70_255/0.15)]">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" className="flex-none text-fg-subtle">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <span className="sr-only">{t.findVerb}</span>
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShown(PAGE);
            }}
            placeholder={drill.searchExample}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="h-11 min-w-0 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-fg-faint"
          />
        </label>
        {listed.length > 0 && (
          <button
            type="button"
            onClick={() => (allListed ? removeAll : addAll)(listed.map((v) => v.infinitive))}
            className={cn(quickButton, "h-12 border-white bg-white/75 text-accent")}
          >
            {allListed ? t.unselectAll : q ? t.selectCount(listed.length) : t.selectAll}
          </button>
        )}
      </div>

      {listed.length ? (
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {listed.slice(0, shown).map((v) => {
            const on = pickedSet.has(v.infinitive);
            return (
              <li key={v.infinitive}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(v.infinitive)}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-3 rounded-[20px] border px-3.5 py-3 text-left transition-[transform,background,border-color] duration-200 ease-spring active:scale-[0.98]",
                    on ? "border-accent/30 bg-white/90 shadow-[0_8px_20px_-14px_rgb(51_70_255/0.5)]" : "border-white/80 bg-white/55",
                  )}
                >
                  <ProgressRing value={v.share} size={30} stroke={4} color={v.level === "Mastered" ? "var(--color-ok)" : "var(--color-accent)"} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span lang={drill.to} className="text-[17px] font-bold tracking-[-0.01em]">
                      {v.infinitive}
                    </span>
                    <span className="truncate text-[13px] text-fg-muted">
                      {v.gloss}
                      {v.level && (
                        <>
                          {" · "}
                          <span className={cn("font-semibold", levelTone(v.level))}>{levelName(t.levels, v.level)}</span>
                        </>
                      )}
                    </span>
                  </span>
                  <Tick on={on} />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="m-0 px-1 text-[15px] text-fg-muted">{t.noMatch(query.trim())}</p>
      )}
      {listed.length > shown && (
        <button
          type="button"
          onClick={() => setShown((n) => n + PAGE)}
          className="cursor-pointer self-center rounded-full border border-white bg-white/70 px-5 py-2.5 text-sm font-bold text-fg-soft"
        >
          {t.showMore}
          <span className="text-fg-muted">{t.left(listed.length - shown)}</span>
        </button>
      )}
    </div>
  );
}

// Step 2: tenses, in the groups they're learned in. What the journey has taught is marked.
function PickTenses({ taught, tenses, onChange }: { taught: string[]; tenses: string[]; onChange: (list: string[]) => void }) {
  const t = useT().verbs;
  const drill = useVerbDrill();
  const on = new Set(tenses);
  const toggle = (id: string) => onChange(on.has(id) ? tenses.filter((t) => t !== id) : [...tenses, id]);
  const same = (list: string[]) => list.length === tenses.length && list.every((t) => on.has(t));
  const all = drill.tenses.map((x) => x.id);

  return (
    <div className="flex flex-col gap-5">
      <div className="-mx-5 flex gap-2 overflow-x-auto px-5 sm:-mx-8 sm:px-8">
        {taught.length > 0 && (
          <button
            type="button"
            aria-pressed={same(taught)}
            onClick={() => onChange(taught)}
            className={cn(quickButton, same(taught) ? "border-ok bg-ok text-white" : "border-white bg-white/75 text-ok")}
          >
            <Check size={12} /> {t.learnedTenses}
            <span className={cn("text-xs", same(taught) ? "text-white/80" : "text-fg-muted")}>{taught.length}</span>
          </button>
        )}
        <button
          type="button"
          aria-pressed={same(all)}
          onClick={() => onChange(all)}
          className={cn(quickButton, same(all) ? "border-accent bg-accent text-white" : "border-white bg-white/75 text-fg")}
        >
          {t.allTenses}
        </button>
        <button type="button" onClick={() => onChange([])} className={cn(quickButton, "border-white bg-white/75 text-fg-soft")}>
          {t.clear}
        </button>
      </div>

      {tenseGroups(drill).map((g) => (
        <section key={g.title} aria-label={g.title} className="flex flex-col gap-2">
          <TenseInfo
            tenseIds={g.tenses.map((x) => x.id)}
            title={g.title}
            taught={taught}
            className="flex cursor-pointer items-center gap-1.5 self-start text-[13px] font-extrabold tracking-[0.02em] text-fg-soft transition-colors hover:text-accent"
          >
            {g.title} <span className="text-fg-subtle">{<InfoIcon />}</span>
          </TenseInfo>
          <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
            {g.tenses.map((tense) => {
              const picked = on.has(tense.id);
              const learned = taught.includes(tense.id);
              return (
                <li key={tense.id}>
                  <button
                    type="button"
                    aria-pressed={picked}
                    onClick={() => toggle(tense.id)}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-3 rounded-[20px] border px-4 py-3 text-left transition-[transform,background,border-color] duration-200 ease-spring active:scale-[0.98]",
                      picked ? "border-accent/30 bg-white/90 shadow-[0_8px_20px_-14px_rgb(51_70_255/0.5)]" : "border-white/80 bg-white/55",
                    )}
                  >
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-[16px] font-bold tracking-[-0.01em]">{tenseName(tense, drill.from)}</span>
                      <span className="flex flex-wrap items-center gap-x-2 text-[13px] text-fg-muted">
                        <span lang={drill.to}>{tenseName(tense, drill.to)}</span>
                        {learned && (
                          <span className="inline-flex items-center gap-1 font-bold text-ok">
                            <Check size={11} /> {t.learned}
                          </span>
                        )}
                      </span>
                    </span>
                    <Tick on={picked} />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

// Step 3: open practice, or a goal level to reach in every tense.
function PickGoal({
  goal,
  allowed,
  count,
  onChange,
  summary,
}: {
  goal: number | null;
  allowed: boolean;
  count: number;
  onChange: (goal: number | null) => void;
  summary: ReactNode;
}) {
  const t = useT().verbs;
  const option = (on: boolean) =>
    cn(
      "flex w-full cursor-pointer flex-col gap-3 rounded-[26px] border p-5 text-left transition-[transform,background,border-color,box-shadow] duration-300 ease-spring active:scale-[0.98]",
      on ? "border-accent/40 bg-white/90 shadow-[0_18px_36px_-18px_rgb(51_70_255/0.55)]" : "border-white/80 bg-white/55",
    );
  return (
    <div className="flex flex-col gap-3">
      <button type="button" aria-pressed={!goal} onClick={() => onChange(null)} className={option(!goal)}>
        <span className="flex items-center gap-3">
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="text-[19px] font-extrabold tracking-[-0.02em]">{t.openPractice}</span>
            <span className="text-sm text-fg-muted">{t.openPracticeHint}</span>
          </span>
          <Tick on={!goal} />
        </span>
      </button>

      <div className={cn(option(!!goal), !allowed && "cursor-default opacity-60 active:scale-100")}>
        <button type="button" disabled={!allowed} aria-pressed={!!goal} onClick={() => onChange(goal ?? 15)} className="flex cursor-pointer items-center gap-3 text-left disabled:cursor-default">
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="text-[19px] font-extrabold tracking-[-0.02em]">{t.reachGoal}</span>
            <span className="text-sm text-fg-muted">{allowed ? t.reachGoalHint : t.goalLimit(GOAL_MAX_VERBS, count)}</span>
          </span>
          <Tick on={!!goal} />
        </button>
        {allowed && (
          <div role="radiogroup" aria-label={t.goalLevel} className="grid grid-cols-5 gap-1.5">
            {VERB_LEVELS.map((l) => (
              <button
                key={l.at}
                type="button"
                role="radio"
                aria-checked={goal === l.at}
                onClick={() => onChange(l.at)}
                className={cn(
                  "flex cursor-pointer flex-col items-center gap-0.5 rounded-2xl px-1 py-2.5 transition-[transform,background,color] duration-200 ease-spring active:scale-95",
                  goal === l.at ? "bg-accent text-white" : "bg-ink/[0.04] text-fg-soft",
                )}
              >
                <span className="text-[17px] font-extrabold">{l.at}</span>
                <span className="text-[10px] font-bold">{levelName(t.levels, l.name)}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {summary}
    </div>
  );
}

// What's about to be practiced, with a way back to change it.
function Summary({ picked, tenses, verbs, onEdit }: { picked: string[]; tenses: string[]; verbs: VerbListItem[]; onEdit: (step: number) => void }) {
  const t = useT().verbs;
  const drill = useVerbDrill();
  const names = drill.tenses.filter((x) => tenses.includes(x.id)).map((x) => tenseName(x, drill.from));
  const all = picked.length === verbs.length;
  return (
    <section aria-label={t.summary} className="glass mt-2 flex flex-col gap-4 rounded-[26px] p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-[11px] font-extrabold tracking-[0.08em] text-accent">{all ? t.allVerbsCaps : t.verbsCaps(picked.length)}</span>
          <span lang={drill.to} className="text-[15px] leading-snug font-bold">
            {picked.slice(0, 8).join(", ")}
            {picked.length > 8 && <span className="text-fg-muted">{t.more(picked.length - 8)}</span>}
          </span>
        </div>
        <button type="button" onClick={() => onEdit(0)} className="flex-none cursor-pointer text-[13px] font-bold text-accent">
          {t.edit}
        </button>
      </div>
      <div className="flex items-start justify-between gap-3 border-t border-ink/[0.07] pt-4">
        <div className="flex min-w-0 flex-col gap-1">
          <span className="text-[11px] font-extrabold tracking-[0.08em] text-accent">
            {t.tensesCaps(tenses.length)}
          </span>
          <span className="text-[15px] leading-snug font-bold">{names.join(", ")}</span>
        </div>
        <button type="button" onClick={() => onEdit(1)} className="flex-none cursor-pointer text-[13px] font-bold text-accent">
          {t.edit}
        </button>
      </div>
    </section>
  );
}
