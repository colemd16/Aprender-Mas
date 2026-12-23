import type Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { accentKey, compareKey } from "@/domain/grading/normalize";
import type { CourseContent } from "@/courses/types";

// "Use it in a sentence" in the verb challenge: the learner writes any sentence with the
// form they just conjugated, and gets a friendly check — does it make sense, does the form
// fit there. Nothing is scored or saved. Or they ask for an example sentence instead. The
// instructions are the course's (prompts.sentenceCheck, prompts.example).

export type SentenceTarget = {
  infinitive: string;
  gloss: string; // what the verb means: "to speak", "ir"
  form: string; // "hablaras", "went"
  alternates: string[]; // "hablases"
  tenseName: string;
  personLabel: string;
  meaning: string; // in the learner's language: "(if) you spoke", "Ella fue"
};

// Why there's no check: the model declined, didn't finish, or (examples) never used the form.
export class SentenceCheckUnavailableError extends Error {
  constructor(readonly reason: "refused" | "unfinished" | "noExample") {
    super(`sentence check unavailable: ${reason}`);
  }
}

// Whether the sentence contains the form as whole words: "exact", "accent" (only the
// accent marks differ) or null. Case and punctuation never matter. With `expand` (English),
// contractions are spelled out first, and a form's words may be split up the way questions
// and negatives split them: "has she gone", "hasn't gone".
export function findForm(sentence: string, target: Pick<SentenceTarget, "form" | "alternates">, expand?: (text: string) => string): "exact" | "accent" | null {
  const text = expand ? expand(sentence) : sentence;
  const pad = (s: string) => ` ${s} `;
  const forms = [target.form, ...target.alternates];
  if (forms.some((f) => pad(compareKey(text)).includes(pad(compareKey(f))))) return "exact";
  if (expand) {
    const words = compareKey(text).split(" ");
    const inOrder = (form: string) => {
      let at = 0;
      return compareKey(form)
        .split(" ")
        .every((w) => (at = words.indexOf(w, at) + 1) > 0);
    };
    if (forms.some(inOrder)) return "exact";
  }
  if (forms.some((f) => pad(accentKey(text)).includes(pad(accentKey(f))))) return "accent";
  return null;
}

const describe = (t: SentenceTarget) => `*${t.form}* — ${t.infinitive} (${t.gloss}) · ${t.tenseName} · ${t.personLabel} · “${t.meaning}”`;

export const SentenceCheckOutput = z.object({
  verdict: z.enum(["natural", "almost", "off"]),
  corrected: z.string(),
  formNote: z.string(),
  notes: z.array(z.string()).max(3),
  translation: z.string(),
});
export type SentenceCheck = z.infer<typeof SentenceCheckOutput>;

export async function checkSentence(client: Anthropic, model: string, course: CourseContent, target: SentenceTarget, sentence: string): Promise<SentenceCheck> {
  const found = findForm(sentence, target, course.expandContractions);
  const response = await client.messages.parse({
    model,
    max_tokens: 3000,
    system: [{ type: "text", text: course.prompts.sentenceCheck, cache_control: { type: "ephemeral" } }],
    messages: [
      {
        role: "user",
        content: [
          `Target form: ${describe(target)}`,
          found ? "" : "The form doesn't appear in the sentence word for word — check whether they meant to use it (perhaps misspelled) and say so.",
          `<sentence>${sentence}</sentence>`,
        ]
          .filter(Boolean)
          .join("\n"),
      },
    ],
    output_config: { format: zodOutputFormat(SentenceCheckOutput), effort: "medium" },
  });
  if (response.stop_reason === "refusal") throw new SentenceCheckUnavailableError("refused");
  if (response.stop_reason === "max_tokens" || !response.parsed_output) throw new SentenceCheckUnavailableError("unfinished");
  return response.parsed_output;
}

// `sentence` in the practiced language, `translation` in the learner's.
export const ExampleOutput = z.object({ sentence: z.string(), translation: z.string() });

export async function exampleSentence(client: Anthropic, model: string, course: CourseContent, target: SentenceTarget, avoid: string[] = []): Promise<z.infer<typeof ExampleOutput>> {
  const topics = course.exampleTopics;
  const topic = topics[Math.floor(Math.random() * topics.length)];
  // Twice at most: the sentence must contain the exact form.
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await client.messages.parse({
      model,
      max_tokens: 2000,
      system: [{ type: "text", text: course.prompts.example, cache_control: { type: "ephemeral" } }],
      messages: [
        {
          role: "user",
          content: [
            `Verb form: ${describe(target)}`,
            `Set it in this part of life: ${topic}.`,
            avoid.length ? `Write something different from these:\n${avoid.map((a) => `- ${a}`).join("\n")}` : "",
          ]
            .filter(Boolean)
            .join("\n"),
        },
      ],
      output_config: { format: zodOutputFormat(ExampleOutput), effort: "medium" },
    });
    if (response.parsed_output && findForm(response.parsed_output.sentence, target, course.expandContractions) === "exact") return response.parsed_output;
  }
  throw new SentenceCheckUnavailableError("noExample");
}
