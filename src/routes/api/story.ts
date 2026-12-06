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
          if (!story || typeof story.childName !== "string" || !Array.isArray(story.extraCharacters)) {
            return Response.json({ error: "bad_request" }, { status: 400 });
          }
          const limited = await checkStoryLimit(request);
          if (limited) return limited;

          const beta = hasBetaAccess(request);
          const extras = (Array.isArray(body.extras) ? body.extras : []).filter(
            (extra) => typeof extra === "string" && (beta || isExtraAvailable(extra)),
          );
          const book = await generateStory(story);
          const order = await createOrder(String(body.email ?? ""), story, extras, book);
          return Response.json(await toOrderView(order, false));
        } catch (error) {
          console.error("story generation failed", error);
          return Response.json({ error: "story_failed" }, { status: 502 });
        }
      },
    },
  },
});
