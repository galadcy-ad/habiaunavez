import { createFileRoute } from "@tanstack/react-router";
import type { ImageRequest } from "@/lib/book-types";
import { checkBetaAccess } from "@/server/access";
import { generateImage } from "@/server/image";

export const Route = createFileRoute("/api/image")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = checkBetaAccess(request);
        if (denied) return denied;
        try {
          const body = (await request.json()) as ImageRequest;
          if (!body || typeof body.scene !== "string" || typeof body.characterSheet !== "string") {
            return Response.json({ error: "bad_request" }, { status: 400 });
          }
          return Response.json(await generateImage(body));
        } catch (error) {
          console.error("image generation failed", error);
          return Response.json({ error: "image_failed" }, { status: 502 });
        }
      },
    },
  },
});
