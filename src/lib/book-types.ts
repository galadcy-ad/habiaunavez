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
  /** Vacío mientras el libro no está pagado: las páginas se escriben después del pago. */
  pages: BookPage[];
  /** Plan de la historia, para escribir las páginas después. Nunca se envía al navegador. */
  outline?: string;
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
export const PREVIEW_PAGES = 0;
/** De esas páginas de muestra, cuántas se ilustran antes del pago (más la portada). */
export const PREVIEW_ART_PAGES = 0;
/** ¿Se ilustra la portada real antes del pago? Si no, el checkout muestra una portada básica. */
export const PREVIEW_COVER = true;
/** Todas las historias tienen el mismo número de páginas. */
export const BOOK_PAGES = 15;
/** Horas que un libro sin pagar queda reservado. */
export const HOLD_HOURS = 4;

export function pageCountForAge(_ageRange: string): number {
  return BOOK_PAGES;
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
  /** true si el video del cuento está pagado. */
  video?: boolean;
  /** true si las canciones del cuento están pagadas. */
  songs?: boolean;
  /** Solo en pedidos sin pagar: hasta cuándo queda reservado el libro (ISO). */
  expiresAt?: string;
  /** true si la reserva venció: el libro no se muestra hasta que se pague o se dé más tiempo. */
  expired?: boolean;
}

export interface CreateOrderRequest {
  email: string;
  /** WhatsApp o teléfono que la persona escribió en el quiz. */
  phone?: string;
  extras: string[];
  story: StoryRequest;
}

/** Resumen de un pedido para la página interna de pedidos. */
export interface OrderSummary {
  orderId: string;
  createdAt: string;
  email: string;
  childName: string;
  title: string;
  paid: boolean;
  extras: string[];
  paidExtras: string[];
  pages: number;
  imagesReady: number;
  transaction: string;
  /** Hasta cuándo queda reservado un pedido sin pagar (ISO). */
  expiresAt: string;
  phone: string;
  /** Lo que la persona escribió sobre el niño en el quiz. */
  personality: string;
  /** Costo del cuento (Claude) y de las imágenes (Gemini, estimado) en USD. */
  costClaudeUsd: number;
  costGeminiUsd: number;
}

/** Estado del video del cuento para el navegador. */
export interface VideoStatus {
  state: "none" | "working" | "done" | "error";
  /** Avance de 0 a 100. */
  progress: number;
  url?: string;
}

export interface SongItem {
  style: string;
  title: string;
  url: string;
}

export interface SongsStatus {
  state: "none" | "working" | "done" | "error";
  songs: SongItem[];
}
