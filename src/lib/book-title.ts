/**
 * Título de portada: siempre "{Nombre} y su gran aventura". Lo único de cada cuento
 * (lo que sigue al nombre en el título escrito por la IA) va como subtítulo.
 */
export function coverTitle(titleEs: string): { name: string; title: string; subtitle: string } {
  const clean = titleEs.trim();
  const cut = clean.indexOf(" y ");
  if (cut <= 0) return { name: clean, title: clean, subtitle: "" };
  const name = clean.slice(0, cut).trim();
  const rest = clean.slice(cut + 3).trim();
  return {
    name,
    title: `${name} y su gran aventura`,
    subtitle: rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : "",
  };
}
