import type { CourseContent } from "@/courses/types";

export type SentenceExercise = {
  prompt: string; // what the learner is asked to say, in their own language
  references: string[]; // known-good answers; examples, not the only right ones
  skills: { id: string; title: string }[]; // what this exercise trains
  hints?: Record<string, string>; // vocabulary handed to the learner (their word → the practiced language's), so it isn't tested
};

// The course's grading instructions, then the error catalog the grader must label
// mistakes with. Built once per course, so it's identical (and cached) on every call.
const prompts = new Map<string, string>();
export function gradingSystemPrompt(course: CourseContent) {
  let prompt = prompts.get(course.id);
  if (!prompt) {
    const catalog = course.errorTypes.map((e) => `- ${e.id}: ${e.name}. ${e.description}${e.countsAsError ? "" : " (note only)"}`).join("\n");
    prompt = `${course.prompts.grading}\n\nError catalog\n${catalog}`;
    prompts.set(course.id, prompt);
  }
  return prompt;
}

export function buildUserMessage(exercise: SentenceExercise, answer: string) {
  const hints = Object.entries(exercise.hints ?? {})
    .map(([en, es]) => `${en} = ${es}`)
    .join("; ");
  return [
    "<exercise>",
    `<prompt>${exercise.prompt}</prompt>`,
    exercise.references.length
      ? `<reference_answers>\n${exercise.references.map((r) => `- ${r}`).join("\n")}\n</reference_answers>`
      : "<reference_answers>none — judge the answer against the prompt alone</reference_answers>",
    `<target_skills>\n${exercise.skills.map((s) => `- ${s.id}: ${s.title}`).join("\n")}\n</target_skills>`,
    hints ? `<vocabulary_hints>${hints}</vocabulary_hints>` : "",
    "</exercise>",
    `<learner_answer>${answer}</learner_answer>`,
  ]
    .filter(Boolean)
    .join("\n");
}
