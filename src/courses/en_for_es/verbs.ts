import { PERSONS, type Person } from "../types";
import { TENSES, type TenseId } from "./tenses";

// The English verbs the course uses, most common first, with what each means in Spanish
// (`gloss`). Regular verbs give only their base; irregular ones give their past and
// participle. Every form of every tense is built from these parts below.

export type EnglishVerb = {
  base: string;
  gloss: string;
  past?: string; // irregular simple past
  participle?: string; // irregular past participle
  // Other correct participles ("got" for "gotten", "learnt").
  participleAlternates?: string[];
  pastAlternates?: string[];
  // Doubles its last consonant before -ed / -ing: stop → stopped, run → running.
  doubles?: boolean;
  // The Spanish verb a card's headline is conjugated from, when it isn't the gloss's first
  // one ("she became" → "Ella se puso"); `esLike`: said like gustar ("A ella le gustó").
  es?: string;
  esLike?: boolean;
};

export const VERBS: EnglishVerb[] = [
  { base: "be", gloss: "ser, estar", past: "was", participle: "been" },
  { base: "have", gloss: "tener", past: "had", participle: "had" },
  { base: "do", gloss: "hacer", past: "did", participle: "done" },
  { base: "go", gloss: "ir", past: "went", participle: "gone" },
  { base: "get", gloss: "conseguir, recibir, llegar", past: "got", participle: "gotten", participleAlternates: ["got"], doubles: true },
  { base: "make", gloss: "hacer, preparar", past: "made", participle: "made" },
  { base: "say", gloss: "decir", past: "said", participle: "said" },
  { base: "tell", gloss: "decir, contar", past: "told", participle: "told" },
  { base: "know", gloss: "saber, conocer", past: "knew", participle: "known" },
  { base: "think", gloss: "pensar, creer", past: "thought", participle: "thought" },
  { base: "see", gloss: "ver", past: "saw", participle: "seen" },
  { base: "come", gloss: "venir", past: "came", participle: "come" },
  { base: "take", gloss: "tomar, llevar", past: "took", participle: "taken" },
  { base: "give", gloss: "dar", past: "gave", participle: "given" },
  { base: "want", gloss: "querer" },
  { base: "work", gloss: "trabajar" },
  { base: "live", gloss: "vivir" },
  { base: "study", gloss: "estudiar" },
  { base: "play", gloss: "jugar, tocar" },
  { base: "like", gloss: "gustar", esLike: true },
  { base: "need", gloss: "necesitar" },
  { base: "eat", gloss: "comer", past: "ate", participle: "eaten" },
  { base: "drink", gloss: "beber, tomar", past: "drank", participle: "drunk" },
  { base: "buy", gloss: "comprar", past: "bought", participle: "bought" },
  { base: "pay", gloss: "pagar", past: "paid", participle: "paid" },
  { base: "find", gloss: "encontrar", past: "found", participle: "found" },
  { base: "leave", gloss: "irse, salir, dejar", past: "left", participle: "left" },
  { base: "feel", gloss: "sentir, sentirse", past: "felt", participle: "felt" },
  { base: "bring", gloss: "traer", past: "brought", participle: "brought" },
  { base: "write", gloss: "escribir", past: "wrote", participle: "written" },
  { base: "read", gloss: "leer", past: "read", participle: "read" },
  { base: "speak", gloss: "hablar", past: "spoke", participle: "spoken" },
  { base: "talk", gloss: "hablar, conversar" },
  { base: "listen", gloss: "escuchar" },
  { base: "watch", gloss: "mirar, ver" },
  { base: "call", gloss: "llamar" },
  { base: "try", gloss: "intentar, probar" },
  { base: "use", gloss: "usar" },
  { base: "cook", gloss: "cocinar" },
  { base: "visit", gloss: "visitar" },
  { base: "stay", gloss: "quedarse" },
  { base: "start", gloss: "empezar" },
  { base: "begin", gloss: "empezar, comenzar", past: "began", participle: "begun", doubles: true },
  { base: "finish", gloss: "terminar" },
  { base: "stop", gloss: "parar, dejar de", doubles: true },
  { base: "open", gloss: "abrir" },
  { base: "close", gloss: "cerrar" },
  { base: "help", gloss: "ayudar" },
  { base: "wait", gloss: "esperar" },
  { base: "run", gloss: "correr", past: "ran", participle: "run", doubles: true },
  { base: "swim", gloss: "nadar", past: "swam", participle: "swum", doubles: true },
  { base: "sleep", gloss: "dormir", past: "slept", participle: "slept" },
  { base: "meet", gloss: "conocer (a alguien), reunirse", past: "met", participle: "met" },
  { base: "teach", gloss: "enseñar", past: "taught", participle: "taught" },
  { base: "learn", gloss: "aprender", pastAlternates: ["learnt"], participleAlternates: ["learnt"] },
  { base: "understand", gloss: "entender", past: "understood", participle: "understood" },
  { base: "forget", gloss: "olvidar", past: "forgot", participle: "forgotten", doubles: true },
  { base: "lose", gloss: "perder", past: "lost", participle: "lost" },
  { base: "win", gloss: "ganar", past: "won", participle: "won", doubles: true },
  { base: "sell", gloss: "vender", past: "sold", participle: "sold" },
  { base: "send", gloss: "enviar, mandar", past: "sent", participle: "sent" },
  { base: "spend", gloss: "gastar, pasar (tiempo)", past: "spent", participle: "spent" },
  { base: "sit", gloss: "sentarse", past: "sat", participle: "sat", doubles: true },
  { base: "put", gloss: "poner", past: "put", participle: "put", doubles: true },
  { base: "keep", gloss: "guardar, seguir", past: "kept", participle: "kept" },
  { base: "become", gloss: "volverse, convertirse en", past: "became", participle: "become", es: "ponerse" },
  { base: "fall", gloss: "caer, caerse", past: "fell", participle: "fallen" },
  { base: "break", gloss: "romper", past: "broke", participle: "broken" },
  { base: "choose", gloss: "elegir", past: "chose", participle: "chosen" },
  { base: "drive", gloss: "manejar", past: "drove", participle: "driven" },
  { base: "fly", gloss: "volar", past: "flew", participle: "flown" },
  { base: "hear", gloss: "oír", past: "heard", participle: "heard" },
  { base: "sing", gloss: "cantar", past: "sang", participle: "sung" },
  { base: "cry", gloss: "llorar" },
  { base: "dance", gloss: "bailar" },
  { base: "move", gloss: "mudarse, mover" },
  { base: "arrive", gloss: "llegar" },
  { base: "happen", gloss: "pasar, suceder" },
  { base: "ask", gloss: "preguntar, pedir" },
  { base: "answer", gloss: "responder" },
  { base: "love", gloss: "amar, encantar" },
  { base: "enjoy", gloss: "disfrutar" },
  { base: "remember", gloss: "recordar, acordarse" },
  { base: "decide", gloss: "decidir" },
];

