import { createFileRoute } from "@tanstack/react-router";
import { hasDurableStorage } from "@/server/store";

/** Estado de la configuración (solo sí/no, nunca valores). */
export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: async () =>
        Response.json({
          redis: hasDurableStorage(),
          blob: Boolean(process.env["BLOB_READ_WRITE_TOKEN"]),
          anthropic: Boolean(process.env["ANTHROPIC_API_KEY"]),
          gemini: Boolean(process.env["GEMINI_API_KEY"]),
          vertex: Boolean(process.env["VERTEX_API_KEY"]),
          hottok: Boolean(process.env["HOTMART_HOTTOK"]),
          betaCode: Boolean(process.env["BETA_ACCESS_CODE"]),
          sheets: Boolean(process.env["SHEETS_WEBHOOK_URL"]),
          recovery: Boolean(process.env["RECOVERY_WEBHOOK_URL"]),
          metaToken: Boolean(process.env["META_ACCESS_TOKEN"]),
          storyModel: process.env["STORY_MODEL"] || "claude-sonnet-5-5 (por defecto)",
          imageModel: process.env["GEMINI_IMAGE_MODEL"] || "gemini-nano-banana-2.1 (por defecto)",
        }),
    },
  },
});
