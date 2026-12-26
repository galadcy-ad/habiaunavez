import { randomBytes } from "node:crypto";
import {
  HOLD_HOURS,
  PREVIEW_ART_PAGES,
  PREVIEW_COVER,
  PREVIEW_PAGES,
  type Book,
  type OrderSummary,
  type OrderView,
  type StoryRequest,
} from "@/lib/book-types";
import { COLORING_EXTRA_ID, SONGS_EXTRA_ID, VIDEO_EXTRA_ID } from "@/lib/checkout-config";
import { notifyRecovery } from "./recovery-hook";
import { sendToSheet, updateSheetRow } from "./sheets";
import { sumCosts, writePages, type StoryCost } from "./story";
import { getHash, getJson, increment, listKeys, pushUnique, setHashField, setJson } from "./store";

export interface Order {
  id: string;
  createdAt: string;
  email: string;
  request: StoryRequest;
  /** Extras elegidos en el quiz. */
  extras: string[];
  book: Book;
  paid: boolean;
  /** Extras cubiertos por la oferta que se pagó. */
  paidExtras: string[];
  transaction?: string;
  /** Reserva extendida a mano desde la página de pedidos (ISO). */
  holdUntil?: string;
  /** WhatsApp o teléfono escrito en el quiz. */
  phone?: string;
  /** Teléfono que el comprador dio en el checkout de Hotmart. */
  buyerPhone?: string;
  /** Lo que costó escribir el cuento con Claude. */
  storyCost?: StoryCost;
}

interface PendingPayment {
  transaction: string;
  paidExtras: string[];
  buyerPhone?: string;
  buyerEmail?: string;
}

/** Costo aproximado de cada imagen de Gemini en USD (se cambia con GEMINI_IMAGE_COST_USD). */
function imageCostUsd(): number {
  const value = Number(process.env["GEMINI_IMAGE_COST_USD"]);
  return Number.isFinite(value) && value > 0 ? value : 0.034;
}

export interface OrderCosts {
  claudeUsd: number;
  geminiUsd: number;
  images: number;
}

/** Costo de IA de un pedido: el cuento (real, por tokens) y las imágenes creadas (estimado). */
export function orderCosts(order: Order, imageCount: number): OrderCosts {
  const real = process.env["GEMINI_API_KEY"] || process.env["VERTEX_API_KEY"] ? imageCount : 0;
  return {
    claudeUsd: order.storyCost?.usd ?? 0,
    geminiUsd: Math.round(real * imageCostUsd() * 1000) / 1000,
    images: imageCount,
  };
}

/** Solo dígitos y el signo + inicial, para guardar el teléfono limpio. */
export function normalizePhone(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, "").slice(0, 15);
  if (digits.length < 7) return "";
  return (trimmed.startsWith("+") ? "+" : "") + digits;
}

const orderKey = (id: string) => `order:${id}`;
const imagesKey = (id: string) => `order-images:${id}`;
const emailKey = (email: string) => `orders-by-email:${normalizeEmail(email)}`;
const pendingKey = (email: string) => `pending-payment:${normalizeEmail(email)}`;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function createOrder(
  email: string,
  request: StoryRequest,
  extras: string[],
  book: Book,
  phone = "",
  storyCost?: StoryCost,
): Promise<Order> {
  const order: Order = {
    id: randomBytes(12).toString("hex"),
    createdAt: new Date().toISOString(),
    email: normalizeEmail(email),
    request,
    extras,
    book,
    paid: false,
    paidExtras: [],
    ...(normalizePhone(phone) ? { phone: normalizePhone(phone) } : {}),
    ...(storyCost ? { storyCost } : {}),
  };
  await setJson(orderKey(order.id), order);
  if (order.email) await pushUnique(emailKey(order.email), order.id);
  await sendToSheet("Libros creados", order, orderCosts(order, 0));
  await notifyRecovery("libro_creado", order);
  return order;
}

export function getOrder(id: string): Promise<Order | null> {
  return /^[a-f0-9]{24}$/.test(id) ? getJson<Order>(orderKey(id)) : Promise.resolve(null);
}

export function getOrderImages(id: string): Promise<Record<string, string>> {
  return getHash(imagesKey(id));
}

export function setOrderImage(id: string, key: string, url: string): Promise<void> {
  return setHashField(imagesKey(id), key, url);
}

