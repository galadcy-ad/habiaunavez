import { execFile } from "node:child_process";
import { createHmac } from "node:crypto";
import { chmod, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { put } from "@vercel/blob";
import { VIDEO_EXTRA_ID } from "@/lib/checkout-config";
import type { VideoStatus } from "@/lib/book-types";
import { getOrder, getOrderImages, type Order } from "./orders";
import { getJson, increment, setJson } from "./store";
import { createSpeech, pollVideo, startVideo } from "./video";

/**
 * Video del cuento: cada página se anima con Veo, se narra con Gemini TTS y se une
 * con ffmpeg. El trabajo avanza por pasos cortos que se encadenan solos, porque
 * una sola llamada del servidor no alcanza para todo el libro.
 */

const VEO_MODEL = "veo-3.1-fast-generate-001";
/** Segundos que Veo anima por página (solo acepta 4, 6 u 8). */
const CLIP_SECONDS = 6;
/** La animación se muestra un poco más lenta para durar esto en pantalla. */
const SHOWN_SECONDS = 7;
const VOICE_TEMPO = 1.25;
const WIDTH = 1280;
const HEIGHT = 720;
const FPS = 24;
/** Tiempo de trabajo por llamada, con margen bajo el límite de 300 s. */
const STEP_BUDGET_MS = 215_000;
const MAX_STEPS = 60;
const FFMPEG_SOURCE =
  "https://github.com/eugeneware/ffmpeg-static/releases/download/b6.0/ffmpeg-linux-x64.gz";

interface VideoState {
  status: "working" | "done" | "error";
  startedAt: string;
  updatedAt: string;
  steps: number;
  /** Operación de Veo en curso por página. */
  ops: Record<string, string>;
  /** Intentos de animación por página. */
  tries: Record<string, number>;
  /** Animación lista por página; "still" si se usa la ilustración fija. */
  clips: Record<string, string>;
  /** Narración por parte: "intro" o el número de página. */
  voices: Record<string, string>;
  /** Tramo de video ya armado por parte: "intro", número de página o "end". */
  segments: Record<string, string>;
  url?: string;
  error?: string;
  /** Solo en pruebas: cuántas páginas incluye. */
  maxPages?: number;
}

const stateKey = (id: string) => `video:${id}`;
const lockKey = (id: string) => `video-lock:${id}`;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function token(): string {
  return process.env["BLOB_READ_WRITE_TOKEN"] ?? "";
}

/** Firma para que solo el propio servidor pueda encadenar el siguiente paso. */
export function stepSignature(id: string): string {
  const secret = process.env["HOTMART_HOTTOK"] || process.env["BETA_ACCESS_CODE"] || "dev";
  return createHmac("sha256", secret).update(`video:${id}`).digest("hex");
}

function run(bin: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(bin, args, { maxBuffer: 16 * 1024 * 1024 }, (error, _stdout, stderr) => {
      if (error) reject(new Error(`ffmpeg: ${String(stderr).slice(-700)}`));
      else resolve(String(stderr));
    });
  });
}

async function exists(path: string): Promise<boolean> {
  return stat(path).then(
    (s) => s.size > 0,
    () => false,
  );
}

async function download(url: string, path: string): Promise<void> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`fetch_${response.status}: ${url.slice(0, 120)}`);
  await writeFile(path, Buffer.from(await response.arrayBuffer()));
}

/** ffmpeg no viene en el servidor: se baja una vez y queda guardado en Blob. */
async function ffmpegBinary(): Promise<string> {
  const local = process.env["FFMPEG_PATH"];
  if (local) return local;
  const path = "/tmp/ffmpeg-hv";
  if (await exists(path)) return path;
  let packed: Buffer | null = null;
  const saved = await getJson<string>("video-ffmpeg-gz-url");
  if (saved) {
    const response = await fetch(saved);
    if (response.ok) packed = Buffer.from(await response.arrayBuffer());
  }
  if (!packed) {
    const response = await fetch(FFMPEG_SOURCE);
    if (!response.ok) throw new Error(`ffmpeg_download_${response.status}`);
    packed = Buffer.from(await response.arrayBuffer());
    if (token()) {
      const blob = await put("tools/ffmpeg-linux-x64.gz", packed, {
        access: "public",
        addRandomSuffix: true,
        contentType: "application/gzip",
        token: token(),
      });
      await setJson("video-ffmpeg-gz-url", blob.url);
    }
  }
  await writeFile(path, gunzipSync(packed));
  await chmod(path, 0o755);
  return path;
}

