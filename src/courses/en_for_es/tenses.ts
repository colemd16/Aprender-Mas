import type { TenseDef } from "../types";

// English tenses the course drills, in the order it introduces them. Ids carry "en_" so
// they never clash with the Spanish course's. `example` is the Spanish a learner would
// say, with trabajar as the reference verb.
export const TENSES = [
  { id: "en_present_simple", mood: "indicative", kind: "simple", nameEs: "Presente simple", nameEn: "Present simple", example: "trabajo" },
  { id: "en_present_continuous", mood: "indicative", kind: "periphrastic", nameEs: "Presente continuo", nameEn: "Present continuous", example: "estoy trabajando" },
  { id: "en_past_simple", mood: "indicative", kind: "simple", nameEs: "Pasado simple", nameEn: "Past simple", example: "trabajé" },
  { id: "en_past_continuous", mood: "indicative", kind: "periphrastic", nameEs: "Pasado continuo", nameEn: "Past continuous", example: "estaba trabajando" },
  { id: "en_going_to", mood: "indicative", kind: "periphrastic", nameEs: "Futuro con going to", nameEn: "Going to", example: "voy a trabajar" },
  { id: "en_will", mood: "indicative", kind: "periphrastic", nameEs: "Futuro con will", nameEn: "Will", example: "trabajaré" },
  { id: "en_present_perfect", mood: "indicative", kind: "compound", nameEs: "Presente perfecto", nameEn: "Present perfect", example: "he trabajado" },
  {
    id: "en_present_perfect_continuous",
    mood: "indicative",
    kind: "compound",
    nameEs: "Presente perfecto continuo",
    nameEn: "Present perfect continuous",
    example: "he estado trabajando / llevo un rato trabajando",
  },
  { id: "en_past_perfect", mood: "indicative", kind: "compound", nameEs: "Pasado perfecto", nameEn: "Past perfect", example: "había trabajado" },
  { id: "en_would", mood: "indicative", kind: "periphrastic", nameEs: "Condicional (would)", nameEn: "Would", example: "trabajaría" },
  { id: "en_would_have", mood: "indicative", kind: "compound", nameEs: "Condicional perfecto (would have)", nameEn: "Would have", example: "habría trabajado" },
] as const satisfies readonly TenseDef[];

export type TenseId = (typeof TENSES)[number]["id"];
