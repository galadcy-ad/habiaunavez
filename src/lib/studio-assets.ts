/**
 * Imágenes de la interfaz del quiz (opciones de cabello, ojos, escenarios y extras).
 * Se generan una sola vez desde /estudio y luego se guardan en src/assets.
 */
export interface StudioAsset {
  file: string;
  label: string;
  prompt: string;
}

const BACKDROP = "Plain soft cream backdrop with a few gentle out-of-focus peach and mint lights.";

const HAIR_COLORS = [
  { id: "rubio", label: "Rubio", en: "golden blonde" },
  { id: "castano", label: "Castaño", en: "chestnut brown" },
  { id: "negro", label: "Negro", en: "jet black" },
  { id: "pelirrojo", label: "Pelirrojo", en: "copper red" },
];

const KIDS = [
  {
    id: "nina",
    label: "niña",
    en: "a cheerful 5-year-old girl with shoulder-length hair and a small star hair clip, wearing a soft yellow top",
  },
  {
    id: "nino",
    label: "niño",
    en: "a cheerful 5-year-old boy with short tousled hair, wearing a soft teal t-shirt",
  },
];

const HAIR_TYPES = [
  { id: "liso", label: "Liso", en: "sleek, straight, shiny hair" },
  { id: "rizado", label: "Rizado", en: "bouncy, well-defined curls" },
  { id: "crespo", label: "Afro", en: "full, round afro-textured coily hair" },
];

const EYES = [
  { id: "castanos", label: "Castaños", en: "warm hazel-brown" },
  { id: "negros", label: "Negros", en: "very dark brown, almost black" },
  { id: "azules", label: "Azules", en: "bright sky blue" },
  { id: "verdes", label: "Verdes", en: "vivid emerald green" },
];

const SCENES = [
  {
    id: "christmas",
    label: "Bosque Navideño",
    en: "a snowy pine forest at dusk with a cozy cabin, strings of warm lights between the trees, a decorated tree and softly falling snow",
  },
  {
    id: "forest",
    label: "Bosque Encantado",
    en: "an enchanted forest with giant glowing mushrooms, fireflies, a winding path and a tiny door in a tree trunk",
  },
  {
    id: "kingdom",
    label: "Reino Encantado",
    en: "a fairytale kingdom with a tall castle on a hill, colorful banners, a stone bridge and a waterfall under a pink sunrise",
  },
  {
    id: "farm",
    label: "La Granjita",
    en: "a cheerful little farm with a red barn, a windmill, sunflowers, and a friendly cow, hen and piglet in the foreground",
  },
  {
    id: "ocean",
    label: "Fondo del Mar",
    en: "a magical underwater world with a coral city, rays of sunlight, a smiling turtle and schools of colorful fish",
  },
];

export const STUDIO_ASSETS: StudioAsset[] = [
  ...KIDS.flatMap((kid) =>
    HAIR_COLORS.map((hair) => ({
      file: `hair-color-${hair.id}-${kid.id}.jpg`,
      label: `Cabello ${hair.label} (${kid.label})`,
      prompt: `Head-and-shoulders portrait of ${kid.en}, with ${hair.en} hair, smiling warmly, turned slightly to one side. ${BACKDROP}`,
    })),
  ),
  ...HAIR_TYPES.map((type) => ({
    file: `hair-type-${type.id}.jpg`,
    label: `Tipo de cabello ${type.label}`,
    prompt: `Close-up of the top and side of a child's head seen from slightly behind, showing only the hair: ${type.en}, dark brown. No face visible. ${BACKDROP}`,
  })),
  ...EYES.map((eye) => ({
    file: `eye-${eye.id}.jpg`,
    label: `Ojos ${eye.label}`,
    prompt: `Extreme close-up of one large, friendly, sparkling child's eye with a ${eye.en} iris, long lashes and a soft eyebrow, with a bright highlight. Warm skin tone around it.`,
  })),
  ...SCENES.map((scene) => ({
    file: `scene-${scene.id}.jpg`,
    label: `Escenario ${scene.label}`,
    prompt: `Wide establishing shot with no people: ${scene.en}.`,
  })),
  {
    file: "extra-coloring.jpg",
    label: "Extra: versión para colorear",
    prompt:
      "A child's hands coloring a black-outline coloring page of a little adventurer and a puppy with bright crayons on a wooden table, half of the drawing already colored, crayons scattered around.",
  },
  {
    file: "extra-characters.jpg",
    label: "Extra: personajes extra",
    prompt:
      "A happy group walking together through a sunny meadow: a small child in the middle holding hands with a smiling grandmother and an older brother, with a playful puppy running beside them.",
  },
];
