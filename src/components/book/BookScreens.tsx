import { useEffect, useState } from "react";
import { BookOpen, Download, KeyRound, Lock, RefreshCw, Sparkles } from "lucide-react";
import { BrandHeader } from "@/components/funnel/BrandHeader";
import { BookViewer } from "./BookViewer";
import { PREVIEW_ART_PAGES, PREVIEW_PAGES, type Book, type OrderView } from "@/lib/book-types";
import { WaitingQuestions } from "@/components/book/WaitingQuestions";
import { setBetaCode } from "@/lib/book-client";
import { trackPixel, trackPixelCustom, trackPixelOnce } from "@/lib/pixel";
import { LegalFooter } from "@/components/legal/LegalPage";
import { calculateOrderTotals, formatUsd, PRICING, type FunnelState } from "@/lib/funnel-data";

export type BuildPhase = "idle" | "story" | "preview-art" | "preview-ready" | "full-art" | "done";

export interface BuildStatus {
  phase: BuildPhase;
  /** Ilustraciones terminadas y total de la etapa actual. */
  artDone: number;
  artTotal: number;
  error: "" | "failed" | "code" | "limit";
  /** Código corto del motivo cuando error es "failed". */
  detail?: string;
}

function ProgressBar({ label, pct }: { label: string; pct: number }) {
  return (
    <div>
      <div className="flex items-center justify-between text-sm font-semibold text-foreground">
        <span>{label}</span>
        <span className="text-primary">{Math.round(pct)}%</span>
      </div>
      <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-track">
        <div
          className="h-full rounded-full bg-cta transition-all duration-500 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function BuildError({ status, onRetry }: { status: BuildStatus; onRetry: () => void }) {
  const [code, setCode] = useState("");
  if (status.error === "code") {
    return (
      <form
        className="mt-6 w-full rounded-2xl border border-border bg-card p-5 text-left"
        onSubmit={(e) => {
          e.preventDefault();
          setBetaCode(code);
          onRetry();
        }}
      >
        <p className="flex items-center gap-2 text-sm font-bold text-foreground">
          <KeyRound className="h-4 w-4 text-primary" /> Código de acceso a la beta
        </p>
        <input
          type="password"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          aria-label="Código de acceso"
          className="mt-3 w-full rounded-xl border border-input bg-muted/45 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
        />
        <button
          type="submit"
          className="cta-3d mt-3 w-full rounded-2xl py-3 text-sm font-bold uppercase cursor-pointer"
        >
          Continuar
        </button>
      </form>
    );
  }
  if (status.error === "limit") {
    return (
      <div className="mt-6 w-full rounded-2xl border border-border bg-card p-5 text-center">
        <p className="text-sm font-semibold text-foreground">
          Hoy ya creaste varios libros desde esta conexión. Vuelve mañana para crear otro, o entra a
          &ldquo;Mi libro&rdquo; para ver los que ya hiciste.
        </p>
      </div>
    );
  }
  return (
    <div className="mt-6 w-full rounded-2xl border border-border bg-card p-5 text-center">
      <p className="text-sm font-semibold text-foreground">
        No pudimos terminar esta parte del libro. Tus respuestas están guardadas.
      </p>
      {status.detail && (
        <p className="mt-1 text-[11px] text-muted-foreground">Código: {status.detail}</p>
      )}
      <button
        type="button"
        onClick={onRetry}
        className="cta-3d mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl py-3 text-sm font-bold uppercase cursor-pointer"
      >
        <RefreshCw className="h-4 w-4" /> Intentar de nuevo
      </button>
    </div>
  );
}

/** Pantalla de espera mientras se escribe el cuento y se ilustra la vista previa. */
export function BuildingScreen({
  state,
  status,
  onRetry,
}: {
  state: FunnelState;
  status: BuildStatus;
  onRetry: () => void;
}) {
  const displayName = state.childName.trim() || "tu pequeño";
  const [elapsed, setElapsed] = useState(0);
  const [committed, setCommitted] = useState(false);
  useEffect(() => {
    const timer = window.setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);
  // La escritura no informa su avance real: la barra se acerca a 95% en unos 15 segundos.
  const storyPct =
    status.phase === "story"
      ? Math.min(95, 95 * (1 - Math.exp(-elapsed / 6)))
      : status.phase === "idle"
        ? 0
        : 100;
  const messages = [
    `Imaginando el mundo de ${displayName}…`,
    "Inventando personajes inolvidables…",
    "Escribiendo el gran problema de la historia…",
    "Buscando el giro más sorprendente…",
    "Traduciendo cada página al inglés…",
    "Puliendo el final feliz…",
  ];
  const message =
    status.phase === "story"
      ? messages[Math.floor(elapsed / 8) % messages.length]
      : "Pintando las ilustraciones…";
  const artPct = status.artTotal ? (status.artDone / status.artTotal) * 100 : 0;

  return (
    <div className="animate-step-in flex flex-col items-center py-6 text-center">
      <BrandHeader compact />
      <div className="mt-7 flex h-24 w-24 items-center justify-center rounded-3xl border border-warm-border bg-warm-surface shadow-sm">
        <BookOpen className="h-12 w-12 animate-bounce text-primary" />
      </div>
      <h1 className="mt-6 text-2xl font-bold leading-snug text-foreground sm:text-3xl">
        Creando el libro <span className="text-primary">de {displayName}</span>
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Estamos creando una historia única y su portada. Tarda menos de un minuto, no cierres esta
        pantalla.
      </p>
      {!status.error && (
        <p className="mt-3 animate-pulse text-sm font-semibold text-primary">{message}</p>
      )}
      <div className="mt-7 w-full space-y-5 text-left">
        <ProgressBar label="Escribiendo la aventura" pct={storyPct} />
        {status.artTotal > 0 && <ProgressBar label="Ilustrando la portada" pct={artPct} />}
      </div>
      {!status.error && <WaitingQuestions displayName={displayName} />}
      {status.error && <BuildError status={status} onRetry={onRetry} />}
      {!committed && !status.error && elapsed >= 5 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/45 px-5">
          <div className="animate-step-in w-full max-w-sm rounded-3xl bg-card p-6 text-center shadow-2xl">
            <p className="text-lg font-bold leading-snug text-foreground">
              Estamos escribiendo e ilustrando un libro único, solo para {displayName}. ¿Te
              comprometes a completar su regalo?
            </p>
            <p className="mt-2 text-xs font-semibold text-primary">
              Cada historia se crea una sola vez y no se repite
            </p>
            <button
              type="button"
              onClick={() => {
                trackPixelCustom("Compromiso", { respuesta: "si" });
                setCommitted(true);
              }}
              className="cta-3d mt-5 w-full rounded-2xl px-6 py-3.5 text-base font-bold"
            >
              Sí, me comprometo
            </button>
            <button
              type="button"
              onClick={() => {
                trackPixelCustom("Compromiso", { respuesta: "no" });
                setCommitted(true);
              }}
              className="mt-3 w-full rounded-2xl bg-muted px-6 py-3.5 text-base font-semibold text-foreground"
            >
              No
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** Vista previa gratuita: solo la portada real, con el botón de compra. */
export function PreviewScreen({
  state,
  order,
  images,
}: {
  state: FunnelState;
  order: OrderView;
  images: Record<string, string>;
}) {
  const displayName = state.childName.trim() || "tu pequeño";
  const totals = calculateOrderTotals(true, order.extras, []);
  const checkoutUrl = `/pago?pedido=${encodeURIComponent(order.orderId)}`;
  useEffect(() => {
    trackPixelOnce(`view_${order.orderId}`, "ViewContent", {
      content_name: "Vista previa del libro",
      value: totals.totalUsd,
      currency: "USD",
    });
  }, [order.orderId, totals.totalUsd]);

  return (
    <div className="animate-step-in flex flex-col items-center text-center">
      <BrandHeader compact />
      <h1 className="mt-4 text-2xl font-bold leading-snug text-foreground sm:text-3xl">
        Esta es la portada del libro <span className="text-primary">de {displayName}</span>
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Su historia de 15 páginas ya está escrita. Desbloquéala para leerla completa.
      </p>
      {order.book.mock && (
        <p className="mt-3 w-full rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-foreground">
          Modo demostración: faltan las claves de IA, por eso el texto y las imágenes son de
          relleno.
        </p>
      )}

      <div className="mt-5 w-full">
        <BookViewer
          book={order.book}
          images={images}
          visiblePages={PREVIEW_PAGES}
          paintingPages={PREVIEW_ART_PAGES}
          missingLabel="Esta ilustración se pinta cuando desbloqueas el libro completo"
        />
      </div>

      <div className="mt-5 w-full rounded-2xl border-2 border-cta/35 bg-card p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Libro completo de 15 páginas, ilustrado, bilingüe y en PDF descargable · De{" "}
          <span className="line-through">{formatUsd(PRICING.regularUsd)}</span> por solo
        </p>
        <p className="mt-1 text-4xl font-bold text-cta">{formatUsd(totals.totalUsd)}</p>
        {order.extras.length > 0 && (
          <p className="mt-1 text-[11px] text-muted-foreground">
            Incluye {order.extras.length} extra(s) que elegiste
          </p>
        )}
      </div>

      <a
        href={checkoutUrl}
        onClick={() =>
          trackPixel("InitiateCheckout", { value: totals.totalUsd, currency: "USD", num_items: 1 })
        }
        className="cta-3d mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-bold uppercase tracking-wide cursor-pointer"
      >
        <Sparkles className="h-5 w-5" /> Quiero el libro completo
      </a>
      <p className="mt-3 text-sm font-semibold text-foreground">
        En el siguiente paso, completa tus datos para hacer feliz a {displayName} con su librito.
      </p>
      <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
        <Lock className="h-3.5 w-3.5 text-cta" /> Pago seguro con Hotmart. Al confirmar tu pago, tu
        libro se termina de crear y lo podrás descargar en PDF.
      </p>
      <a
        href="/mi-libro"
        className="mt-4 text-sm font-semibold text-foreground/80 underline underline-offset-4 hover:text-primary"
      >
        Ya pagué, quiero ver mi libro
      </a>
      <div className="mt-6 w-full border-t border-border/60 pt-2">
        <LegalFooter />
      </div>
    </div>
  );
}

/** Libro completo, con opción de guardarlo como PDF. */
export function FullBookScreen({
  book,
  images,
  coloring,
  onStartNew,
}: {
  book: Book;
  images: Record<string, string>;
  coloring: boolean;
  onStartNew: () => void;
}) {
  return (
    <div className="animate-step-in flex flex-col items-center text-center">
      <div className="no-print w-full">
        <BrandHeader compact />
        <h1 className="mt-4 text-2xl font-bold leading-snug text-foreground sm:text-3xl">
          ¡El libro está listo!
        </h1>
        <button
          type="button"
          onClick={() => window.print()}
          className="cta-3d mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-bold uppercase tracking-wide cursor-pointer"
        >
          <Download className="h-5 w-5" /> Descargar en PDF
        </button>
        <p className="mt-2 text-xs text-muted-foreground">
          En la ventana que se abre, elige &ldquo;Guardar como PDF&rdquo;.
        </p>
      </div>

      <div className="mt-5 w-full">
        <BookViewer
          book={book}
          images={images}
          visiblePages={book.pages.length}
          coloring={coloring}
        />
      </div>

      <button
        type="button"
        onClick={onStartNew}
        className="no-print mt-6 text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer"
      >
        Crear otro libro
      </button>
    </div>
  );
}
