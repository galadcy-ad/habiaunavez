import {
  PREVIEW_ART_PAGES,
  PREVIEW_COVER,
  type OrderSummary,
  type CreateOrderRequest,
  type ImageRequest,
  type ImageResponse,
  type OrderView,
  type StoryRequest,
  type SongsStatus,
  type VideoStatus,
} from "./book-types";
import { COLORING_EXTRA_ID } from "./checkout-config";
import { QUIZ_EXTRAS_ENABLED, type FunnelState } from "./funnel-data";

const BETA_CODE_KEY = "habia_una_vez_beta_code";

export class BetaCodeRequiredError extends Error {
  constructor() {
    super("beta_code_required");
  }
}

export class PaymentRequiredError extends Error {
  constructor() {
    super("payment_required");
  }
}

export class DailyLimitError extends Error {
  constructor() {
    super("daily_limit");
  }
}

export function getBetaCode(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(BETA_CODE_KEY) ?? "";
}

export function setBetaCode(code: string): void {
  window.localStorage.setItem(BETA_CODE_KEY, code.trim());
}

/** Fallo del servidor, con un código corto del motivo. */
export class RequestFailedError extends Error {
  constructor(public readonly reason: string) {
    super(`request_failed_${reason}`);
  }
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-beta-code": getBetaCode() },
    body: JSON.stringify(body),
  });
  if (response.status === 401) throw new BetaCodeRequiredError();
  if (response.status === 402) throw new PaymentRequiredError();
  if (response.status === 429) throw new DailyLimitError();
  if (!response.ok) {
    const detail = (await response.json().catch(() => null)) as { reason?: string } | null;
    throw new RequestFailedError(detail?.reason || `http-${response.status}`);
  }
  return (await response.json()) as T;
}

export function toStoryRequest(state: FunnelState): StoryRequest {
  return {
    childName: state.childName,
    ageRange: state.ageRange,
    gender: state.gender,
    skinTone: state.skinTone,
    hairColor: state.hairColor,
    hairType: state.hairType,
    eyeColor: state.eyeColor,
    moral: state.moral,
    scenario: state.scenario,
    customScenario: state.customScenario,
    theme: state.theme,
    personality: state.personality,
    dedicationFrom: state.dedicationFrom,
    extraCharacters:
      QUIZ_EXTRAS_ENABLED && state.step11Extras.includes("extras-chars")
        ? state.extraCharacters
        : [],
  };
}

const ORDER_ID_KEY = "habia_una_vez_order_id";
const ORDER_NAME_KEY = "habia_una_vez_order_name";

/** Nombre del niño del último libro creado en este navegador. */
export function getSavedOrderName(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(ORDER_NAME_KEY) ?? "";
}

export function getSavedOrderId(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(ORDER_ID_KEY) ?? "";
}

/** Escribe el cuento, abre el pedido y recuerda su id en este navegador. */
export async function createOrder(state: FunnelState): Promise<OrderView> {
  const body: CreateOrderRequest = {
    email: state.email,
    phone: state.phone,
    extras: QUIZ_EXTRAS_ENABLED ? state.step11Extras : [],
    story: toStoryRequest(state),
  };
  const order = await postJson<OrderView>("/api/story", body);
  window.localStorage.setItem(ORDER_ID_KEY, order.orderId);
  window.localStorage.setItem(ORDER_NAME_KEY, state.childName.trim());
  return order;
}

/** Pide escribir las páginas de un libro pagado; reintenta si aún no terminan. */
export async function finishStory(orderId: string): Promise<OrderView> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await postJson<OrderView>("/api/story-finish", { orderId });
    } catch (error) {
      if (
        error instanceof BetaCodeRequiredError ||
        error instanceof PaymentRequiredError ||
        attempt >= 2
      )
        throw error;
      await new Promise((resolve) => setTimeout(resolve, 4000));
    }
  }
}

export async function fetchOrderById(orderId: string): Promise<OrderView | null> {
  const result = await postJson<{ orders: OrderView[] }>("/api/my-book", { orderId });
  return result.orders[0] ?? null;
}

export async function fetchOrdersByEmail(email: string): Promise<OrderView[]> {
  const result = await postJson<{ orders: OrderView[] }>("/api/my-book", {
    email,
    claimOrderId: getSavedOrderId(),
  });
  return result.orders;
}

/** Pide una ilustración del libro y reintenta una vez si falla. */
export async function fetchBookImage(orderId: string, key: string): Promise<string> {
  const request = () => postJson<{ image: string }>("/api/book-image", { orderId, key });
  try {
    return (await request()).image;
  } catch (error) {
    if (error instanceof BetaCodeRequiredError || error instanceof PaymentRequiredError)
      throw error;
    return (await request()).image;
  }
}

