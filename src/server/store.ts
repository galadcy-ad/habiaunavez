import { Redis } from "@upstash/redis";
import { put } from "@vercel/blob";

/**
 * Almacenamiento del servidor: Redis (Upstash) para datos y Vercel Blob para imágenes.
 * Sin esas variables de entorno usa la memoria del proceso, que solo sirve para desarrollo.
 */
const memory = new Map<string, unknown>();

let redisClient: Redis | null | undefined;
function redis(): Redis | null {
  if (redisClient !== undefined) return redisClient;
  const url = process.env["KV_REST_API_URL"] ?? process.env["UPSTASH_REDIS_REST_URL"];
  const token = process.env["KV_REST_API_TOKEN"] ?? process.env["UPSTASH_REDIS_REST_TOKEN"];
  redisClient = url && token ? new Redis({ url, token }) : null;
  return redisClient;
}

export function hasDurableStorage(): boolean {
  return redis() !== null;
}

export async function getJson<T>(key: string): Promise<T | null> {
  const client = redis();
  if (client) return (await client.get<T>(key)) ?? null;
  return (memory.get(key) as T | undefined) ?? null;
}

export async function setJson(key: string, value: unknown): Promise<void> {
  const client = redis();
  if (client) await client.set(key, value);
  else memory.set(key, value);
}

export async function getHash(key: string): Promise<Record<string, string>> {
  const client = redis();
  if (client) return (await client.hgetall<Record<string, string>>(key)) ?? {};
  return { ...((memory.get(key) as Record<string, string> | undefined) ?? {}) };
}

export async function setHashField(key: string, field: string, value: string): Promise<void> {
  const client = redis();
  if (client) {
    await client.hset(key, { [field]: value });
    return;
  }
  const current = (memory.get(key) as Record<string, string> | undefined) ?? {};
  memory.set(key, { ...current, [field]: value });
}

/** Lista las claves que empiezan con un prefijo. */
export async function listKeys(prefix: string): Promise<string[]> {
  const client = redis();
  if (!client) return [...memory.keys()].filter((key) => key.startsWith(prefix));
  const keys: string[] = [];
  let cursor = "0";
  do {
    const [next, batch] = await client.scan(cursor, { match: `${prefix}*`, count: 500 });
    keys.push(...batch);
    cursor = String(next);
  } while (cursor !== "0" && keys.length < 5000);
  return keys;
}

/** Agrega un valor al inicio de una lista, sin repetirlo. */
export async function pushUnique(key: string, value: string): Promise<void> {
  const list = (await getJson<string[]>(key)) ?? [];
  if (list.includes(value)) return;
  await setJson(key, [value, ...list].slice(0, 50));
}

/** Suma uno a un contador que vence solo. Devuelve el valor nuevo. */
export async function increment(key: string, ttlSeconds: number): Promise<number> {
  const client = redis();
  if (client) {
    const count = await client.incr(key);
    if (count === 1) await client.expire(key, ttlSeconds);
    return count;
  }
  const count = ((memory.get(key) as number | undefined) ?? 0) + 1;
  memory.set(key, count);
  return count;
}

/**
 * Guarda una imagen (data URL) y devuelve la dirección para mostrarla.
 * Con Vercel Blob es una URL pública; sin Blob se devuelve la misma data URL.
 */
export async function saveImage(path: string, dataUrl: string): Promise<string> {
  const token = process.env["BLOB_READ_WRITE_TOKEN"];
  const match = /^data:([^;]+);base64,(.+)$/s.exec(dataUrl);
  if (!token || !match?.[1] || !match[2]) return dataUrl;
  const extension = match[1].includes("png") ? "png" : match[1].includes("svg") ? "svg" : "jpg";
  const blob = await put(`${path}.${extension}`, Buffer.from(match[2], "base64"), {
    access: "public",
    addRandomSuffix: true,
    contentType: match[1],
    token,
  });
  return blob.url;
}

/** Lee una imagen guardada y la devuelve como data URL (para usarla de referencia). */
export async function loadImageAsDataUrl(stored: string): Promise<string> {
  if (stored.startsWith("data:")) return stored;
  const response = await fetch(stored);
  if (!response.ok) throw new Error(`image_fetch_${response.status}`);
  const type = response.headers.get("content-type") ?? "image/jpeg";
  const data = Buffer.from(await response.arrayBuffer()).toString("base64");
  return `data:${type};base64,${data}`;
}