// ─── Spelling rules ──────────────────────────────────────────────────────────

const VOWEL = /[aeiou]/;

// stop → stopped, live → lived, study → studied, play → played.
function addEd(v: EnglishVerb) {
  const b = v.base;
  if (v.doubles) return `${b}${b.at(-1)}ed`;
  if (b.endsWith("e")) return `${b}d`;
  if (b.endsWith("y") && !VOWEL.test(b.at(-2)!)) return `${b.slice(0, -1)}ied`;
  return `${b}ed`;
}

// run → running, make → making, lie → lying, see → seeing.
function addIng(v: EnglishVerb, { regular = false } = {}) {
  const b = v.base;
  if (b === "be") return "being";
  if (b.endsWith("ie")) return `${b.slice(0, -2)}ying`;
  if (v.doubles && !regular) return `${b}${b.at(-1)}ing`;
  if (b.endsWith("e") && !/(ee|oe|ye)$/.test(b)) return `${b.slice(0, -1)}ing`;
  return `${b}ing`;
}

// work → works, watch → watches, study → studies, go → goes, have → has.
function thirdPerson(b: string) {
  if (b === "be") return "is";
  if (b === "have") return "has";
  if (/(s|sh|ch|x|z|o)$/.test(b)) return `${b}es`;
  if (b.endsWith("y") && !VOWEL.test(b.at(-2)!)) return `${b.slice(0, -1)}ies`;
  return `${b}s`;
}

