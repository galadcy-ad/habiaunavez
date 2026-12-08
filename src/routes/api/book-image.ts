import { createFileRoute } from "@tanstack/react-router";
import type { ImageRequest } from "@/lib/book-types";
import { hasBetaAccess } from "@/server/access";
import { generateImage } from "@/server/image";
import {
  canAccessImage,
  getOrder,
  getOrderImages,
  reportImageCost,
  setOrderImage,
  type Order,
} from "@/server/orders";
import { loadImageAsDataUrl, saveImage } from "@/server/store";

/** Arma el encargo de ilustración a partir del pedido guardado, nunca de datos del navegador. */
async function buildRequest(
  order: Order,
  key: string,
  images: Record<string, string>,
): Promise<ImageRequest | null> {
  const base = {
    characterSheet: order.book.characterSheet,
    supportingCast: order.book.supportingCast,
  };
  if (key === "cover") return { ...base, kind: "cover", scene: order.book.coverScene };

  if (key.startsWith("c")) {
    const source = images[key.slice(1)];
    if (!source) return null;
    return { ...base, kind: "coloring", scene: "", reference: await loadImageAsDataUrl(source) };
  }

  const page = order.book.pages[Number(key)];
  if (!page) return null;
  const cover = images["cover"];
  return {
    ...base,
    kind: "page",
    scene: page.scene,
    ...(cover ? { reference: await loadImageAsDataUrl(cover) } : {}),
  };
}

/** Ilustra una página del libro de un pedido y la deja guardada. */
export const Route = createFileRoute("/api/book-image")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = (await request.json()) as { orderId?: string; key?: string };
          const key = String(body?.key ?? "");
          const order = await getOrder(String(body?.orderId ?? ""));
          if (!order) return Response.json({ error: "order_not_found" }, { status: 404 });
          if (!canAccessImage(order, key, hasBetaAccess(request))) {
            return Response.json({ error: "payment_required" }, { status: 402 });
          }

          const images = await getOrderImages(order.id);
          if (images[key]) return Response.json({ image: images[key] });

          const imageRequest = await buildRequest(order, key, images);
          if (!imageRequest) return Response.json({ error: "not_ready" }, { status: 409 });
          const generated = await generateImage(imageRequest);
          const url = await saveImage(`libros/${order.id}/${key}`, generated.image);
          await setOrderImage(order.id, key, url);
          if (!generated.mock) await reportImageCost(order);
          return Response.json({ image: url });
        } catch (error) {
          console.error("book image failed", error);
          return Response.json({ error: "image_failed" }, { status: 502 });
        }
      },
    },
  },
});
