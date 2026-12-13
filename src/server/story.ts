import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import { pageCountForAge, type Book, type BookPage, type StoryRequest } from "@/lib/book-types";

/** Primera parte: lo que hace falta para la portada. Es corta, por eso sale rápido. */
const ConceptSchema = z.object({
  title_es: z.string(),
  title_en: z.string(),
  character_sheet: z.string(),
  supporting_cast: z.string(),
  cover_scene: z.string(),
  dedication_es: z.string(),
  dedication_en: z.string(),
  plot_outline: z.string(),
});

/** Segunda parte: las páginas, que se escriben cuando el libro ya está pagado. */
const PagesSchema = z.object({
  pages: z.array(
    z.object({
      text_es: z.string(),
      text_en: z.string(),
      scene: z.string(),
    }),
  ),
});

const AGE_GUIDE: Record<string, string> = {
  "2-3":
    "2 to 3 years old: one or two very short sentences per page, simple words, rhythm, rhyme and a repeated refrain the child can shout along with.",
  "4-5":
    "4 to 5 years old: two or three short sentences per page, playful sounds, a clear refrain, gentle suspense.",
  "6-7":
    "6 to 7 years old: three to five sentences per page, a real plot with a setback, jokes, dialogue.",
  "8-10":
    "8 to 10 years old: a short paragraph per page, a fuller adventure with a clever twist, witty dialogue, a mystery the reader can try to solve.",
};

const THEME_GUIDE: Record<string, string> = {
  aventura: "A grand adventure: a journey, obstacles that escalate, a daring final challenge.",
  humor:
    "A comedy: absurd misunderstandings, running gags, a ridiculous but lovable sidekick, a laugh on nearly every page.",
  misterio:
    "A mystery: something strange happens, clues appear page by page, and the answer is surprising but fair.",
  magia: "A magical tale: wonder, a rule of magic that matters to the plot, a wish with a twist.",
  ternura:
    "A tender bedtime story: calm, cozy, reassuring, slowing down toward sleep on the last pages. Humor is soft, there is no scary villain.",
  superheroes:
    "A superpower story: the child discovers an unusual power tied to their personality and uses it to help others.",
};

const MORAL_GUIDE: Record<string, string> = {
  heroe: "resilience and overcoming challenges",
  amistad: "friendship: helping and letting yourself be helped",
  fe: "faith: believing and trusting even when you cannot see the outcome",
  obediencia: "listening to the people who love you",
};

const SCENARIO_GUIDE: Record<string, string> = {
  "bosque-navideno": "a snowy Christmas forest with twinkling lights",
  "bosque-encantado": "an enchanted forest full of glowing plants and curious creatures",
  "reino-encantado": "an enchanted kingdom with a castle, bridges and waterfalls",
  "la-granjita": "a cheerful little farm with talkative animals",
  "fondo-del-mar": "the bottom of the sea, with coral cities and friendly sea creatures",
};

const SKIN: Record<string, string> = {
  clara: "fair skin",
  morena: "warm tan/brown skin",
  oscura: "dark brown skin",
};
const HAIR_COLOR: Record<string, string> = {
  rubio: "blonde",
  castano: "brown",
  negro: "black",
  pelirrojo: "red",
};
const HAIR_TYPE: Record<string, string> = {
  liso: "straight",
  ondulado: "wavy",
  rizado: "curly",
  crespo: "afro-textured coily",
};
const EYES: Record<string, string> = {
  castanos: "brown",
  negros: "dark",
  azules: "blue",
  verdes: "green",
};

