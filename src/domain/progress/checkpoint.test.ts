import assert from "node:assert/strict";
import { test } from "node:test";
import { scoreCheckpoint } from "./checkpoint";

const answers = (right: number, wrong = 0) =>
  Array.from({ length: right + wrong }, (_, i) => ({ exerciseId: `e${i}`, verdict: i < right ? ("correct" as const) : ("incorrect" as const) }));

test("leaving a checkpoint early never scores it, however well it was going", () => {
  assert.equal(scoreCheckpoint([], 15), null);
  assert.equal(scoreCheckpoint(answers(1), 15), null);
  assert.equal(scoreCheckpoint(answers(14), 15), null);
});

test("the same question answered again doesn't stand in for another", () => {
  assert.equal(scoreCheckpoint([...answers(14), ...answers(1)], 15), null);
});

test("a finished checkpoint passes at 85%", () => {
  assert.deepEqual(scoreCheckpoint(answers(15), 15), { score: 1, passed: true });
  assert.equal(scoreCheckpoint(answers(13, 2), 15)?.passed, true); // 87%
  assert.equal(scoreCheckpoint(answers(12, 3), 15)?.passed, false); // 80%
});

test("a level with fewer sentences than a full checkpoint can still be finished", () => {
  assert.equal(scoreCheckpoint(answers(4), 4)?.passed, true);
});

test("with no questions there's nothing to pass", () => {
  assert.equal(scoreCheckpoint([], 0), null);
});