async function ensureAsset(origin: string, name: string, dir: string): Promise<string> {
  const path = `${dir}/${name}`;
  if (!(await exists(path))) await download(`${origin}/video/${name}`, path);
  return path;
}

async function upload(path: string, name: string, contentType: string): Promise<string> {
  const data = await readFile(path);
  if (!token()) {
    // Sin Blob (desarrollo): el archivo queda en disco.
    return `file://${path}`;
  }
  const blob = await put(name, data, {
    access: "public",
    addRandomSuffix: true,
    contentType,
    token: token(),
  });
  return blob.url;
}

async function fetchTo(url: string, path: string): Promise<void> {
  const data = /^data:[^;]+;base64,(.+)$/s.exec(url);
  if (data?.[1]) {
    await writeFile(path, Buffer.from(data[1], "base64"));
    return;
  }
  if (url.startsWith("file://")) {
    await writeFile(path, await readFile(url.slice(7)));
    return;
  }
  await download(url, path);
}

/** Parte el texto en líneas para los subtítulos. */
function wrap(text: string, width: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.replace(/\s+/g, " ").trim().split(" ")) {
    if (line && (line + " " + word).length > width) {
      lines.push(line);
      line = word;
    } else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  return lines;
}

/** Filtros de ffmpeg que dibujan la franja de subtítulos (español grande, inglés pequeño). */
async function captionFilters(
  dir: string,
  tag: string,
  es: string,
  en: string,
  fonts: { bold: string; semi: string },
  big = false,
): Promise<string[]> {
  const esSize = big ? 38 : 22;
  const enSize = big ? 22 : 16;
  const esLines = wrap(es, big ? 44 : 78);
  const enLines = en ? wrap(en, big ? 70 : 100) : [];
  const esStep = Math.round(esSize * 1.32);
  const enStep = Math.round(enSize * 1.35);
  const boxH = esLines.length * esStep + enLines.length * enStep + 22;
  const top = HEIGHT - boxH - 16;
  const filters = [`drawbox=x=190:y=${top}:w=${WIDTH - 380}:h=${boxH}:color=0xFFFAF0@0.86:t=fill`];
  let y = top + 10;
  const add = async (text: string, size: number, font: string, color: string, index: number) => {
    const file = `${dir}/${tag}-${index}.txt`;
    await writeFile(file, text);
    filters.push(
      `drawtext=fontfile=${font}:textfile=${file}:fontsize=${size}:fontcolor=${color}:x=(w-text_w)/2:y=${y}`,
    );
  };
  let index = 0;
  for (const text of esLines) {
    await add(text, esSize, fonts.bold, "0x3C281E", index++);
    y += esStep;
  }
  y += 2;
  for (const text of enLines) {
    await add(text, enSize, fonts.semi, "0x785F50", index++);
    y += enStep;
  }
  return filters;
}

async function duration(ffmpeg: string, path: string): Promise<number> {
  const log = await run(ffmpeg, ["-hide_banner", "-i", path, "-f", "null", "-"]).catch((e) =>
    String(e),
  );
  const all = [...log.matchAll(/time=(\d+):(\d+):(\d+\.\d+)/g)];
  const last = all[all.length - 1];
  if (!last) return 8;
  return Number(last[1]) * 3600 + Number(last[2]) * 60 + Number(last[3]);
}

const ENCODE = [
  "-c:v",
  "libx264",
  "-preset",
  "veryfast",
  "-crf",
  "23",
  "-pix_fmt",
  "yuv420p",
  "-r",
  String(FPS),
  "-video_track_timescale",
  "12288",
  "-c:a",
  "aac",
  "-b:a",
  "128k",
  "-ar",
  "48000",
  "-ac",
  "2",
];

