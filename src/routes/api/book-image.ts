import { createFileRoute } from "@tanstack/react-router";
import { hasBetaAccess } from "@/server/access";
import { ensureBookImage } from "@/server/book-images";
import { canAccessImage, getOrder } from "@/server/orders";

/** Ilustra una página del libro de un pedido y la deja guardada. */
export const Route = createFileRoute("/api/book-image")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = (await request.json()) as { orderId?: string; key?: string };
          const key = String(body?.key ?? "");
          const order = await getOrder(String(body?.orderId ?? ""));
          if (!order) return Response.json({ error: "order_not_found" }, { status: 404 });
          if (!canAccessImage(order, key, hasBetaAccess(request))) {
            return Response.json({ error: "payment_required" }, { status: 402 });
          }

          const url = await ensureBookImage(order, key);
          if (!url) return Response.json({ error: "not_ready" }, { status: 409 });
          return Response.json({ image: url });
        } catch (error) {
          console.error("book image failed", error);
          return Response.json(
            { error: "image_failed", reason: failureReason(error) },
            { status: 502 },
          );
        }
      },
    },
  },
});

/** Código corto del motivo del fallo, sin datos sensibles, para diagnosticar. */
function failureReason(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  const api = /image_api_(\d+): ([\s\S]*)/.exec(message);
  if (api) {
    const status = /"status":\s*"([A-Z_]+)"/.exec(api[2] ?? "")?.[1] ?? "";
    const text = /"message":\s*"([^"]{0,400})/.exec(api[2] ?? "")?.[1] ?? "";
    return `ia-${api[1]} ${status} ${text}`.trim();
  }
  if (/image_missing/.test(message)) return "ia-sin-imagen";
  if (/blob|redis|upstash|kv/i.test(message)) return "almacenamiento";
  return "interno";
}
