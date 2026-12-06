import type { ExtraCharacter } from "./funnel-data";

/** Respuestas del quiz que el servidor necesita para escribir el cuento. */
export interface StoryRequest {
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
  dedicationFrom: string;
  extraCharacters: ExtraCharacter[];
}

export interface BookPage {
  textEs: string;
  textEn: string;
  /** Descripción de la escena para el ilustrador, en inglés. */
  scene: string;
}

export interface Book {
  titleEs: string;
  titleEn: string;
  /** Ficha visual fija del protagonista, en inglés. */
  characterSheet: string;
  /** Ficha visual de los personajes secundarios que se repiten, en inglés. */
  supportingCast: string;
  coverScene: string;
  dedicationEs: string;
  dedicationEn: string;
  pages: BookPage[];
  /** true cuando faltan claves de IA y el contenido es de demostración. */
  mock?: boolean;
}

export interface ImageRequest {
  /**
   * cover y page ilustran el cuento; coloring convierte una ilustración (reference)
   * en dibujo para colorear; asset crea una imagen suelta para la interfaz.
   */
  kind: "cover" | "page" | "coloring" | "asset";
  scene: string;
  characterSheet: string;
  supportingCast: string;
  /** Portada ya generada (data URL) para mantener al mismo personaje. */
  reference?: string;
}

export interface ImageResponse {
  image: string;
  mock?: boolean;
}

/** Cuántas páginas se muestran gratis antes de la compra. */
export const PREVIEW_PAGES = 2;

export function pageCountForAge(ageRange: string): number {
  if (ageRange === "8-10") return 16;
  if (ageRange === "6-7") return 14;
  return 12;
}

/** Pedido tal como lo recibe el navegador. */
export interface OrderView {
  orderId: string;
  email: string;
  extras: string[];
  paid: boolean;
  /** true si la versión para colorear está pagada. */
  coloring: boolean;
  book: Book;
  images: Record<string, string>;
}

export interface CreateOrderRequest {
  email: string;
  extras: string[];
  story: StoryRequest;
}
