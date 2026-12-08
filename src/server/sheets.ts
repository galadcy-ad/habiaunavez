import { orderPriceUsd } from "@/lib/checkout-config";
import type { Order, OrderCosts } from "./orders";

export type SheetTab = "Compras" | "Libros creados";

/** Fila que se envía a Google Sheets: las respuestas del quiz y el estado del pedido. */
function costFields(costs: OrderCosts): Record<string, number> {
  return {
    "Imágenes creadas": costs.images,
    "Costo Claude USD": costs.claudeUsd,
    "Costo Gemini USD": costs.geminiUsd,
  };
}

function toRow(order: Order, paid: boolean, costs: OrderCosts): Record<string, string | number> {
  const r = order.request;
  const extras = paid ? order.paidExtras : order.extras;
  return {
    Fecha: new Date().toLocaleString("es-EC", { timeZone: "America/Guayaquil" }),
    Pedido: order.id,
    Correo: order.email,
    Teléfono: order.phone || order.buyerPhone || "",
    "Nombre del niño": r.childName,
    Edad: r.ageRange,
    Género: r.gender,
    Piel: r.skinTone,
    "Color de cabello": r.hairColor,
    "Tipo de cabello": r.hairType,
    Ojos: r.eyeColor,
    Enseñanza: r.moral,
    Escenario: r.customScenario || r.scenario,
    Temática: r.theme,
    Personalidad: r.personality,
    "Dedicatoria de": r.dedicationFrom,
    "Personajes extra": r.extraCharacters.map((c) => JSON.stringify(c)).join(" | "),
    Extras: extras.join(", "),
    "Título del libro": order.book.titleEs,
    "Precio USD": orderPriceUsd(extras),
    Transacción: order.transaction ?? "",
    ...costFields(costs),
  };
}

/** Envía una fila de ejemplo y devuelve lo que respondió la hoja (para la página de pruebas). */
export async function sendTestRow(): Promise<{ ok: boolean; detail: string }> {
  const url = process.env["SHEETS_WEBHOOK_URL"];
  if (!url) return { ok: false, detail: "Falta la variable SHEETS_WEBHOOK_URL en Vercel." };
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tab: "Libros creados",
        row: {
          Fecha: new Date().toLocaleString("es-EC", { timeZone: "America/Guayaquil" }),
          Pedido: "PRUEBA",
          Correo: "prueba@ejemplo.com",
          "Nombre del niño": "Fila de prueba (puedes borrarla)",
        },
      }),
      signal: AbortSignal.timeout(15000),
    });
    const text = (await response.text())
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    return {
      ok: response.ok && text.startsWith("ok"),
      detail: `${response.status}: ${text.slice(0, 300)}`,
    };
  } catch (error) {
    return { ok: false, detail: String(error) };
  }
}

/**
 * Agrega una fila a la hoja de Google (si está configurada). Nunca interrumpe
 * el pedido: si la hoja falla o tarda, se sigue sin ella.
 */
export async function sendToSheet(tab: SheetTab, order: Order, costs: OrderCosts): Promise<void> {
  const url = process.env["SHEETS_WEBHOOK_URL"];
  if (!url) return;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tab, row: toRow(order, tab === "Compras", costs) }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (error) {
    console.error("sheet failed", error);
  }
}

/**
 * Actualiza la fila de un pedido ya anotado (la busca por el número de pedido): los
 * costos y, si se pide, el correo y el teléfono que llegaron con el pago.
 * Requiere la versión 2 del script de la hoja; la versión anterior ignora este aviso.
 */
export async function updateSheetRow(
  order: Order,
  costs: OrderCosts,
  tabs: SheetTab[] = order.paid ? ["Libros creados", "Compras"] : ["Libros creados"],
  withContact = false,
): Promise<void> {
  const url = process.env["SHEETS_WEBHOOK_URL"];
  if (!url) return;
  const contact: Record<string, string> = {};
  if (withContact && order.email) contact["Correo"] = order.email;
  if (withContact && (order.phone || order.buyerPhone)) {
    contact["Teléfono"] = order.phone || order.buyerPhone || "";
  }
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tabs, key: order.id, update: { ...contact, ...costFields(costs) } }),
      signal: AbortSignal.timeout(5000),
    });
  } catch (error) {
    console.error("sheet update failed", error);
  }
}
