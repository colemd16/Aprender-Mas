// Loads all shared content into the database: each language's verb data (tenses, verbs
// and their forms; Spanish from Fred Jehle's CSV), then each course in src/courses/
// (concepts, error types, and the curriculum: levels, steps, skills).
// Safe to re-run after editing content: rows are upserted.
import { config } from "dotenv";
config({ path: ".env.local", quiet: true });

import { readFileSync } from "node:fs";
import { parse } from "csv-parse/sync";
import { and, eq, getTableColumns, inArray, sql, type SQL } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { COURSE_CONTENT } from "../src/courses";
import { TENSES as ENGLISH_TENSES } from "../src/courses/en_for_es/tenses";
import { buildEnglishForms, VERBS as ENGLISH_VERBS, verbParts } from "../src/courses/en_for_es/verbs";
import { LANGUAGE } from "../src/courses/es_for_en/course";
import { JEHLE_PERSON_COLUMNS, PERSONS } from "../src/courses/es_for_en/persons";
import { SUPPLEMENTAL_VERBS } from "../src/courses/es_for_en/supplemental-verbs";
import { TENSES, type TenseId } from "../src/courses/es_for_en/tenses";
import { VERB_FREQUENCY } from "../src/courses/es_for_en/verb-frequency";
import { VERB_USAGE } from "../src/courses/es_for_en/verb-usage";
import { buildVerbForms, type SourceVerb } from "../src/domain/conjugation/forms";
import { buildCurriculum } from "../src/domain/curriculum/skills";

const CSV_PATH = "data/fred-jehle-spanish-verbs/jehle_verb_database.csv";
const BATCH_SIZE = 1000;

type CsvRow = Record<string, string>;

function readVerbs() {
  const rows: CsvRow[] = parse(readFileSync(CSV_PATH), { columns: true });
  const tenseByJehle = new Map<string, TenseId>();
  for (const t of TENSES) if ("jehle" in t) tenseByJehle.set(t.jehle.join("|"), t.id);

  const verbs = new Map<string, SourceVerb & { english: string; gerundEnglish: string; pastParticipleEnglish: string }>();
  for (const r of rows) {
    let verb = verbs.get(r.infinitive);
    if (!verb) {
      verb = {
        infinitive: r.infinitive,
        english: r.infinitive_english,
        gerund: r.gerund,
        gerundEnglish: r.gerund_english,
        pastParticiple: r.pastparticiple,
        pastParticipleEnglish: r.pastparticiple_english,
        forms: {},
      };
      verbs.set(r.infinitive, verb);
    }
    const tenseId = tenseByJehle.get(`${r.mood}|${r.tense}`);
    if (!tenseId) continue; // archaic tenses we don't teach
    const forms: Partial<Record<(typeof PERSONS)[number], string>> = {};
    for (const p of PERSONS) if (r[JEHLE_PERSON_COLUMNS[p]]) forms[p] = r[JEHLE_PERSON_COLUMNS[p]];
    verb.forms[tenseId] = forms;
  }
  for (const v of SUPPLEMENTAL_VERBS) {
    if (verbs.has(v.infinitive)) throw new Error(`Supplemental verb ${v.infinitive} is already in the dataset`);
    verbs.set(v.infinitive, v);
  }
  return verbs;
}

// "On conflict, overwrite every column except the key" — keeps content edits in sync.
function upsertSet(table: PgTable, keep: string[]) {
  const set: Record<string, SQL> = {};
  for (const [key, col] of Object.entries(getTableColumns(table))) {
    if (!keep.includes(key)) set[key] = sql.raw(`excluded."${col.name}"`);
  }
  return set;
}

