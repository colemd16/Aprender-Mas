import assert from "node:assert/strict";
import { test } from "node:test";
import { buildCurriculum } from "@/domain/curriculum/skills";
import { gradeForm, type FormExercise } from "@/domain/grading/form-grader";
import { looksEnglish, looksSpanish } from "@/domain/grading/accents";
import { EN_FOR_ES } from ".";
import { SUBJECTS, spanishMeaning } from "./meaning";
import { EN_VERB_DRILL } from "./verb-drill";
import { buildEnglishForms, englishForm } from "./verbs";

const FORMS = buildEnglishForms();

test("forms follow English spelling", () => {
  const cases: [string, string, "1s" | "2s" | "3s" | "1p" | "3p", string][] = [
    ["work", "en_present_simple", "3s", "works"],
    ["watch", "en_present_simple", "3s", "watches"],
    ["study", "en_present_simple", "3s", "studies"],
    ["play", "en_present_simple", "3s", "plays"],
    ["have", "en_present_simple", "3s", "has"],
    ["go", "en_present_simple", "3s", "goes"],
    ["be", "en_present_simple", "2s", "are"],
    ["be", "en_past_simple", "1s", "was"],
    ["be", "en_past_simple", "3p", "were"],
    ["stop", "en_past_simple", "3s", "stopped"],
    ["study", "en_past_simple", "1s", "studied"],
    ["live", "en_past_simple", "1s", "lived"],
    ["enjoy", "en_past_simple", "1s", "enjoyed"],
    ["run", "en_present_continuous", "3s", "is running"],
    ["make", "en_present_continuous", "1s", "am making"],
    ["see", "en_present_continuous", "1p", "are seeing"],
    ["go", "en_present_perfect", "3s", "has gone"],
    ["be", "en_present_perfect", "1s", "have been"],
    ["wait", "en_present_perfect_continuous", "3s", "has been waiting"],
    ["visit", "en_going_to", "2s", "are going to visit"],
    ["tell", "en_would_have", "3s", "would have told"],
  ];
  for (const [verb, tense, person, form] of cases) assert.equal(englishForm(verb, tense, person), form, `${verb} ${tense} ${person}`);
});

test("alternate participles are accepted forms", () => {
  const got = FORMS.find((f) => f.infinitive === "get" && f.tenseId === "en_present_perfect" && f.person === "3s")!;
  assert.equal(got.form, "has gotten");
  assert.deepEqual(got.alternates, ["has got"]);
});

test("irregular forms are flagged, regular ones aren't", () => {
  const find = (verb: string, tense: string) => FORMS.find((f) => f.infinitive === verb && f.tenseId === tense && f.person === "3s")!;
  assert.equal(find("go", "en_past_simple").isIrregular, true);
  assert.equal(find("work", "en_past_simple").isIrregular, false);
  assert.equal(find("have", "en_present_simple").isIrregular, true);
  assert.equal(find("watch", "en_present_simple").isIrregular, false);
  assert.equal(find("be", "en_present_simple").isIrregular, true);
});

test("the curriculum builds, and every form it drills exists", () => {
  const { steps, skills } = buildCurriculum(EN_FOR_ES);
  const keys = new Set(FORMS.map((f) => `${f.infinitive}:${f.tenseId}:${f.person}`));
  for (const s of skills) if (s.kind === "form") assert.ok(keys.has(`${s.infinitive}:${s.tenseId}:${s.person}`), s.id);
  assert.ok(steps.every((s) => s.id.startsWith("en-")));
  assert.ok(skills.every((s) => s.id.startsWith("form:") || s.id.startsWith("usage:en-")));
  assert.equal(steps.find((s) => s.kind === "checkpoint")?.title, "Prueba del nivel 1");
});

const exercise = (verb: string, tense: string, person: "1s" | "2s" | "3s" | "1p" | "3p"): FormExercise => {
  const verbForms = FORMS.filter((f) => f.infinitive === verb);
  const expected = verbForms.find((f) => f.tenseId === tense && f.person === person)!;
  return { skillId: `form:${verb}:${tense}:${person}`, infinitive: verb, expected, verbForms };
};
const grade = (verb: string, tense: string, person: "1s" | "2s" | "3s" | "1p" | "3p", answer: string) => gradeForm(exercise(verb, tense, person), answer, EN_FOR_ES);

