import { createFileRoute } from "@tanstack/react-router";
import { hasBetaAccess } from "@/server/access";
import { createFrame, createSpeech, pollVideo, startVideo } from "@/server/video";

/** Videos para anuncios con Veo (uso interno, exige el código de acceso). */
export const Route = createFileRoute("/api/admin/video")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!hasBetaAccess(request)) {
          return Response.json({ error: "beta_code_required" }, { status: 401 });
        }
        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const str = (key: string) => (typeof body[key] === "string" ? (body[key] as string) : "");
        try {
          if (body["action"] === "frame") {
            const refs = Array.isArray(body["references"])
              ? (body["references"] as unknown[]).filter((r): r is string => typeof r === "string")
              : [];
            return Response.json({ url: await createFrame(str("prompt"), refs) });
          }
          if (body["action"] === "start") {
            const operation = await startVideo({
              prompt: str("prompt"),
              ...(str("image") ? { image: str("image") } : {}),
              ...(str("model") ? { model: str("model") } : {}),
              ...(str("location") ? { location: str("location") } : {}),
              ...(str("personGeneration") ? { personGeneration: str("personGeneration") } : {}),
              ...(str("aspectRatio") ? { aspectRatio: str("aspectRatio") } : {}),
              ...(typeof body["generateAudio"] === "boolean"
                ? { generateAudio: body["generateAudio"] as boolean }
                : {}),
              ...(typeof body["durationSeconds"] === "number"
                ? { durationSeconds: body["durationSeconds"] as number }
                : {}),
            });
            return Response.json({ operation });
          }
          if (body["action"] === "speech") {
            const url = await createSpeech({
              text: str("text"),
              ...(str("voice") ? { voice: str("voice") } : {}),
              ...(str("languageCode") ? { languageCode: str("languageCode") } : {}),
              ...(str("model") ? { model: str("model") } : {}),
            });
            return Response.json({ url });
          }
          if (body["action"] === "poll") {
            return Response.json(
              await pollVideo(
                str("operation"),
                str("model") || undefined,
                str("location") || undefined,
              ),
            );
          }
          return Response.json({ error: "unknown_action" }, { status: 400 });
        } catch (error) {
          return Response.json({ error: String(error).slice(0, 900) }, { status: 502 });
        }
      },
    },
  },
});