/** Ilustración suelta para la interfaz (página interna /estudio). */
export function fetchImage(request: ImageRequest): Promise<ImageResponse> {
  return postJson<ImageResponse>("/api/image", request);
}

/** Clave de la portada dentro del mapa de imágenes; las páginas usan su índice. */
export const COVER_KEY = "cover";

/** Clave de la versión para colorear de una página dentro del mapa de imágenes. */
export function coloringKey(pageIndex: number): string {
  return `c${pageIndex}`;
}

export { COLORING_EXTRA_ID };

/** Portada y páginas de muestra, en el orden en que deben ilustrarse. */
export function previewImageKeys(): string[] {
  const pages = Array.from({ length: PREVIEW_ART_PAGES }, (_, i) => String(i));
  return PREVIEW_COVER ? [COVER_KEY, ...pages] : pages;
}

/** Todas las imágenes de un libro pagado: portada, páginas y luego las de colorear. */
export function fullImageKeys(order: OrderView): string[] {
  const pages = order.book.pages.map((_, i) => String(i));
  const coloring = order.coloring ? order.book.pages.map((_, i) => coloringKey(i)) : [];
  return [COVER_KEY, ...pages, ...coloring];
}

/** Ilustraciones que se piden al mismo tiempo. */
const ART_CONCURRENCY = 3;
/** Vueltas de reintento para las ilustraciones que fallen, y espera entre vueltas. */
const IMAGE_ROUNDS = 6;
const IMAGE_ROUND_WAIT_MS = 15000;

/**
 * Genera las imágenes que falten. La portada va primero porque sirve de referencia
 * del personaje, y los dibujos para colorear al final porque parten de cada página.
 */
export async function generateImages(
  orderId: string,
  keys: readonly string[],
  existing: Record<string, string>,
  onImage: (key: string, image: string) => void,
): Promise<void> {
  const have = new Set(keys.filter((key) => existing[key]));
  const run = async (key: string) => {
    try {
      onImage(key, await fetchBookImage(orderId, key));
      have.add(key);
    } catch (error) {
      if (error instanceof BetaCodeRequiredError || error instanceof PaymentRequiredError)
        throw error;
      // Una ilustración que falla no detiene a las demás: se reintenta en la siguiente vuelta.
    }
  };
  for (let round = 0; ; round++) {
    const missing = keys.filter((key) => !have.has(key));
    if (missing.length === 0) return;
    if (round >= IMAGE_ROUNDS) throw new Error("images_incomplete");
    if (round > 0) await new Promise((resolve) => setTimeout(resolve, IMAGE_ROUND_WAIT_MS));
    if (missing.includes(COVER_KEY)) await run(COVER_KEY);
    await runLimited(
      missing.filter((key) => /^\d+$/.test(key)),
      ART_CONCURRENCY,
      run,
    );
    await runLimited(
      missing.filter((key) => key.startsWith("c") && key !== COVER_KEY && have.has(key.slice(1))),
      ART_CONCURRENCY,
      run,
    );
  }
}

/** Ejecuta tareas con un máximo de trabajos simultáneos. */
export async function runLimited<T>(
  items: readonly T[],
  limit: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
  let next = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const item = items[next++] as T;
      await worker(item);
    }
  });
  await Promise.all(runners);
}

/** Página interna: todos los pedidos. Exige el código de acceso. */
export async function fetchAllOrders(): Promise<OrderSummary[]> {
  const result = await postJson<{ orders: OrderSummary[] }>("/api/admin/orders", {});
  return result.orders;
}

/** Página interna: da 24 horas más de reserva a un pedido sin pagar. */
export async function extendOrderHold(orderId: string): Promise<OrderSummary[]> {
  const result = await postJson<{ orders: OrderSummary[] }>("/api/admin/orders", {
    extend: orderId,
  });
  return result.orders;
}

/** Página de pruebas: manda una fila de ejemplo a Google Sheets. */
export function testSheet(): Promise<{ ok: boolean; detail: string }> {
  return postJson<{ ok: boolean; detail: string }>("/api/admin/sheet-test", {});
}

/** Avance del video del cuento. Si está pagado y sin empezar, lo pone en marcha. */
export function fetchVideoStatus(orderId: string): Promise<VideoStatus> {
  return postJson<VideoStatus>("/api/video", { orderId });
}

/** Canciones del cuento. Si están pagadas y sin empezar, las pone en marcha. */
export function fetchSongsStatus(orderId: string): Promise<SongsStatus> {
  return postJson<SongsStatus>("/api/song", { orderId });
}

/** Recuerda que la oferta del video ya se mostró para este pedido, para no repetirla sola. */
export function videoOfferSeenKey(orderId: string): string {
  return `habia_una_vez_video_oferta_${orderId}`;
}
