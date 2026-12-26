import Anthropic from "@anthropic-ai/sdk";
import { put } from "@vercel/blob";
import { SONGS_EXTRA_ID } from "@/lib/checkout-config";
import type { SongItem, SongsStatus } from "@/lib/book-types";
import { stepSignature } from "./book-video";
import { getOrder, type Order } from "./orders";
import { getJson, setJson } from "./store";

/** Canción personalizada del cuento: letra a partir de la historia y música cantada. */

function songModel(): string {
  return process.env["SONG_MODEL"] || "lyria-3.5";
}

export interface SongStyle {
  id: string;
  /** Nombre que ve el comprador. */
  title: string;
  /** Descripción musical, en inglés, para el generador. */
  prompt: string;
}

export const SONG_STYLES: SongStyle[] = [
  {
    id: "alegre",
    title: "Para cantar y bailar",
    prompt:
      "Joyful children's pop song, bright acoustic guitar, ukulele, hand claps and light percussion, warm female lead vocal with a kids' choir joining the chorus, catchy sing-along melody, 110 bpm",
  },
  {
    id: "cuna",
    title: "Canción de cuna",
    prompt:
      "Gentle lullaby, soft piano and music box, warm tender female vocal, slow and soothing, dreamy strings, 70 bpm",
  },
];

/** Escribe la letra (en español) a partir del cuento. */
export async function writeLyrics(order: Order, style: SongStyle): Promise<string> {
  const name = order.request.childName;
  const story = order.book.pages.map((page) => page.textEs).join("\n");
  const client = new Anthropic();
  const response = await client.messages.create({
    model: process.env["STORY_MODEL"] || "claude-sonnet-5-5",
    max_tokens: 6000,
    messages: [
      {
        role: "user",
        content:
          `Escribe la letra de una canción infantil en español latino sobre este cuento personalizado. ` +
          `El protagonista se llama ${name} y su nombre debe sonar varias veces, sobre todo en el coro. ` +
          `Título del cuento: "${order.book.titleEs}". Estilo musical: ${style.id === "cuna" ? "canción de cuna tierna" : "canción alegre para cantar y bailar"}.\n\n` +
          `Reglas: versos cortos y fáciles de cantar, con rima; cuenta la aventura del cuento con sus detalles propios; ` +
          `termina con un mensaje de cariño. Estructura exacta con estas etiquetas: [Verse], [Chorus], [Verse], [Chorus], [Bridge], [Chorus]. ` +
          `Cada estrofa de 4 versos. Devuelve solo la letra con las etiquetas, sin título ni comentarios.\n\nCuento:\n${story}`,
      },
    ],
  });
  const lyrics = response.content
    .map((block) => (block.type === "text" ? block.text : ""))
    .join("")
    .trim();
  if (!lyrics)
    throw new Error(`lyrics_empty (${response.stop_reason}, páginas ${order.book.pages.length})`);
  return lyrics;
}

interface AudioFound {
  data: string;
  mimeType: string;
}

function findAudio(value: unknown): AudioFound | null {
  if (Array.isArray(value)) {
    for (const item of value) {
      const found = findAudio(item);
      if (found) return found;
    }
    return null;
  }
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (record["type"] === "audio" && typeof record["data"] === "string") {
    const mime = typeof record["mime_type"] === "string" ? record["mime_type"] : "audio/mpeg";
    return { data: record["data"], mimeType: mime };
  }
  const inline = (record["inlineData"] ?? record["inline_data"]) as
    Record<string, unknown> | undefined;
  if (inline && typeof inline["data"] === "string") {
    const mime = String(inline["mimeType"] ?? inline["mime_type"] ?? "");
    if (mime.startsWith("audio/")) return { data: inline["data"], mimeType: mime };
  }
  for (const child of Object.values(record)) {
    const found = findAudio(child);
    if (found) return found;
  }
  return null;
}