/**
 * Tras crear una imagen, actualiza el costo del pedido en la hoja. Para no llamar
 * a la hoja en cada imagen, avisa en la vista previa, cada 5 imágenes y al terminar.
 */
export async function reportImageCost(order: Order): Promise<void> {
  try {
    const count = Object.keys(await getOrderImages(order.id)).length;
    const coloring = order.paid && order.paidExtras.includes(COLORING_EXTRA_ID);
    const total = 1 + order.book.pages.length * (coloring ? 2 : 1);
    const cover = 1 + PREVIEW_ART_PAGES;
    const milestone =
      count >= total
        ? "fin"
        : count >= 5
          ? `b${Math.floor(count / 5)}`
          : count >= cover
            ? "previa"
            : "";
    if (!milestone) return;
    const first = await increment(`cost-sent:${order.id}:${milestone}`, 30 * 24 * 3600);
    if (first !== 1) return;
    await updateSheetRow(order, orderCosts(order, count));
  } catch (error) {
    console.error("cost report failed", error);
  }
}

async function markPaid(order: Order, payment: PendingPayment): Promise<void> {
  // Un order bump puede llegar antes o después que el libro: los extras se suman.
  const addons = payment.buyerEmail
    ? ((await getJson<string[]>(addonKey(payment.buyerEmail))) ?? [])
    : [];
  const paidOrder: Order = {
    ...order,
    paid: true,
    paidExtras: [...new Set([...order.paidExtras, ...payment.paidExtras, ...addons])],
    transaction: payment.transaction,
    ...(payment.buyerPhone ? { buyerPhone: payment.buyerPhone } : {}),
    // El correo ya no se pide en el quiz: se toma el del checkout.
    ...(!order.email && payment.buyerEmail ? { email: normalizeEmail(payment.buyerEmail) } : {}),
  };
  await setJson(orderKey(order.id), paidOrder);
  if (addons.length && payment.buyerEmail) await setJson(addonKey(payment.buyerEmail), []);
  // Hotmart puede repetir el aviso: la compra se anota en la hoja una sola vez.
  if (!order.paid) {
    const images = Object.keys(await getOrderImages(order.id)).length;
    const costs = orderCosts(paidOrder, images);
    await sendToSheet("Compras", paidOrder, costs);
    // Completa el correo y el teléfono en la fila de "Libros creados".
    await updateSheetRow(paidOrder, costs, ["Libros creados"], true);
    await notifyRecovery("libro_pagado", paidOrder);
  }
}

/**
 * Registra un pago aprobado. Busca el pedido por su id (enviado en el checkout)
 * y, si no viene, por el correo del comprador.
 */
export async function recordPayment(
  orderId: string | undefined,
  buyerEmail: string,
  payment: PendingPayment,
): Promise<{ status: "matched" | "pending"; orderId?: string }> {
  let order = orderId ? await getOrder(orderId) : null;
  if (!order && buyerEmail) {
    const ids = (await getJson<string[]>(emailKey(buyerEmail))) ?? [];
    for (const id of ids) {
      const candidate = await getOrder(id);
      if (candidate && !candidate.paid) {
        order = candidate;
        break;
      }
    }
  }
  if (!order) {
    // El pago llegó antes que el pedido o con otro correo: se aplica al consultar.
    if (buyerEmail) await setJson(pendingKey(buyerEmail), { ...payment, buyerEmail });
    return { status: "pending" };
  }
  await markPaid(order, { ...payment, buyerEmail });
  // El comprador puede haber pagado con un correo distinto al del quiz.
  if (buyerEmail) await pushUnique(emailKey(buyerEmail), order.id);
  return { status: "matched", orderId: order.id };
}

function addonKey(email: string): string {
  return `addon:${normalizeEmail(email)}`;
}

/**
 * Registra la compra de un producto complementario (order bump o upsell) y lo suma
 * al pedido del libro. Si el libro aún no está pagado, queda guardado por correo.
 */
export async function recordAddon(
  orderId: string | undefined,
  buyerEmail: string,
  extraId: string,
): Promise<string | undefined> {
  let order = orderId ? await getOrder(orderId) : null;
  if (!order && buyerEmail) {
    const ids = (await getJson<string[]>(emailKey(buyerEmail))) ?? [];
    for (const id of [...ids].reverse()) {
      const candidate = await getOrder(id);
      if (candidate?.paid) {
        order = candidate;
        break;
      }
    }
  }
  if (!order) {
    if (buyerEmail) await pushUnique(addonKey(buyerEmail), extraId);
    return undefined;
  }
  if (!order.paidExtras.includes(extraId)) {
    const latest = (await getOrder(order.id)) ?? order;
    await setJson(orderKey(order.id), {
      ...latest,
      paidExtras: [...new Set([...latest.paidExtras, extraId])],
    } satisfies Order);
  }
  return order.paid ? order.id : undefined;
}

