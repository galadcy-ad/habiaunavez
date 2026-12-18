import type { OrderSummary } from "./book-types";

const SITE = "https://habiaunavez.myri3.com";

/** Mensaje de recuperación para quien creó su libro y no pagó, con sus propias palabras. */
export function recoveryMessage(
  order: Pick<OrderSummary, "orderId" | "childName" | "title" | "personality">,
): string {
  const name = order.childName.trim() || "tu peque";
  const link = `${SITE}/pago?pedido=${order.orderId}`;
  return [
    `¡Hola! 🎄 El libro «${order.title}» ya está listo y reservado para ${name}.`,
    `Imagina su carita cuando vea su nombre en la portada 🥹`,
    `La reserva vence pronto, termínalo aquí: ${link}`,
  ].join("\n");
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
