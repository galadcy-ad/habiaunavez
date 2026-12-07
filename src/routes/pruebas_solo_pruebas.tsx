import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { KeyRound } from "lucide-react";
import { BrandHeader } from "@/components/funnel/BrandHeader";
import { fetchAllOrders, getBetaCode, setBetaCode, testSheet } from "@/lib/book-client";

export const Route = createFileRoute("/pruebas_solo_pruebas")({
  head: () => ({
    meta: [{ title: "Pruebas — Había una vez" }, { name: "robots", content: "noindex" }],
  }),
  component: TestMode,
});

/** Página interna: activa o apaga en este navegador el modo de pruebas (ver libros sin pagar). */
function TestMode() {
  const [active, setActive] = useState(false);
  const [code, setCode] = useState("");
  const [checking, setChecking] = useState(false);
  const [wrong, setWrong] = useState(false);
  const [sheetResult, setSheetResult] = useState("");
  const [sheetBusy, setSheetBusy] = useState(false);

  async function runSheetTest() {
    setSheetBusy(true);
    setSheetResult("");
    try {
      const result = await testSheet();
      setSheetResult(
        result.ok
          ? "Listo: revisa tu hoja, debe haber una pestaña \u201cLibros creados\u201d con una fila de prueba."
          : `No llegó a la hoja. Detalle: ${result.detail}`,
      );
    } catch {
      setSheetResult("No se pudo hacer la prueba. Revisa que el modo de pruebas esté activo.");
    } finally {
      setSheetBusy(false);
    }
  }

  useEffect(() => setActive(getBetaCode().length > 0), []);

  async function activate() {
    setChecking(true);
    setWrong(false);
    const previous = getBetaCode();
    setBetaCode(code);
    try {
      await fetchAllOrders();
      setActive(true);
      setCode("");
    } catch {
      setBetaCode(previous);
      setWrong(true);
    } finally {
      setChecking(false);
    }
  }

  function deactivate() {
    setBetaCode("");
    setActive(false);
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center px-5 py-8 text-center">
      <BrandHeader compact />
      <h1 className="mt-5 text-2xl font-bold text-foreground">Modo de pruebas</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Página interna. Con el modo de pruebas activo, este navegador puede abrir los libros
        completos sin pagar y sin límite diario. Los clientes nunca ven esta opción.
      </p>

      {active ? (
        <div className="mt-6 w-full rounded-2xl border-2 border-cta/35 bg-card p-5">
          <p className="text-base font-bold text-cta">Modo de pruebas ACTIVO en este navegador</p>
          <p className="mt-2 text-sm text-muted-foreground">
            Crea un libro desde el inicio y, en la vista previa, toca “Ya pagué, quiero ver mi
            libro” para abrirlo completo. Apágalo antes de hacer una compra real de prueba.
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <a
              href="/"
              className="cta-3d inline-flex w-full items-center justify-center rounded-2xl px-6 py-3 text-sm font-bold uppercase tracking-wide"
            >
              Crear un libro de prueba
            </a>
            <a href="/pedidos" className="text-sm font-semibold underline underline-offset-4">
              Ver pedidos
            </a>
            <button
              type="button"
              onClick={() => void runSheetTest()}
              disabled={sheetBusy}
              className="mt-2 cursor-pointer rounded-xl border border-cta/50 px-4 py-2 text-sm font-semibold text-foreground disabled:opacity-60"
            >
              {sheetBusy ? "Probando..." : "Probar Google Sheets"}
            </button>
            {sheetResult && (
              <p className="rounded-xl bg-muted px-3 py-2 text-left text-xs text-foreground">
                {sheetResult}
              </p>
            )}
            <button
              type="button"
              onClick={deactivate}
              className="mt-2 cursor-pointer rounded-xl border border-border px-4 py-2 text-sm font-semibold text-foreground"
            >
              Apagar el modo de pruebas
            </button>
          </div>
        </div>
      ) : (
        <form
          className="mt-6 w-full rounded-2xl border border-border bg-card p-5"
          onSubmit={(event) => {
            event.preventDefault();
            void activate();
          }}
        >
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-foreground">
            <KeyRound className="h-4 w-4 text-primary" /> Código de acceso
          </p>
          <input
            type="password"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            autoComplete="off"
            className="mt-3 w-full rounded-xl border border-border bg-background px-4 py-3 text-base"
          />
          {wrong && (
            <p className="mt-2 text-sm font-semibold text-foreground">
              Ese código no es correcto. Revisa e intenta otra vez.
            </p>
          )}
          <button
            type="submit"
            disabled={checking || code.trim().length === 0}
            className="cta-3d mt-4 inline-flex w-full cursor-pointer items-center justify-center rounded-2xl px-6 py-3 text-sm font-bold uppercase tracking-wide disabled:opacity-60"
          >
            {checking ? "Revisando..." : "Activar modo de pruebas"}
          </button>
        </form>
      )}
    </main>
  );
}
