import { createFileRoute } from "@tanstack/react-router";
import { hasBetaAccess } from "@/server/access";
import { claimPendingPayment, findOrdersByEmail, getOrder, toOrderView } from "@/server/orders";

/**
 * Devuelve los libros de una persona.
 * Por correo solo se entregan los ya pagados; por id de pedido (guardado en el
 * navegador donde se hizo el quiz) también el que aún espera el pago.
 */
export const Route = createFileRoute("/api/my-book")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = (await request.json()) as {
            orderId?: string;
            email?: string;
            claimOrderId?: string;
          };
          const beta = hasBetaAccess(request);

          if (body?.orderId) {
            const order = await getOrder(String(body.orderId));
            return Response.json({ orders: order ? [await toOrderView(order, beta)] : [] });
          }

          const email = String(body?.email ?? "").trim();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return Response.json({ error: "bad_email" }, { status: 400 });
          }
          if (body.claimOrderId) await claimPendingPayment(email, String(body.claimOrderId));
          const orders = (await findOrdersByEmail(email)).filter((order) => order.paid);
          return Response.json({
            orders: await Promise.all(orders.map((order) => toOrderView(order, false))),
          });
        } catch (error) {
          console.error("my-book lookup failed", error);
          return Response.json({ error: "lookup_failed" }, { status: 500 });
        }
      },
    },
  },
});
