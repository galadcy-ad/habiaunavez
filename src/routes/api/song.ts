import { createFileRoute } from "@tanstack/react-router";
import { waitUntil } from "@vercel/functions";
import { hasBetaAccess } from "@/server/access";
import { stepSignature } from "@/server/book-video";
import { getOrder } from "@/server/orders";
import {
  SONG_STYLES,
  generateSong,
  hasSongs,
  kickSongs,
  makeSongs,
  songsStatus,
  writeLyrics,
} from "@/server/song";

/**
 * Canciones del cuento. El navegador consulta si ya están; el servidor se llama a
 * sí mismo (con firma) para crearlas sin depender de la página.
 */
export const Route = createFileRoute("/api/song")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
        const id = typeof body["orderId"] === "string" ? body["orderId"] : "";
        if (!/^[a-f0-9]{24}$/.test(id)) {
          return Response.json({ error: "bad_order" }, { status: 400 });
        }
        const origin = new URL(request.url).origin;

        if (typeof body["step"] === "string") {
          if (body["step"] !== stepSignature(id)) {
            return Response.json({ error: "forbidden" }, { status: 403 });
          }
          waitUntil(makeSongs(id));
          return Response.json({ ok: true });
        }

        const order = await getOrder(id);
        if (!order) return Response.json({ error: "not_found" }, { status: 404 });

        // Uso interno: una canción de prueba de cualquier pedido.
        if (hasBetaAccess(request) && body["test"] === true) {
          const style = SONG_STYLES.find((item) => item.id === body["style"]) ?? SONG_STYLES[0]!;
          try {
            const lyrics = await writeLyrics(order, style);
            const song = await generateSong(order, style, lyrics);
            return Response.json({ ok: true, style: style.id, lyrics, ...song });
          } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            return Response.json({ error: message }, { status: 500 });
          }
        }

        // Uso interno: crear las dos canciones de un pedido sin cobrar, para revisar el proceso.
        if (hasBetaAccess(request) && body["test"] === "full") {
          waitUntil(makeSongs(id, true));
          return Response.json({ ok: true });
        }
        if (hasBetaAccess(request) && body["test"] === "status") {
          return Response.json(await songsStatus(id));
        }

        if (!hasSongs(order)) return Response.json({ state: "none", songs: [] });
        let status = await songsStatus(id);
        if (status.state === "none" || status.stale) {
          waitUntil(kickSongs(id, origin));
          if (status.state === "none") status = { ...status, state: "working" };
        }
        const { stale: _stale, ...view } = status;
        return Response.json(view);
      },
    },
  },
});
