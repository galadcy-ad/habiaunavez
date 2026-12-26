/**
 * Configuración del checkout de Hotmart.
 * Un solo producto con varias ofertas: la oferta define qué extras quedan pagados.
 */
export const HOTMART_CHECKOUT_URL = "https://pay.hotmart.com/J108816268A";

export const COLORING_EXTRA_ID = "colorir";
/** false: la casilla de colorear ya no sale en /pago; es un order bump de Hotmart. */
export const CHECKOUT_PAGE_BUMP: boolean = false;
/** true: /pago muestra el checkout completo de Hotmart, que sí incluye el order bump. */
export const HOTMART_FULL_CHECKOUT: boolean = true;
/** Upsell: derecho a crear un segundo libro para otro niño. */
export const SECOND_BOOK_EXTRA_ID = "segundo-libro";

/**
 * Productos de Hotmart que se venden como order bump o upsell del libro.
 * Cada compra de uno de ellos suma su extra al pedido del libro.
 */
/** Upsell: video animado y narrado del cuento. */
export const VIDEO_EXTRA_ID = "video";
export const VIDEO_PRICE_USD = 19.99;
/**
 * Oferta de Hotmart del video (código de oferta y enlace del producto). Mientras
 * el código esté vacío, la oferta del video no se muestra a nadie.
 */
export const VIDEO_OFFER_CODE = "vu3euhtl";
export const VIDEO_CHECKOUT_URL = "https://pay.hotmart.com/I109162352X";

/** Order bump: dos canciones del cuento (alegre y de cuna). */
export const SONGS_EXTRA_ID = "canciones";

export const HOTMART_ADDON_PRODUCTS: Record<string, string> = {
  "9333339": COLORING_EXTRA_ID, // Versión para colorear, US$3,90
  "9333358": SECOND_BOOK_EXTRA_ID, // Segundo libro personalizado, US$3,97
  "9403462": VIDEO_EXTRA_ID, // Video del cuento personalizado, US$19,99
  "9425382": SONGS_EXTRA_ID, // Canciones del cuento, US$4,90
};
export const CHARACTERS_EXTRA_ID = "extras-chars";

/**
 * Código de oferta de Hotmart para cada combinación de extras.
 * La clave son los extras ordenados y unidos con "+". Mientras una combinación
 * no tenga código, ese extra no se ofrece en el quiz.
 */
export const HOTMART_OFFERS: Record<string, string> = {
  "": "m18iuvt1", // solo el libro, US$5,87
  colorir: "kzx3zkp9", // libro + colorear, US$10,57
  "extras-chars": "i9343ocw", // libro + personajes extra, US$9,57
  "colorir+extras-chars": "le7wsmog", // libro + ambos, US$14,27
};

export function offerKey(extras: readonly string[]): string {
  return [...extras].sort().join("+");
}

/** Extras que se pueden vender hoy: los que tienen oferta creada en Hotmart. */
export function isExtraAvailable(extraId: string): boolean {
  return Boolean(HOTMART_OFFERS[extraId]);
}

/** Extras que quedan pagados con un código de oferta. Sin coincidencia: solo el libro. */
export function extrasForOffer(offerCode: string | undefined): string[] {
  if (!offerCode) return [];
  const match = Object.entries(HOTMART_OFFERS).find(([, code]) => code && code === offerCode);
  return match ? match[0].split("+").filter(Boolean) : [];
}

export function buildCheckoutUrl(
  orderId: string,
  email: string,
  extras: readonly string[],
): string {
  const url = new URL(HOTMART_CHECKOUT_URL);
  const offer = HOTMART_OFFERS[offerKey(extras)];
  if (offer) url.searchParams.set("off", offer);
  url.searchParams.set("checkoutMode", "10");
  url.searchParams.set("sck", orderId);
  if (email) url.searchParams.set("email", email);
  return url.toString();
}

/** Precio en dólares de cada oferta de Hotmart, para medir la compra en el píxel. */
const OFFER_PRICE_USD: Record<string, number> = {
  "": 5.87,
  colorir: 10.57,
  "extras-chars": 9.57,
  "colorir+extras-chars": 14.27,
};

export function orderPriceUsd(extras: readonly string[]): number {
  return OFFER_PRICE_USD[offerKey(extras)] ?? 5.87;
}

/** Precio de la oferta para una combinación de extras, si existe esa oferta. */
export function offerPriceUsd(extras: readonly string[]): number | undefined {
  return OFFER_PRICE_USD[offerKey(extras)];
}
