import type { TenseGuide } from "../types";
import type { TenseId } from "./tenses";

// When each English tense is used, the words that call for it, and how it's built, for a
// Spanish speaker: shown in the verb challenge so a right answer comes with knowing when
// you'd say it. Explanations in Latin American Spanish (tú); signals, examples and frames
// in English. Frames only set the scene, so they read naturally with any verb.

export const TENSE_GUIDES: Record<TenseId, TenseGuide> = {
  en_present_simple: {
    when: [
      "Hábitos, rutinas y hechos: lo que haces normalmente o lo que siempre es cierto.",
      "Con he, she e it el verbo lleva -s: she works, he goes. Es el error más común: no la olvides.",
      "No sirve para lo que pasa ahora mismo: para eso está el presente continuo.",
    ],
    signals: ["every day", "usually", "always", "never", "on Mondays", "often"],
    build:
      "El verbo tal cual (I work, they live), y con he / she / it se agrega -s: works, lives. -es después de s, sh, ch, x, o (watches, goes); consonante + y → -ies (studies). Have → has, be → am / is / are. Las preguntas y negaciones usan do / does: Does she work? I don't work.",
    example: { target: "I usually take the bus to work.", native: "Normalmente tomo el bus para ir al trabajo." },
    frames: ["Every day {p} ___", "On weekends {p} usually ___"],
  },
  en_present_continuous: {
    when: [
      "Algo que está pasando ahora mismo, en este momento.",
      "Algo temporal, de estos días: I'm working from home this week.",
      "Planes ya arreglados: I'm meeting her tomorrow.",
      "Los verbos de estado (know, like, want, need) casi nunca van en continuo: I know, no I'm knowing.",
    ],
    signals: ["now", "right now", "at the moment", "this week", "Look!", "Listen!"],
    build: "am / is / are + el verbo con -ing: I'm working, she's eating. Se pierde la e final (make → making) y a veces se dobla la consonante (run → running, stop → stopping).",
    example: { target: "I'm cooking right now, can I call you back?", native: "Estoy cocinando ahora, ¿te llamo después?" },
    frames: ["Right now {p} ___", "Look! {P} ___"],
  },
  en_past_simple: {
    when: [
      "Acciones terminadas en un momento del pasado: yesterday, last year, in 2019.",
      "Una cosa tras otra en una historia: I got up, had breakfast and left.",
      "Sirve para el pretérito y muchas veces también para el imperfecto del español: I lived there = viví / vivía allí.",
    ],
    signals: ["yesterday", "last night", "last year", "two days ago", "in 2019", "when I was a kid"],
    build:
      "Regulares: -ed (worked, lived, studied, stopped). Los irregulares más comunes hay que aprenderlos: go → went, have → had, see → saw, buy → bought. Es igual para todas las personas, salvo be: I / he / she was, you / we / they were. Con did, el verbo vuelve a su forma base: Did you go? (nunca Did you went?).",
    example: { target: "We went to the beach last weekend.", native: "Fuimos a la playa el fin de semana pasado." },
    frames: ["Yesterday {p} ___", "Last year {p} ___"],
  },
  en_past_continuous: {
    when: [
      "Una acción que estaba en progreso en un momento del pasado.",
      "El fondo de una historia, cuando otra cosa la interrumpe: I was sleeping when you called.",
    ],
    signals: ["when", "while", "at 8 p.m. last night", "all afternoon"],
    build: "was / were + el verbo con -ing: I was working, they were eating. Was con I, he, she, it; were con you, we, they.",
    example: { target: "I was driving home when it started to rain.", native: "Estaba manejando a casa cuando empezó a llover." },
    frames: ["When you called, {p} ___", "At eight last night {p} ___"],
  },
  en_going_to: {
    when: [
      "Planes e intenciones que ya decidiste: como el ir a + infinitivo del español.",
      "Algo que va a pasar porque ya se ve venir: Look at those clouds, it's going to rain.",
    ],
    signals: ["tomorrow", "tonight", "next week", "this weekend", "soon"],
    build: "am / is / are + going to + el verbo base: I'm going to call, she's going to study. No olvides am / is / are (no I going to call).",
    example: { target: "This weekend we're going to visit my grandparents.", native: "Este fin de semana vamos a visitar a mis abuelos." },
    frames: ["Tomorrow {p} ___", "This weekend {p} ___"],
  },
  en_will: {
    when: [
      "Decisiones en el momento, ofrecimientos y promesas: I'll help you, I'll call you later.",
      "Predicciones y opiniones sobre el futuro: I think it will be fine.",
      "Después de when, if, before o after no va will sino presente: When I arrive, I'll call you.",
    ],
    signals: ["I think", "probably", "I promise", "don't worry", "maybe"],
    build: "will + el verbo base, igual para todas las personas: I will go, she will go. Contraído: I'll, she'll; negativo: won't. Nunca va to después de will (no will to go).",
    example: { target: "Don't worry, I'll send you the photos tonight.", native: "No te preocupes, te mando las fotos esta noche." },
    frames: ["I think {p} ___", "Don't worry, {p} ___"],
  },
  en_present_perfect: {
    when: [
      "Experiencias de la vida, sin decir cuándo: I've been to Mexico.",
      "Algo que empezó en el pasado y sigue: I've lived here for two years (llevo dos años viviendo aquí).",
      "Algo reciente que importa ahora, con just, already, yet.",
      "Nunca con un momento terminado: I saw it yesterday, no I've seen it yesterday.",
    ],
    signals: ["ever", "never", "already", "yet", "just", "for two years", "since 2020"],
    build: "have / has + el participio: I have worked, she has gone. Regulares: igual que el pasado (worked). Irregulares: hay que aprenderlos (go → gone, see → seen, eat → eaten). Has solo con he, she, it.",
    example: { target: "I've never eaten sushi.", native: "Nunca he comido sushi." },
    frames: ["{P} ___ many times", "{P} ___ before"],
  },
  en_present_perfect_continuous: {
    when: [
      "Algo que empezó en el pasado y sigue ahora, mirando cuánto tiempo lleva: es el llevar + gerundio del español.",
      "Una actividad reciente que explica cómo están las cosas ahora: I'm tired because I've been running.",
    ],
    signals: ["for two hours", "since this morning", "all day", "how long", "lately"],
    build: "have / has + been + el verbo con -ing: I've been waiting, she's been studying.",
    example: { target: "I've been waiting for you for twenty minutes.", native: "Llevo veinte minutos esperándote." },
    frames: ["{P} ___ all morning", "Since nine o'clock {p} ___"],
  },
  en_past_perfect: {
    when: [
      "Algo que ya había pasado antes de otro momento del pasado.",
      "Ayuda a ordenar una historia: When I arrived, the movie had started.",
      "En condiciones imaginarias sobre el pasado: If I had known…",
    ],
    signals: ["by the time", "before", "already", "when I arrived"],
    build: "had + el participio, igual para todas las personas: I had gone, they had eaten.",
    example: { target: "When we got to the station, the train had left.", native: "Cuando llegamos a la estación, el tren ya se había ido." },
    frames: ["By the time we arrived, {p} ___", "Before that day, {p} ___"],
  },
  en_would: {
    when: [
      "Lo que harías en una situación imaginaria: el condicional del español.",
      "Pedidos y ofrecimientos amables: I would like a coffee, would you help me?",
      "Con if, la otra mitad va en pasado: If I had time, I would travel.",
    ],
    signals: ["if", "if I were you", "I would like", "with more time"],
    build: "would + el verbo base, igual para todas las personas: I would go, she would go. Contraído: I'd. Nunca va would después de if.",
    example: { target: "If I had more money, I would travel more.", native: "Si tuviera más dinero, viajaría más." },
    frames: ["With more time, {p} ___", "If it were up to me, {p} ___"],
  },
  en_would_have: {
    when: ["Lo que habría pasado en el pasado si algo hubiera sido distinto.", "Con if + had + participio: If you had called me, I would have come."],
    signals: ["if I had known", "in that case", "otherwise"],
    build: "would have + el participio: I would have gone, she would have called. Contraído: I'd have. En inglés hablado suena como would've.",
    example: { target: "If you had told me, I would have helped you.", native: "Si me hubieras dicho, te habría ayudado." },
    frames: ["If you had asked, {p} ___", "In that case, {p} ___"],
  },
};
