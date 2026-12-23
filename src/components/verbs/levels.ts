import type { TenseDef, VerbDrill } from "@/courses/types";

// Text color for a verb challenge level (null: not started).
export function levelTone(level: string | null) {
  if (level === "Mastered") return "text-ok";
  if (level === "Strong" || level === "Comfortable") return "text-accent";
  if (level) return "text-fg-soft";
  return "text-fg-subtle";
}

// The course's tenses, grouped the way they're learned.
export function tenseGroups(drill: VerbDrill): { title: string; tenses: TenseDef[] }[] {
  const byId = new Map(drill.tenses.map((t) => [t.id, t]));
  return drill.groups.map((g) => ({ title: g.title, tenses: g.tenses.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : [])) }));
}
