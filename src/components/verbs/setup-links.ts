import type { VerbSet } from "@/data/verbs";

// What a verb practice is: the verbs (picked by hand, or a whole set), the tenses, and
// an optional goal level. Built by the setup flow, remembered on this device so the next
// practice starts from it, and carried in the practice page's link. Plain functions, for
// server and browser alike.
export type Setup = { verbs: string[]; set: VerbSet | null; tenses: string[]; goal: number | null };

export type SetupStep = "verbs" | "tenses" | "goal";

const listParam = (list: string[]) => list.map(encodeURIComponent).join(",");

// The challenge link. One verb goes as `verb` (its page links the same way).
export function practiceHref({ verbs, set, tenses, goal }: Setup) {
  const who = set ? `set=${set}` : verbs.length === 1 ? `verb=${encodeURIComponent(verbs[0])}` : `verbs=${listParam(verbs)}`;
  return `/verbs/practice?${who}&tenses=${listParam(tenses)}${goal ? `&goal=${goal}` : ""}`;
}

// The setup flow, opened on `step` with this setup filled in.
export function setupHref(setup: Partial<Setup>, step: SetupStep = "verbs") {
  const parts = [`step=${step}`];
  if (setup.set) parts.push(`set=${setup.set}`);
  else if (setup.verbs?.length) parts.push(`verbs=${listParam(setup.verbs)}`);
  if (setup.tenses?.length) parts.push(`tenses=${listParam(setup.tenses)}`);
  if (setup.goal) parts.push(`goal=${setup.goal}`);
  return `/verbs/start?${parts.join("&")}`;
}
