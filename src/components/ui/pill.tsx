import type { ReactNode } from "react";
import { cn } from "./cn";

type Tone = "neutral" | "accent" | "ok" | "note" | "bad";

const tones: Record<Tone, string> = {
  neutral: "bg-white/75 border border-white text-fg-soft shadow-[0_4px_12px_-8px_rgb(20_24_60/0.3)]",
  accent: "bg-accent-soft text-accent-strong",
  ok: "bg-ok/10 text-ok",
  note: "bg-tangerine/15 text-note",
  bad: "bg-bad/10 text-bad",
};

export function Pill({ tone = "neutral", className, children }: { tone?: Tone; className?: string; children: ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-[13px] font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}

// A small status dot, colored by its text color: <Dot className="text-bad" />.
export function Dot({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("size-2 flex-none rounded-full bg-current glow-dot", className)} />;
}
