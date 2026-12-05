import type { LevelDef } from "../types";

// English for Spanish speakers: levels and steps. Ids carry "en-" so they never clash
// with the Spanish course. Step titles are English (what the step teaches to say); level
// titles and summaries are Spanish. English forms are the same for most persons, so form
// drills only ask for the persons whose forms differ (I am / you are / she is; she works).

export const LEVELS: LevelDef[] = [
  {
    number: 1,
    title: "To be",
    summary: "Ser y estar en un solo verbo, y las frases que en español van con tener.",
    steps: [
      {
        id: "en-l1-be-present",
        title: "I am, you are, she is",
        concept: "en-be",
        forms: { verbs: ["be"], tenses: ["en_present_simple"], persons: ["1s", "2s", "3s"] },
        usage: ["usage:en-be-identity-state"],
      },
      { id: "en-l1-be-questions", title: "Are you…? I'm not", concept: "en-be-questions", usage: ["usage:en-be-questions"] },
      { id: "en-l1-be-not-have", title: "I'm 25, I'm hungry", concept: "en-be-vs-have", usage: ["usage:en-be-age-feelings"] },
      { id: "en-l1-there-is", title: "There is, there are", concept: "en-there-is", usage: ["usage:en-there-is"] },
      { id: "en-l1-subject", title: "It's raining", concept: "en-subject-required", usage: ["usage:en-subject-pronouns"] },
    ],
  },
  {
    number: 2,
    title: "Presente simple",
    summary: "Rutinas y hechos: I work, she works — y el auxiliar do.",
    steps: [
      {
        id: "en-l2-present",
        title: "I work, she works",
        concept: "en-present-simple",
        forms: { verbs: ["work", "live", "study"], tenses: ["en_present_simple"], persons: ["1s", "3s"] },
        usage: ["usage:en-present-habits"],
      },
      {
        id: "en-l2-third-person",
        title: "She has, he does, it goes",
        concept: "en-present-simple",
        forms: { verbs: ["have", "do", "go", "watch"], tenses: ["en_present_simple"], persons: ["1s", "3s"] },
      },
      { id: "en-l2-questions", title: "Do you…? Does she…?", concept: "en-do-questions", usage: ["usage:en-do-questions"] },
      { id: "en-l2-negatives", title: "I don't, she doesn't", concept: "en-do-questions", usage: ["usage:en-do-negatives"] },
      { id: "en-l2-frequency", title: "Always, usually, never", concept: "en-frequency", usage: ["usage:en-frequency-adverbs"] },
      { id: "en-l2-like", title: "I like it", concept: "en-like", usage: ["usage:en-like"] },
    ],
  },
  {
    number: 3,
    title: "Ahora mismo",
    summary: "El presente continuo, y cuándo usar cada presente.",
    steps: [
      {
        id: "en-l3-continuous",
        title: "I'm working",
        concept: "en-present-continuous",
        forms: { verbs: ["work", "eat", "do"], tenses: ["en_present_continuous"], persons: ["1s", "2s", "3s"] },
        usage: ["usage:en-continuous-now"],
      },
      {
        id: "en-l3-continuous-spelling",
        title: "Running, making, sitting",
        concept: "en-present-continuous",
        forms: { verbs: ["run", "make", "sit", "write"], tenses: ["en_present_continuous"], persons: ["3s"] },
      },
      { id: "en-l3-simple-or-continuous", title: "Every day or right now?", concept: "en-simple-vs-continuous", usage: ["usage:en-simple-vs-continuous"] },
      { id: "en-l3-stative", title: "I know, I want", concept: "en-stative", usage: ["usage:en-stative-verbs"] },
    ],
  },
  {
    number: 4,
    title: "Lo que pasó",
    summary: "El pasado simple: regulares, irregulares y did.",
    steps: [
      {
        id: "en-l4-was-were",
        title: "I was, you were",
        concept: "en-past-be",
        forms: { verbs: ["be"], tenses: ["en_past_simple"], persons: ["1s", "2s", "3s"] },
        usage: ["usage:en-was-were"],
      },
      {
        id: "en-l4-regular",
        title: "Worked, studied, stopped",
        concept: "en-past-simple",
        forms: { verbs: ["work", "study", "stop", "live"], tenses: ["en_past_simple"], persons: ["3s"] },
        usage: ["usage:en-past-finished"],
      },
      {
        id: "en-l4-irregular-1",
        title: "Went, had, did",
        concept: "en-past-irregular",
        forms: { verbs: ["go", "have", "do", "make", "get"], tenses: ["en_past_simple"], persons: ["3s"] },
      },
      {
        id: "en-l4-irregular-2",
        title: "Saw, came, took",
        concept: "en-past-irregular",
        forms: { verbs: ["see", "come", "take", "give", "say"], tenses: ["en_past_simple"], persons: ["3s"] },
      },
      {
        id: "en-l4-irregular-3",
        title: "Bought, thought, brought",
        concept: "en-past-irregular",
        forms: { verbs: ["buy", "think", "bring", "find", "tell"], tenses: ["en_past_simple"], persons: ["3s"] },
      },
      { id: "en-l4-did", title: "Did you go? I didn't", concept: "en-did", usage: ["usage:en-did-questions", "usage:en-did-negatives"] },
    ],
  },
  {
    number: 5,
    title: "Lo que estaba pasando",
    summary: "El pasado continuo, used to, y cómo contar una historia.",
    steps: [
      {
        id: "en-l5-past-continuous",
        title: "I was working",
        concept: "en-past-continuous",
        forms: { verbs: ["work", "sleep", "watch"], tenses: ["en_past_continuous"], persons: ["1s", "2s", "3s"] },
        usage: ["usage:en-past-continuous-background"],
      },
      { id: "en-l5-when-while", title: "When you called", concept: "en-when-while", usage: ["usage:en-interrupted-past"] },
      {
        id: "en-l5-irregular-4",
        title: "Wrote, spoke, began",
        concept: "en-past-irregular",
        forms: { verbs: ["write", "speak", "begin", "leave", "feel"], tenses: ["en_past_simple"], persons: ["3s"] },
      },
      { id: "en-l5-used-to", title: "I used to…", concept: "en-used-to", usage: ["usage:en-used-to"] },
    ],
  },
  {
    number: 6,
    title: "El futuro",
    summary: "Going to, will, y el presente continuo para planes.",
    steps: [
      {
        id: "en-l6-going-to",
        title: "I'm going to…",
        concept: "en-going-to",
        forms: { verbs: ["be", "work", "visit"], tenses: ["en_going_to"], persons: ["1s", "2s", "3s"] },
        usage: ["usage:en-going-to-plans"],
      },
      {
        id: "en-l6-will",
        title: "I'll help you",
        concept: "en-will",
        forms: { verbs: ["be", "have", "go"], tenses: ["en_will"], persons: ["3s"] },
        usage: ["usage:en-will-decisions"],
      },
      { id: "en-l6-arrangements", title: "I'm meeting her tomorrow", concept: "en-future-arrangements", usage: ["usage:en-continuous-plans"] },
      { id: "en-l6-will-or-going-to", title: "Will or going to?", concept: "en-will-vs-going-to", usage: ["usage:en-will-vs-going-to"] },
      { id: "en-l6-when", title: "When you arrive…", concept: "en-time-clauses", usage: ["usage:en-when-present"] },
    ],
  },
  {
    number: 7,
    title: "Have done",
    summary: "El presente perfecto: experiencias, for y since, y cuándo no usarlo.",
    steps: [
      {
        id: "en-l7-present-perfect",
        title: "I have been, she has gone",
        concept: "en-present-perfect",
        forms: { verbs: ["be", "have", "go"], tenses: ["en_present_perfect"], persons: ["1s", "3s"] },
        usage: ["usage:en-perfect-experience"],
      },
      {
        id: "en-l7-participles",
        title: "Seen, done, written",
        concept: "en-present-perfect",
        forms: { verbs: ["see", "do", "write", "eat", "take"], tenses: ["en_present_perfect"], persons: ["3s"] },
      },
      { id: "en-l7-for-since", title: "For two years, since 2020", concept: "en-for-since", usage: ["usage:en-for-since"] },
      {
        id: "en-l7-perfect-continuous",
        title: "I've been waiting",
        concept: "en-for-since",
        forms: { verbs: ["wait", "work", "study"], tenses: ["en_present_perfect_continuous"], persons: ["1s", "3s"] },
        usage: ["usage:en-perfect-continuous"],
      },
      { id: "en-l7-perfect-or-past", title: "Have you seen it? Did you see it?", concept: "en-perfect-vs-past", usage: ["usage:en-perfect-vs-past"] },
      { id: "en-l7-already-yet", title: "Already, yet, just", concept: "en-already-yet", usage: ["usage:en-already-yet-just"] },
    ],
  },
  {
    number: 8,
    title: "Would e if",
    summary: "El condicional, las oraciones con if y los verbos modales.",
    steps: [
      {
        id: "en-l8-would",
        title: "I would, I'd like",
        concept: "en-would",
        forms: { verbs: ["be", "go", "like"], tenses: ["en_would"], persons: ["3s"] },
        usage: ["usage:en-would-polite"],
      },
      { id: "en-l8-if-real", title: "If it rains, we'll…", concept: "en-conditionals", usage: ["usage:en-first-conditional"] },
      { id: "en-l8-if-unreal", title: "If I were you…", concept: "en-conditionals", usage: ["usage:en-second-conditional"] },
      {
        id: "en-l8-past-perfect",
        title: "She had already left",
        concept: "en-past-perfect",
        forms: { verbs: ["leave", "see", "be"], tenses: ["en_past_perfect"], persons: ["3s"] },
        usage: ["usage:en-past-perfect"],
      },
      {
        id: "en-l8-if-past",
        title: "If I had known…",
        concept: "en-conditionals",
        forms: { verbs: ["be", "do", "tell"], tenses: ["en_would_have"], persons: ["3s"] },
        usage: ["usage:en-third-conditional"],
      },
      { id: "en-l8-modals", title: "Can, should, have to", concept: "en-modals", usage: ["usage:en-modals"] },
    ],
  },
  {
    number: 9,
    title: "Hablar con naturalidad",
    summary: "Las palabras pequeñas que hacen que tu inglés suene natural.",
    steps: [
      { id: "en-l9-make-do", title: "Make or do?", concept: "en-make-do", usage: ["usage:en-make-do"] },
      { id: "en-l9-say-tell", title: "Say or tell?", concept: "en-say-tell", usage: ["usage:en-say-tell"] },
      { id: "en-l9-in-on-at", title: "In, on, at", concept: "en-prepositions", usage: ["usage:en-in-on-at"] },
      { id: "en-l9-phrasal", title: "Get up, look for, give up", concept: "en-phrasal-verbs", usage: ["usage:en-phrasal-verbs"] },
      { id: "en-l9-gerund-infinitive", title: "I enjoy reading, I want to read", concept: "en-gerund-infinitive", usage: ["usage:en-gerund-infinitive"] },
      { id: "en-l9-questions", title: "Where do you live?", concept: "en-question-order", usage: ["usage:en-question-order"] },
    ],
  },
];
