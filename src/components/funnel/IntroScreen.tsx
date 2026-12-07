import { useState } from "react";
import { Clock, Gift, ShieldCheck, BookOpen, X } from "lucide-react";
import heroShowcase from "@/assets/hero-book-showcase.png";
import { LegalFooter } from "@/components/legal/LegalPage";
import { BrandHeader } from "./BrandHeader";
import { WhatsAppButton } from "@/components/book/WhatsAppButton";
import { HOLD_HOURS } from "@/lib/book-types";
import { formatUsd, loadSavedOrders, type SavedOrder } from "@/lib/funnel-data";

interface IntroScreenProps {
  onStart: () => void;
  /** Libro ya creado en este navegador y aún sin pagar: se ofrece retomarlo. */
  resume?: { title: string; expired: boolean; childName: string; onResume: () => void } | undefined;
}

export function IntroScreen({ onStart, resume }: IntroScreenProps) {
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [lookupEmail, setLookupEmail] = useState("");
  const [searched, setSearched] = useState(false);
  const [matchedOrders, setMatchedOrders] = useState<SavedOrder[]>([]);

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
        Crea un libro ilustrado personalizado con el nombre, la personalidad y la apariencia de
        quien amas —{" "}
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

      {resume && (
        <div className="order-first mb-4 w-full rounded-2xl border-2 border-cta/40 bg-card p-4 text-center shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Tu libro ya está creado
          </p>
          <p className="mt-1 text-base font-bold text-foreground">&ldquo;{resume.title}&rdquo;</p>
          {resume.expired ? (
            <>
              <p className="mt-1 text-xs text-muted-foreground">
                Su reserva de {HOLD_HOURS} horas venció. Escríbenos y te damos más tiempo.
              </p>
              <WhatsAppButton
                label="Recuperar mi libro por WhatsApp"
                message={`Hola, quiero más tiempo para el libro de ${resume.childName || "mi niño"}`}
              />
            </>
          ) : (
            <button
              type="button"
              onClick={resume.onResume}
              className="cta-3d mt-3 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold uppercase tracking-wide cursor-pointer"
            >
              <BookOpen className="h-4 w-4" /> Continuar donde me quedé
            </button>
          )}
          <button
            type="button"
            onClick={onStart}
            className="mt-3 text-sm font-semibold text-foreground/80 underline underline-offset-4 hover:text-primary cursor-pointer"
          >
            Crear un libro nuevo desde cero
          </button>
        </div>
      )}

      <div className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-muted px-3.5 py-1.5 text-xs font-medium text-muted-foreground">
        <Clock className="h-3.5 w-3.5 text-foreground/70" />
        Toma solo 1 minuto responder
      </div>

      <div className="mt-5 w-full rounded-2xl border border-warm-border bg-warm-surface/65 p-4 text-left flex items-start gap-3">
        <div className="shrink-0 flex h-9 w-9 items-center justify-center rounded-xl bg-warm-border/45 text-primary">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          <strong className="font-semibold text-foreground">Satisfacción garantizada.</strong> Edita
          tu librito como prefieras y deja cada detalle tal como lo imaginaste.
        </p>
      </div>

      <button
        type="button"
        onClick={() => window.location.assign("/mi-libro")}
        className="mt-6 text-sm font-semibold underline underline-offset-4 text-foreground/85 hover:text-primary transition-colors cursor-pointer"
      >
        Ya compré: abrir mi libro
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
            Ingresa el correo electrónico usado en la compra para consultar tus libros guardados
            aquí.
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
                      <span className="text-xs font-bold text-cta">
                        {formatUsd(order.totalUsd)}
                      </span>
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

      <div className="mt-8 w-full border-t border-border/60 pt-2">
        <LegalFooter />
      </div>
    </div>
  );
}
