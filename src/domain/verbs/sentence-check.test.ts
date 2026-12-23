import assert from "node:assert/strict";
import { test } from "node:test";
import { EN_FOR_ES } from "@/courses/en_for_es";
import { findForm } from "./sentence-check";

test("finds the form as whole words, whatever the case and punctuation", () => {
  assert.equal(findForm("Si hablaras más despacio, te entendería.", { form: "hablaras", alternates: [] }), "exact");
  assert.equal(findForm("¡No te levantes tan tarde!", { form: "no te levantes", alternates: [] }), "exact");
  assert.equal(findForm("Si hablases así…", { form: "hablaras", alternates: ["hablases"] }), "exact");
});

test("a missing accent mark is told apart from a missing form", () => {
  assert.equal(findForm("Ayer hable con mi mamá", { form: "hablé", alternates: [] }), "accent");
  assert.equal(findForm("Ayer hablo con mi mamá", { form: "hablé", alternates: [] }), null);
});

test("part of a longer word doesn't count", () => {
  assert.equal(findForm("Hablaremos mañana", { form: "hablar", alternates: [] }), null);
});

test("in English, contractions count and helper verbs may move", () => {
  const expand = EN_FOR_ES.expandContractions;
  const gone = { form: "has gone", alternates: [] };
  assert.equal(findForm("She's gone home.", gone, expand), "exact");
  assert.equal(findForm("Has she gone yet?", gone, expand), "exact");
  assert.equal(findForm("She hasn't gone.", gone, expand), "exact");
  assert.equal(findForm("She went home.", gone, expand), null);
  assert.equal(findForm("Gone has she", gone, expand), null);
});
