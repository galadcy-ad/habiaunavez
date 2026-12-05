/**
 * Durante la beta las rutas de IA pueden protegerse con un código,
 * para que nadie más gaste los créditos. Si BETA_ACCESS_CODE no está
 * definido, el acceso queda abierto.
 */
export function checkBetaAccess(request: Request): Response | null {
  const expected = process.env["BETA_ACCESS_CODE"];
  if (!expected) return null;
  if (request.headers.get("x-beta-code") === expected) return null;
  return Response.json({ error: "beta_code_required" }, { status: 401 });
}
