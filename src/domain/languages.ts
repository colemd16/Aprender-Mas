// The languages Morph knows about, and the courses between them. A course is a pair:
// the language the learner speaks (explanations, translations, the interface) and the
// one they're learning. Adding a language means adding it here and building its course.

export const LANGUAGE_CODES = ["en", "es"] as const;
export type LanguageCode = (typeof LANGUAGE_CODES)[number];

export type Language = {
  code: LanguageCode;
  // Its name in English, and in itself.
  name: string;
  native: string;
  // A word to show it by on its card: no flags, since a language isn't a country.
  hello: string;
};

export const LANGUAGES: Record<LanguageCode, Language> = {
  en: { code: "en", name: "English", native: "English", hello: "Hello" },
  es: { code: "es", name: "Spanish", native: "Español", hello: "Hola" },
};

// A course's id names it "<learned>_for_<spoken>": es_for_en is Spanish for English
// speakers. Content in the database carries it (course_id).
export const COURSE_IDS = ["es_for_en", "en_for_es"] as const;
export type CourseId = (typeof COURSE_IDS)[number];

export type Course = { id: CourseId; from: LanguageCode; to: LanguageCode; available: boolean };

export const COURSES: Course[] = [
  { id: "es_for_en", from: "en", to: "es", available: true },
  { id: "en_for_es", from: "es", to: "en", available: false },
];

// The course for someone who speaks `from` and is learning `to`, if there is one.
export const courseFor = (from: LanguageCode, to: LanguageCode) => COURSES.find((c) => c.from === from && c.to === to) ?? null;

// The language a course practices.
export const courseTarget = (id: string): LanguageCode => COURSES.find((c) => c.id === id)?.to ?? "es";

export const isLanguage = (code: unknown): code is LanguageCode => LANGUAGE_CODES.includes(code as LanguageCode);

// What someone who speaks `from` can learn here, ready courses first.
export const coursesFor = (from: LanguageCode) => COURSES.filter((c) => c.from === from).sort((a, b) => Number(b.available) - Number(a.available));

export const courseReady = (from: LanguageCode, to: LanguageCode) => courseFor(from, to)?.available === true;

// The name of a language as someone speaking `reader` would write it.
const NAMES: Record<LanguageCode, Record<LanguageCode, string>> = {
  en: { en: "English", es: "Spanish" },
  es: { en: "Inglés", es: "Español" },
};
export const languageName = (code: LanguageCode, reader: LanguageCode) => NAMES[reader][code];
