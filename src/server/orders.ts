import { randomBytes } from "node:crypto";
import {
  HOLD_HOURS,
  PREVIEW_ART_PAGES,
  PREVIEW_PAGES,
  type Book,
  type OrderSummary,
  type OrderView,
  type StoryRequest,
} from "@/lib/book-types";
import { COLORING_EXTRA_ID } from "@/lib/checkout-config";
import { sendToSheet } from "./sheets";
import { getHash, getJson, listKeys, pushUnique, setHashField, setJson } from "./store";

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
}

interface PendingPayment {
  transaction: string;
  paidExtras: string[];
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
  };
  await setJson(orderKey(order.id), order);
  if (order.email) await pushUnique(emailKey(order.email), order.id);
  await sendToSheet("Libros creados", order);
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

async function markPaid(order: Order, payment: PendingPayment): Promise<void> {
  const paidOrder: Order = {
    ...order,
    paid: true,
    paidExtras: payment.paidExtras,
    transaction: payment.transaction,
  };
  await setJson(orderKey(order.id), paidOrder);
  // Hotmart puede repetir el aviso: la compra se anota en la hoja una sola vez.
  if (!order.paid) await sendToSheet("Compras", paidOrder);
}

/**
 * Registra un pago aprobado. Busca el pedido por su id (enviado en el checkout)
 * y, si no viene, por el correo del comprador.
 */
export async function recordPayment(
  orderId: string | undefined,
  buyerEmail: string,
  payment: PendingPayment,
): Promise<"matched" | "pending"> {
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
    if (buyerEmail) await setJson(pendingKey(buyerEmail), payment);
    return "pending";
  }
  await markPaid(order, payment);
  // El comprador puede haber pagado con un correo distinto al del quiz.
  if (buyerEmail) await pushUnique(emailKey(buyerEmail), order.id);
  return "matched";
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
  if (key === "cover") return true;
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
          ...order.book,
          pages: order.book.pages.map(() => ({ textEs: "", textEn: "", scene: "" })),
          characterSheet: "",
          supportingCast: "",
          coverScene: "",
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
    book: { ...book, characterSheet: "", supportingCast: "", coverScene: "" },
    images: visible,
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
  return recent.map((order, index) => ({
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
  }));
}