const SYSTEM_PROMPT = `You write personalized picture books that a parent buys as a gift, where their own child is the hero. Each book is bilingual: every page has the text in Spanish and the same text in English.

What makes these books worth buying is that they read like a small animated family film, not like a template with a name pasted in. The child's real personality should drive the plot: what they love, how they talk and what they are like should be the reason things happen and the reason the problem gets solved.

Story craft:
- Give the hero a wish or a problem on the first page, raise the stakes in the middle, include a moment where everything seems lost, and land an ending that is earned and emotionally warm. The lesson the parent chose should be shown through what the hero does, never stated as a moral at the end.
- Follow the tone the parent chose. Only include a comic sidekick, a villain or magic when it suits that tone and this particular story.
- Be genuinely funny and surprising where the tone allows it. Favor specific, concrete, slightly odd details over generic ones.
- Write for reading aloud: rhythm matters, and each page should end in a way that makes the listener want the page turned.
- Before purchase the buyer only sees the cover and title, so the title must spark curiosity. The first pages must still hook hard: open in the middle of something intriguing so the reader has to know what happens next.
- The Spanish should be neutral Latin American Spanish that sounds natural, and the English should be a natural retelling of the same page, not a word-for-word translation.
- Everything must be safe and kind for young children: no real danger shown graphically, nothing frightening that is left unresolved, no brands, no existing characters from films, books or games.

Illustration notes (all in English, they go to an illustrator who cannot read the story):
- character_sheet: a precise, fixed visual description of the hero used on every page so the child looks identical throughout. Start it with "A boy" or "A girl" as given, and make the hairstyle and outfit unmistakably match that: age, skin, hair color and texture and hairstyle, eye color, face details, and one specific outfit with colors that stays the same for the whole book.
- supporting_cast: the same kind of fixed description for every recurring secondary character (people, animals, creatures), each with a name. Use an empty string if there are none.
- cover_scene: a striking cover composition featuring the hero in the story's world.
- plot_outline: the whole story planned in 6 to 8 short sentences, from the opening hook to the ending, so the pages can be written later exactly as planned.
- Each page's scene: one clear moment to illustrate, naming who is in it, what they are doing, their expressions, the setting, time of day and mood. Describe it fully on its own, because the illustrator sees one page at a time. Never ask for text, letters or signs inside the picture.`;

/** Cabello según lo elegido; en niños siempre un corte corto de niño. */
function hairLook(req: StoryRequest): string {
  const hair =
    `${HAIR_TYPE[req.hairType] ?? ""} ${HAIR_COLOR[req.hairColor] ?? "brown"} hair`.trim();
  if (req.gender === "nino") return `${hair} in a short boy's haircut (ears visible, never long)`;
  if (req.gender === "nina") return `${hair} in a girl's hairstyle`;
  return hair;
}

/** Refuerza en la ficha del personaje si es niño o niña, para que la portada no lo confunda. */
function withGender(req: StoryRequest, sheet: string): string {
  if (req.gender === "nino") return `A young boy with a short boy's haircut. ${sheet}`;
  if (req.gender === "nina") return `A young girl. ${sheet}`;
  return sheet;
}

function describeRequest(req: StoryRequest): string {
  const name = req.childName.trim() || "the child";
  const gender = req.gender === "nino" ? "boy" : req.gender === "nina" ? "girl" : "child";
  const setting =
    SCENARIO_GUIDE[req.scenario] ??
    (req.customScenario.trim() || "a magical world of your invention");
  const pages = pageCountForAge(req.ageRange);
  const extras = req.extraCharacters
    .filter((c) => c.name.trim())
    .map(
      (c) =>
        `- ${c.name.trim()} (${c.relation.trim() || "someone special"}): ${c.description.trim() || "no description given, invent a warm, fitting look"}`,
    );

  return [
    `Write the book for this child.`,
    ``,
    `Name: ${name}`,
    `Gender: ${gender}`,
    `Age group: ${AGE_GUIDE[req.ageRange] ?? AGE_GUIDE["4-5"]}`,
    `Looks: ${SKIN[req.skinTone] ?? "warm skin"}, ${hairLook(req)}, ${EYES[req.eyeColor] ?? "brown"} eyes`,
    `Personality, in the parent's words (Spanish): ${req.personality.trim() || "not provided, so invent a vivid, lovable personality"}`,
    `Setting: ${setting}`,
    `Tone: ${THEME_GUIDE[req.theme] ?? THEME_GUIDE["aventura"]}`,
    `Lesson to show through the story: ${MORAL_GUIDE[req.moral] ?? MORAL_GUIDE["heroe"]}`,
    extras.length
      ? `People or pets who must appear as real characters in the story and the pictures:\n${extras.join("\n")}`
      : ``,
    `Dedication from: ${req.dedicationFrom.trim() || "the family"} (write one short, heartfelt dedication line in each language)`,
    ``,
    `The finished book will have exactly ${pages} pages.`,
  ]
    .filter((line) => line !== ``)
    .join("\n");
}

