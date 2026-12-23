import { CHECKPOINT_PASS } from "./rules";

type Answer = { exerciseId: string | null; verdict: "correct" | "acceptable" | "incorrect" };

// How a checkpoint went. Null unless all of its `size` questions were answered: one right
// answer out of one isn't 100%, it's a checkpoint that wasn't taken.
export function scoreCheckpoint(answers: Answer[], size: number): { score: number; passed: boolean } | null {
  if (size < 1 || new Set(answers.map((a) => a.exerciseId)).size < size) return null;
  const score = answers.filter((a) => a.verdict !== "incorrect").length / answers.length;
  return { score, passed: score >= CHECKPOINT_PASS };
}
