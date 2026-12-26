import { createFileRoute } from "@tanstack/react-router";
import { hasBetaAccess } from "@/server/access";
import { getOrder } from "@/server/orders";
import { SONG_STYLES, generateSong, writeLyrics } from "@/server/song";

/** Uso interno (prueba): crea una canción del cuento de un pedido. */
export const Route = createFileRoute("/api/song")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!hasBetaAccess(request)) return Response.json({ error: "forbidden" }, { status: 403 });
        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const id = typeof body["orderId"] === "string" ? body["orderId"] : "";
        const order = /^[a-f0-9]{24}$/.test(id) ? await getOrder(id) : null;
        if (!order) return Response.json({ error: "not_found" }, { status: 404 });
        const style = SONG_STYLES.find((item) => item.id === body["style"]) ?? SONG_STYLES[0]!;
        try {
          const lyrics =
            typeof body["lyrics"] === "string" && body["lyrics"].trim()
              ? body["lyrics"]
              : await writeLyrics(order, style);
          const song = await generateSong(order, style, lyrics);
          return Response.json({ ok: true, style: style.id, lyrics, ...song });
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          return Response.json({ error: message }, { status: 500 });
        }
      },
    },
  },
});