/** Fondo desenfocado a pantalla completa con la imagen nítida al centro. */
function framed(input: string, fgWidth: number): string {
  const x = Math.round((WIDTH - fgWidth) / 2);
  return (
    `${input}split[fa][fb];` +
    `[fa]scale=160:90,boxblur=5:2,scale=${WIDTH}:${HEIGHT},eq=brightness=-0.1[bg];` +
    `[fb]scale=${fgWidth}:${HEIGHT}[fg];[bg][fg]overlay=${x}:0`
  );
}

interface Part {
  key: string;
  textEs: string;
  textEn: string;
  image: string;
}

function parts(order: Order, images: Record<string, string>, maxPages?: number): Part[] {
  const pages = order.book.pages.slice(0, maxPages ?? order.book.pages.length);
  return pages.map((page, index) => ({
    key: String(index),
    textEs: page.textEs,
    textEn: page.textEn,
    image: images[String(index)] ?? "",
  }));
}

export async function renderPage(
  ffmpeg: string,
  dir: string,
  part: Part,
  clip: string,
  voice: string,
  fonts: { bold: string; semi: string },
): Promise<string> {
  const voicePath = `${dir}/voz-${part.key}.wav`;
  await fetchTo(voice, voicePath);
  const total = Math.max(SHOWN_SECONDS, (await duration(ffmpeg, voicePath)) / VOICE_TEMPO + 0.9);
  const captions = await captionFilters(dir, `p${part.key}`, part.textEs, part.textEn, fonts);
  const fades = `fade=t=in:st=0:d=0.35,fade=t=out:st=${(total - 0.35).toFixed(2)}:d=0.35`;
  const out = `${dir}/seg-${part.key}.mp4`;
  let inputs: string[];
  let source: string;
  if (clip === "still") {
    const image = `${dir}/img-${part.key}`;
    await fetchTo(part.image, image);
    const frames = Math.ceil(total * FPS);
    inputs = ["-loop", "1", "-t", total.toFixed(2), "-i", image];
    source = `[0:v]scale=1440:1080,zoompan=z='1+0.07*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=960x720:fps=${FPS},`;
  } else {
    const video = `${dir}/clip-${part.key}.mp4`;
    await fetchTo(clip, video);
    inputs = ["-i", video];
    // Veo entrega 16:9 con la ilustración 4:3 al centro.
    source = `[0:v]crop=ih*4/3:ih,setpts=PTS*${(SHOWN_SECONDS / CLIP_SECONDS).toFixed(4)},fps=${FPS},tpad=stop_mode=clone:stop_duration=40,`;
  }
  const filter =
    `${framed(source, 960)},${captions.join(",")},${fades}[v];` +
    `[1:a]atempo=${VOICE_TEMPO},adelay=350|350,apad[a]`;
  await run(ffmpeg, [
    "-y",
    "-loglevel",
    "error",
    ...inputs,
    "-i",
    voicePath,
    "-filter_complex",
    filter,
    "-map",
    "[v]",
    "-map",
    "[a]",
    "-t",
    total.toFixed(2),
    ...ENCODE,
    out,
  ]);
  return out;
}

