"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { tenseName, type VerbDrill } from "@/courses/types";
import { Dot } from "@/components/ui/pill";
import { Sheet } from "@/components/ui/sheet";
import { useT } from "@/i18n/client";
import { useVerbDrill } from "./drill-context";

// The journey step that first teaches a tense, if one does.
function stepTeaching(drill: VerbDrill, tenseId: string) {
  for (const level of drill.levels)
    for (const step of level.steps) if (step.forms?.tenses.some((t) => t === tenseId)) return { id: step.id, title: step.title, level: level.number };
  return null;
}

// When a tense is used, its signal words, how it's built and an example — plus, for a
// card, what this exact form means, and whether the journey has covered the tense yet.
export function TenseGuide({ tenseId, meaning, taught }: { tenseId: string; meaning?: string; taught?: string[] }) {
  const drill = useVerbDrill();
  const { verbs: t, common } = useT();
  const tense = drill.tenses.find((x) => x.id === tenseId);
  const guide = drill.guides[tenseId];
  if (!tense || !guide) return null;
  const step = stepTeaching(drill, tenseId);
  const covered = taught?.includes(tenseId);

  return (
    <section aria-label={tenseName(tense, drill.from)} className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-1">
        <h3 className="m-0 text-[17px] font-semibold">
          {tenseName(tense, drill.from)}{" "}
          <span lang={drill.to} className="font-normal text-fg-muted">
            · {tenseName(tense, drill.to)}
          </span>
        </h3>
        {meaning && <p className="m-0 text-[15px] text-accent-strong">“{meaning}”</p>}
      </div>

      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {guide.when.map((w) => (
          <li key={w} className="flex gap-2.5 text-[15px] leading-relaxed text-fg-soft">
            <Dot className="mt-2 text-accent" />
            <span>{w}</span>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-1.5">
        {guide.signals.map((s) => (
          <span key={s} lang={drill.to} className="rounded-full border border-ink/10 bg-white/65 px-2.5 py-1 text-[13px] text-fg-soft">
            {s}
          </span>
        ))}
      </div>

      <div className="flex flex-col gap-1 rounded-[16px] bg-white/55 p-4">
        <span className="text-xs font-semibold tracking-[0.04em] text-fg-muted uppercase">{t.howBuilt}</span>
        <p className="m-0 text-[14px] leading-relaxed text-fg-soft">{guide.build}</p>
      </div>

      <div className="flex flex-col gap-0.5 border-l-2 border-accent/50 pl-3.5">
        <p lang={drill.to} className="m-0 text-[16px] font-medium">
          {guide.example.target}
        </p>
        <p className="m-0 text-[14px] text-fg-muted">{guide.example.native}</p>
      </div>

      {taught && (
        <p className="m-0 text-[13px] text-fg-muted">
          {step ? (
            <>
              {covered ? t.covered : t.notCovered}
              <Link href={`/steps/${step.id}`} className="text-accent no-underline hover:text-accent-strong">
                {common.level(step.level)} · <span lang={drill.to}>{step.title}</span>
              </Link>
            </>
          ) : (
            t.notInJourney
          )}
        </p>
      )}
    </section>
  );
}

// A button that opens the guide for one tense, or for a group of them.
export function TenseInfo({
  tenseIds,
  title,
  meaning,
  taught,
  className,
  children,
  onOpenChange,
}: {
  tenseIds: string[];
  title: ReactNode;
  meaning?: string;
  taught?: string[];
  className?: string;
  children: ReactNode;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const set = (value: boolean) => {
    setOpen(value);
    onOpenChange?.(value);
  };
  return (
    <>
      <button type="button" onClick={() => set(true)} className={className}>
        {children}
      </button>
      <Sheet open={open} onClose={() => set(false)} title={title}>
        <div className="flex flex-col gap-7">
          {tenseIds.map((id) => (
            <TenseGuide key={id} tenseId={id} meaning={tenseIds.length === 1 ? meaning : undefined} taught={taught} />
          ))}
        </div>
      </Sheet>
    </>
  );
}

// The small "i" used next to tense names and group titles.
export function InfoIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </svg>
  );
}
