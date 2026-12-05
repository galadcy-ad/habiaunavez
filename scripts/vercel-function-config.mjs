// Después del build para Vercel, da más tiempo a la función del servidor:
// escribir el cuento puede tardar más que el límite por defecto.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const file = ".vercel/output/functions/__server.func/.vc-config.json";
if (existsSync(file)) {
  const config = JSON.parse(readFileSync(file, "utf8"));
  config.maxDuration = 300;
  writeFileSync(file, JSON.stringify(config, null, 2));
  console.log("vercel: maxDuration = 300s");
}