/** Anula el acceso tras un reembolso o contracargo. */
export async function revokePayment(transaction: string, buyerEmail: string): Promise<void> {
  const ids = (await getJson<string[]>(emailKey(buyerEmail))) ?? [];
  for (const id of ids) {
    const order = await getOrder(id);
    if (order?.paid && order.transaction === transaction) {
      await setJson(orderKey(id), { ...order, paid: false, paidExtras: [] } satisfies Order);
    }
  }
}

/**
 * Respaldo: el pago llegó sin el número de pedido y quedó en espera con el correo
 * del comprador. Quien abre "Mi libro" desde el navegador donde creó el libro y
 * escribe ese correo, recibe el pago en su pedido.
 */
export async function claimPendingPayment(email: string, orderId: string): Promise<void> {
  const pending = await getJson<PendingPayment>(pendingKey(email));
  if (!pending) return;
  const ids = (await getJson<string[]>(emailKey(email))) ?? [];
  for (const id of ids) {
    if ((await getOrder(id))?.transaction === pending.transaction) return;
  }
  const order = await getOrder(orderId);
  if (!order || order.paid) return;
  await markPaid(order, { ...pending, buyerEmail: email });
  await pushUnique(emailKey(email), order.id);
}

export async function findOrdersByEmail(email: string): Promise<Order[]> {
  const ids = (await getJson<string[]>(emailKey(email))) ?? [];
  const orders = (await Promise.all(ids.map(getOrder))).filter((o): o is Order => o !== null);
  const pending = await getJson<PendingPayment>(pendingKey(email));
  const unpaid = orders.find((o) => !o.paid);
  if (pending && unpaid && !orders.some((o) => o.transaction === pending.transaction)) {
    await markPaid(unpaid, pending);
    unpaid.paid = true;
    unpaid.paidExtras = pending.paidExtras;
  }
  return orders;
}

/** Qué puede ver quien consulta: con acceso beta, todo lo que eligió en el quiz. */
export function entitlement(order: Order, beta: boolean): { paid: boolean; coloring: boolean } {
  const paid = order.paid || beta;
  const extras = beta ? order.extras : order.paidExtras;
  return { paid, coloring: paid && extras.includes(COLORING_EXTRA_ID) };
}

/** ¿Se puede generar o ver esta imagen del libro? */
export function canAccessImage(order: Order, key: string, beta: boolean): boolean {
  const access = entitlement(order, beta);
  // Reserva vencida y sin pagar: no se muestran ni se generan imágenes.
  if (!access.paid && new Date(holdExpiry(order)).getTime() < Date.now()) return false;
  if (key === "cover") return PREVIEW_COVER || access.paid;
  if (/^\d+$/.test(key)) {
    const index = Number(key);
    return index < order.book.pages.length && (index < PREVIEW_ART_PAGES || access.paid);
  }
  if (/^c\d+$/.test(key)) {
    return Number(key.slice(1)) < order.book.pages.length && access.coloring;
  }
  return false;
}

/** Vista del pedido para el navegador: sin pago solo se envían las páginas de muestra. */
/** Hasta cuándo queda reservado un pedido sin pagar. */
export function holdExpiry(order: Order): string {
  const base = new Date(order.createdAt).getTime() + HOLD_HOURS * 3600_000;
  const extended = order.holdUntil ? new Date(order.holdUntil).getTime() : 0;
  return new Date(Math.max(base, extended)).toISOString();
}

/** Da más tiempo de reserva a un pedido sin pagar. */
export async function extendHold(id: string, hours: number): Promise<Order | null> {
  const order = await getOrder(id);
  if (!order) return null;
  order.holdUntil = new Date(Date.now() + hours * 3600_000).toISOString();
  await setJson(orderKey(order.id), order);
  return order;
}

/** El libro sin las notas internas (fichas de ilustración y plan de la historia). */
function publicBook(book: Book): Book {
  const { outline: _outline, ...rest } = book;
  return { ...rest, characterSheet: "", supportingCast: "", coverScene: "" };
}

