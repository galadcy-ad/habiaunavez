import { createFileRoute } from "@tanstack/react-router";
import { hasBetaAccess } from "@/server/access";
import { sendTestRow } from "@/server/sheets";

/** Página de pruebas: manda una fila de ejemplo a Google Sheets. Exige el código de acceso. */
export const Route = createFileRoute("/api/admin/sheet-test")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!hasBetaAccess(request)) {
          return Response.json({ error: "beta_code_required" }, { status: 401 });
        }
        return Response.json(await sendTestRow());
      },
    },
  },
});
