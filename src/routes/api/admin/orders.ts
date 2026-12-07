import { createFileRoute } from "@tanstack/react-router";
import { hasBetaAccess } from "@/server/access";
import { extendHold, listOrders } from "@/server/orders";

/** Lista interna de todos los pedidos. Siempre exige el código de acceso. */
export const Route = createFileRoute("/api/admin/orders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!hasBetaAccess(request)) {
          return Response.json({ error: "beta_code_required" }, { status: 401 });
        }
        try {
          const body = (await request.json().catch(() => ({}))) as { extend?: string };
          if (body.extend) await extendHold(String(body.extend), 24);
          return Response.json({ orders: await listOrders() });
        } catch (error) {
          console.error("order list failed", error);
          return Response.json({ error: "list_failed" }, { status: 500 });
        }
      },
    },
  },
});
