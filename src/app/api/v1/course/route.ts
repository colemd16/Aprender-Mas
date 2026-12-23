import { tenseName } from "@/courses/types";
import { verbDrill } from "@/courses/verb-drills";
import { getTaughtTenses } from "@/data/verbs";
import { CHECKPOINT_PASS, CHECKPOINT_SIZE, SOLID_MIN_CORRECT, SOLID_RECENT_STREAK } from "@/domain/progress/rules";
import { MAX_FOLLOW_UPS, MAX_QUESTION_LENGTH } from "@/domain/tutor/follow-up";
import { GOAL_MAX_VERBS, VERB_LEVELS } from "@/domain/verbs/mastery";
import { TARGET_VOICE } from "@/i18n/target";
import { api, apiCourse } from "@/lib/api";

// What the app needs to know about the course being practiced, and doesn't hard-code: its
// tenses and their guides, words said in the practiced language, and the progress rules.
export const GET = api(async ({ user }) => {
  const course = await apiCourse(user.id);
  const drill = verbDrill(course.id);
  const voice = TARGET_VOICE[course.to];
  // The first journey step that teaches each tense.
  const taughtIn = new Map<string, { stepId: string; title: string; level: number }>();
  for (const level of drill.levels)
    for (const step of level.steps)
      for (const tense of step.forms?.tenses ?? []) if (!taughtIn.has(tense)) taughtIn.set(tense, { stepId: step.id, title: step.title, level: level.number });

  return {
    id: course.id,
    from: course.from,
    to: course.to,
    defaultTense: drill.defaultTense,
    searchExample: drill.searchExample,
    taught: await getTaughtTenses(user.id, course.id),
    groups: drill.groups,
    tenses: drill.tenses.map((t) => ({
      id: t.id,
      name: tenseName(t, course.from),
      targetName: tenseName(t, course.to),
      guide: drill.guides[t.id] ?? null,
      taughtIn: taughtIn.get(t.id) ?? null,
    })),
    voice: {
      exact: voice.exact,
      typeHere: voice.typeHere,
      listening: voice.listening,
      askExample: voice.askExample,
      speech: voice.speech,
      greeting: voice.greeting,
      whatToday: voice.whatToday,
      ticker: voice.ticker,
      conjugate: voice.conjugate,
      writeSentence: voice.writeSentence("%@"), // the form goes where %@ is
      verbMark: voice.verbMark,
    },
    rules: {
      checkpointSize: CHECKPOINT_SIZE,
      checkpointPass: CHECKPOINT_PASS,
      solidCorrect: SOLID_MIN_CORRECT,
      solidStreak: SOLID_RECENT_STREAK,
      verbLevels: VERB_LEVELS,
      goalMaxVerbs: GOAL_MAX_VERBS,
      maxFollowUps: MAX_FOLLOW_UPS,
      maxQuestionLength: MAX_QUESTION_LENGTH,
    },
  };
});
