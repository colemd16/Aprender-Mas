import type { ConceptDef } from "../types";

// Grammar concepts for English, explained in Spanish: the explanation behind each step,
// and the usage skills they train. English in the explanations goes in *italics* (the
// app tags it as English); ids carry "en-" so they never clash with the Spanish course.

export const CONCEPTS: ConceptDef[] = [
  // ─── Level 1 ───────────────────────────────────────────────────────────────
  {
    id: "en-be",
    title: "To be: ser y estar en un solo verbo",
    summary: "Am, is, are — el inglés usa el mismo verbo para ser y para estar.",
    explanation: `En inglés, **ser** y **estar** son un solo verbo: **to be**.

| | to be |
|---|---|
| I | *am* |
| you | *are* |
| he / she / it | *is* |
| we | *are* |
| they | *are* |

- *I am a teacher.* — Soy profesor.
- *She is at home.* — Ella está en casa.
- *We are tired.* — Estamos cansados.

Al hablar casi siempre se contrae: *I'm, you're, he's, she's, it's, we're, they're*.`,
    usageSkills: [{ id: "usage:en-be-identity-state", title: "To be para ser y para estar" }],
  },
  {
    id: "en-be-questions",
    title: "Preguntas y negaciones con to be",
    summary: "Is she…? She isn't. — el verbo pasa adelante o lleva not.",
    explanation: `Con **to be** no se necesita ningún verbo auxiliar.

- **Pregunta:** el verbo va antes del sujeto. *She is ready.* → *Is she ready?* (¿Está lista?)
- **Negación:** se agrega *not* después del verbo. *They are here.* → *They are not here* / *They aren't here.*

En español basta con la entonación (“¿Estás listo?”); en inglés el orden cambia: *Are you ready?*

Las contracciones negativas más comunes: *isn't, aren't*, y *I'm not* (nunca *I amn't*).`,
    usageSkills: [{ id: "usage:en-be-questions", title: "Preguntas y negaciones con to be" }],
  },
  {
    id: "en-be-vs-have",
    title: "Tengo 25 años → I am 25",
    summary: "Edad, hambre, frío y miedo van con to be, no con have.",
    explanation: `Muchas expresiones que en español van con **tener** en inglés van con **to be**:

| español | inglés |
|---|---|
| tengo 25 años | *I am 25 (years old)* |
| tengo hambre / sed | *I am hungry / thirsty* |
| tengo frío / calor | *I am cold / hot* |
| tengo miedo | *I am afraid / scared* |
| tengo razón | *I am right* |
| tengo sueño | *I am sleepy* |

*I have 25 years* no se usa nunca: suena a que tienes 25 años guardados en algún lado.`,
    usageSkills: [{ id: "usage:en-be-age-feelings", title: "To be para edad, hambre, frío y miedo" }],
  },
  {
    id: "en-there-is",
    title: "Hay → there is, there are",
    summary: "Hay cambia según lo que viene después: there is (uno), there are (varios).",
    explanation: `**Hay** se dice **there is** o **there are**, según lo que sigue:

- *There is a bank on the corner.* — Hay un banco en la esquina.
- *There are many people here.* — Hay mucha gente aquí.

A diferencia de “hay”, sí cambia en plural. Y en pasado: *there was / there were* (“había”, “hubo”).

Para preguntar: *Is there a pharmacy near here?* — ¿Hay una farmacia cerca?

Ojo: *It has* no significa "hay". *There is* presenta algo nuevo; para ubicar algo que ya conocemos se usa *is*: *The bank is on the corner.*`,
    usageSkills: [{ id: "usage:en-there-is", title: "There is / there are para decir hay" }],
  },
  {
    id: "en-subject-required",
    title: "En inglés el sujeto siempre aparece",
    summary: "Llueve → It's raining. Es tarde → It's late.",
    explanation: `En español el sujeto se puede omitir (“Llueve. Es tarde. Somos amigos.”). En inglés **toda oración necesita sujeto**:

- *It's raining.* — Llueve.
- *It's late.* — Es tarde.
- *We are friends.* — Somos amigos.
- *It's important to rest.* — Es importante descansar.

Cuando no hay un sujeto real (el clima, la hora, la distancia), se usa **it**. Para decir que algo existe se usa **there**: *There is a problem.*`,
    usageSkills: [{ id: "usage:en-subject-pronouns", title: "Siempre con sujeto: it y there" }],
  },

  // ─── Level 2 ───────────────────────────────────────────────────────────────
  {
    id: "en-present-simple",
    title: "Presente simple: rutinas y hechos",
    summary: "I work, she works — la -s de tercera persona.",
    explanation: `El presente simple es igual al verbo base, salvo con **he / she / it**, que lleva **-s**:

| | work | study | go | have |
|---|---|---|---|---|
| I / you / we / they | *work* | *study* | *go* | *have* |
| he / she / it | *works* | *studies* | *goes* | *has* |

- Después de -s, -sh, -ch, -x, -o se agrega **-es**: *watches, goes, does*.
- Consonante + y cambia a **-ies**: *study → studies* (pero *play → plays*).
- *have* es irregular: *she has*.

Se usa para rutinas, hábitos y cosas que siempre son ciertas: *She works in a bank. Water boils at 100 degrees.*`,
    usageSkills: [{ id: "usage:en-present-habits", title: "Presente simple para rutinas y hechos" }],
  },
  {
    id: "en-do-questions",
    title: "Do y does: preguntas y negaciones",
    summary: "Do you work? She doesn't work. — el auxiliar que el español no tiene.",
    explanation: `Para preguntar y negar en presente simple se usa el auxiliar **do** (o **does** con he / she / it):

- *Do you work here?* — ¿Trabajas aquí?
- *Does she speak English?* — ¿Ella habla inglés?
- *I don't like coffee.* — No me gusta el café.
- *He doesn't live here.* — Él no vive aquí.

Cuando aparece *does* o *doesn't*, el verbo vuelve a su forma base: *Does she work?* (no *Does she works?*). La -s ya la lleva el auxiliar.

Con **to be** no se usa *do*: *Are you tired?*, no *Do you are tired?*`,
    usageSkills: [
      { id: "usage:en-do-questions", title: "Preguntas con do y does" },
      { id: "usage:en-do-negatives", title: "Negaciones con don't y doesn't" },
    ],
  },
  {
    id: "en-frequency",
    title: "Always, usually, never: dónde van",
    summary: "Antes del verbo principal, pero después de to be.",
    explanation: `Los adverbios de frecuencia (*always, usually, often, sometimes, rarely, never*) van **antes del verbo principal**:

- *I always drink coffee in the morning.* — Siempre tomo café en la mañana.
- *She never eats meat.* — Ella nunca come carne.

Pero van **después de to be**:

- *He is always late.* — Siempre llega tarde.
- *We are usually at home on Sundays.*

*Never* ya es negativo: *I never go* (no *I don't never go*).`,
    usageSkills: [{ id: "usage:en-frequency-adverbs", title: "Adverbios de frecuencia en su lugar" }],
  },
  {
    id: "en-like",
    title: "Me gusta → I like",
    summary: "En inglés, la persona a la que le gusta es el sujeto.",
    explanation: `“Gustar” funciona al revés en inglés: quien siente el gusto es el sujeto.

- “Me gusta el café.” → *I like coffee.*
- “A ella le gustan los perros.” → *She likes dogs.*
- “¿Te gusta?” → *Do you like it?*
- “No nos gusta.” → *We don't like it.*

*Like* siempre necesita algo después: *I like it* (no solo *I like*). Para cosas que te encantan: *I love it.*

Para pedir algo con cortesía se usa *would like*: *I'd like a coffee, please.*`,
    usageSkills: [{ id: "usage:en-like", title: "Like para decir gustar" }],
  },

  // ─── Level 3 ───────────────────────────────────────────────────────────────
  {
    id: "en-present-continuous",
    title: "Presente continuo: lo que pasa ahora",
    summary: "I'm working — am / is / are + -ing.",
    explanation: `**am / is / are + verbo con -ing** describe algo que está pasando en este momento:

- *I'm working.* — Estoy trabajando.
- *What are you doing?* — ¿Qué estás haciendo?
- *She isn't sleeping.* — No está durmiendo.

Ortografía del -ing:
- Termina en -e: se quita la e. *make → making, write → writing*.
- Consonante-vocal-consonante corta: se duplica la consonante. *run → running, sit → sitting, swim → swimming*.
- Termina en -ie: *lie → lying*.`,
    usageSkills: [{ id: "usage:en-continuous-now", title: "Presente continuo para lo que pasa ahora" }],
  },
  {
    id: "en-simple-vs-continuous",
    title: "¿Presente simple o continuo?",
    summary: "Lo de siempre va en simple; lo de este momento, en continuo.",
    explanation: `El español usa el presente para casi todo (“trabajo” puede ser hoy o siempre). El inglés distingue:

- **Simple** — hábitos, rutinas, cosas permanentes: *I work in an office.* *She usually takes the bus.*
- **Continuo** — lo que pasa ahora o en esta temporada: *I'm working from home this week.* *She's taking the bus today.*

Palabras que ayudan: *every day, usually, always* → simple; *now, right now, at the moment, this week, today* → continuo.`,
    usageSkills: [{ id: "usage:en-simple-vs-continuous", title: "Presente simple o continuo" }],
  },
  {
    id: "en-stative",
    title: "Verbos que no van en continuo",
    summary: "I know, I want, I like — nunca I'm knowing.",
    explanation: `Algunos verbos describen estados, no acciones, y casi nunca van en continuo aunque hablemos de ahora mismo:

*know, understand, believe, want, need, like, love, hate, prefer, mean, remember, belong, seem*

- *I know the answer.* (no *I'm knowing*)
- *Do you understand?* (no *Are you understanding?*)
- *She wants a coffee right now.*

*Have* para posesión tampoco: *I have a car.* Pero sí en expresiones de acción: *We're having lunch.* (Estamos almorzando.)`,
    usageSkills: [{ id: "usage:en-stative-verbs", title: "Verbos de estado sin continuo" }],
  },

  // ─── Level 4 ───────────────────────────────────────────────────────────────
  {
    id: "en-past-be",
    title: "Was y were",
    summary: "El pasado de to be: fui, era, estuve, estaba.",
    explanation: `**To be** tiene dos formas en pasado:

| | to be |
|---|---|
| I / he / she / it | *was* |
| you / we / they | *were* |

Cubre “fui, era, estuve” y “estaba”: el inglés no distingue entre pretérito e imperfecto.

- *I was at home.* — Estaba en casa.
- *They were very nice.* — Fueron muy amables.
- *Were you tired?* — ¿Estabas cansado?
- *It wasn't easy.* — No fue fácil.`,
    usageSkills: [{ id: "usage:en-was-were", title: "Was y were" }],
  },
  {
    id: "en-past-simple",
    title: "Pasado simple: lo que pasó",
    summary: "Worked, studied, stopped — el pasado de los verbos regulares.",
    explanation: `Los verbos regulares forman el pasado con **-ed**, igual para todas las personas:

- *work → worked*, *live → lived* (si termina en -e, solo -d)
- *study → studied* (consonante + y → -ied), pero *play → played*
- *stop → stopped* (se duplica la consonante final)

Se usa para acciones terminadas, sobre todo con un momento dicho: *I worked yesterday. She lived in Lima in 2019.*

Un solo pasado cubre el pretérito y el imperfecto del español: *I lived there* puede ser “viví” o “vivía”.`,
    usageSkills: [{ id: "usage:en-past-finished", title: "Pasado simple para lo que terminó" }],
  },
  {
    id: "en-past-irregular",
    title: "Verbos irregulares en pasado",
    summary: "Went, had, saw — los más comunes hay que aprenderlos de memoria.",
    explanation: `Los verbos más usados del inglés son irregulares en pasado. No hay regla: se aprenden con la práctica.

| verbo | pasado |
|---|---|
| go | *went* |
| have | *had* |
| do | *did* |
| see | *saw* |
| come | *came* |
| buy | *bought* |
| think | *thought* |

Lo bueno: igual que los regulares, el pasado es el mismo para todas las personas. *I went, she went, they went.*`,
  },
  {
    id: "en-did",
    title: "Did: preguntas y negaciones en pasado",
    summary: "Did you go? I didn't go. — el verbo vuelve a su forma base.",
    explanation: `En pasado, las preguntas y negaciones usan **did** / **didn't** para todas las personas:

- *Did you see the game?* — ¿Viste el partido?
- *She didn't come.* — Ella no vino.
- *Where did they go?* — ¿Adónde fueron?

Con *did*, el verbo principal vuelve a la forma base, porque *did* ya marca el pasado:
- ✓ *Did you go?* — ✗ *Did you went?*
- ✓ *I didn't see it.* — ✗ *I didn't saw it.*

Con **to be** no se usa *did*: *Were you there?*, *It wasn't me.*`,
    usageSkills: [
      { id: "usage:en-did-questions", title: "Preguntas en pasado con did" },
      { id: "usage:en-did-negatives", title: "Negaciones en pasado con didn't" },
    ],
  },

  // ─── Level 5 ───────────────────────────────────────────────────────────────
  {
    id: "en-past-continuous",
    title: "Pasado continuo: lo que estaba pasando",
    summary: "I was working — was / were + -ing.",
    explanation: `**was / were + -ing** describe algo que estaba en curso en un momento del pasado:

- *At eight I was having dinner.* — A las ocho estaba cenando.
- *It was raining all day.* — Llovió / estuvo lloviendo todo el día.
- *What were you doing?* — ¿Qué estabas haciendo?

Sirve para el fondo de una historia, lo que el español cuenta con el imperfecto: *The sun was shining and people were walking on the beach.*`,
    usageSkills: [{ id: "usage:en-past-continuous-background", title: "Pasado continuo para describir la escena" }],
  },
  {
    id: "en-when-while",
    title: "When y while: una acción interrumpe otra",
    summary: "I was cooking when you called.",
    explanation: `Para contar que algo pasó mientras otra cosa estaba en curso:

- La acción larga va en **pasado continuo**; la que interrumpe, en **pasado simple**.
- *I was cooking when you called.* — Estaba cocinando cuando llamaste.
- *While we were walking, it started to rain.* — Mientras caminábamos, empezó a llover.

*While* suele ir con la acción larga; *when*, con la corta.`,
    usageSkills: [{ id: "usage:en-interrupted-past", title: "Una acción en curso interrumpida" }],
  },
  {
    id: "en-used-to",
    title: "Used to: lo que hacías antes",
    summary: "Yo jugaba fútbol → I used to play soccer.",
    explanation: `Para hábitos o estados del pasado que ya no son así, el inglés usa **used to + verbo base**:

- *I used to play soccer.* — Yo jugaba fútbol (ya no).
- *She used to live in Quito.* — Ella vivía en Quito.
- *Did you use to have long hair?* — ¿Tenías el pelo largo?

En preguntas y negaciones se escribe *use to* (sin d): *I didn't use to like coffee.*

Ojo: *used to* es solo para el pasado. Para un hábito presente se usa *usually*: *I usually walk to work.*`,
    usageSkills: [{ id: "usage:en-used-to", title: "Used to para hábitos del pasado" }],
  },

  // ─── Level 6 ───────────────────────────────────────────────────────────────
  {
    id: "en-going-to",
    title: "Going to: planes",
    summary: "Voy a viajar → I'm going to travel.",
    explanation: `**am / is / are + going to + verbo base** es como “ir a” en español:

- *I'm going to visit my parents.* — Voy a visitar a mis papás.
- *Are you going to come?* — ¿Vas a venir?
- *It's going to rain.* — Va a llover.

Se usa para planes ya decididos y para predicciones con evidencia (*look at those clouds — it's going to rain*).

No olvides el verbo *to be*: *I'm going to*, nunca *I going to*.`,
    usageSkills: [{ id: "usage:en-going-to-plans", title: "Going to para planes" }],
  },
  {
    id: "en-will",
    title: "Will: decisiones, promesas y predicciones",
    summary: "I'll help you — will + verbo base, igual para todos.",
    explanation: `**will + verbo base** es igual para todas las personas, y casi siempre se contrae: *I'll, you'll, she'll, we'll*.

- Una decisión del momento: *I'll have the chicken.* — Voy a pedir el pollo.
- Una promesa u oferta: *I'll call you tomorrow.* *I'll help you.*
- Una predicción: *You'll love this movie.*

Negación: *won't* (*will not*). *I won't tell anyone.* — No le voy a decir a nadie.

Después de *will* nunca va *to*: *I will go*, no *I will to go*.`,
    usageSkills: [{ id: "usage:en-will-decisions", title: "Will para decisiones y promesas" }],
  },
  {
    id: "en-future-arrangements",
    title: "Presente continuo para planes con fecha",
    summary: "I'm meeting her tomorrow — un plan ya acordado.",
    explanation: `Para un plan ya arreglado (con hora, lugar o con otra persona), el inglés usa el **presente continuo**:

- *I'm meeting Ana tomorrow at six.* — Mañana me veo con Ana a las seis.
- *We're flying to Bogotá on Friday.* — El viernes volamos a Bogotá.
- *What are you doing this weekend?* — ¿Qué vas a hacer este fin de semana?

Es como cuando en español decimos “mañana trabajo”: presente para el futuro.`,
    usageSkills: [{ id: "usage:en-continuous-plans", title: "Presente continuo para planes acordados" }],
  },
  {
    id: "en-will-vs-going-to",
    title: "¿Will o going to?",
    summary: "Decidido antes: going to. Decidido ahora: will.",
    explanation: `Las dos hablan del futuro, pero no son iguales:

- **Going to** — lo decidiste antes: *I'm going to buy a car* (ya lo pensaste).
- **Will** — lo decides al hablar: *The phone is ringing. — I'll get it!*

Para predicciones sirven las dos: *It'll be hot tomorrow* / *It's going to be hot tomorrow.*

Si dudas en una conversación, *going to* casi siempre suena natural para planes.`,
    usageSkills: [{ id: "usage:en-will-vs-going-to", title: "Will o going to" }],
  },
  {
    id: "en-time-clauses",
    title: "Cuando llegues → When you arrive",
    summary: "Después de when, if, before y after va presente, no will.",
    explanation: `Donde el español usa el subjuntivo para el futuro (“cuando llegues”), el inglés usa el **presente simple**:

- *Call me when you arrive.* — Llámame cuando llegues.
- *I'll tell her if I see her.* — Le digo si la veo.
- *Before you leave, close the door.* — Antes de que te vayas, cierra la puerta.

Nunca *will* después de *when, if, before, after, as soon as, until*:
- ✓ *When I get home, I'll cook.* — ✗ *When I will get home…*`,
    usageSkills: [{ id: "usage:en-when-present", title: "Presente después de when e if" }],
  },

  // ─── Level 7 ───────────────────────────────────────────────────────────────
  {
    id: "en-present-perfect",
    title: "Presente perfecto: have + participio",
    summary: "I have seen, she has been — experiencias sin fecha.",
    explanation: `**have / has + participio** se parece a “he visto” en español:

- *I have been to Mexico.* — He estado en México.
- *She has never eaten sushi.* — Nunca ha comido sushi.
- *Have you seen this movie?* — ¿Has visto esta película?

El participio de los regulares es igual al pasado (*worked*). Los irregulares tienen su propia forma:

| verbo | pasado | participio |
|---|---|---|
| go | *went* | *gone* |
| see | *saw* | *seen* |
| do | *did* | *done* |
| eat | *ate* | *eaten* |
| write | *wrote* | *written* |

Para experiencias se suele usar *been* en vez de *gone*: *I've been to Cusco* (fui y volví).`,
    usageSkills: [{ id: "usage:en-perfect-experience", title: "Presente perfecto para experiencias" }],
  },
  {
    id: "en-for-since",
    title: "Llevo dos años aquí → I've been here for two years",
    summary: "For y since con el presente perfecto, para algo que sigue.",
    explanation: `Para algo que empezó en el pasado y **sigue** ahora, el inglés usa el presente perfecto, no el presente:

- “Vivo aquí hace dos años” → *I've lived here for two years* (no *I live here since two years*).
- “Llevo una hora esperando” → *I've been waiting for an hour.*
- “Nos conocemos desde 2015” → *We've known each other since 2015.*

- **for** + duración: *for two years, for a week, for ten minutes*
- **since** + punto de inicio: *since 2015, since Monday, since I was a kid*

Para acciones en curso se usa el perfecto continuo: *have / has been + -ing*. Para estados (*know, be, have*), el perfecto simple.`,
    usageSkills: [
      { id: "usage:en-for-since", title: "For y since" },
      { id: "usage:en-perfect-continuous", title: "Presente perfecto continuo para algo que sigue" },
    ],
  },
  {
    id: "en-perfect-vs-past",
    title: "¿Presente perfecto o pasado simple?",
    summary: "Con un momento terminado (ayer, en 2020) siempre va el pasado.",
    explanation: `Si dices **cuándo** pasó, va en pasado simple. Si no importa cuándo, o el periodo no ha terminado, va en presente perfecto:

- *I saw that movie yesterday.* — La vi ayer. (momento terminado)
- *I've seen that movie.* — La he visto. (alguna vez)
- *She's been to Chile three times.* — Ha ido a Chile tres veces (en su vida).
- *Did you call her last night?* — ¿La llamaste anoche?

Con *yesterday, last week, in 2020, ago, when I was a kid* → siempre pasado simple: *I've seen it yesterday* está mal.

En inglés americano también se oye *I already ate*; el británico prefiere *I've already eaten*. Las dos son correctas.`,
    usageSkills: [{ id: "usage:en-perfect-vs-past", title: "Presente perfecto o pasado simple" }],
  },
  {
    id: "en-already-yet",
    title: "Already, yet, just",
    summary: "Ya, todavía y recién con el presente perfecto.",
    explanation: `Tres palabras muy comunes con el presente perfecto:

- **already** (ya) — en afirmaciones: *I've already eaten.* — Ya comí.
- **yet** (ya / todavía) — al final de preguntas y negaciones: *Have you finished yet?* — ¿Ya terminaste? *She hasn't called yet.* — Todavía no ha llamado.
- **just** (recién, acabo de) — *I've just arrived.* — Acabo de llegar.

En inglés americano también se usa el pasado simple con ellas: *Did you eat yet?* *I just arrived.* Las dos formas son correctas.`,
    usageSkills: [{ id: "usage:en-already-yet-just", title: "Already, yet y just" }],
  },

  // ─── Level 8 ───────────────────────────────────────────────────────────────
  {
    id: "en-would",
    title: "Would: el condicional",
    summary: "Me gustaría → I would like. Iría → I would go.",
    explanation: `**would + verbo base** es el condicional del español, igual para todas las personas, y suele contraerse: *I'd, you'd, she'd*.

- *I would go, but I'm busy.* — Iría, pero estoy ocupado.
- *She'd love it.* — Le encantaría.
- *I'd like a table for two.* — Quisiera una mesa para dos.
- *Would you help me?* — ¿Me ayudarías?

*I'd like* es la forma educada de pedir algo, mucho más natural que *I want*.`,
    usageSkills: [{ id: "usage:en-would-polite", title: "Would para el condicional y para pedir con cortesía" }],
  },
  {
    id: "en-conditionals",
    title: "Oraciones con if",
    summary: "If it rains… / If I were you… / If I had known…",
    explanation: `Tres combinaciones, según qué tan real es la condición:

| | if… | resultado |
|---|---|---|
| real | *If it rains,* (presente) | *we'll stay home.* (will) |
| imaginaria | *If I had money,* (pasado) | *I would travel.* (would) |
| pasado que no pasó | *If I had known,* (had + participio) | *I would have called.* (would have) |

- “Si llueve, nos quedamos” → *If it rains, we'll stay home.*
- “Si tuviera dinero, viajaría” → *If I had money, I would travel.*
- “Si hubiera sabido, habría llamado” → *If I had known, I would have called.*

Después de *if* nunca va *will* ni *would*. Con *to be* en la imaginaria se usa *were* para todos: *If I were you…* (Yo que tú…)`,
    usageSkills: [
      { id: "usage:en-first-conditional", title: "If + presente, will" },
      { id: "usage:en-second-conditional", title: "If + pasado, would" },
      { id: "usage:en-third-conditional", title: "If + had, would have" },
    ],
  },
  {
    id: "en-past-perfect",
    title: "Pasado perfecto: lo que ya había pasado",
    summary: "When I arrived, she had left — had + participio.",
    explanation: `**had + participio** es como “había” + participio: algo que pasó antes de otro momento del pasado.

- *When I arrived, the movie had already started.* — Cuando llegué, la película ya había empezado.
- *She had never seen the ocean before.* — Nunca había visto el mar.
- *They had left when we called.* — Ya se habían ido cuando llamamos.

Es igual para todas las personas, y suele contraerse: *I'd, she'd*.`,
    usageSkills: [{ id: "usage:en-past-perfect", title: "Pasado perfecto para lo anterior" }],
  },
  {
    id: "en-modals",
    title: "Can, should, must, have to",
    summary: "Poder, deber y tener que — sin to y sin -s.",
    explanation: `Los verbos modales van seguidos del verbo base, **sin to** y **sin -s**:

- **can** — poder, saber hacer: *She can swim.* (no *She cans* ni *can to swim*)
- **could** — podía, podría: *Could you help me?*
- **should** — debería: *You should rest.*
- **must** — deber (obligación fuerte): *You must wear a seatbelt.*
- **have to** — tener que: *I have to work tomorrow.* Este sí cambia: *She has to, I had to, Do you have to…?*

Negaciones: *can't, shouldn't, mustn't* (prohibido), *don't have to* (no hace falta). Ojo: *You don't have to go* significa que no es necesario, no que está prohibido.`,
    usageSkills: [{ id: "usage:en-modals", title: "Verbos modales" }],
  },

  // ─── Level 9 ───────────────────────────────────────────────────────────────
  {
    id: "en-make-do",
    title: "¿Make o do?",
    summary: "Hacer tiene dos traducciones: make crea, do realiza.",
    explanation: `“Hacer” se dice de dos maneras:

- **make** — crear o producir algo: *make dinner, make a cake, make a mistake, make money, make a decision, make friends, make a call*
- **do** — realizar una tarea o actividad: *do homework, do the dishes, do exercise, do a favor, do your best, do business*

Muchas son combinaciones fijas que conviene aprender juntas: *make the bed* (tender la cama), *do the laundry* (lavar la ropa).

¿Qué haces? → *What do you do?* (a qué te dedicas) o *What are you doing?* (ahora).`,
    usageSkills: [{ id: "usage:en-make-do", title: "Make o do" }],
  },
  {
    id: "en-say-tell",
    title: "¿Say o tell?",
    summary: "Tell lleva a quién; say, no.",
    explanation: `Los dos significan “decir”, pero:

- **tell** + persona: *She told me the truth.* *Tell him to call me.*
- **say** + lo que se dice (sin persona, o con *to*): *She said she was tired.* *What did he say to you?*

- ✓ *He told me* — ✗ *He said me*
- ✓ *She said hello* — ✗ *She told hello*

Expresiones fijas con *tell*: *tell the truth, tell a lie, tell a story, tell a joke*.`,
    usageSkills: [{ id: "usage:en-say-tell", title: "Say o tell" }],
  },
  {
    id: "en-prepositions",
    title: "In, on, at",
    summary: "En se dice de tres maneras, según el lugar o el momento.",
    explanation: `**Tiempo**
- **at** + hora o momento exacto: *at 7 o'clock, at night, at noon*
- **on** + día o fecha: *on Monday, on July 4th, on my birthday*
- **in** + mes, año, estación o parte del día: *in May, in 2024, in summer, in the morning*

**Lugar**
- **at** + un punto o sitio: *at home, at work, at the bus stop, at the party*
- **on** + una superficie o una calle: *on the table, on the wall, on Main Street, on the bus*
- **in** + dentro de algo, ciudades y países: *in the box, in the car, in Lima, in Mexico*`,
    usageSkills: [{ id: "usage:en-in-on-at", title: "In, on y at" }],
  },
  {
    id: "en-phrasal-verbs",
    title: "Phrasal verbs",
    summary: "Get up, look for, give up — verbo + partícula, con un significado nuevo.",
    explanation: `Un *phrasal verb* es un verbo con una partícula (*up, out, on, for…*) que juntos significan otra cosa:

| | |
|---|---|
| *get up* | levantarse |
| *wake up* | despertarse |
| *look for* | buscar |
| *find out* | averiguar, enterarse |
| *give up* | rendirse, dejar |
| *turn on / off* | prender / apagar |
| *pick up* | recoger |
| *come back* | volver |

En los que llevan objeto, a veces el objeto puede ir en medio: *turn off the light* / *turn the light off*. Si es un pronombre, va en medio siempre: *turn it off* (no *turn off it*).`,
    usageSkills: [{ id: "usage:en-phrasal-verbs", title: "Phrasal verbs comunes" }],
  },
  {
    id: "en-gerund-infinitive",
    title: "I enjoy reading, I want to read",
    summary: "Algunos verbos piden -ing; otros, to + verbo.",
    explanation: `Cuando un verbo va después de otro, el inglés elige entre **-ing** y **to + verbo**:

- Con **-ing**: *enjoy, finish, mind, avoid, keep, suggest* — *I enjoy reading. She finished working.*
- Con **to**: *want, need, decide, hope, plan, learn, promise* — *I want to read. We decided to stay.*
- Después de una preposición siempre va **-ing**: *I'm good at cooking. Thanks for coming.*
- Como sujeto también va **-ing**: *Swimming is good exercise.* (Nadar es buen ejercicio.)

*Like, love, start, begin* aceptan las dos: *I like to read / I like reading.*`,
    usageSkills: [{ id: "usage:en-gerund-infinitive", title: "Gerundio o infinitivo" }],
  },
  {
    id: "en-question-order",
    title: "El orden de las preguntas",
    summary: "Where do you live? — palabra interrogativa, auxiliar, sujeto, verbo.",
    explanation: `En inglés, las preguntas siguen un orden fijo:

**palabra interrogativa + auxiliar + sujeto + verbo**

- *Where do you live?* — ¿Dónde vives?
- *What did she say?* — ¿Qué dijo ella?
- *Why are they laughing?* — ¿Por qué se ríen?

Si *who* o *what* es el sujeto, no hay auxiliar: *Who called you?* (¿Quién te llamó?)

En una pregunta indirecta, el orden vuelve a ser el normal: *Do you know where she lives?* (no *where does she live*). *Can you tell me what time it is?*`,
    usageSkills: [{ id: "usage:en-question-order", title: "Orden de las preguntas" }],
  },
];
