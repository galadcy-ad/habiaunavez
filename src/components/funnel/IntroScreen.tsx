import { useState } from "react";
import { Clock, Gift, ShieldCheck, BookOpen, X } from "lucide-react";
import heroShowcase from "@/assets/hero-book-showcase.png";
import { BrandHeader } from "./BrandHeader";
import { formatUsd, loadSavedOrders, type SavedOrder } from "@/lib/funnel-data";

interface IntroScreenProps {
  onStart: () => void;
}

export function IntroScreen({ onStart }: IntroScreenProps) {
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [lookupEmail, setLookupEmail] = useState("");
  const [searched, setSearched] = useState(false);
  const [matchedOrders, setMatchedOrders] = useState<SavedOrder[]>([]);
  const [legalModal, setLegalModal] = useState<"ayuda" | "terminos" | "privacidad" | null>(null);

  function handleLookup(e: React.FormEvent) {
    e.preventDefault();
    const clean = lookupEmail.trim().toLowerCase();
    const all = loadSavedOrders();
    setMatchedOrders(clean ? all.filter((o) => o.buyerEmail.toLowerCase() === clean) : all);
    setSearched(true);
  }

  return (
    <div className="animate-step-in flex flex-col items-center text-center">
      <BrandHeader />

      <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-1.5 text-xs font-bold tracking-wide uppercase text-primary-foreground shadow-sm">
        <Gift className="h-3.5 w-3.5" />
        EDICIÓN ESPECIAL — NAVIDAD
      </div>

      <h1 className="mt-4 text-3xl sm:text-4xl font-bold leading-tight tracking-tight text-foreground">
        El regalo que se convierte en{" "}
        <span className="brush-underline text-primary">la historia favorita</span> de un niño
      </h1>

      <div className="mt-5 w-full overflow-hidden rounded-2xl bg-card p-2 shadow-sm border border-border/70">
        <img
          src={heroShowcase}
          alt="Transformación de foto real a personaje ilustrado en el libro El Pequeño Aventurero"
          className="w-full h-auto rounded-xl object-cover"
        />
      </div>

      <p className="mt-5 text-[15px] leading-relaxed text-muted-foreground max-w-md">
        Crea un libro ilustrado personalizado con el nombre, la personalidad y la apariencia de quien amas —{" "}
        <strong className="font-semibold text-foreground">
          hijo(a), nieto(a), sobrino(a) o ahijado(a).
        </strong>
      </p>

      <button
        type="button"
        onClick={onStart}
        className="cta-3d mt-6 w-full rounded-2xl py-4 px-6 text-base font-bold tracking-wide uppercase cursor-pointer"
      >
        QUIERO CREAR EL LIBRO AHORA
      </button>

      <div className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-muted px-3.5 py-1.5 text-xs font-medium text-muted-foreground">
        <Clock className="h-3.5 w-3.5 text-foreground/70" />
        Toma solo 1 minuto responder
      </div>

      <div className="mt-5 w-full rounded-2xl border border-warm-border bg-warm-surface/65 p-4 text-left flex items-start gap-3">
        <div className="shrink-0 flex h-9 w-9 items-center justify-center rounded-xl bg-warm-border/45 text-primary">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          <strong className="font-semibold text-foreground">Satisfacción garantizada.</strong> Edita tu
          librito como prefieras y deja cada detalle tal como lo imaginaste.
        </p>
      </div>

      <button
        type="button"
        onClick={() => {
          setOrdersOpen((prev) => !prev);
          setSearched(false);
        }}
        className="mt-6 text-sm font-semibold underline underline-offset-4 text-foreground/85 hover:text-primary transition-colors cursor-pointer"
      >
        Mis pedidos
      </button>

      {ordersOpen && (
        <div className="mt-4 w-full rounded-2xl border border-border bg-card p-5 text-left shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">Mis pedidos</h2>
            <button
              type="button"
              onClick={() => setOrdersOpen(false)}
              aria-label="Cerrar mis pedidos"
              className="rounded-lg p-1 text-muted-foreground hover:bg-muted cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Ingresa el correo electrónico usado en la compra para consultar tus libros guardados aquí.
          </p>
          <form onSubmit={handleLookup} className="mt-3 flex flex-col gap-2.5">
            <input
              type="email"
              value={lookupEmail}
              onChange={(e) => setLookupEmail(e.target.value)}
              placeholder="tucorreo@ejemplo.com"
              className="w-full rounded-xl border border-input bg-muted/40 px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-foreground py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-95 cursor-pointer"
            >
              Ver mis pedidos
            </button>
          </form>
          {searched && (
            <div className="mt-4 space-y-2.5">
              {matchedOrders.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No encontramos pedidos con ese correo en este navegador todavía.
                </p>
              ) : (
                matchedOrders.map((order) => (
                  <div key={order.id} className="rounded-xl border border-border bg-muted/35 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-foreground">
                        <BookOpen className="h-4 w-4 text-primary" />
                        {order.bookTitle}
                      </span>
                      <span className="text-xs font-bold text-cta">{formatUsd(order.totalUsd)}</span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Pedido #{order.id} · Escenario: {order.scenarioLabel}
                    </p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      <footer className="mt-8 pt-4 border-t border-border/60 w-full text-[11px] text-muted-foreground space-y-1">
        <p className="font-semibold text-foreground/80">Había una vez · Ediciones Digitales</p>
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <span>Atención:</span>
          <button type="button" onClick={() => setLegalModal("ayuda")} className="underline hover:text-foreground cursor-pointer">
            Centro de Ayuda
          </button>
          <span>·</span>
          <button type="button" onClick={() => setLegalModal("terminos")} className="underline hover:text-foreground cursor-pointer">
            Términos
          </button>
          <span>·</span>
          <button type="button" onClick={() => setLegalModal("privacidad")} className="underline hover:text-foreground cursor-pointer">
            Privacidad
          </button>
        </div>
      </footer>

      {legalModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl bg-card p-6 text-left shadow-xl border border-border">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground">
                {legalModal === "ayuda"
                  ? "Centro de Ayuda"
                  : legalModal === "terminos"
                    ? "Términos de Compra"
                    : "Política de Privacidad"}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {legalModal === "ayuda" &&
                "¿Necesitas ajustar el nombre, la dedicatoria o algún detalle de tu cuento? Escríbenos a soporte@habiaunavez.com y te ayudamos sin costo adicional."}
              {legalModal === "terminos" &&
                "Todos los cuentos de Había una vez se entregan en formato digital PDF de alta resolución listo para leer en cualquier dispositivo o imprimir en casa, con garantía de ajustes."}
              {legalModal === "privacidad" &&
                "Los datos del niño(a) y tu correo electrónico se utilizan únicamente para personalizar y entregar tu cuento digital. Nunca compartimos tu información con terceros."}
            </p>
            <button
              type="button"
              onClick={() => setLegalModal(null)}
              className="mt-5 w-full rounded-xl bg-foreground py-2.5 text-sm font-semibold text-primary-foreground cursor-pointer"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  );
}