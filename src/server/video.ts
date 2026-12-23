import { put } from "@vercel/blob";
import { loadImageAsDataUrl, saveImage } from "./store";

/**
 * Videos para anuncios con Veo en Vertex AI (créditos de Google Cloud).
 * Uso interno desde /api/admin/video: crea fotogramas de referencia, inicia el video
 * y consulta cuándo terminó. Los resultados se guardan en Vercel Blob.
 */

const VEO_MODEL_DEFAULT = "veo-3.1-generate-001";

function vertexConfig() {
  const apiKey = process.env["VERTEX_API_KEY"];
  if (!apiKey) throw new Error("vertex_key_missing");
  return {
    apiKey,
    project: process.env["VERTEX_PROJECT"] || "766356194201",
  };
}

function modelUrl(location: string, model: string, method: string): string {
  const { apiKey, project } = vertexConfig();
  const host =
    location === "global" ? "aiplatform.googleapis.com" : `${location}-aiplatform.googleapis.com`;
  return `https://${host}/v1/projects/${encodeURIComponent(project)}/locations/${encodeURIComponent(location)}/publishers/google/models/${encodeURIComponent(model)}:${method}?key=${encodeURIComponent(apiKey)}`;
}

async function callJson(url: string, body: unknown): Promise<Record<string, unknown>> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`vertex_${response.status}: ${text.slice(0, 600)}`);
  return JSON.parse(text) as Record<string, unknown>;
}

function splitDataUrl(dataUrl: string): { mimeType: string; data: string } {
  const match = /^data:([^;]+);base64,(.+)$/s.exec(dataUrl);
  if (!match?.[1] || !match[2]) throw new Error("bad_image");
  return { mimeType: match[1], data: match[2] };
}

/** Fotograma vertical (9:16) estilo video casero; acepta imágenes de referencia para mantener personajes. */
export async function createFrame(prompt: string, references: string[]): Promise<string> {
  const parts: Array<Record<string, unknown>> = [{ text: prompt }];
  for (const ref of references) {
    const { mimeType, data } = splitDataUrl(await loadImageAsDataUrl(ref));
    parts.push({ inlineData: { mimeType, data } });
  }
  const model =
    process.env["VERTEX_IMAGE_MODEL"] ||
    process.env["GEMINI_IMAGE_MODEL"] ||
    "gemini-nano-banana-2.1";
  const json = await callJson(
    modelUrl(process.env["VERTEX_LOCATION"] || "global", model, "generateContent"),
    {
      contents: [{ role: "user", parts }],
      generationConfig: {
        responseModalities: ["IMAGE"],
        imageConfig: { aspectRatio: "9:16", imageSize: "1K" },
      },
    },
  );
  const found = JSON.stringify(json).match(/"mimeType":"(image\/[a-z]+)","data":"([^"]{200,})"/);
  if (!found?.[1] || !found[2])
    throw new Error(`frame_missing: ${JSON.stringify(json).slice(0, 400)}`);
  return saveImage(`videos/frame-${Date.now()}`, `data:${found[1]};base64,${found[2]}`);
}

export interface VideoStart {
  prompt: string;
  /** Fotograma inicial (URL o data URL). */
  image?: string;
  model?: string;
  location?: string;
  durationSeconds?: number;
  personGeneration?: string;
  aspectRatio?: string;
  generateAudio?: boolean;
}

/** Inicia un video de Veo. Devuelve el nombre de la operación para consultarla después. */
export async function startVideo(req: VideoStart): Promise<string> {
  const instance: Record<string, unknown> = { prompt: req.prompt };
  if (req.image) {
    const { mimeType, data } = splitDataUrl(await loadImageAsDataUrl(req.image));
    instance["image"] = { bytesBase64Encoded: data, mimeType };
  }
  const json = await callJson(
    modelUrl(req.location || "us-central1", req.model || VEO_MODEL_DEFAULT, "predictLongRunning"),
    {
      instances: [instance],
      parameters: {
        aspectRatio: req.aspectRatio || "9:16",
        durationSeconds: req.durationSeconds ?? 8,
        generateAudio: req.generateAudio ?? true,
        sampleCount: 1,
        personGeneration: req.personGeneration || "allow_all",
      },
    },
  );
  const name = json["name"];
  if (typeof name !== "string")
    throw new Error(`no_operation: ${JSON.stringify(json).slice(0, 300)}`);
  return name;
}

/** Consulta un video. Si terminó, lo guarda en Blob y devuelve su URL. */
export async function pollVideo(
  operationName: string,
  model?: string,
  location?: string,
): Promise<{ done: boolean; url?: string; detail?: string }> {
  const json = await callJson(
    modelUrl(location || "us-central1", model || VEO_MODEL_DEFAULT, "fetchPredictOperation"),
    { operationName },
  );
  if (!json["done"]) return { done: false };
  const response = (json["response"] ?? {}) as Record<string, unknown>;
  const videos = (response["videos"] ?? []) as Array<Record<string, unknown>>;
  const video = videos[0];
  const data = video?.["bytesBase64Encoded"];
  if (typeof data !== "string") {
    return { done: true, detail: JSON.stringify(json).slice(0, 800) };
  }
  const token = process.env["BLOB_READ_WRITE_TOKEN"];
  if (!token) throw new Error("blob_missing");
  const blob = await put(`videos/video-${Date.now()}.mp4`, Buffer.from(data, "base64"), {
    access: "public",
    addRandomSuffix: true,
    contentType: "video/mp4",
    token,
  });
  return { done: true, url: blob.url };
}

/** Envuelve PCM de 16 bits mono en un WAV. */
function pcmToWav(pcm: Buffer, sampleRate: number): Buffer {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

export interface SpeechRequest {
  text: string;
  voice?: string;
  languageCode?: string;
  model?: string;
}

/** Narración con Gemini TTS en Vertex. Devuelve la URL del WAV en Blob. */
export async function createSpeech(req: SpeechRequest): Promise<string> {
  const { apiKey, project } = vertexConfig();
  const model = req.model || "gemini-2.5-flash-tts";
  const url = `https://aiplatform.googleapis.com/v1beta1/projects/${encodeURIComponent(project)}/locations/global/publishers/google/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const json = await callJson(url, {
    contents: [{ role: "user", parts: [{ text: req.text }] }],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: {
        languageCode: req.languageCode || "es-419",
        voiceConfig: { prebuiltVoiceConfig: { voiceName: req.voice || "Aoede" } },
      },
    },
  });
  const found = JSON.stringify(json).match(/"mimeType":"(audio\/[^"]+)","data":"([^"]{100,})"/);
  if (!found?.[1] || !found[2])
    throw new Error(`audio_missing: ${JSON.stringify(json).slice(0, 400)}`);
  const rate = Number(/rate=(\d+)/.exec(found[1])?.[1] ?? 24000);
  const wav = pcmToWav(Buffer.from(found[2], "base64"), rate);
  const token = process.env["BLOB_READ_WRITE_TOKEN"];
  if (!token) throw new Error("blob_missing");
  const blob = await put(`videos/voz-${Date.now()}.wav`, wav, {
    access: "public",
    addRandomSuffix: true,
    contentType: "audio/wav",
    token,
  });
  return blob.url;
}