/**
 * Escribe las páginas de un libro pagado que aún no las tiene. Si otra petición ya las
 * está escribiendo, espera a que termine. Devuelve null si siguen sin estar listas.
 */
export async function finishStory(id: string): Promise<Order | null> {
  const lockKey = `story-lock:${id}`;
  let order = await getOrder(id);
  if (!order || order.book.pages.length > 0) return order;

  if ((await increment(lockKey, 240)) !== 1) {
    for (let i = 0; i < 40; i++) {
      await new Promise((resolve) => setTimeout(resolve, 3000));
      order = await getOrder(id);
      if (!order || order.book.pages.length > 0) return order;
    }
    return null;
  }
  try {
    const { pages, cost } = await writePages(order.request, order.book);
    // Se vuelve a leer el pedido: mientras se escribía pudo llegar el aviso de pago.
    const latest = (await getOrder(id)) ?? order;
    const finished: Order = {
      ...latest,
      book: { ...latest.book, pages },
      storyCost: sumCosts(latest.storyCost, cost),
    };
    await setJson(orderKey(id), finished);
    try {
      const images = Object.keys(await getOrderImages(id)).length;
      await updateSheetRow(finished, orderCosts(finished, images));
    } catch (error) {
      console.error("cost report failed", error);
    }
    return finished;
  } catch (error) {
    // Libera el candado para que el siguiente intento pueda escribir.
    await setJson(lockKey, 0);
    throw error;
  }
}

export async function toOrderView(order: Order, beta: boolean): Promise<OrderView> {
  const access = entitlement(order, beta);
  if (!access.paid) {
    const expiresAt = holdExpiry(order);
    if (new Date(expiresAt).getTime() < Date.now()) {
      // Reserva vencida: no se entrega el contenido, solo el título para reconocer el pedido.
      return {
        orderId: order.id,
        email: order.email,
        extras: order.extras,
        paid: false,
        coloring: false,
        book: {
          ...publicBook(order.book),
          pages: order.book.pages.map(() => ({ textEs: "", textEn: "", scene: "" })),
        },
        images: {},
        expiresAt,
        expired: true,
      };
    }
  }
  const images = await getOrderImages(order.id);
  const visible = Object.fromEntries(
    Object.entries(images).filter(([key]) => canAccessImage(order, key, beta)),
  );
  const book: Book = access.paid
    ? order.book
    : {
        ...order.book,
        pages: order.book.pages.map((page, index) =>
          index < PREVIEW_PAGES ? page : { textEs: "", textEn: "", scene: "" },
        ),
      };
  return {
    orderId: order.id,
    email: order.email,
    extras: order.extras,
    paid: access.paid,
    coloring: access.coloring,
    book: publicBook(book),
    images: visible,
    ...(order.paid && order.paidExtras.includes(VIDEO_EXTRA_ID) ? { video: true } : {}),
    ...(order.paid && order.paidExtras.includes(SONGS_EXTRA_ID) ? { songs: true } : {}),
    ...(access.paid ? {} : { expiresAt: holdExpiry(order) }),
  };
}

/** Todos los pedidos, del más nuevo al más antiguo, para la página interna. */
export async function listOrders(limit = 300): Promise<OrderSummary[]> {
  const keys = await listKeys("order:");
  const orders: Order[] = [];
  for (let i = 0; i < keys.length; i += 20) {
    const batch = await Promise.all(keys.slice(i, i + 20).map((key) => getJson<Order>(key)));
    for (const order of batch) if (order?.id && order.book) orders.push(order);
  }
  orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const recent = orders.slice(0, limit);
  const counts = await Promise.all(
    recent.map(async (order) => Object.keys(await getOrderImages(order.id)).length),
  );
  return recent.map((order, index) => {
    const costs = orderCosts(order, counts[index] ?? 0);
    return {
      orderId: order.id,
      createdAt: order.createdAt,
      email: order.email,
      childName: order.request.childName,
      title: order.book.titleEs,
      paid: order.paid,
      extras: order.extras,
      paidExtras: order.paidExtras,
      pages: order.book.pages.length,
      imagesReady: counts[index] ?? 0,
      transaction: order.transaction ?? "",
      expiresAt: holdExpiry(order),
      phone: order.phone || order.buyerPhone || "",
      personality: order.request.personality ?? "",
      costClaudeUsd: costs.claudeUsd,
      costGeminiUsd: costs.geminiUsd,
    };
  });
}