export async function renderCard(
  ffmpeg: string,
  dir: string,
  key: "intro" | "end",
  cover: string,
  es: string,
  en: string,
  voice: string | null,
  fonts: { bold: string; semi: string },
): Promise<string> {
  const image = `${dir}/cover`;
  if (!(await exists(image))) await fetchTo(cover, image);
  let total = 3.5;
  const audio: string[] = [];
  let audioFilter = "anullsrc=r=48000:cl=stereo[a]";
  if (voice) {
    const voicePath = `${dir}/voz-${key}.wav`;
    await fetchTo(voice, voicePath);
    total = (await duration(ffmpeg, voicePath)) / VOICE_TEMPO + 1.4;
    audio.push("-i", voicePath);
    audioFilter = `[1:a]atempo=${VOICE_TEMPO},adelay=500|500,apad[a]`;
  }
  const frames = Math.ceil(total * FPS);
  const captions = await captionFilters(dir, key, es, en, fonts, true);
  const fades = `fade=t=in:st=0:d=0.5,fade=t=out:st=${(total - 0.5).toFixed(2)}:d=0.5`;
  const source = `[0:v]scale=810:1080,zoompan=z='1+0.06*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=540x720:fps=${FPS},`;
  const out = `${dir}/seg-${key}.mp4`;
  await run(ffmpeg, [
    "-y",
    "-loglevel",
    "error",
    "-loop",
    "1",
    "-t",
    total.toFixed(2),
    "-i",
    image,
    ...audio,
    "-filter_complex",
    `${framed(source, 540)},${captions.join(",")},${fades}[v];${audioFilter}`,
    "-map",
    "[v]",
    "-map",
    "[a]",
    "-t",
    total.toFixed(2),
    ...ENCODE,
    out,
  ]);
  return out;
}

const NARRATOR = "Lee como narradora de cuentos infantiles, con voz cálida y expresiva: ";

function clipPrompt(scene: string): string {
  return (
    "Gently animate this children's storybook illustration. Subtle, natural character " +
    "movement (blinking, breathing, small gestures), soft ambient motion and a very slow " +
    "camera push-in. Keep exactly the same art style, characters, colors and composition. " +
    `No text, no new characters, no scene change. Scene: ${scene}`
  ).slice(0, 900);
}

async function save(id: string, state: VideoState): Promise<void> {
  state.updatedAt = new Date().toISOString();
  await setJson(stateKey(id), state);
}

function mock(): boolean {
  return !process.env["VERTEX_API_KEY"];
}

/** Narración de prueba sin claves: un tono suave de unos segundos. */
async function mockVoice(ffmpeg: string, dir: string, key: string): Promise<string> {
  const path = `${dir}/mock-voz-${key}.wav`;
  await run(ffmpeg, [
    "-y",
    "-loglevel",
    "error",
    "-f",
    "lavfi",
    "-i",
    "sine=frequency=330:duration=9",
    "-af",
    "volume=0.05",
    path,
  ]);
  return `file://${path}`;
}

/**
 * Avanza el video todo lo que cabe en una llamada. Devuelve true si quedó trabajo
 * pendiente y hay que encadenar otro paso.
 */
