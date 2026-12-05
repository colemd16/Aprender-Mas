import type { MessageParam } from "@anthropic-ai/sdk/resources/messages";

// Follow-up questions about an answer's feedback ("why estaba and not estuve?"). The
// tutor's instructions are the course's (prompts.tutor).

export const MAX_FOLLOW_UPS = 3;
export const MAX_QUESTION_LENGTH = 500;

export type AttemptContext = {
  prompt: string;
  answer: string;
  corrected: string;
  verdict: "correct" | "acceptable" | "incorrect";
  errors: { name: string; wrong: string; right: string; explanation: string; counts: boolean }[];
  tip: string | null;
  references: string[];
};

export type FollowUp = { question: string; answer: string };

function describe(ctx: AttemptContext) {
  const errors = ctx.errors.length
    ? ctx.errors.map((e) => `- ${e.name}${e.counts ? "" : " (a note, didn't count against them)"}: "${e.wrong}" → "${e.right}". ${e.explanation}`).join("\n")
    : "- none";
  return [
    "<exercise>",
    `<prompt>${ctx.prompt}</prompt>`,
    ctx.references.length ? `<example_answers>${ctx.references.join(" | ")}</example_answers>` : "",
    "</exercise>",
    `<learner_answer>${ctx.answer}</learner_answer>`,
    "<feedback>",
    `<verdict>${ctx.verdict}</verdict>`,
    `<corrected>${ctx.corrected}</corrected>`,
    `<errors>\n${errors}\n</errors>`,
    ctx.tip ? `<tip>${ctx.tip}</tip>` : "",
    "</feedback>",
  ]
    .filter(Boolean)
    .join("\n");
}

// The exercise and feedback go in the first turn; earlier follow-ups become the
// conversation so far, and the new question comes last.
export function buildFollowUpMessages(ctx: AttemptContext, history: FollowUp[], question: string): MessageParam[] {
  const turns = [...history, { question, answer: "" }];
  const messages: MessageParam[] = [];
  turns.forEach((t, i) => {
    const q = `<question>${t.question}</question>`;
    messages.push({ role: "user", content: i === 0 ? `${describe(ctx)}\n\n${q}` : q });
    if (i < turns.length - 1) messages.push({ role: "assistant", content: t.answer });
  });
  return messages;
}
