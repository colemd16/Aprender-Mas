import Link from "next/link";
import type { JourneyLevel } from "@/domain/progress/journey";
import { cn } from "@/components/ui/cn";
import { CenterScroll } from "./center-scroll";

const stateLabel = { done: "complete", current: "in progress", locked: "locked" } as const;

const Check = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m5 12 5 5 9-10" />
  </svg>
);

// The levels as a row of glass chips you swipe, edge to edge, opening on the level being
// viewed. Unlocked levels can be opened to see (and review) their steps.
export function LevelTrack({ levels, viewedId }: { levels: JourneyLevel[]; viewedId: number }) {
  return (
    <CenterScroll className="no-scrollbar -mx-5 snap-x snap-proximity overflow-x-auto px-5 py-1 sm:-mx-8 sm:px-8">
      <ol aria-label="Levels" className="m-0 flex w-max list-none gap-2 p-0">
        {levels.map((level) => {
          const viewed = level.id === viewedId;
          const chip = cn(
            "flex h-10 items-center gap-2 rounded-full pr-4 pl-2 text-[13px] font-bold whitespace-nowrap no-underline transition-[transform,background,color] duration-300 ease-spring",
            viewed
              ? "bg-accent text-white shadow-[0_8px_18px_-6px_rgb(51_70_255/0.6)]"
              : level.state === "locked"
                ? "bg-white/40 text-fg-subtle"
                : "border border-white bg-white/75 text-fg hover:-translate-y-0.5 active:scale-95",
          );
          const badge = (
            <span
              aria-hidden="true"
              className={cn(
                "grid size-6 flex-none place-items-center rounded-full text-xs",
                viewed ? "bg-white/25" : level.state === "done" ? "bg-ok-bright text-white" : "bg-ink/[0.07]",
              )}
            >
              {level.state === "done" && !viewed ? <Check /> : level.id}
            </span>
          );
          return (
            <li key={level.id} data-center={viewed || undefined} className="snap-center">
              {level.state === "locked" ? (
                <span aria-label={`Level ${level.id}, ${level.title}, locked`} className={chip}>
                  {badge}
                  <span aria-hidden="true">{level.title}</span>
                </span>
              ) : (
                <Link
                  href={level.state === "current" ? "/journey" : `/journey?level=${level.id}`}
                  aria-label={`Level ${level.id}, ${level.title}, ${stateLabel[level.state]}`}
                  aria-current={viewed ? "page" : undefined}
                  className={chip}
                >
                  {badge}
                  <span aria-hidden="true">{level.title}</span>
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </CenterScroll>
  );
}
