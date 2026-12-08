import { createFileRoute } from "@tanstack/react-router";
import type { CreateOrderRequest } from "@/lib/book-types";
import { isExtraAvailable } from "@/lib/checkout-config";
import { checkStoryLimit, hasBetaAccess } from "@/server/access";
import { createOrder, toOrderView } from "@/server/orders";
import { generateStory } from "@/server/story";

/** Escribe el cuento con las respuestas del quiz y abre el pedido. */
export const Route = createFileRoute("/api/story")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = (await request.json()) as CreateOrderRequest;
          const story = body?.story;
          if (
            !story ||
            typeof story.childName !== "string" ||
            !Array.isArray(story.extraCharacters)
          ) {
            return Response.json({ error: "bad_request" }, { status: 400 });
          }
          const limited = await checkStoryLimit(request);
          if (limited) return limited;

          const beta = hasBetaAccess(request);
          const extras = (Array.isArray(body.extras) ? body.extras : []).filter(
            (extra) => typeof extra === "string" && (beta || isExtraAvailable(extra)),
          );
          const { book, cost } = await generateStory(story);
          const order = await createOrder(
            String(body.email ?? ""),
            story,
            extras,
            book,
            String(body.phone ?? ""),
            cost,
          );
          return Response.json(await toOrderView(order, false));
        } catch (error) {
          console.error("story generation failed", error);
          return Response.json(
            { error: "story_failed", reason: failureReason(error) },
            { status: 502 },
          );
        }
      },
    },
  },
});

/** Código corto del motivo del fallo, sin datos sensibles, para poder diagnosticar desde la pantalla. */
function failureReason(error: unknown): string {
  const status = (error as { status?: unknown } | null)?.status;
  const message = error instanceof Error ? error.message : String(error);
  if (/credit balance|billing/i.test(message)) return "ia-saldo";
  if (status === 401 || status === 403) return "ia-clave";
  if (status === 429) return "ia-limite";
  if (status === 529 || status === 503) return "ia-saturada";
  if (typeof status === "number") return `ia-${status}`;
  if (/story_refused/.test(message)) return "ia-rechazo";
  if (/story_incomplete/.test(message)) return "ia-incompleto";
  if (/timeout|timed out|aborted/i.test(message)) return "tiempo";
  if (/redis|upstash|blob|kv/i.test(message)) return "almacenamiento";
  return "interno";
}
