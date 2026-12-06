/**
 * Configuración del checkout de Hotmart.
 * Un solo producto con varias ofertas: la oferta define qué extras quedan pagados.
 */
export const HOTMART_CHECKOUT_URL = "https://pay.hotmart.com/J108816268A";

export const COLORING_EXTRA_ID = "colorir";
export const CHARACTERS_EXTRA_ID = "extras-chars";

/**
 * Código de oferta de Hotmart para cada combinación de extras.
 * La clave son los extras ordenados y unidos con "+". Mientras una combinación
 * no tenga código, ese extra no se ofrece en el quiz.
 */
export const HOTMART_OFFERS: Record<string, string> = {
  // "colorir": "",
  // "extras-chars": "",
  // "colorir+extras-chars": "",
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
  return match ? match[0].split("+") : [];
}

export function buildCheckoutUrl(orderId: string, email: string, extras: readonly string[]): string {
  const url = new URL(HOTMART_CHECKOUT_URL);
  const offer = HOTMART_OFFERS[offerKey(extras)];
  if (offer) url.searchParams.set("off", offer);
  url.searchParams.set("checkoutMode", "10");
  url.searchParams.set("sck", orderId);
  if (email) url.searchParams.set("email", email);
  return url.toString();
}
