import { createFileRoute } from "@tanstack/react-router";
import type { StoryRequest } from "@/lib/book-types";
import { checkBetaAccess } from "@/server/access";
import { generateStory } from "@/server/story";

export const Route = createFileRoute("/api/story")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const denied = checkBetaAccess(request);
        if (denied) return denied;
        try {
          const body = (await request.json()) as StoryRequest;
          if (!body || typeof body.childName !== "string" || !Array.isArray(body.extraCharacters)) {
            return Response.json({ error: "bad_request" }, { status: 400 });
          }
          return Response.json(await generateStory(body));
        } catch (error) {
          console.error("story generation failed", error);
          return Response.json({ error: "story_failed" }, { status: 502 });
        }
      },
    },
  },
});
