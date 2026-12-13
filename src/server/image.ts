import type { ImageRequest, ImageResponse } from "@/lib/book-types";

const STYLE =
  "Illustration for a children's picture book in the style of a modern 3D animated family feature film: " +
  "appealing stylized characters with big expressive eyes and soft rounded shapes, rich detailed textures, " +
  "cinematic warm lighting with a golden glow, vibrant saturated colors, a lush magical environment with depth, " +
  "joyful and heartwarming mood. Original characters only. " +
  "No text, no letters, no numbers, no logos, no watermark anywhere in the image.";

const COLORING_PROMPT =
  "Turn the attached illustration into a page for a children's coloring book. Keep the same composition, characters and setting. " +
  "Draw only clean, bold black outlines on a pure white background: no color, no gray, no shading, no filled areas, no text. " +
  "Simplify small details so the shapes are easy for a young child to color in.";

function buildPrompt(req: ImageRequest): string {
  if (req.kind === "coloring") return COLORING_PROMPT;
  if (req.kind === "asset") return `${STYLE}\n\n${req.scene}`;
  const parts = [
    STYLE,
    `Main character (must look exactly like this on every page): ${req.characterSheet}`,
  ];
  if (req.supportingCast.trim()) parts.push(`Recurring characters: ${req.supportingCast}`);
  if (req.reference) {
    parts.push(
      "The attached image is the book's cover. Keep the main character identical to it: same face, hair, skin tone, proportions and outfit, and keep the same rendering style.",
    );
  }
  parts.push(
    req.kind === "cover"
      ? `Book cover composition, with calm empty space in the upper third for a title to be added later: ${req.scene}`
      : `Scene to illustrate: ${req.scene}`,
  );
  return parts.join("\n\n");
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = /^data:([^;]+);base64,(.+)$/s.exec(dataUrl);
  return match?.[1] && match[2] ? { mimeType: match[1], data: match[2] } : null;
}

/** Busca el último bloque de imagen dentro de la respuesta de la Interactions API. */
function findImage(node: unknown): { mimeType: string; data: string } | null {
  let found: { mimeType: string; data: string } | null = null;
  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (!value || typeof value !== "object") return;
    const obj = value as Record<string, unknown>;
    const data = obj["data"];
    const mimeType = obj["mime_type"];
    if (obj["type"] === "image" && typeof data === "string" && data.length > 100) {
      found = { mimeType: typeof mimeType === "string" ? mimeType : "image/jpeg", data };
    }
    // Formato de Vertex AI: { inlineData: { mimeType, data } }
    const inline = obj["inlineData"] as Record<string, unknown> | undefined;
    if (inline && typeof inline["data"] === "string" && inline["data"].length > 100) {
      const type = inline["mimeType"];
      found = { mimeType: typeof type === "string" ? type : "image/png", data: inline["data"] };
    }
    Object.values(obj).forEach(visit);
  };
  visit(node);
  return found;
}

const RETRY_STATUS = new Set([429, 500, 502, 503, 504]);
const RETRY_WAITS_MS = [3000, 8000, 15000];

/** true si las imágenes salen por Vertex AI (créditos de Google Cloud) en vez de AI Studio. */
export function usesVertex(): boolean {
  return Boolean(process.env["VERTEX_API_KEY"]);
}

function aspectRatio(req: ImageRequest): string {
  return req.kind === "cover" ? "3:4" : req.kind === "asset" ? "1:1" : "4:3";
}

