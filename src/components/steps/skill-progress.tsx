"use client";

import { Dot } from "@/components/ui/pill";
import { ProgressBar } from "@/components/ui/progress-bar";
import { SOLID_MIN_CORRECT, SOLID_RECENT_STREAK } from "@/domain/progress/rules";
import { useT } from "@/i18n/client";
import { useTargetLanguage } from "@/i18n/target-context";

export type SkillProgressItem = { id: string; title: string; needed: number; solid: boolean };

// How far a step is from complete — and exactly which skills still need answers.
export function SkillProgress({ skills, className }: { skills: SkillProgressItem[]; className?: string }) {
  const lang = useTargetLanguage();
  const t = useT();
  const solid = skills.filter((s) => s.solid).length;
  const left = skills.filter((s) => !s.solid);

  return (
    <section aria-label={t.skillProgress.label} className={`glass-subtle flex flex-col gap-3.5 rounded-[20px] p-5 sm:p-[22px] ${className ?? ""}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="m-0 text-sm font-semibold">{left.length ? t.skillProgress.left(left.length) : t.skillProgress.allSolid}</h2>
        <span className="font-mono text-xs text-fg-muted">
          {solid}/{skills.length} solid
        </span>
      </div>
      <ProgressBar value={skills.length ? solid / skills.length : 0} label={t.skillProgress.bar} />
      {left.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {left.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 text-[15px]">
              <span className="flex min-w-0 items-center gap-2.5 text-fg-soft">
                <Dot className="text-accent" />
                <span lang={lang} className="truncate">
                  {s.title}
                </span>
              </span>
              <span className="flex-none text-[13px] text-fg-muted">
                {t.skillProgress.more(s.needed)}
                <span className="hidden min-[400px]:inline">{t.skillProgress.correct}</span>
                {s.needed > 1 ? t.skillProgress.inARow : ""}
              </span>
            </li>
          ))}
        </ul>
      )}
      <p className="m-0 text-[13px] text-fg-subtle">{t.skillProgress.rule(SOLID_MIN_CORRECT, SOLID_RECENT_STREAK)}</p>
    </section>
  );
}
