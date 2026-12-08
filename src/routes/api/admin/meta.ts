import { createFileRoute } from "@tanstack/react-router";
import { hasBetaAccess } from "@/server/access";
import { loadAdRows, loadOptions, loadReport, MetaError } from "@/server/meta";
import type { DashLevel } from "@/lib/dashboard-types";

type Body = {
  action?: string;
  businessId?: string;
  accountId?: string;
  since?: string;
  until?: string;
  level?: string;
  campaignIds?: unknown;
};

const LEVELS: DashLevel[] = ["campaign", "adset", "ad"];

/** Datos del dashboard de Meta Ads. Solo lectura. Siempre exige el código de acceso. */
export const Route = createFileRoute("/api/admin/meta")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!hasBetaAccess(request)) {
          return Response.json({ error: "beta_code_required" }, { status: 401 });
        }
        const body = (await request.json().catch(() => ({}))) as Body;
        try {
          if (body.action === "adrows") {
            return Response.json(
              await loadAdRows(
                String(body.accountId ?? ""),
                String(body.since ?? ""),
                String(body.until ?? ""),
              ),
            );
          }
          if (body.action === "report") {
            const level = LEVELS.includes(body.level as DashLevel)
              ? (body.level as DashLevel)
              : "campaign";
            const campaignIds = Array.isArray(body.campaignIds) ? body.campaignIds.map(String) : [];
            return Response.json(
              await loadReport({
                accountId: String(body.accountId ?? ""),
                since: String(body.since ?? ""),
                until: String(body.until ?? ""),
                level,
                campaignIds,
              }),
            );
          }
          return Response.json(
            await loadOptions(String(body.businessId ?? ""), String(body.accountId ?? "")),
          );
        } catch (error) {
          if (error instanceof MetaError) {
            console.error("meta dashboard", error.code, error.message);
            return Response.json({ error: error.code, detail: error.message }, { status: 502 });
          }
          console.error("meta dashboard failed", error);
          return Response.json({ error: "meta_error" }, { status: 500 });
        }
      },
    },
  },
});
