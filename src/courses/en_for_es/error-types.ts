import type { ErrorTypeDef } from "../types";

// The closed list the grader labels mistakes in English with, named and described in
// Spanish for the learner. A closed list is what makes mistakes countable over time
// ("you forget the -s on she works"). countsAsError: false means the issue is pointed
// out but the answer still passes. Ids the engine relies on match the other courses'.

export const ERROR_TYPES: ErrorTypeDef[] = [
  // Verb forms
  { id: "wrong_tense", name: "Tiempo verbal", description: "El verbo correcto, pero en el tiempo equivocado.", countsAsError: true },
  { id: "wrong_mood", name: "Forma del condicional", description: "Was en lugar de were en una condición imaginaria (If I were you), u otra forma de condicional equivocada.", conceptId: "en-conditionals", countsAsError: true },
  { id: "wrong_person", name: "Concordancia con el sujeto", description: "El verbo no concuerda con su sujeto (they is, I has).", countsAsError: true },
  { id: "third_person_s", name: "La -s de tercera persona", description: "Falta o sobra la -s del presente simple con he, she o it (she work, I works).", conceptId: "en-present-simple", countsAsError: true },
  { id: "regular_ending", name: "Terminación", description: "Una terminación -ed, -s o -ing mal formada en un verbo regular (studyed, stoping).", conceptId: "en-past-simple", countsAsError: true },
  { id: "irregular_form", name: "Verbo irregular", description: "Un verbo irregular conjugado como regular, o con la forma equivocada (goed, has went).", conceptId: "en-past-irregular", countsAsError: true },
  { id: "auxiliary_error", name: "Auxiliar", description: "Falta o está mal el auxiliar: do, does, did, am, is, are, have, has (She not work, I going).", conceptId: "en-do-questions", countsAsError: true },
  { id: "double_past", name: "Doble pasado", description: "El verbo en pasado después de did o didn't (Did you went?).", conceptId: "en-did", countsAsError: true },
  { id: "modal_error", name: "Verbo modal", description: "To o -s después de un modal (can to go, she cans), o un modal mal elegido.", conceptId: "en-modals", countsAsError: true },
  { id: "gerund_infinitive", name: "Gerundio o infinitivo", description: "-ing donde va to + verbo, o al revés (I enjoy to read, I want reading).", conceptId: "en-gerund-infinitive", countsAsError: true },

  // Choosing the right grammar
  { id: "be_have", name: "Be o have", description: "Have donde va to be: edad, hambre, frío, miedo (I have 25 years).", conceptId: "en-be-vs-have", countsAsError: true },
  { id: "there_is", name: "There is / there are", description: "Hay dicho con have, it has o there is con plural (It has a bank, There is many people).", conceptId: "en-there-is", countsAsError: true },
  { id: "missing_subject", name: "Falta el sujeto", description: "Una oración sin sujeto, como en español (Is raining, Is important).", conceptId: "en-subject-required", countsAsError: true },
  { id: "simple_continuous", name: "Simple o continuo", description: "Presente o pasado simple donde va el continuo, o al revés; incluye verbos de estado en continuo (I'm knowing).", conceptId: "en-simple-vs-continuous", countsAsError: true },
  { id: "perfect_past", name: "Presente perfecto o pasado", description: "Presente perfecto con un momento terminado (I've seen it yesterday), o presente donde va el perfecto (I live here since 2020).", conceptId: "en-perfect-vs-past", countsAsError: true },
  { id: "future_form", name: "Forma del futuro", description: "Will después de when o if, o will / going to mal formados (I going to, will to go).", conceptId: "en-time-clauses", countsAsError: true },
  { id: "conditional_structure", name: "Estructura del if", description: "Una combinación de tiempos equivocada en una oración con if (If I would have, If it will rain).", conceptId: "en-conditionals", countsAsError: true },
  { id: "make_do", name: "Make o do", description: "Make donde va do, o al revés (do a mistake, make homework).", conceptId: "en-make-do", countsAsError: true },
  { id: "say_tell", name: "Say o tell", description: "Say donde va tell, o al revés (She said me, He told that…).", conceptId: "en-say-tell", countsAsError: true },
  { id: "question_order", name: "Orden de la pregunta", description: "Una pregunta sin el orden auxiliar + sujeto + verbo, o una pregunta indirecta con orden de pregunta (Where you live?, Do you know where does she live?).", conceptId: "en-question-order", countsAsError: true },

  // Small words
  { id: "preposition", name: "Preposición", description: "Preposición equivocada o que falta (in Monday, at the morning, arrive to).", conceptId: "en-prepositions", countsAsError: true },
  { id: "phrasal_verb", name: "Phrasal verb", description: "Falta la partícula, o es la equivocada, o el pronombre va mal ubicado (look the keys, turn off it).", conceptId: "en-phrasal-verbs", countsAsError: true },
  { id: "article", name: "Artículo", description: "Falta o sobra a, an o the (I am teacher, The life is hard).", countsAsError: true },
  { id: "pronoun_choice", name: "Pronombre", description: "Pronombre o posesivo equivocado (his por her, it por he, me por I).", countsAsError: true },
  { id: "number_agreement", name: "Singular o plural", description: "Un sustantivo, adjetivo o verbo que no concuerda en número (two book, reds cars, people is).", countsAsError: true },
  { id: "word_order", name: "Orden de las palabras", description: "Palabras en un orden que el inglés no permite (a car red, I like very much it).", countsAsError: true },
  { id: "missing_word", name: "Falta una palabra", description: "Falta una palabra necesaria que no es un auxiliar ni un artículo (to, it, that).", countsAsError: true },
  { id: "meaning_mismatch", name: "No responde al enunciado", description: "La respuesta no está en inglés, o no dice lo que pide el enunciado.", countsAsError: true },

  // Noted, but the answer still passes
  { id: "missing_accent", name: "Ortografía", description: "Una letra cambiada que no es un error de gramática.", countsAsError: false },
  { id: "typo", name: "Error de tipeo", description: "Un error al escribir que no es de gramática (teh, tomorow), o un apóstrofo que falta (dont).", countsAsError: false },
  { id: "word_choice", name: "Vocabulario", description: "Gramaticalmente bien, pero alguien nativo usaría otra palabra.", countsAsError: false },
];
