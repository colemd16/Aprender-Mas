import assert from "node:assert/strict";
import { test } from "node:test";
import { COURSES, courseFor, courseReady, coursesFor, isLanguage, LANGUAGE_CODES, languageName } from "./languages";

test("every course is between two different known languages", () => {
  for (const c of COURSES) {
    assert.ok(isLanguage(c.from) && isLanguage(c.to));
    assert.notEqual(c.from, c.to);
  }
});

test("each language someone can say they speak has at least one course listed", () => {
  for (const code of LANGUAGE_CODES) assert.ok(coursesFor(code).length > 0, code);
});

test("only ready courses can be started", () => {
  assert.equal(courseReady("en", "es"), true);
  assert.equal(courseReady("es", "en"), true);
  // No such course: someone doesn't learn the language they speak.
  assert.equal(courseReady("en", "en"), false);
});

test("ready courses are listed first", () => {
  for (const code of LANGUAGE_CODES) {
    const list = coursesFor(code);
    const firstSoon = list.findIndex((c) => !c.available);
    if (firstSoon >= 0) assert.ok(list.slice(firstSoon).every((c) => !c.available));
  }
});

test("language names read in the reader's language", () => {
  assert.equal(languageName("en", "es"), "Inglés");
  assert.equal(languageName("es", "en"), "Spanish");
  assert.equal(isLanguage("fr"), false);
});

test("course ids name the learned language, then the spoken one", () => {
  for (const c of COURSES) assert.equal(c.id, `${c.to}_for_${c.from}`);
  assert.equal(courseFor("en", "es")?.id, "es_for_en");
  assert.equal(courseFor("es", "es"), null);
});