const BE_PRESENT: Record<Person, string> = { "1s": "am", "2s": "are", "3s": "is", "1p": "are", "3p": "are" };
const BE_PAST: Record<Person, string> = { "1s": "was", "2s": "were", "3s": "was", "1p": "were", "3p": "were" };
const haveFor = (p: Person) => (p === "3s" ? "has" : "have");

type Parts = { base: string; third: string; past: string; participle: string; gerund: string; isBe: boolean };

function parts(v: EnglishVerb, regular: boolean): Parts {
  const ed = addEd({ ...v, doubles: regular ? false : v.doubles });
  return {
    base: v.base,
    // Treated as regular, "be" and "have" would be "bes" and "haves".
    third: regular && (v.base === "be" || v.base === "have") ? `${v.base}s` : thirdPerson(v.base),
    past: (!regular && v.past) || ed,
    participle: (!regular && v.participle) || ed,
    gerund: addIng(v, { regular }),
    isBe: v.base === "be" && !regular,
  };
}

function build(p: Parts, tense: TenseId, person: Person): string {
  switch (tense) {
    case "en_present_simple":
      return p.isBe ? BE_PRESENT[person] : person === "3s" ? p.third : p.base;
    case "en_present_continuous":
      return `${BE_PRESENT[person]} ${p.gerund}`;
    case "en_past_simple":
      return p.isBe ? BE_PAST[person] : p.past;
    case "en_past_continuous":
      return `${BE_PAST[person]} ${p.gerund}`;
    case "en_going_to":
      return `${BE_PRESENT[person]} going to ${p.base}`;
    case "en_will":
      return `will ${p.base}`;
    case "en_present_perfect":
      return `${haveFor(person)} ${p.participle}`;
    case "en_present_perfect_continuous":
      return `${haveFor(person)} been ${p.gerund}`;
    case "en_past_perfect":
      return `had ${p.participle}`;
    case "en_would":
      return `would ${p.base}`;
    case "en_would_have":
      return `would have ${p.participle}`;
  }
}

const BY_BASE = new Map(VERBS.map((v) => [v.base, v]));
const isTense = (id: string): id is TenseId => TENSES.some((t) => t.id === id);

// What a learner who treats the verb as regular would write: "goed", "has eated".
export function regularEnglishForm(infinitive: string, tense: string, person: Person): string | null {
  const v = BY_BASE.get(infinitive);
  return v && isTense(tense) ? build(parts(v, true), tense, person) : null;
}

// The form itself: ("go", "en_present_perfect", "3s") → "has gone".
export function englishForm(infinitive: string, tense: string, person: Person): string | null {
  const v = BY_BASE.get(infinitive);
  return v && isTense(tense) ? build(parts(v, false), tense, person) : null;
}

export const englishVerb = (infinitive: string) => BY_BASE.get(infinitive);

export type EnglishFormRow = { infinitive: string; tenseId: TenseId; person: Person; form: string; alternates: string[]; isIrregular: boolean };

// Every form of every verb, for the database.
export function buildEnglishForms(): EnglishFormRow[] {
  const rows: EnglishFormRow[] = [];
  for (const v of VERBS) {
    const real = parts(v, false);
    const regular = parts(v, true);
    for (const { id: tense } of TENSES) {
      for (const person of PERSONS) {
        const form = build(real, tense, person);
        const alternates = [
          ...(v.participleAlternates ?? []).map((participle) => build({ ...real, participle }, tense, person)),
          ...(v.pastAlternates ?? []).map((past) => build({ ...real, past }, tense, person)),
        ].filter((a) => a !== form);
        rows.push({ infinitive: v.base, tenseId: tense, person, form, alternates: [...new Set(alternates)], isIrregular: form !== build(regular, tense, person) });
      }
    }
  }
  return rows;
}

// The parts the verbs table keeps (gerund, participle), in the shape it stores them.
export const verbParts = (v: EnglishVerb) => {
  const p = parts(v, false);
  return { gerund: p.gerund, pastParticiple: p.participle };
};
