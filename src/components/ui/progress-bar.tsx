import { cn } from "./cn";

// A rounded bar that springs to its value. `value` is a fraction from 0 to 1.
export function ProgressBar({ value, label, className }: { value: number; label: string; className?: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-2 overflow-hidden rounded-full bg-accent/15", className)}
    >
      <div
        className="h-full rounded-full bg-accent transition-[width] duration-800 ease-liquid"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
