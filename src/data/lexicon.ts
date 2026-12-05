import { eq } from "drizzle-orm";
import { db } from "@/db";
import { verbForms, verbs } from "@/db/schema";
import { buildAccentLexicon, type AccentLexicon } from "@/domain/grading/accents";

// Every spelling from a language's verb data, for the accent check. Shared content,
// loaded once per process (~59k Spanish forms, a few MB).
const lexicons = new Map<string, Promise<AccentLexicon>>();

export function getAccentLexicon(language = "es") {
  let lexicon = lexicons.get(language);
  if (!lexicon) {
    lexicon = db
      .select({ form: verbForms.form, alternates: verbForms.alternates })
      .from(verbForms)
      .innerJoin(verbs, eq(verbs.infinitive, verbForms.infinitive))
      .where(eq(verbs.language, language))
      .then((rows) => buildAccentLexicon(rows.flatMap((r) => [r.form, ...r.alternates])));
    lexicons.set(language, lexicon);
  }
  return lexicon;
}