export async function advanceVideo(id: string, origin: string): Promise<boolean> {
  const state = await getJson<VideoState>(stateKey(id));
  if (!state || state.status !== "working") return false;
  if ((await increment(lockKey(id), 280)) !== 1) return false;
  const started = Date.now();
  const timeLeft = () => STEP_BUDGET_MS - (Date.now() - started);
  const dir = `/tmp/video-${id}`;
  try {
    state.steps += 1;
    if (state.steps > MAX_STEPS) throw new Error("too_many_steps");
    const order = await getOrder(id);
    if (!order) throw new Error("order_missing");
    const images = await getOrderImages(id);
    const all = parts(order, images, state.maxPages);
    if (!all.length || !images["cover"] || all.some((part) => !part.image)) {
      // El libro aún se está ilustrando: se reintenta en el siguiente paso.
      await save(id, state);
      await sleep(Math.min(20_000, Math.max(0, timeLeft())));
      return true;
    }
    await mkdir(dir, { recursive: true });
    const ffmpeg = await ffmpegBinary();
    const fonts = {
      bold: await ensureAsset(origin, "Nunito-Bold.ttf", dir),
      semi: await ensureAsset(origin, "Nunito-SemiBold.ttf", dir),
    };

    // 1. Animaciones: se piden todas a Veo (de a pocas para no pasar su límite).
    const requestClips = async () => {
      let requested = 0;
      for (const part of all) {
        if (state.clips[part.key] || state.ops[part.key] || requested >= 5) continue;
        if (mock() || (state.tries[part.key] ?? 0) >= 2) {
          state.clips[part.key] = "still";
          continue;
        }
        state.tries[part.key] = (state.tries[part.key] ?? 0) + 1;
        try {
          const scene = order.book.pages[Number(part.key)]?.scene ?? "";
          state.ops[part.key] = await startVideo({
            prompt: clipPrompt(scene),
            image: part.image,
            model: VEO_MODEL,
            durationSeconds: CLIP_SECONDS,
            aspectRatio: "16:9",
            generateAudio: false,
          });
          requested++;
        } catch (error) {
          console.error("video clip start failed", id, part.key, String(error).slice(0, 300));
          // Límite de Veo: se deja para la próxima vuelta sin gastar el intento.
          if (/vertex_429/.test(String(error))) {
            state.tries[part.key] = (state.tries[part.key] ?? 1) - 1;
            break;
          }
        }
      }
      await save(id, state);
    };
    await requestClips();

    // 2. Narraciones (título y cada página), de tres en tres.
    const voiceJobs: Array<{ key: string; text: string }> = [];
    if (!state.voices["intro"]) voiceJobs.push({ key: "intro", text: order.book.titleEs });
    for (const part of all)
      if (!state.voices[part.key]) voiceJobs.push({ key: part.key, text: part.textEs });
    const voiceWorker = async () => {
      for (let job = voiceJobs.shift(); job; job = voiceJobs.shift()) {
        if (timeLeft() < 60_000) return;
        try {
          state.voices[job.key] = mock()
            ? await mockVoice(ffmpeg, dir, job.key)
            : await createSpeech({ text: NARRATOR + job.text });
        } catch (error) {
          console.error("video voice failed", id, job.key, String(error).slice(0, 300));
          await sleep(4000);
        }
      }
    };
    await Promise.all([voiceWorker(), voiceWorker(), voiceWorker()]);
    await save(id, state);

    // 3. Se arman los tramos a medida que llegan las animaciones.
    const cover = images["cover"];
    while (timeLeft() > 45_000) {
      for (const [key, operation] of Object.entries(state.ops)) {
        try {
          const result = await pollVideo(operation, VEO_MODEL);
          if (!result.done) continue;
          delete state.ops[key];
          if (result.url) state.clips[key] = result.url;
          else console.error("video clip empty", id, key, result.detail?.slice(0, 300));
        } catch (error) {
          console.error("video poll failed", id, key, String(error).slice(0, 300));
        }
      }
      await requestClips();

      if (!state.segments["intro"] && state.voices["intro"]) {
        const path = await renderCard(
          ffmpeg,
          dir,
          "intro",
          cover,
          order.book.titleEs,
          order.book.titleEn,
          state.voices["intro"],
          fonts,
        );
        state.segments["intro"] = await upload(path, `videos/${id}/intro.mp4`, "video/mp4");
        await save(id, state);
      }
      if (!state.segments["end"]) {
        const path = await renderCard(
          ffmpeg,
          dir,
          "end",
          cover,
          "Fin",
          `Un cuento hecho con amor para ${order.request.childName}`,
          null,
          fonts,
        );
        state.segments["end"] = await upload(path, `videos/${id}/fin.mp4`, "video/mp4");
        await save(id, state);
      }
      let rendered = false;
      for (const part of all) {
        if (timeLeft() < 45_000) break;
        const clip = state.clips[part.key];
        const voice = state.voices[part.key];
        if (state.segments[part.key] || !clip || !voice) continue;
        const path = await renderPage(ffmpeg, dir, part, clip, voice, fonts);
        state.segments[part.key] = await upload(
          path,
          `videos/${id}/pagina-${part.key}.mp4`,
          "video/mp4",
        );
        await save(id, state);
        rendered = true;
      }

      const order_ = ["intro", ...all.map((part) => part.key), "end"];
      if (order_.every((key) => state.segments[key])) {
        if (timeLeft() < 45_000) return true;
        state.url = await joinVideo(ffmpeg, dir, origin, id, order_, state.segments);
        state.status = "done";
        await save(id, state);
        await rm(dir, { recursive: true, force: true }).catch(() => undefined);
        return false;
      }
      const missingVoice = ["intro", ...all.map((part) => part.key)].some(
        (key) => !state.voices[key],
      );
      if (missingVoice) return true;
      if (!rendered) await sleep(8000);
    }
    await save(id, state);
    return true;
  } catch (error) {
    console.error("video failed", id, error);
    state.error = String(error).slice(0, 500);
    // Un fallo suelto se reintenta en el paso siguiente; si se repite, se detiene.
    if (state.steps > MAX_STEPS || /order_missing/.test(state.error)) state.status = "error";
    await save(id, state);
    return state.status === "working";
  } finally {
    await setJson(lockKey(id), 0);
  }
}

