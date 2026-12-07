import { increment } from "./store";

/** true si la petición trae el código de acceso interno (pruebas sin pagar y /estudio). */
export function hasBetaAccess(request: Request): boolean {
  const expected = process.env["BETA_ACCESS_CODE"];
  return Boolean(expected) && request.headers.get("x-beta-code") === expected;
}

/** Protege las rutas internas: exige el código de acceso si está configurado. */
export function checkBetaAccess(request: Request): Response | null {
  if (!process.env["BETA_ACCESS_CODE"] || hasBetaAccess(request)) return null;
  return Response.json({ error: "beta_code_required" }, { status: 401 });
}

const STORIES_PER_DAY = 3;

/** Limita cuántos cuentos puede pedir una misma conexión por día, para cuidar el gasto en IA. */
export async function checkStoryLimit(request: Request): Promise<Response | null> {
  if (hasBetaAccess(request)) return null;
  const ip =
    (request.headers.get("x-forwarded-for") ?? "unknown").split(",")[0]?.trim() || "unknown";
  const day = new Date().toISOString().slice(0, 10);
  const count = await increment(`story-limit:${day}:${ip}`, 60 * 60 * 26);
  if (count <= STORIES_PER_DAY) return null;
  return Response.json({ error: "daily_limit" }, { status: 429 });
}
