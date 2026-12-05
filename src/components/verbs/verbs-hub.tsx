"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { TENSES } from "@/content/tenses";
import type { VerbListItem, VerbSet } from "@/data/verbs";
import { cn } from "@/components/ui/cn";
import { ProgressRing } from "@/components/ui/progress-ring";
import { VERB_LEVELS } from "@/domain/verbs/mastery";
import { levelTone } from "./levels";
import { useSavedSetup } from "./setup";
import { practiceHref } from "./setup-links";

const PAGE = 40;
const FILTERS: { id: VerbSet; label: string }[] = [
  { id: "common", label: "Most common" },
  { id: "irregular", label: "Irregular" },
  { id: "started", label: "In progress" },
  { id: "all", label: "All" },
];
const SET_NAMES: Record<VerbSet, string> = { common: "Most common verbs", irregular: "Irregular verbs", started: "Verbs in progress", all: "All verbs" };
const inSet = (v: VerbListItem, set: VerbSet) => (set === "common" ? v.common : set === "irregular" ? v.irregular : set === "started" ? v.started : true);
// Search ignores accents and case: "oir" finds oír.
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

// The Verbs tab: start a practice (set up step by step), repeat the last one in a tap, or
// browse the verbs and open one to see it tense by tense.
export function VerbsHub({ verbs, stats }: { verbs: VerbListItem[]; stats: { started: number; mastered: number; correct: number; answered: number } }) {
  const [filter, setFilter] = useState<VerbSet>("common");
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE);
  const q = fold(query.trim());
  const listed = useMemo(
    () => (q ? verbs.filter((v) => fold(v.infinitive).includes(q) || fold(v.english).includes(q)) : verbs.filter((v) => inSet(v, filter))),
    [verbs, filter, q],
  );

  return (
    <>
      <Link
        href="/verbs/start"
        className="relative flex animate-rise flex-col gap-4 overflow-hidden rounded-[30px] bg-tangerine p-[22px] text-[#1c0c05] no-underline shadow-[0_22px_44px_-16px_rgb(255_107_61/0.65)] transition-transform duration-300 ease-spring [animation-delay:60ms] hover:-translate-y-1 active:scale-[0.97] sm:p-7"
      >
        <span aria-hidden="true" lang="es" className="absolute -right-3 -bottom-6 text-[120px] leading-none font-extrabold tracking-[-0.06em] text-white/20">
          -é
        </span>
        <span className="flex flex-col gap-1.5">
          <span className="self-start rounded-full bg-[#1c0c05]/10 px-2.5 py-1 text-[11px] font-bold tracking-[0.08em]">VERB CHALLENGE</span>
          <span className="text-[30px] leading-[1.05] font-extrabold tracking-[-0.035em]">Practice verbs</span>
          <span className="text-[15px] font-medium">Pick your verbs, pick your tenses, go.</span>
        </span>
        <span className="relative flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex h-12 items-center gap-2 rounded-full bg-[#1c0c05] px-5 text-[15px] font-extrabold text-white">
            Set up a practice <Arrow />
          </span>
          {stats.answered > 0 && (
            <span className="text-[13px] font-bold">
              {stats.started} started · {stats.mastered} mastered
            </span>
          )}
        </span>
      </Link>

      <PracticeAgain verbs={verbs} />

      <section aria-label="Verb library" className="flex animate-rise flex-col gap-3 [animation-delay:180ms]">
        <h2 className="m-0 flex items-baseline justify-between text-[17px] font-extrabold tracking-[-0.02em]">
          Your verbs <span className="text-[13px] font-bold text-fg-muted">{listed.length}</span>
        </h2>
        <label className="flex h-12 items-center gap-2 rounded-full border border-white bg-white/75 px-4 transition-shadow duration-200 focus-within:shadow-[0_0_0_4px_rgb(51_70_255/0.15)]">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" className="flex-none text-fg-subtle">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <span className="sr-only">Find a verb</span>
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShown(PAGE);
            }}
            placeholder="Find a verb — tener, to have…"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="h-11 min-w-0 flex-1 bg-transparent text-base text-fg outline-none placeholder:text-fg-faint"
          />
        </label>
        {!q && (
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={filter === f.id}
                onClick={() => {
                  setFilter(f.id);
                  setShown(PAGE);
                }}
                className={cn(
                  "h-9 flex-none cursor-pointer rounded-full px-3.5 text-[13px] font-bold whitespace-nowrap transition-[transform,background,color] duration-200 ease-spring active:scale-95",
                  filter === f.id ? "bg-fg text-white" : "border border-white bg-white/70 text-fg-soft",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
        {listed.length ? (
          <ul className="m-0 grid list-none grid-cols-1 gap-1.5 p-0 sm:grid-cols-2 sm:gap-2">
            {listed.slice(0, shown).map((v) => (
              <li key={v.infinitive}>
                <Link
                  href={`/verbs/${encodeURIComponent(v.infinitive)}`}
                  className="glass-subtle flex items-center gap-3 rounded-[20px] px-3.5 py-3 text-fg no-underline transition-transform duration-200 ease-spring hover:-translate-y-0.5 active:scale-[0.98]"
                >
                  <ProgressRing value={v.share} size={30} stroke={4} color={v.level === "Mastered" ? "var(--color-ok)" : "var(--color-accent)"} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span lang="es" className="text-[17px] font-bold tracking-[-0.01em]">
                      {v.infinitive}
                    </span>
                    <span className="truncate text-[13px] text-fg-muted">{v.english}</span>
                  </span>
                  <span className={cn("flex-none text-xs font-bold", levelTone(v.level))}>{v.level ?? "New"}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="glass-subtle m-0 rounded-[20px] p-5 text-[15px] text-fg-muted">
            {q ? `No verb matches “${query.trim()}”.` : "No verbs in progress yet — practice a few and they'll show up here."}
          </p>
        )}
        {listed.length > shown && (
          <button
            type="button"
            onClick={() => setShown((n) => n + PAGE)}
            className="cursor-pointer self-center rounded-full border border-white bg-white/70 px-5 py-2.5 text-sm font-bold text-fg-soft"
          >
            Show more <span className="text-fg-muted">· {listed.length - shown} left</span>
          </button>
        )}
      </section>
    </>
  );
}

// The last practice set up on this device, one tap away.
function PracticeAgain({ verbs }: { verbs: VerbListItem[] }) {
  const saved = useSavedSetup();
  if (!saved) return null;
  const known = saved.verbs.filter((v) => verbs.some((x) => x.infinitive === v));
  if (!saved.set && !known.length) return null;
  const who = saved.set ? SET_NAMES[saved.set] : known.length <= 3 ? known.join(", ") : `${known.slice(0, 3).join(", ")} +${known.length - 3}`;
  const tenses = saved.tenses.length === 1 ? (TENSES.find((t) => t.id === saved.tenses[0])?.nameEn ?? "1 tense") : `${saved.tenses.length} tenses`;
  const goal = saved.goal ? VERB_LEVELS.find((l) => l.at === saved.goal)?.name : null;
  return (
    <Link
      href={practiceHref({ ...saved, verbs: known })}
      className="glass-subtle flex animate-rise items-center gap-3.5 rounded-[24px] px-4 py-3.5 text-fg no-underline transition-transform duration-300 ease-spring [animation-delay:120ms] hover:-translate-y-0.5 active:scale-[0.98]"
    >
      <span aria-hidden="true" className="grid size-10 flex-none place-items-center rounded-[13px] bg-tangerine/15 text-note">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
          <path d="M21 3v5h-5" />
        </svg>
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[15px] font-bold">Practice again</span>
        <span className="truncate text-[13px] text-fg-muted">
          <span lang="es">{who}</span> · {tenses}
          {goal && ` · to ${goal}`}
        </span>
      </span>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none text-fg-subtle">
        <path d="m9 6 6 6-6 6" />
      </svg>
    </Link>
  );
}
