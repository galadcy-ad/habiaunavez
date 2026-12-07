/** WhatsApp de atención (Ecuador). */
export const WHATSAPP_NUMBER = "593983819271";
export const WHATSAPP_DISPLAY = "098 381 9271";

export function whatsappUrl(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

/** Texto de cuánto falta para una fecha, por ejemplo "3 h 20 min". */
export function timeLeft(iso: string | undefined): string {
  if (!iso) return "";
  const minutes = Math.floor((new Date(iso).getTime() - Date.now()) / 60000);
  if (minutes <= 0) return "";
  const hours = Math.floor(minutes / 60);
  return hours > 0 ? `${hours} h ${minutes % 60} min` : `${minutes} min`;
}
