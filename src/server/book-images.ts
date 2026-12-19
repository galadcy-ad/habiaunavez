import type { ImageRequest } from "@/lib/book-types";
import { generateImage } from "@/server/image";
import {
  entitlement,
  finishStory,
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

/** Devuelve la ilustración guardada o la genera. null si aún no se puede (falta la base). */
export async function ensureBookImage(order: Order, key: string): Promise<string | null> {
  const images = await getOrderImages(order.id);
  if (images[key]) return images[key];
  const imageRequest = await buildRequest(order, key, images);
  if (!imageRequest) return null;
  const generated = await generateImage(imageRequest);
  const url = await saveImage(`libros/${order.id}/${key}`, generated.image);
  await setOrderImage(order.id, key, url);
  if (!generated.mock) await reportImageCost(order);
  return url;
}

const CONCURRENCY = 4;
const ROUNDS = 3;

async function runAll(order: Order, keys: string[]): Promise<string[]> {
  const queue = [...keys];
  const failed: string[] = [];
  const worker = async () => {
    for (let key = queue.shift(); key !== undefined; key = queue.shift()) {
      try {
        if (!(await ensureBookImage(order, key))) failed.push(key);
      } catch (error) {
        console.error("complete book image failed", order.id, key, error);
        failed.push(key);
      }
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return failed;
}

/**
 * Termina un libro pagado en el servidor: escribe las páginas y crea todas las
 * ilustraciones, sin depender de que el comprador vuelva a abrir la página.
 */
export async function completeBook(orderId: string): Promise<void> {
  try {
    const order = await finishStory(orderId);
    if (!order || !order.paid || order.book.pages.length === 0) return;
    const { coloring } = entitlement(order, false);
    const pages = order.book.pages.map((_, i) => String(i));
    // La portada primero: es la referencia del personaje para las páginas.
    let pending = ["cover"];
    for (let round = 0; round < ROUNDS && pending.length; round++)
      pending = await runAll(order, pending);
    const fresh = (await getOrder(orderId)) ?? order;
    pending = pages;
    for (let round = 0; round < ROUNDS && pending.length; round++) {
      if (round > 0) await new Promise((resolve) => setTimeout(resolve, 8000));
      pending = await runAll(fresh, pending);
    }
    if (coloring) {
      pending = pages.map((i) => `c${i}`);
      for (let round = 0; round < ROUNDS && pending.length; round++)
        pending = await runAll(fresh, pending);
    }
    if (pending.length) console.error("complete book left images", orderId, pending);
  } catch (error) {
    console.error("complete book failed", orderId, error);
  }
}
