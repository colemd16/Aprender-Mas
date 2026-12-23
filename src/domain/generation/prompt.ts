import { z } from "zod";
import type { StepContext } from "./context";

export const USAGE_SENTENCES_PER_SKILL = 10;
export const FORM_SENTENCES_PER_SKILL = 2;
// Larger requests run out of room before the model finishes.
const MAX_SENTENCES_PER_REQUEST = 12;

// Splits a step's requests into model calls of at most ~12 sentences each. Each part
// keeps the full step's skill sets, so validation still sees the whole step.
export function splitRequests(ctx: StepContext): StepContext[] {
  const parts: StepContext[] = ctx.targetUsage.map((u) => ({ ...ctx, targetUsage: [u], targetForms: [] }));
  const formsPerPart = Math.max(1, Math.floor(MAX_SENTENCES_PER_REQUEST / FORM_SENTENCES_PER_SKILL));
  for (let i = 0; i < ctx.targetForms.length; i += formsPerPart) {
    parts.push({ ...ctx, targetUsage: [], targetForms: ctx.targetForms.slice(i, i + formsPerPart) });
  }
  return parts;
}

// `prompt` is in the learner's language; `answers` and each hint's `translation` are in
// the language they practice.
export const GenerationOutput = z.object({
  sentences: z.array(
    z.object({
      prompt: z.string(),
      answers: z.array(z.string()),
      targets: z.array(z.string()),
      hints: z.array(z.object({ word: z.string(), translation: z.string() })),
    }),
  ),
});

// The instructions are the course's (prompts.generation); this is the request for one step.
export function buildGenerationRequest(ctx: StepContext, formText: (id: string) => string | undefined) {
  const requests: string[] = [];
  for (const u of ctx.targetUsage) requests.push(`- ${USAGE_SENTENCES_PER_SKILL} sentences practicing ${u.id}: ${u.title}`);
  if (ctx.targetForms.length) {
    requests.push(`- ${FORM_SENTENCES_PER_SKILL} sentences for each of these verb forms, each sentence using that exact form:`);
    for (const f of ctx.targetForms) requests.push(`  - ${f.id}: ${f.title} — "${formText(f.id) ?? "?"}"`);
  }
  return [
    `<step>Level ${ctx.level.number} (${ctx.level.title}) — ${ctx.title}</step>`,
    ctx.concept ? `<concept title="${ctx.concept.title}">\n${ctx.concept.explanation}\n</concept>` : "",
    `<taught_tenses>${ctx.taughtTenses.map((t) => t.name).join(", ")}</taught_tenses>`,
    `<known_verbs>${ctx.knownVerbs.join(", ")}</known_verbs>`,
    `<requests>\n${requests.join("\n")}\n</requests>`,
  ]
    .filter(Boolean)
    .join("\n");
}