test("English form drills explain the mistakes Spanish speakers make, in Spanish", () => {
  assert.equal(grade("go", "en_past_simple", "3s", "Went").verdict, "correct");
  assert.equal(grade("get", "en_present_perfect", "3s", "has got").verdict, "correct");

  const goed = grade("go", "en_past_simple", "3s", "goed");
  assert.equal(goed.errors[0].type, "irregular_form");
  assert.match(goed.errors[0].explanation, /es irregular/);

  assert.equal(grade("work", "en_present_simple", "3s", "work").errors[0].type, "third_person_s");
  assert.equal(grade("work", "en_present_simple", "1s", "works").errors[0].type, "third_person_s");
  assert.equal(grade("work", "en_present_continuous", "1s", "working").errors[0].type, "auxiliary_error");
  assert.equal(grade("go", "en_present_perfect", "3s", "has went").errors[0].type, "irregular_form");
  assert.equal(grade("go", "en_will", "3s", "will to go").errors[0].type, "modal_error");
  assert.equal(grade("be", "en_present_simple", "3s", "are").errors[0].type, "wrong_person");
  assert.equal(grade("see", "en_present_perfect", "3s", "saw").errors[0].type, "wrong_tense");
});

test("answers in Spanish are told apart from answers in English", () => {
  assert.equal(looksSpanish("Tengo hambre y quiero comer"), true);
  assert.equal(looksSpanish("¿Dónde vives?"), true);
  assert.equal(looksSpanish("I am hungry and I want to eat"), false);
  assert.equal(looksSpanish("My son has a cold"), false);
  assert.equal(looksEnglish("I am hungry"), true);
});

test("contractions are spelled out for matching", () => {
  const spell = EN_FOR_ES.expandContractions!;
  assert.equal(spell("I'm sure she's been there, but they don't know."), "I am sure she has been there, but they do not know.");
  assert.equal(spell("It’s late and we can't stay. I'd like tea."), "It is late and we can not stay. I would like tea.");
  assert.equal(spell("He won't come. You're right. We've seen it. She'll call."), "He will not come. You are right. We have seen it. She will call.");
});

test("a card's headline is the form said in Spanish", () => {
  const forms: Record<string, string> = {
    "ir|ind_preterite|3s": "fue",
    "ir|ind_present_perfect|2s": "has ido",
    "irse|ind_preterite|3p": "se fueron",
    "estar|ind_present_perfect|3s": "ha estado",
    "gustar|ind_preterite|3s": "gustó",
  };
  const lookup = { form: (i: string, t: string, p: string) => forms[`${i}|${t}|${p}`] ?? null, gerund: (i: string) => (i === "esperar" ? "esperando" : null) };
  const [, usted] = SUBJECTS["2s"];
  assert.equal(spanishMeaning({ es: "ir" }, "en_past_simple", SUBJECTS["3s"][1], lookup), "Ella fue");
  assert.equal(spanishMeaning({ es: "ir" }, "en_present_perfect", SUBJECTS["2s"][0], lookup), "Tú has ido");
  assert.equal(spanishMeaning({ es: "irse" }, "en_past_simple", SUBJECTS["3p"][1], lookup), "Ellas se fueron");
  assert.equal(spanishMeaning({ es: "esperar" }, "en_present_perfect_continuous", usted, lookup), "Usted ha estado esperando");
  assert.equal(spanishMeaning({ es: "gustar", esLike: true }, "en_past_simple", SUBJECTS["1p"][0], lookup), "A nosotros nos gustó");
  assert.equal(spanishMeaning({ es: "cantar" }, "en_past_simple", SUBJECTS["1s"][0], lookup), null);
  // "you" is tú, usted or ustedes, but always the English "you" form.
  assert.ok(SUBJECTS["2s"].every((s) => s.label === "you"));
});

test("every English tense has a guide with cue frames", () => {
  for (const t of EN_VERB_DRILL.tenses) {
    const guide = EN_VERB_DRILL.guides[t.id];
    assert.ok(guide && guide.frames.length && guide.frames.every((f) => f.includes("___")), t.id);
  }
  assert.deepEqual(EN_VERB_DRILL.groups.flatMap((g) => g.tenses).sort(), EN_VERB_DRILL.tenses.map((t) => t.id).sort());
});
