import { createFileRoute } from "@tanstack/react-router";
import { hasBetaAccess } from "@/server/access";
import { entitlement, finishStory, getOrder, toOrderView } from "@/server/orders";

/** Escribe las páginas de un libro ya pagado (antes del pago solo existe la portada). */
export const Route = createFileRoute("/api/story-finish")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = (await request.json()) as { orderId?: string };
          const beta = hasBetaAccess(request);
          const order = await getOrder(String(body?.orderId ?? ""));
          if (!order) return Response.json({ error: "not_found" }, { status: 404 });
          if (!entitlement(order, beta).paid) {
            return Response.json({ error: "payment_required" }, { status: 402 });
          }
          const finished = await finishStory(order.id);
          if (!finished || finished.book.pages.length === 0) {
            return Response.json({ error: "story_pending", reason: "tiempo" }, { status: 503 });
          }
          return Response.json(await toOrderView(finished, beta));
        } catch (error) {
          console.error("story finish failed", error);
          return Response.json({ error: "story_failed", reason: "ia" }, { status: 502 });
        }
      },
    },
  },
});