/** Llama a Gemini por Vertex AI con una clave de API (sirve para usar los créditos de Google Cloud). */
async function generateWithVertex(req: ImageRequest, apiKey: string): Promise<ImageResponse> {
  const model =
    process.env["VERTEX_IMAGE_MODEL"] ||
    process.env["GEMINI_IMAGE_MODEL"] ||
    "gemini-nano-banana-2.1";
  const parts: Array<Record<string, unknown>> = [{ text: buildPrompt(req) }];
  const reference = req.reference ? parseDataUrl(req.reference) : null;
  if (reference) parts.push({ inlineData: { mimeType: reference.mimeType, data: reference.data } });
  const body = JSON.stringify({
    contents: [{ role: "user", parts }],
    generationConfig: {
      responseModalities: ["IMAGE"],
      imageConfig: { aspectRatio: aspectRatio(req), imageSize: "1K" },
    },
  });
  // Los modelos de imagen nuevos solo están en la ubicación "global", que exige el proyecto en la ruta.
  const project = process.env["VERTEX_PROJECT"] || "766356194201";
  const location = process.env["VERTEX_LOCATION"] || "global";
  const url = `https://aiplatform.googleapis.com/v1/projects/${encodeURIComponent(project)}/locations/${encodeURIComponent(location)}/publishers/google/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  let response: Response | null = null;
  let detail = "";
  for (let attempt = 0; attempt <= RETRY_WAITS_MS.length; attempt++) {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
    if (response.ok) break;
    detail = (await response.text()).slice(0, 500);
    const wait = RETRY_WAITS_MS[attempt];
    if (!RETRY_STATUS.has(response.status) || wait === undefined) break;
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
  if (!response?.ok) {
    throw new Error(`image_api_${response?.status ?? 0}: ${detail}`);
  }
  const image = findImage(await response.json());
  if (!image) throw new Error("image_missing");
  return { image: `data:${image.mimeType};base64,${image.data}` };
}

export async function generateImage(req: ImageRequest): Promise<ImageResponse> {
  const vertexKey = process.env["VERTEX_API_KEY"];
  if (vertexKey) return generateWithVertex(req, vertexKey);
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) return { image: mockImage(req), mock: true };

  const input: Array<Record<string, string>> = [{ type: "text", text: buildPrompt(req) }];
  const reference = req.reference ? parseDataUrl(req.reference) : null;
  if (reference) {
    input.push({ type: "image", mime_type: reference.mimeType, data: reference.data });
  }

  const body = JSON.stringify({
    model: process.env["GEMINI_IMAGE_MODEL"] || "gemini-nano-banana-2.1",
    input,
    response_format: {
      type: "image",
      mime_type: "image/jpeg",
      aspect_ratio: aspectRatio(req),
      image_size: "1K",
    },
  });

  // El servicio de imágenes a veces responde "saturado": se espera y se reintenta.
  let response: Response | null = null;
  let detail = "";
  for (let attempt = 0; attempt <= RETRY_WAITS_MS.length; attempt++) {
    response = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
      body,
    });
    if (response.ok) break;
    detail = (await response.text()).slice(0, 500);
    const wait = RETRY_WAITS_MS[attempt];
    if (!RETRY_STATUS.has(response.status) || wait === undefined) break;
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
  if (!response?.ok) {
    throw new Error(`image_api_${response?.status ?? 0}: ${detail}`);
  }
  const image = findImage(await response.json());
  if (!image) throw new Error("image_missing");
  return { image: `data:${image.mimeType};base64,${image.data}` };
}

/** Imagen de relleno para probar el flujo sin clave de imágenes. */
function mockImage(req: ImageRequest): string {
  const cover = req.kind === "cover";
  const [w, h] = cover ? [900, 1200] : [1200, 900];
  const hue = (req.scene.length * 47) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 70% 62%)"/><stop offset="1" stop-color="hsl(${(hue + 60) % 360} 75% 38%)"/></linearGradient></defs>
<rect width="100%" height="100%" fill="url(#g)"/>
<circle cx="${w * 0.75}" cy="${h * 0.22}" r="${w * 0.09}" fill="hsl(48 100% 80%)" opacity="0.9"/>
<text x="50%" y="52%" text-anchor="middle" font-family="sans-serif" font-size="${w * 0.045}" fill="white" opacity="0.9">Ilustración de demostración</text>
</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
