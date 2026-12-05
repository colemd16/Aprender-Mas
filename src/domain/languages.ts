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

export type Course = { from: LanguageCode; to: LanguageCode; available: boolean };

export const COURSES: Course[] = [
  { from: "en", to: "es", available: true },
  { from: "es", to: "en", available: false },
];

export const isLanguage = (code: unknown): code is LanguageCode => LANGUAGE_CODES.includes(code as LanguageCode);

// What someone who speaks `from` can learn here, ready courses first.
export const coursesFor = (from: LanguageCode) => COURSES.filter((c) => c.from === from).sort((a, b) => Number(b.available) - Number(a.available));

export const courseReady = (from: LanguageCode, to: LanguageCode) => COURSES.some((c) => c.from === from && c.to === to && c.available);

// The name of a language as someone speaking `reader` would write it.
const NAMES: Record<LanguageCode, Record<LanguageCode, string>> = {
  en: { en: "English", es: "Spanish" },
  es: { en: "Inglés", es: "Español" },
};
export const languageName = (code: LanguageCode, reader: LanguageCode) => NAMES[reader][code];
