import { recoveryMessage, whatsappNumber } from "@/lib/recovery";
import type { Order } from "./orders";

export type RecoveryEvent = "libro_creado" | "libro_pagado";

const SITE = "https://habiaunavez.myri3.com";

/**
 * Avisa a la herramienta de mensajes (GoHighLevel, Make, etc.) cuando alguien crea su libro
 * y cuando lo paga, para que esa herramienta envíe el WhatsApp de recuperación a los 15
 * minutos solo a quien no pagó. Se activa con la variable RECOVERY_WEBHOOK_URL.
 * Nunca interrumpe el pedido: si el aviso falla o tarda, se sigue sin él.
 */
export async function notifyRecovery(event: RecoveryEvent, order: Order): Promise<void> {
  const url = process.env["RECOVERY_WEBHOOK_URL"];
  if (!url) return;
  const phone = order.phone || order.buyerPhone || "";
  const summary = {
    orderId: order.id,
    childName: order.request.childName,
    title: order.book.titleEs,
    personality: order.request.personality,
  };
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        evento: event,
        pedido: order.id,
        telefono: phone,
        whatsapp: whatsappNumber(phone),
        correo: order.email,
        nombre: order.request.dedicationFrom,
        nino: order.request.childName,
        titulo: order.book.titleEs,
        enlace_pago: `${SITE}/pago?pedido=${order.id}`,
        mensaje: event === "libro_creado" ? recoveryMessage(summary) : "",
      }),
      signal: AbortSignal.timeout(4000),
    });
  } catch (error) {
    console.error("recovery hook failed", error);
  }
}
