import type { OrderSummary } from "./book-types";

const SITE = "https://habiaunavez.myri3.com";

/** Mensaje de recuperación para quien creó su libro y no pagó, con sus propias palabras. */
export function recoveryMessage(
  order: Pick<OrderSummary, "orderId" | "childName" | "title" | "personality">,
): string {
  const name = order.childName.trim() || "tu peque";
  const words = order.personality.replace(/\s+/g, " ").trim().slice(0, 220);
  const link = `${SITE}/pago?pedido=${order.orderId}`;
  return [
    `Hola, soy Angelo de Había una vez 👋 Creaste el cuento «${order.title}».`,
    words
      ? `Me quedé con lo que nos contaste de ${name}: "${words}". Todo eso ya está guardado para su historia.`
      : `Ya está guardado con el nombre de ${name} y tu dedicatoria.`,
    `Solo falta un paso para que lo reciba: ${link}`,
    "Es un libro digital en PDF, llega al momento y lo puedes imprimir. ¿Te ayudo con algo?",
  ].join(" ");
}

/**
 * Número para wa.me: solo dígitos y con código de país. Vacío si la persona no
 * escribió el código de país y no se puede deducir.
 */
export function whatsappNumber(phone: string): string {
  const raw = phone.trim();
  const digits = raw.replace(/\D/g, "");
  if (raw.startsWith("+") && digits.length >= 10) return digits;
  // Ecuador: 09XXXXXXXX
  if (/^09\d{8}$/.test(digits)) return `593${digits.slice(1)}`;
  if (digits.length >= 11) return digits;
  return "";
}

/** Enlace que abre WhatsApp con el mensaje ya escrito (sin número, deja elegir el contacto). */
export function recoveryLink(order: OrderSummary): string {
  const number = whatsappNumber(order.phone);
  const text = encodeURIComponent(recoveryMessage(order));
  return number ? `https://wa.me/${number}?text=${text}` : `https://wa.me/?text=${text}`;
}