async function main() {
  const { db, client } = await import("../src/db");
  const s = await import("../src/db/schema");

  async function upsert<T extends PgTable>(table: T, rows: T["$inferInsert"][], key: (keyof T["$inferInsert"] & string)[], label: string) {
    const target = key.map((k) => getTableColumns(table)[k]);
    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
      await db
        .insert(table)
        .values(rows.slice(i, i + BATCH_SIZE))
        .onConflictDoUpdate({ target, set: upsertSet(table, key) });
    }
    console.log(`${label.padEnd(14)} ${rows.length}`);
  }

  const sourceVerbs = readVerbs();
  const rank = new Map(VERB_FREQUENCY.map((v, i) => [v, i + 1]));
  for (const v of VERB_FREQUENCY) if (!sourceVerbs.has(v)) console.warn(`⚠ frequency list verb not in dataset: ${v}`);

  const auxiliaries = { ir: sourceVerbs.get("ir")!, estar: sourceVerbs.get("estar")! };
  const spanishForms = [...sourceVerbs.values()].flatMap((v) => buildVerbForms(v, auxiliaries));
  // English verb forms are built from each verb's parts (src/courses/en_for_es/verbs.ts).
  const englishForms = buildEnglishForms();
  const verbForms = [...spanishForms, ...englishForms];
  const clash = ENGLISH_VERBS.filter((v) => sourceVerbs.has(v.base));
  if (clash.length) throw new Error(`Verbs in both languages share an infinitive: ${clash.map((v) => v.base).join(", ")}`);

  // Every form skill, in every course, must point at a form that exists.
  const formKeys = new Set(verbForms.map((f) => `${f.infinitive}:${f.tenseId}:${f.person}`));
  const courses = Object.values(COURSE_CONTENT).map((course) => ({ course, curriculum: buildCurriculum(course) }));
  for (const { course, curriculum } of courses) {
    const missing = curriculum.skills.filter((sk) => sk.kind === "form" && !formKeys.has(`${sk.infinitive}:${sk.tenseId}:${sk.person}`));
    if (missing.length) throw new Error(`${course.id} uses forms missing from the verb data: ${missing.map((m) => m.id).join(", ")}`);
  }

  await upsert(s.tenses, TENSES.map((t, i) => ({ id: t.id, language: LANGUAGE, mood: t.mood, kind: t.kind, nameEs: t.nameEs, nameEn: t.nameEn, englishExample: t.example, position: i + 1 })), ["id"], "tenses");
  await upsert(
    s.verbs,
    [...sourceVerbs.values()].map((v) => ({
      infinitive: v.infinitive,
      language: LANGUAGE,
      english: v.english,
      gerund: v.gerund,
      gerundEnglish: v.gerundEnglish,
      pastParticiple: v.pastParticiple,
      pastParticipleEnglish: v.pastParticipleEnglish,
      isReflexive: v.infinitive.endsWith("se"),
      frequencyRank: rank.get(v.infinitive) ?? null,
    })),
    ["infinitive"],
    "verbs",
  );
  await upsert(
    s.tenses,
    ENGLISH_TENSES.map((t, i) => ({ id: t.id, language: "en", mood: t.mood, kind: t.kind, nameEs: t.nameEs, nameEn: t.nameEn, englishExample: t.example, position: i + 1 })),
    ["id"],
    "tenses (en)",
  );
  await upsert(
    s.verbs,
    ENGLISH_VERBS.map((v, i) => ({
      infinitive: v.base,
      language: "en",
      // The verbs table's "english" columns hold a verb's meaning in the other language:
      // for an English verb, its Spanish.
      english: v.gloss,
      ...verbParts(v),
      gerundEnglish: "",
      pastParticipleEnglish: "",
      isReflexive: false,
      frequencyRank: i + 1,
    })),
    ["infinitive"],
    "verbs (en)",
  );
  await upsert(s.verbForms, verbForms, ["infinitive", "tenseId", "person"], "verb forms");
  // Upserts never remove anything, so forms a verb's usage rules drop (voy a haber, yo he
  // habido) are deleted here.
  for (const infinitive of Object.keys(VERB_USAGE)) {
    const keep = new Set(verbForms.filter((f) => f.infinitive === infinitive).map((f) => `${f.tenseId}:${f.person}`));
    const existing = await db
      .select({ tenseId: s.verbForms.tenseId, person: s.verbForms.person })
      .from(s.verbForms)
      .where(eq(s.verbForms.infinitive, infinitive));
    const stale = existing.filter((f) => !keep.has(`${f.tenseId}:${f.person}`));
    for (const f of stale) {
      await db
        .delete(s.verbForms)
        .where(and(eq(s.verbForms.infinitive, infinitive), eq(s.verbForms.tenseId, f.tenseId), eq(s.verbForms.person, f.person)));
    }
    if (stale.length) console.log(`${"  removed".padEnd(14)} ${stale.length} forms of ${infinitive}`);
  }
  for (const { course, curriculum } of courses) {
    console.log(`\n${course.id}`);
    await upsert(s.concepts, course.concepts.map(({ id, title, summary, explanation }) => ({ id, courseId: course.id, title, summary, explanation })), ["id"], "concepts");
    await upsert(s.errorTypes, course.errorTypes.map((e) => ({ ...e, courseId: course.id, conceptId: e.conceptId ?? null })), ["courseId", "id"], "error types");
    await upsert(s.levels, course.levels.map((l) => ({ courseId: course.id, id: l.number, title: l.title, summary: l.summary })), ["courseId", "id"], "levels");
    await upsert(s.skills, curriculum.skills.map((sk) => ({ ...sk, courseId: course.id })), ["id"], "skills");

    // Steps and their skills are rebuilt so reordering or moving a skill can't hit a
    // unique-constraint clash mid-update. step_skills cascades from steps.
    await db.transaction(async (tx) => {
      const courseSteps = tx.select({ id: s.steps.id }).from(s.steps).where(eq(s.steps.courseId, course.id));
      await tx.delete(s.stepSkills).where(inArray(s.stepSkills.stepId, courseSteps));
      // Positions shift temporarily so (level, position) stays unique while reordering.
      await tx.update(s.steps).set({ position: sql`${s.steps.position} + 1000` }).where(eq(s.steps.courseId, course.id));
      for (const step of curriculum.steps) {
        await tx.insert(s.steps).values({ ...step, courseId: course.id }).onConflictDoUpdate({ target: s.steps.id, set: upsertSet(s.steps, ["id"]) });
      }
      if (curriculum.stepSkills.length) await tx.insert(s.stepSkills).values(curriculum.stepSkills);
    });
    console.log(`${"steps".padEnd(14)} ${curriculum.steps.length}`);
    console.log(`${"step skills".padEnd(14)} ${curriculum.stepSkills.length}`);
  }

  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
