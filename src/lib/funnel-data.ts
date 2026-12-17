import charBoy from "@/assets/char-boy.png";
import charGirl from "@/assets/char-girl.png";
import moralFaith from "@/assets/moral-faith.webp";
import moralFriendship from "@/assets/moral-friendship.webp";
import moralHero from "@/assets/moral-hero.webp";
import moralObedience from "@/assets/moral-obedience.webp";
import sceneChristmas from "@/assets/scene-christmas.png";
import sceneFarm from "@/assets/scene-farm.png";
import sceneForest from "@/assets/scene-forest.png";
import sceneKingdom from "@/assets/scene-kingdom.png";
import sceneOcean from "@/assets/scene-ocean.png";
import skinDark from "@/assets/skin-dark.png";
import skinLight from "@/assets/skin-light.png";
import skinMedium from "@/assets/skin-medium.png";
import kidBookTomas from "@/assets/kid-book-tomas.jpg";
import kidBookJose from "@/assets/kid-book-jose.jpg";
import kidBookSelena from "@/assets/kid-book-selena.jpg";
import { offerPriceUsd } from "./checkout-config";

export type FunnelScreen =
  | "intro"
  | "social"
  | "step-1"
  | "step-2"
  | "step-3"
  | "step-4"
  | "step-5"
  | "step-6"
  | "fb-face"
  | "step-7"
  | "step-8"
  | "fb-adventure"
  | "step-9"
  | "theme"
  | "step-10"
  | "fb-final"
  | "step-11"
  | "extra-chars"
  | "loading"
  | "result"
  | "book"
  | "checkout"
  | "confirmed";

export interface FunnelState {
  childName: string;
  ageRange: string;
  gender: "nina" | "nino" | "";
  skinTone: string;
  hairColor: string;
  hairType: string;
  eyeColor: string;
  moral: string;
  scenario: string;
  customScenario: string;
  theme: string;
  personality: string;
  extraCharacters: ExtraCharacter[];
  email: string;
  /** WhatsApp escrito en el quiz. */
  phone: string;
  dedicationFrom: string;
  discountActivated: boolean;
  step11Extras: string[];
  checkoutBumps: string[];
}

export interface ExtraCharacter {
  name: string;
  relation: string;
  description: string;
}

export interface SavedOrder {
  id: string;
  createdAt: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  paymentMethod: "card" | "paypal";
  totalUsd: number;
  bookTitle: string;
  scenarioLabel: string;
  scenarioImage: string;
  state: FunnelState;
}

export const INITIAL_FUNNEL_STATE: FunnelState = {
  childName: "",
  ageRange: "",
  gender: "",
  skinTone: "",
  hairColor: "",
  hairType: "",
  eyeColor: "",
  moral: "",
  scenario: "",
  customScenario: "",
  theme: "",
  personality: "",
  extraCharacters: [],
  email: "",
  phone: "",
  dedicationFrom: "",
  discountActivated: false,
  step11Extras: [],
  checkoutBumps: [],
};

export const PRICING = {
  regularUsd: 19.99,
  christmasDiscountUsd: 14.12,
  promoUsd: 5.87,
} as const;

export const AGE_OPTIONS = [
  { id: "2-3", label: "2 – 3 años", hint: "Palabras simples" },
  { id: "4-5", label: "4 – 5 años", hint: "Frases cortas" },
  { id: "6-7", label: "6 – 7 años", hint: "Historias elaboradas" },
  { id: "8-10", label: "8 – 10 años", hint: "Aventuras completas" },
] as const;

export const GENDER_OPTIONS = [
  { id: "nina" as const, label: "Niña", image: charGirl },
  { id: "nino" as const, label: "Niño", image: charBoy },
] as const;

export const SKIN_TONE_OPTIONS = [
  { id: "clara", labelF: "CLARA", labelM: "CLARO", image: skinLight },
  { id: "morena", labelF: "MORENA", labelM: "MORENO", image: skinMedium },
  { id: "oscura", labelF: "OSCURA", labelM: "OSCURO", image: skinDark },
] as const;

export const HAIR_COLOR_OPTIONS = [
  { id: "rubio", label: "Rubio", swatch: "oklch(0.84 0.14 88)", accent: "oklch(0.75 0.14 80)" },
  { id: "castano", label: "Castaño", swatch: "oklch(0.46 0.09 55)", accent: "oklch(0.36 0.08 50)" },
  { id: "negro", label: "Negro", swatch: "oklch(0.24 0.015 260)", accent: "oklch(0.16 0.01 260)" },
  {
    id: "pelirrojo",
    label: "Pelirrojo",
    swatch: "oklch(0.58 0.17 42)",
    accent: "oklch(0.46 0.15 38)",
  },
] as const;

