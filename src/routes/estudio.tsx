import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { zipSync } from "fflate";
import {
  BetaCodeRequiredError,
  fetchImage,
  getBetaCode,
  runLimited,
  setBetaCode,
} from "@/lib/book-client";
import { STUDIO_ASSETS, type StudioAsset } from "@/lib/studio-assets";

export const Route = createFileRoute("/estudio")({
  head: () => ({
    meta: [
      { title: "Estudio de imágenes — Había una vez" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Studio,
});

function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** Página interna: genera las imágenes del quiz y las descarga en un ZIP. */
function Studio() {
  const [images, setImages] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const [code, setCode] = useState(() => getBetaCode());
  const [needsCode, setNeedsCode] = useState(false);

  async function generate(asset: StudioAsset) {
    setBusy((prev) => ({ ...prev, [asset.file]: true }));
    setFailed((prev) => ({ ...prev, [asset.file]: false }));
    try {
      const result = await fetchImage({
        kind: "asset",
        scene: asset.prompt,
        characterSheet: "",
        supportingCast: "",
      });
      setImages((prev) => ({ ...prev, [asset.file]: result.image }));
    } catch (error) {
      if (error instanceof BetaCodeRequiredError) setNeedsCode(true);
      setFailed((prev) => ({ ...prev, [asset.file]: true }));
    } finally {
      setBusy((prev) => ({ ...prev, [asset.file]: false }));
    }
  }

  async function generateMissing() {
    setBetaCode(code);
    setNeedsCode(false);
    const missing = STUDIO_ASSETS.filter((asset) => !images[asset.file]);
    await runLimited(missing, 3, generate);
  }

  function downloadZip() {
    const files: Record<string, Uint8Array> = {};
    for (const asset of STUDIO_ASSETS) {
      const image = images[asset.file];
      if (image) files[asset.file] = dataUrlToBytes(image);
    }
    const blob = new Blob([zipSync(files, { level: 0 })], { type: "application/zip" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "imagenes-habia-una-vez.zip";
    link.click();
    URL.revokeObjectURL(link.href);
  }

  const done = STUDIO_ASSETS.filter((asset) => images[asset.file]).length;
  const working = Object.values(busy).some(Boolean);

  return (
    <main className="funnel-bg min-h-screen w-full px-4 py-8">
      <div className="mx-auto w-full max-w-5xl">
        <h1 className="text-2xl font-bold text-foreground">Estudio de imágenes</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Genera las imágenes del quiz. Si alguna no te gusta, tócala para rehacerla. Al final
          descarga el ZIP.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <input
            type="password"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Código de acceso"
            aria-label="Código de acceso"
            className={`rounded-xl border bg-card px-4 py-2.5 text-sm ${needsCode ? "border-destructive" : "border-input"}`}
          />
          <button
            type="button"
            disabled={working || done === STUDIO_ASSETS.length}
            onClick={() => void generateMissing()}
            className="cta-3d rounded-xl px-5 py-2.5 text-sm font-bold cursor-pointer disabled:opacity-50"
          >
            {working ? "Generando…" : "Generar las que faltan"}
          </button>
          <button
            type="button"
            disabled={done === 0 || working}
            onClick={downloadZip}
            className="rounded-xl bg-foreground px-5 py-2.5 text-sm font-bold text-primary-foreground cursor-pointer disabled:opacity-50"
          >
            Descargar ZIP ({done}/{STUDIO_ASSETS.length})
          </button>
        </div>
        {needsCode && (
          <p className="mt-2 text-sm font-semibold text-foreground">
            Escribe el código de acceso de la beta y vuelve a intentar.
          </p>
        )}

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {STUDIO_ASSETS.map((asset) => (
            <button
              key={asset.file}
              type="button"
              disabled={busy[asset.file]}
              onClick={() => void generate(asset)}
              title="Tocar para rehacer"
              className="overflow-hidden rounded-2xl border border-border bg-card text-left shadow-sm cursor-pointer"
            >
              <div className="flex aspect-square w-full items-center justify-center bg-muted text-xs text-muted-foreground">
                {images[asset.file] && !busy[asset.file] ? (
                  <img
                    src={images[asset.file]}
                    alt={asset.label}
                    className="h-full w-full object-cover"
                  />
                ) : busy[asset.file] ? (
                  "Generando…"
                ) : failed[asset.file] ? (
                  "Falló, toca para reintentar"
                ) : (
                  "Pendiente"
                )}
              </div>
              <p className="px-3 py-2 text-xs font-semibold text-foreground">{asset.label}</p>
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}
