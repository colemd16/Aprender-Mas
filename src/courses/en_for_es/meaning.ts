import type { Person } from "../types";
import type { TenseId } from "./tenses";

// What an English form means, said in Spanish: the headline of a verb card ("Ella fue" →
// went). Built from the Spanish verb data, so the Spanish is always a real form.

// The Spanish tense each English one is usually said with. The present perfect continuous
// has none of its own: it's estar in the present perfect + the gerund ("ha estado esperando").
export const SPANISH_TENSE: Record<TenseId, string | null> = {
  en_present_simple: "ind_present",
  en_present_continuous: "per_progressive_present",
  en_past_simple: "ind_preterite",
  en_past_continuous: "per_progressive_imperfect",
  en_going_to: "per_ir_a_present",
  en_will: "ind_future",
  en_present_perfect: "ind_present_perfect",
  en_present_perfect_continuous: null,
  en_past_perfect: "ind_pluperfect",
  en_would: "ind_conditional",
  en_would_have: "ind_conditional_perfect",
};

// Who a card is about: `label` in English (on the card), `native` in Spanish (in the
// headline), with the Spanish person its verb takes. "You" is tú, usted or ustedes — one
// English form for all three.
export type CardSubject = { label: string; native: string; nativePerson: Person };

export const SUBJECTS: Record<Person, CardSubject[]> = {
  "1s": [{ label: "I", native: "yo", nativePerson: "1s" }],
  "2s": [
    { label: "you", native: "tú", nativePerson: "2s" },
    { label: "you", native: "usted", nativePerson: "3s" },
    { label: "you", native: "ustedes", nativePerson: "3p" },
  ],
  "3s": [
    { label: "he", native: "él", nativePerson: "3s" },
    { label: "she", native: "ella", nativePerson: "3s" },
  ],
  "1p": [
    { label: "we", native: "nosotros", nativePerson: "1p" },
    { label: "we", native: "nosotras", nativePerson: "1p" },
  ],
  "3p": [
    { label: "they", native: "ellos", nativePerson: "3p" },
    { label: "they", native: "ellas", nativePerson: "3p" },
  ],
};

// Verbs said like gustar: "A ella le gusta", whoever the subject.
const LIKE_OBJECT: Record<string, string> = {
  yo: "A mí me",
  tú: "A ti te",
  usted: "A usted le",
  él: "A él le",
  ella: "A ella le",
  nosotros: "A nosotros nos",
  nosotras: "A nosotras nos",
  ustedes: "A ustedes les",
  ellos: "A ellos les",
  ellas: "A ellas les",
};

// The Spanish verb data, as the meaning needs it.
export type SpanishLookup = {
  form: (infinitive: string, tenseId: string, person: Person) => string | null;
  gerund: (infinitive: string) => string | null;
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ("ir", en_past_simple, ella) → "Ella fue"; null when the Spanish data has no such form.
export function spanishMeaning(verb: { es: string; esLike?: boolean }, tenseId: string, subject: CardSubject, lookup: SpanishLookup): string | null {
  if (!(tenseId in SPANISH_TENSE)) return null;
  const person = verb.esLike ? "3s" : subject.nativePerson;
  const tense = SPANISH_TENSE[tenseId as TenseId];
  let form: string | null;
  if (tense) form = lookup.form(verb.es, tense, person);
  else {
    const estar = lookup.form("estar", "ind_present_perfect", person);
    const gerund = lookup.gerund(verb.es);
    form = estar && gerund ? `${estar} ${gerund}` : null;
  }
  if (!form) return null;
  return verb.esLike ? `${LIKE_OBJECT[subject.native]} ${form}` : `${capitalize(subject.native)} ${form}`;
}
