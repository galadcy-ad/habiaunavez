import { timingSafeEqual } from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { waitUntil } from "@vercel/functions";
import { extrasForOffer, HOTMART_ADDON_PRODUCTS, VIDEO_EXTRA_ID } from "@/lib/checkout-config";
import { completeBook } from "@/server/book-images";
import { kickVideo, queueVideo } from "@/server/book-video";
import { kickSongs } from "@/server/song";
import { normalizePhone, recordAddon, recordPayment, revokePayment } from "@/server/orders";

const APPROVED_EVENTS = new Set(["PURCHASE_APPROVED", "PURCHASE_COMPLETE"]);
const REVOKED_EVENTS = new Set(["PURCHASE_REFUNDED", "PURCHASE_CHARGEBACK"]);

type Json = Record<string, unknown>;

function asObject(value: unknown): Json {
  return value && typeof value === "object" ? (value as Json) : {};
}

function asString(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

function sameToken(received: string, expected: string): boolean {
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Recibe los avisos de compra de Hotmart y libera (o retira) el libro del pedido. */
export const Route = createFileRoute("/api/hotmart/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const expected = process.env["HOTMART_HOTTOK"];
        if (!expected) return Response.json({ error: "not_configured" }, { status: 503 });

        let payload: Json;
        try {
          payload = asObject(await request.json());
        } catch {
          return Response.json({ error: "bad_json" }, { status: 400 });
        }
        const token = request.headers.get("x-hotmart-hottok") ?? asString(payload["hottok"]);
        if (!sameToken(token, expected)) {
          return Response.json({ error: "invalid_token" }, { status: 401 });
        }

        const event = asString(payload["event"]);
        const data = asObject(payload["data"]);
        const purchase = asObject(data["purchase"]);
        const buyer = asObject(data["buyer"]);
        const buyerEmail = asString(buyer["email"]);
        // Hotmart envía el teléfono del checkout con o sin el código de país por separado.
        const buyerPhone = normalizePhone(
          (asString(buyer["checkout_phone_code"])
            ? "+" + asString(buyer["checkout_phone_code"])
            : "") + (asString(buyer["checkout_phone"]) || asString(buyer["phone"])),
        );
        const transaction = asString(purchase["transaction"]);
        const productId = asString(asObject(data["product"])["id"]);

        const expectedProduct = process.env["HOTMART_PRODUCT_ID"];
        const addonExtra = HOTMART_ADDON_PRODUCTS[productId];
        if (expectedProduct && productId && productId !== expectedProduct && !addonExtra) {
          return Response.json({ ok: true, ignored: "other_product" });
        }

        try {
          if (APPROVED_EVENTS.has(event) && addonExtra) {
            const orderId = asString(asObject(purchase["origin"])["sck"]) || undefined;
            const paidOrderId = await recordAddon(orderId, buyerEmail, addonExtra);
            // Con el libro ya pagado, se crean las páginas para colorear en el servidor.
            if (paidOrderId && addonExtra === VIDEO_EXTRA_ID) {
              // El video se arma por pasos en llamadas propias del servidor.
              await queueVideo(paidOrderId);
              const origin = new URL(request.url).origin;
              waitUntil(completeBook(paidOrderId).then(() => kickVideo(paidOrderId, origin)));
            } else if (paidOrderId) {
              // Las canciones necesitan el cuento escrito: se piden al terminar el libro.
              const origin = new URL(request.url).origin;
              waitUntil(completeBook(paidOrderId).then(() => kickSongs(paidOrderId, origin)));
            }
            return Response.json({
              ok: true,
              result: paidOrderId ? "addon_matched" : "addon_pending",
            });
          }
          if (APPROVED_EVENTS.has(event)) {
            const orderId = asString(asObject(purchase["origin"])["sck"]) || undefined;
            const offerCode = asString(asObject(purchase["offer"])["code"]) || undefined;
            const result = await recordPayment(orderId, buyerEmail, {
              transaction,
              paidExtras: extrasForOffer(offerCode),
              ...(buyerPhone ? { buyerPhone } : {}),
            });
            // El libro se termina en el servidor apenas se aprueba el pago: no depende
            // de que el comprador vuelva a la página (PSE, Pix o cerrar la pestaña).
            if (result.orderId) {
              const paidId = result.orderId;
              const origin = new URL(request.url).origin;
              // Si el order bump de canciones llegó antes que este aviso, se crean ahora.
              waitUntil(completeBook(paidId).then(() => kickSongs(paidId, origin)));
            }
            return Response.json({ ok: true, result: result.status });
          }
          if (REVOKED_EVENTS.has(event)) {
            await revokePayment(transaction, buyerEmail);
            return Response.json({ ok: true, result: "revoked" });
          }
          return Response.json({ ok: true, ignored: event });
        } catch (error) {
          console.error("hotmart webhook failed", error);
          // Un error 500 hace que Hotmart reintente el aviso más tarde.
          return Response.json({ error: "processing_failed" }, { status: 500 });
        }
      },
    },
  },
});