export const HAIR_TYPE_OPTIONS = [
  { id: "liso", label: "Liso", desc: "Suave y recto" },
  { id: "ondulado", label: "Ondulado", desc: "Ondas suaves" },
  { id: "rizado", label: "Rizado", desc: "Rizos definidos" },
  { id: "crespo", label: "Crespo", desc: "Volumen y textura natural" },
] as const;

export const EYE_COLOR_OPTIONS = [
  { id: "castanos", label: "Castaños", iris: "oklch(0.46 0.1 55)" },
  { id: "negros", label: "Negros", iris: "oklch(0.23 0.015 260)" },
  { id: "azules", label: "Azules", iris: "oklch(0.58 0.15 245)" },
  { id: "verdes", label: "Verdes", iris: "oklch(0.56 0.14 150)" },
] as const;

export const MORAL_OPTIONS = [
  {
    id: "heroe",
    label: "Fuerza / Héroe",
    desc: "Valentía para superar cualquier desafío",
    image: moralHero,
  },
  {
    id: "amistad",
    label: "Amistad",
    desc: "El valor de compartir y apoyarse",
    image: moralFriendship,
  },
  { id: "fe", label: "Fe", desc: "Creer y confiar con el corazón", image: moralFaith },
  {
    id: "obediencia",
    label: "Obediencia",
    desc: "Escuchar con amor y respeto",
    image: moralObedience,
  },
] as const;

export const SCENARIO_OPTIONS = [
  { id: "bosque-navideno", label: "Bosque Navideño", image: sceneChristmas },
  { id: "bosque-encantado", label: "Bosque Encantado", image: sceneForest },
  { id: "reino-encantado", label: "Reino Encantado", image: sceneKingdom },
  { id: "la-granjita", label: "La Granjita", image: sceneFarm },
  { id: "fondo-del-mar", label: "Fondo del Mar", image: sceneOcean },
] as const;

export const THEME_OPTIONS = [
  {
    id: "aventura",
    emoji: "🗺️",
    label: "Aventura",
    desc: "Un gran viaje lleno de retos y descubrimientos",
  },
  { id: "humor", emoji: "😂", label: "Divertida", desc: "Enredos, travesuras y muchas risas" },
  {
    id: "misterio",
    emoji: "🔍",
    label: "Misterio",
    desc: "Pistas, secretos y un enigma por resolver",
  },
  { id: "magia", emoji: "✨", label: "Magia", desc: "Hechizos, criaturas fantásticas y deseos" },
  {
    id: "ternura",
    emoji: "🌙",
    label: "Tierna para dormir",
    desc: "Una historia dulce y tranquila para soñar",
  },
  {
    id: "superheroes",
    emoji: "🦸",
    label: "Superpoderes",
    desc: "Descubre un poder especial y salva el día",
  },
] as const;

/**
 * La prueba social (testimonios y cifras) se muestra solo cuando sea real.
 * Mantener en false hasta tener testimonios reales de familias que recibieron su libro.
 */
export const SHOW_SOCIAL_PROOF = true;

/**
 * Los extras ya no se eligen en el quiz: todos llegan al pago con el precio del libro
 * y la versión para colorear se ofrece ahí como casilla opcional.
 */
export const QUIZ_EXTRAS_ENABLED = false;
/** Extra que se ofrece como casilla opcional en la página de pago. */
export const CHECKOUT_EXTRA_ID = "colorir";

export const STEP11_EXTRAS = [
  {
    id: "colorir",
    badge: "MÁS ELEGIDO",
    title: "Versión para Colorear",
    desc: "Las mismas escenas en trazos para que el niño pinte. Ideal para imprimir y jugar.",
    originalUsd: 9.9,
    priceUsd: 4.7,
    checkLabel: "Quiero la versión para colorear también",
  },
  {
    id: "extras-chars",
    title: "Hasta 2 personajes extra",
    desc: "Incluye a personas especiales (hermanos, abuelos o mascotas) en la historia e ilustraciones.",
    originalUsd: 8.9,
    priceUsd: 3.7,
    checkLabel: "Quiero agregar personas a la historia también",
  },
] as const;

export const CHECKOUT_BUMPS = [
  {
    id: "dos-libros-extra",
    title: "LLEVA DOS AL PRECIO DE UNO: +2 LIBROS EXTRA 100% PERSONALIZADOS",
    desc: "Crea dos aventuras adicionales para regalar o coleccionar en cualquier momento.",
    priceUsd: 9.9,
  },
  {
    id: "dos-canciones",
    title: "2 CANCIONES PERSONALIZADAS DE LA HISTORIA DE TU PEQUEÑO",
    desc: "Dos canciones originales con el nombre y la aventura de tu hijo(a) en MP3.",
    priceUsd: 11.9,
  },
  {
    id: "envio-whatsapp",
    title: "ENVÍO DIRECTO POR WHATSAPP",
    desc: "No te preocupes por buscar correos: enviamos todo tu material directo a tu WhatsApp.",
    priceUsd: 3.9,
  },
] as const;