export async function joinVideo(
  ffmpeg: string,
  dir: string,
  origin: string,
  id: string,
  keys: string[],
  segments: Record<string, string>,
): Promise<string> {
  const lines: string[] = [];
  for (const key of keys) {
    const path = `${dir}/join-${key}.mp4`;
    const local = `${dir}/seg-${key}.mp4`;
    if (await exists(local)) lines.push(`file '${local}'`);
    else {
      await fetchTo(segments[key] ?? "", path);
      lines.push(`file '${path}'`);
    }
  }
  const list = `${dir}/lista.txt`;
  await writeFile(list, lines.join("\n"));
  const music = await ensureAsset(origin, "musica.mp3", dir);
  const out = `${dir}/video.mp4`;
  await run(ffmpeg, [
    "-y",
    "-loglevel",
    "error",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    list,
    "-stream_loop",
    "-1",
    "-i",
    music,
    "-filter_complex",
    "[1:a]volume=0.2[m];[0:a][m]amix=inputs=2:duration=first:normalize=0[a]",
    "-map",
    "0:v",
    "-map",
    "[a]",
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-b:a",
    "160k",
    "-movflags",
    "+faststart",
    out,
  ]);
  return upload(out, `videos/${id}/cuento.mp4`, "video/mp4");
}

/** Deja el video en cola. No hace nada si ya está en marcha o terminado. */
export async function queueVideo(id: string, maxPages?: number, restart = false): Promise<void> {
  const current = await getJson<VideoState>(stateKey(id));
  if (current && !restart && current.status !== "error") return;
  const now = new Date().toISOString();
  await setJson(stateKey(id), {
    status: "working",
    startedAt: now,
    updatedAt: now,
    steps: 0,
    ops: {},
    tries: {},
    clips: restart ? {} : (current?.clips ?? {}),
    voices: restart ? {} : (current?.voices ?? {}),
    segments: restart ? {} : (current?.segments ?? {}),
    ...(maxPages ? { maxPages } : {}),
  } satisfies VideoState);
}

/** Llama al propio servidor para que el siguiente paso corra en una llamada nueva. */
export async function kickVideo(id: string, origin: string): Promise<void> {
  try {
    await fetch(`${origin}/api/video`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: id, step: stepSignature(id) }),
      signal: AbortSignal.timeout(4000),
    });
  } catch {
    // Solo interesa que la llamada salga: el paso sigue corriendo por su cuenta.
  }
}

export function hasVideo(order: Order): boolean {
  return order.paid && order.paidExtras.includes(VIDEO_EXTRA_ID);
}

export async function videoStatus(id: string): Promise<VideoStatus & { stale: boolean }> {
  const state = await getJson<VideoState>(stateKey(id));
  if (!state) return { state: "none", progress: 0, stale: false };
  const total = (state.maxPages ?? 15) * 3 + 4;
  const done =
    Object.keys(state.clips).length +
    Object.keys(state.voices).length +
    Object.keys(state.segments).length;
  const stale = Date.now() - new Date(state.updatedAt).getTime() > 90_000;
  return {
    state: state.status,
    progress: state.status === "done" ? 100 : Math.min(97, Math.round((done / total) * 100)),
    ...(state.url ? { url: state.url } : {}),
    stale: state.status === "working" && stale,
  };
}