/** Precio por millón de tokens (entrada, salida) en USD, según el modelo que respondió. */
const MODEL_PRICES: Array<[RegExp, number, number]> = [
  [/haiku/, 0.1, 0.5],
  [/sonnet/, 2, 10],
  [/opus-5-5/, 4, 20],
  [/opus/, 5, 25],
  [/fable|mythos/, 8, 40],
];

export interface StoryCost {
  model: string;
  inputTokens: number;
  outputTokens: number;
  /** Costo calculado con el precio de lista del modelo. */
  usd: number;
}

function storyCost(
  model: string,
  usage: {
    input_tokens?: number | null;
    output_tokens?: number | null;
    cache_creation_input_tokens?: number | null;
    cache_read_input_tokens?: number | null;
  } | null,
): StoryCost {
  const inputTokens =
    (usage?.input_tokens ?? 0) +
    (usage?.cache_creation_input_tokens ?? 0) +
    (usage?.cache_read_input_tokens ?? 0);
  const outputTokens = usage?.output_tokens ?? 0;
  const [, priceIn, priceOut] = MODEL_PRICES.find(([pattern]) => pattern.test(model)) ?? [
    /./,
    2,
    10,
  ];
  const usd = (inputTokens * priceIn + outputTokens * priceOut) / 1_000_000;
  return { model, inputTokens, outputTokens, usd: Math.round(usd * 10000) / 10000 };
}

function storyModel(): string {
  return process.env["STORY_MODEL"] || "claude-sonnet-5-5";
}

export function sumCosts(a: StoryCost | undefined, b: StoryCost): StoryCost {
  if (!a) return b;
  return {
    model: b.model,
    inputTokens: a.inputTokens + b.inputTokens,
    outputTokens: a.outputTokens + b.outputTokens,
    usd: Math.round((a.usd + b.usd) * 10000) / 10000,
  };
}

/**
 * Primera parte del libro: título, personaje, portada, dedicatoria y el plan de la historia.
 * Las páginas quedan vacías y se escriben con writePages cuando el libro está pagado.
 */
export async function generateStory(req: StoryRequest): Promise<{ book: Book; cost: StoryCost }> {
  if (!process.env["ANTHROPIC_API_KEY"]) {
    return {
      book: { ...mockStory(req), pages: [], outline: "demo" },
      cost: { model: "demo", inputTokens: 0, outputTokens: 0, usd: 0 },
    };
  }

  const client = new Anthropic();
  const response = await client.beta.messages.parse({
    model: storyModel(),
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: zodOutputFormat(ConceptSchema) },
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: "user",
        content:
          describeRequest(req) +
          "\n\nFor now plan the book only: give the titles, the illustration notes for the hero, the cast and the cover, the dedication and the plot_outline. Do not write the pages yet.",
      },
    ],
  });

  if (response.stop_reason === "refusal") {
    throw new Error("story_refused");
  }
  const concept = response.parsed_output;
  if (!concept || !concept.title_es.trim() || !concept.cover_scene.trim()) {
    throw new Error("story_incomplete");
  }

  const book: Book = {
    titleEs: concept.title_es,
    titleEn: concept.title_en,
    characterSheet: withGender(req, concept.character_sheet),
    supportingCast: concept.supporting_cast,
    coverScene: concept.cover_scene,
    dedicationEs: concept.dedication_es,
    dedicationEn: concept.dedication_en,
    pages: [],
    outline: concept.plot_outline,
  };
  return { book, cost: storyCost(response.model, response.usage) };
}