/** Genera la canción cantada y la guarda. Devuelve la dirección del audio. */
export async function generateSong(
  order: Order,
  style: SongStyle,
  lyrics: string,
): Promise<{ url: string; model: string }> {
  const vertexKey = process.env["VERTEX_API_KEY"];
  const geminiKey = process.env["GEMINI_API_KEY"];
  if (!vertexKey && !geminiKey) throw new Error("song_no_key");
  const text =
    `${style.prompt}. Sung in Latin American Spanish with clear, natural pronunciation. ` +
    `Full song of about two minutes. The child's name is "${order.request.childName}". ` +
    `Sing exactly these lyrics:\n\n${lyrics}`;
  // Por Vertex se usan los créditos de Google Cloud; si no hay clave de Vertex, la de Gemini.
  const project = process.env["VERTEX_PROJECT"] || "766356194201";
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (!vertexKey && geminiKey) headers["x-goog-api-key"] = geminiKey;
  const models = process.env["SONG_MODEL"]
    ? [process.env["SONG_MODEL"]]
    : ["lyria-3.5", "lyria-3-pro-preview"];
  let audio: AudioFound | null = null;
  let model = "";
  let detail = "";
  for (const candidate of models) {
    // Vertex con clave de API solo admite generateContent.
    const response = vertexKey
      ? await fetch(
          `https://aiplatform.googleapis.com/v1/projects/${encodeURIComponent(project)}/locations/global/publishers/google/models/${encodeURIComponent(candidate)}:generateContent?key=${encodeURIComponent(vertexKey)}`,
          {
            method: "POST",
            headers,
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text }] }],
              generationConfig: { responseModalities: ["AUDIO", "TEXT"] },
            }),
          },
        )
      : await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
          method: "POST",
          headers,
          body: JSON.stringify({ model: candidate, input: text }),
        });
    const raw = await response.text();
    if (!response.ok) {
      detail = `song_api_${response.status} (${candidate}): ${raw.slice(0, 300)}`;
      continue;
    }
    audio = findAudio(JSON.parse(raw));
    if (audio) {
      model = candidate;
      break;
    }
    detail = `song_missing (${candidate}): ${raw.slice(0, 300)}`;
  }
  if (!audio) throw new Error(detail || "song_missing");
  const wav = audio.mimeType.includes("wav");
  const blob = await put(
    `songs/${order.id}-${style.id}.${wav ? "wav" : "mp3"}`,
    Buffer.from(audio.data, "base64"),
    {
      access: "public",
      addRandomSuffix: true,
      contentType: wav ? "audio/wav" : "audio/mpeg",
      ...(process.env["BLOB_READ_WRITE_TOKEN"]
        ? { token: process.env["BLOB_READ_WRITE_TOKEN"] }
        : {}),
    },
  );
  return { url: blob.url, model };
}

interface SongsState {
  status: "working" | "done" | "error";
  songs: SongItem[];
  attempts: number;
  updatedAt: string;
  error?: string;
}

const songsKey = (id: string) => `songs:${id}`;
const MAX_ATTEMPTS = 4;

export function hasSongs(order: Order): boolean {
  return order.paid && order.paidExtras.includes(SONGS_EXTRA_ID);
}

export async function songsStatus(id: string): Promise<SongsStatus & { stale: boolean }> {
  const state = await getJson<SongsState>(songsKey(id));
  if (!state) return { state: "none", songs: [], stale: false };
  const age = Date.now() - new Date(state.updatedAt).getTime();
  return {
    state: state.status,
    songs: state.songs,
    stale: state.status === "working" && age > 240_000 && state.attempts < MAX_ATTEMPTS,
  };
}

/** Crea las canciones que falten del pedido. Corre en una llamada propia del servidor. */
export async function makeSongs(id: string, force = false): Promise<void> {
  const order = await getOrder(id);
  if (!order || (!force && !hasSongs(order)) || order.book.pages.length === 0) return;
  const current = await getJson<SongsState>(songsKey(id));
  if (current?.status === "done") return;
  const state: SongsState = {
    status: "working",
    songs: current?.songs ?? [],
    attempts: (current?.attempts ?? 0) + 1,
    updatedAt: new Date().toISOString(),
  };
  await setJson(songsKey(id), state);
  const missing = SONG_STYLES.filter((style) => !state.songs.some((s) => s.style === style.id));
  const results = await Promise.allSettled(
    missing.map(async (style) => {
      const lyrics = await writeLyrics(order, style);
      const song = await generateSong(order, style, lyrics);
      return { style: style.id, title: style.title, url: song.url } satisfies SongItem;
    }),
  );
  let error = "";
  for (const result of results) {
    if (result.status === "fulfilled") state.songs.push(result.value);
    else error = result.reason instanceof Error ? result.reason.message : String(result.reason);
  }
  state.songs.sort(
    (a, b) =>
      SONG_STYLES.findIndex((s) => s.id === a.style) -
      SONG_STYLES.findIndex((s) => s.id === b.style),
  );
  const complete = state.songs.length === SONG_STYLES.length;
  state.status = complete ? "done" : state.attempts >= MAX_ATTEMPTS ? "error" : "working";
  // Si faltó alguna, queda "en proceso" con fecha vieja para que se reintente sola.
  state.updatedAt = complete
    ? new Date().toISOString()
    : new Date(Date.now() - 200_000).toISOString();
  if (error) state.error = error.slice(0, 300);
  else delete state.error;
  await setJson(songsKey(id), state);
}

/** Llama al propio servidor para crear las canciones en una llamada nueva. */
export async function kickSongs(id: string, origin: string): Promise<void> {
  try {
    await fetch(`${origin}/api/song`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: id, step: stepSignature(id) }),
      signal: AbortSignal.timeout(4000),
    });
  } catch {
    // Solo interesa que la llamada salga: el trabajo sigue por su cuenta.
  }
}
