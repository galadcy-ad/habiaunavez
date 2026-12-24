import { createFileRoute } from "@tanstack/react-router";
import { waitUntil } from "@vercel/functions";
import { hasBetaAccess } from "@/server/access";
import {
  advanceVideo,
  hasVideo,
  kickVideo,
  queueVideo,
  stepSignature,
  videoStatus,
} from "@/server/book-video";
import { getOrder } from "@/server/orders";

/**
 * Video del cuento. El navegador consulta el avance; el servidor se llama a sí
 * mismo (con firma) para seguir armando el video paso a paso.
 */
export const Route = createFileRoute("/api/video")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const id = typeof body["orderId"] === "string" ? body["orderId"] : "";
        if (!/^[a-f0-9]{24}$/.test(id)) {
          return Response.json({ error: "bad_order" }, { status: 400 });
        }
        const origin = new URL(request.url).origin;

        // Paso interno: trabaja y, si falta, encadena el siguiente.
        if (typeof body["step"] === "string") {
          if (body["step"] !== stepSignature(id)) {
            return Response.json({ error: "forbidden" }, { status: 403 });
          }
          waitUntil(
            advanceVideo(id, origin).then((more) => (more ? kickVideo(id, origin) : undefined)),
          );
          return Response.json({ ok: true });
        }

        const order = await getOrder(id);
        if (!order) return Response.json({ error: "not_found" }, { status: 404 });
        const beta = hasBetaAccess(request);

        // Uso interno: crear el video de un pedido (o una prueba con pocas páginas).
        if (beta && body["start"] === true) {
          const maxPages = typeof body["maxPages"] === "number" ? body["maxPages"] : undefined;
          await queueVideo(id, maxPages, body["restart"] === true);
          waitUntil(kickVideo(id, origin));
          return Response.json({ ok: true, ...(await videoStatus(id)) });
        }

        if (!hasVideo(order) && !beta) return Response.json({ state: "none", progress: 0 });
        let status = await videoStatus(id);
        // Pagado y sin empezar, o detenido a medias: se pone en marcha de nuevo.
        if (hasVideo(order) && (status.state === "none" || status.state === "error")) {
          await queueVideo(id);
          waitUntil(kickVideo(id, origin));
          status = await videoStatus(id);
        } else if (status.stale) {
          waitUntil(kickVideo(id, origin));
        }
        const { stale: _stale, ...view } = status;
        return Response.json(view);
      },
    },
  },
});
