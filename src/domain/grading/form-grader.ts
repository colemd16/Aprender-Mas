import { tenseName, type CourseContent, type Person } from "@/courses/types";
import { accentKey, compareKey, tidy } from "./normalize";
import type { AccentMode, GradeResult, GradedError } from "./types";

// Grades a single verb form ("estar · nosotros · imperfect" → estábamos) against the
// verb data. No model involved: the answer is right, or the grader works out exactly
// which other form of the verb it matches, so the feedback can say what went wrong.
// The course supplies the wording (in the learner's language) and any mistakes only its
// language has.

export type KnownForm = { tenseId: string; person: Person; form: string; alternates: string[] };

export type FormExercise = {
  skillId: string;
  infinitive: string;
  expected: KnownForm & { isIrregular: boolean };
  // Every form of the same verb, used to diagnose a wrong answer.
  verbForms: KnownForm[];
};

export function gradeForm(exercise: FormExercise, rawAnswer: string, course: CourseContent, accentMode: AccentMode = "warn"): GradeResult {
  const answer = tidy(rawAnswer);
  const { expected, skillId } = exercise;
  const { feedback } = course;
  const tense = new Map(course.tenses.map((t) => [t.id, t]));
  const counts = new Map(course.errorTypes.map((e) => [e.id, e.countsAsError]));
  const nameOf = (id: string) => {
    const t = tense.get(id);
    return t ? tenseName(t, course.from) : id;
  };
  const personName = (p: Person) => course.personLabels[p];
  const accepted = [expected.form, ...expected.alternates];
  const key = compareKey(answer);

  const result = (errors: Omit<GradedError, "skillId" | "counts">[]): GradeResult => {
    const graded = errors.map((e) => ({
      ...e,
      skillId,
      counts: e.type === "missing_accent" ? accentMode === "strict" : (counts.get(e.type) ?? true),
    }));
    const failed = graded.some((e) => e.counts);
    return {
      verdict: failed ? "incorrect" : graded.length ? "acceptable" : "correct",
      answer,
      corrected: expected.form,
      errors: graded,
      skillResults: [{ skillId, passed: !failed }],
      grader: "engine",
    };
  };

  if (accepted.some((a) => compareKey(a) === key)) return result([]);

  if (accepted.some((a) => accentKey(a) === accentKey(answer))) {
    return result([{ type: "missing_accent", wrong: answer, right: expected.form, explanation: feedback.accent(expected.form) }]);
  }

  const wrong = (type: string, explanation: string) => result([{ type, wrong: answer, right: expected.form, explanation }]);
  const want = `*${expected.form}*`;

  // Mistakes only this language has ("levanto" for "me levanto").
  const special = course.diagnoseForm?.({ infinitive: exercise.infinitive, ...expected }, answer);
  if (special) return wrong(special.type, special.explanation);

  // A real form of the same verb, just not the one asked for.
  const match = exercise.verbForms.find((f) => [f.form, ...f.alternates].some((x) => accentKey(x) === accentKey(answer)));
  if (match) {
    const yours = `*${answer}*`;
    if (match.tenseId === expected.tenseId) {
      return wrong("wrong_person", feedback.wrongPerson(yours, personName(match.person), personName(expected.person), want));
    }
    const sameMood = tense.get(match.tenseId)?.mood === tense.get(expected.tenseId)?.mood;
    return wrong(sameMood ? "wrong_tense" : "wrong_mood", feedback.wrongTense(yours, nameOf(match.tenseId), nameOf(expected.tenseId), want));
  }

  // Conjugated as if it were regular: "estaron" for estuvieron, "goed" for went.
  const regular = course.regularForm(exercise.infinitive, expected.tenseId, expected.person);
  if (expected.isIrregular && regular && accentKey(regular) === accentKey(answer)) {
    return wrong("irregular_form", feedback.madeRegular(exercise.infinitive, regular, want));
  }

  return wrong(expected.isIrregular ? "irregular_form" : "regular_ending", feedback.formIs(nameOf(expected.tenseId), personName(expected.person), exercise.infinitive, want));
}