export const SOCIAL_GALLERY = [
  { image: kidBookTomas, caption: "Tomás" },
  { image: kidBookJose, caption: "José" },
  { image: kidBookSelena, caption: "Selena" },
] as const;

/**
 * Bonus que se regalan con la compra. Con "url" se descargan desde el libro pagado;
 * sin "url" el comprador los pide por WhatsApp.
 */
export const CHECKOUT_BONUSES: readonly { title: string; url: string }[] = [
  {
    title: "40 actividades para estimular y conectar con {nombre}",
    url: "https://drive.google.com/file/d/1Wy8Skp5ZkkP2gECAyKVWA19gPF90-sR3/view",
  },
  {
    title: "28 manualidades con papel y cinta",
    url: "https://drive.google.com/file/d/11BrEza0u0liwgc5XPxf8rPxgTgeevlpX/view",
  },
  {
    title: "+100 experimentos científicos",
    url: "https://docs.google.com/document/d/1SkRYtkmknvkJofnAnq5i-lHAOj4MbWTG/view",
  },
];

/** Título de un bonus con el nombre del niño o niña. */
export function bonusTitle(title: string, childName: string): string {
  return title.replace("{nombre}", childName.trim() || "tu peque");
}

export const FREE_BONUSES = [
  { title: "+67 Libros Infantiles Clásicos", desc: "PDF bono con historias ilustradas listas" },
  { title: 'Certificado "Pequeño Lector"', desc: "Personalizado con el nombre del niño(a)" },
  { title: "10 Juegos Sin Celular", desc: "E-book bono para disfrutar lejos de las pantallas" },
] as const;

export const TESTIMONIALS = [
  {
    name: "Karla M.",
    meta: "Mamá de Lucas, 5 años",
    text: "Hice el cuento personalizado para mi hijo y cuando llegó quedé encantada. ¡Lo leemos cada noche!",
  },
  {
    name: "Carmen L.",
    meta: "Abuela de Mateo, 4 años",
    text: "Quería regalarle algo a mi nieto que no fuera solo un juguete más y encontré esto. ¡Me fascinó!",
  },
  {
    name: "Renata S.",
    meta: "Mamá de Valentina, 6 años",
    text: "¡Me encantó! Lograron dejarla idéntica a mi hija, hasta sus rizos. ¡Un recuerdo perfecto!",
  },
] as const;

export function formatUsd(amount: number): string {
  return `$${amount.toFixed(2)} USD`;
}

export function calculateOrderTotals(
  discountActivated: boolean,
  step11Ids: readonly string[],
  checkoutBumpIds: readonly string[],
) {
  const baseUsd = PRICING.regularUsd;
  const discountUsd = discountActivated ? PRICING.christmasDiscountUsd : 0;
  const step11Usd = STEP11_EXTRAS.filter((e) => step11Ids.includes(e.id)).reduce(
    (sum, item) => sum + item.priceUsd,
    0,
  );
  const bumpsUsd = CHECKOUT_BUMPS.filter((b) => checkoutBumpIds.includes(b.id)).reduce(
    (sum, item) => sum + item.priceUsd,
    0,
  );
  // Con descuento se cobra una oferta de Hotmart: el total mostrado es el de esa oferta.
  const offerUsd =
    discountActivated && checkoutBumpIds.length === 0 ? offerPriceUsd(step11Ids) : undefined;
  const totalUsd = offerUsd ?? Number((baseUsd - discountUsd + step11Usd + bumpsUsd).toFixed(2));
  return {
    baseUsd,
    discountUsd,
    step11Usd: Number(step11Usd.toFixed(2)),
    bumpsUsd: Number(bumpsUsd.toFixed(2)),
    totalUsd,
  };
}

export function getScenarioVisual(scenarioId: string, customScenario: string) {
  const found = SCENARIO_OPTIONS.find((s) => s.id === scenarioId);
  if (found) return { label: found.label, image: found.image };
  return { label: customScenario.trim() || "Mundo Mágico", image: sceneForest };
}

const ORDERS_STORAGE_KEY = "habia_una_vez_orders_v1";

export function loadSavedOrders(): SavedOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedOrder[]) : [];
  } catch {
    return [];
  }
}

export function saveOrderRecord(order: SavedOrder): void {
  if (typeof window === "undefined") return;
  const existing = loadSavedOrders();
  window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify([order, ...existing]));
}
