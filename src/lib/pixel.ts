/** Píxel de Meta. Solo se envían eventos de navegación y compra, nunca datos del niño o niña. */
export const META_PIXEL_ID = "1699659008174385";

/** Código base del píxel: se inserta en el <head> y registra PageView. */
export const META_PIXEL_SNIPPET = `!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${META_PIXEL_ID}');fbq('track','PageView');`;

type PixelParams = Record<string, string | number | string[]>;

export function trackPixel(event: string, params?: PixelParams, eventId?: string): void {
  if (typeof window === "undefined") return;
  const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
  if (!fbq) return;
  if (eventId) fbq("track", event, params ?? {}, { eventID: eventId });
  else fbq("track", event, params ?? {});
}

/** Evento propio (no estándar), para medir respuestas del cuestionario. */
export function trackPixelCustom(event: string, params?: PixelParams): void {
  if (typeof window === "undefined") return;
  const fbq = (window as unknown as { fbq?: (...args: unknown[]) => void }).fbq;
  if (fbq) fbq("trackCustom", event, params ?? {});
}

/** Dispara el evento una sola vez por navegador para esa clave (evita compras duplicadas). */
export function trackPixelOnce(key: string, event: string, params?: PixelParams): void {
  if (typeof window === "undefined") return;
  const storageKey = `habia_px_${key}`;
  try {
    if (window.localStorage.getItem(storageKey)) return;
    window.localStorage.setItem(storageKey, "1");
  } catch {
    // Sin almacenamiento: se envía igual.
  }
  trackPixel(event, params, key);
}
