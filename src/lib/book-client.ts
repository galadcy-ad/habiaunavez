import type { Book, ImageRequest, ImageResponse, StoryRequest } from "./book-types";
import type { FunnelState } from "./funnel-data";

const BETA_CODE_KEY = "habia_una_vez_beta_code";

export class BetaCodeRequiredError extends Error {
  constructor() {
    super("beta_code_required");
  }
}

export function getBetaCode(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(BETA_CODE_KEY) ?? "";
}

export function setBetaCode(code: string): void {
  window.localStorage.setItem(BETA_CODE_KEY, code.trim());
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-beta-code": getBetaCode() },
    body: JSON.stringify(body),
  });
  if (response.status === 401) throw new BetaCodeRequiredError();
  if (!response.ok) throw new Error(`request_failed_${response.status}`);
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
    extraCharacters: state.step11Extras.includes("extras-chars") ? state.extraCharacters : [],
  };
}

export function fetchStory(state: FunnelState): Promise<Book> {
  return postJson<Book>("/api/story", toStoryRequest(state));
}

/** Pide una ilustración y reintenta una vez si falla. */
export async function fetchImage(request: ImageRequest): Promise<ImageResponse> {
  try {
    return await postJson<ImageResponse>("/api/image", request);
  } catch (error) {
    if (error instanceof BetaCodeRequiredError) throw error;
    return postJson<ImageResponse>("/api/image", request);
  }
}

/** Clave de la portada dentro del mapa de imágenes; las páginas usan su índice. */
export const COVER_KEY = "cover";

export function pageImageRequest(book: Book, pageIndex: number, cover?: string): ImageRequest {
  return {
    kind: "page",
    scene: book.pages[pageIndex]?.scene ?? "",
    characterSheet: book.characterSheet,
    supportingCast: book.supportingCast,
    ...(cover ? { reference: cover } : {}),
  };
}

/** Clave de la versión para colorear de una página dentro del mapa de imágenes. */
export function coloringKey(pageIndex: number): string {
  return `c${pageIndex}`;
}

export const COLORING_EXTRA_ID = "colorir";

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