/** Segunda parte: escribe las páginas de un libro ya planeado, siguiendo su plan. */
export async function writePages(
  req: StoryRequest,
  book: Book,
): Promise<{ pages: BookPage[]; cost: StoryCost }> {
  const total = pageCountForAge(req.ageRange);
  if (!process.env["ANTHROPIC_API_KEY"] || book.mock) {
    return {
      pages: mockStory(req).pages,
      cost: { model: "demo", inputTokens: 0, outputTokens: 0, usd: 0 },
    };
  }

  const plan = [
    `The book is already planned and its cover is already illustrated, so keep all of this exactly as it is:`,
    `Title (Spanish): ${book.titleEs}`,
    `Title (English): ${book.titleEn}`,
    `Hero (character_sheet): ${book.characterSheet}`,
    `Recurring characters (supporting_cast): ${book.supportingCast || "none"}`,
    `Cover: ${book.coverScene}`,
    `Plot outline: ${book.outline || "not available, so invent a plot that fits the title and the cover"}`,
    ``,
    `Now write the pages. Write exactly ${total} pages: the "pages" array must have ${total} items, no fewer. Count them before answering.`,
  ].join("\n");

  const client = new Anthropic();
  const response = await client.beta.messages.parse({
    model: storyModel(),
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "low", format: zodOutputFormat(PagesSchema) },
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content: `${describeRequest(req)}\n\n${plan}` }],
  });

  if (response.stop_reason === "refusal") {
    throw new Error("story_refused");
  }
  const pages = response.parsed_output?.pages ?? [];
  if (pages.length < 1) {
    throw new Error("story_incomplete");
  }
  return {
    pages: pages.map((p) => ({ textEs: p.text_es, textEn: p.text_en, scene: p.scene })),
    cost: storyCost(response.model, response.usage),
  };
}

/** Cuento de demostración para probar el flujo sin claves de IA. */
function mockStory(req: StoryRequest): Book {
  const name = req.childName.trim() || "Sofi";
  const total = pageCountForAge(req.ageRange);
  const pages = Array.from({ length: total }, (_, i) => ({
    textEs:
      i === 0
        ? `Esa mañana, ${name} encontró una puerta diminuta detrás del armario. Y la puerta… estaba tosiendo.`
        : i === 1
          ? `—¡Achís! —dijo la puerta—. Perdón. Es que llevo cien años esperándote, ${name}. ¿Trajiste la llave? ${name} miró su mano. ¿Qué llave?`
          : `Página ${i + 1} de demostración. Aquí continúa la aventura de ${name}.`,
    textEn:
      i === 0
        ? `That morning, ${name} found a tiny door behind the wardrobe. And the door… was coughing.`
        : i === 1
          ? `"Achoo!" said the door. "Sorry. I have been waiting a hundred years for you, ${name}. Did you bring the key?" ${name} looked down. What key?`
          : `Demo page ${i + 1}. The adventure of ${name} continues here.`,
    scene: `Demo scene ${i + 1}`,
  }));
  return {
    titleEs: `${name} y la puerta que tosía`,
    titleEn: `${name} and the Coughing Door`,
    characterSheet: "demo",
    supportingCast: "",
    coverScene: "demo cover",
    dedicationEs: `Para ${name}, con todo el amor de ${req.dedicationFrom.trim() || "tu familia"}.`,
    dedicationEn: `For ${name}, with all the love of ${req.dedicationFrom.trim() || "your family"}.`,
    pages,
    mock: true,
  };
}
