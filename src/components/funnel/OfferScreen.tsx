import { useEffect, useState } from "react";
import { Award, BookOpen, CheckCircle2, Clock, Gift, Lock, ShieldCheck, Star } from "lucide-react";
import { BrandHeader } from "./BrandHeader";
import {
  calculateOrderTotals,
  formatUsd,
  FREE_BONUSES,
  getScenarioVisual,
  MORAL_OPTIONS,
  PRICING,
  SHOW_SOCIAL_PROOF,
  TESTIMONIALS,
  type FunnelState,
} from "@/lib/funnel-data";

interface OfferScreenProps {
  state: FunnelState;
  onProceedToCheckout: () => void;
}

export function OfferScreen({ state, onProceedToCheckout }: OfferScreenProps) {
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const displayName = state.childName.trim() || "Tu Pequeño";
  const scenario = getScenarioVisual(state.scenario, state.customScenario);
  const moralLabel = MORAL_OPTIONS.find((m) => m.id === state.moral)?.label ?? "Valentía";
  const totals = calculateOrderTotals(true, state.step11Extras, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="animate-step-in flex flex-col items-center text-center">
      <BrandHeader compact />

      {SHOW_SOCIAL_PROOF && (
        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-1 text-xs font-bold text-foreground">
          <CheckCircle2 className="h-3.5 w-3.5 text-cta" />
          4.238 libros ya fueron creados
        </div>
      )}

      <h1 className="mt-3 text-2xl sm:text-3xl font-bold leading-snug text-foreground">
        El libro <span className="text-primary">de {displayName}</span> está casi listo
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        En pocos minutos, {displayName} podrá abrir un libro con su propio nombre en la portada.
        Finaliza tu pedido ahora — los cupos de hoy son limitados.
      </p>

      {/* Personalized Live 3D Book Cover Mockup */}
      <div className="mt-5 w-full max-w-[300px] rounded-2xl overflow-hidden border-4 border-card shadow-xl bg-card">
        <div className="relative aspect-[3/4] w-full overflow-hidden">
          <img
            src={scenario.image}
            alt={`Portada personalizada de ${displayName} en ${scenario.label}`}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-foreground/65 via-transparent to-foreground/85 p-5 flex flex-col justify-between text-scrim-text">
            <div>
              <span className="inline-block rounded-full bg-primary px-3 py-0.5 text-[10px] font-bold tracking-wider uppercase text-primary-foreground">
                Había una vez · Edición Especial
              </span>
              <h2 className="mt-3 text-2xl font-bold leading-tight drop-shadow-sm">
                {displayName} y la Gran Aventura
              </h2>
              <p className="mt-1 text-xs font-medium text-scrim-text/90">
                En {scenario.label} · Enseñanza: {moralLabel}
              </p>
            </div>
            <div className="rounded-xl bg-foreground/65 backdrop-blur-xs px-3 py-2 text-[11px] font-medium">
              Dedicado con amor por {state.dedicationFrom.trim() || "tu familia"}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary/12 px-4 py-1.5 text-xs font-bold text-primary">
        <Clock className="h-3.5 w-3.5" />
        Libro reservado por {mins}:{secs}
      </div>

      <div className="mt-4 w-full rounded-2xl border-2 border-cta/35 bg-card p-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          De <span className="line-through">{formatUsd(PRICING.regularUsd)}</span> por solo
        </p>
        <p className="mt-1 text-4xl font-bold text-cta">{formatUsd(totals.totalUsd)}</p>
        <p className="mt-1 text-xs font-semibold text-primary">
          Descuento de Navidad (-{formatUsd(PRICING.christmasDiscountUsd)}) activo en esta sesión
        </p>
        {state.step11Extras.length > 0 && (
          <p className="mt-1 text-[11px] text-muted-foreground">
            Incluye {state.step11Extras.length} extra(s) seleccionado(s) en el paso anterior
          </p>
        )}
      </div>

      <div className="mt-5 w-full text-left">
        <p className="text-sm font-bold text-foreground text-center">
          Comprando hoy, también te llevas gratis:
        </p>
        <div className="mt-3 space-y-2.5">
          {FREE_BONUSES.map((bonus, idx) => (
            <div
              key={bonus.title}
              className="rounded-2xl border border-warm-border bg-warm-surface/75 p-3.5 flex items-center gap-3"
            >
              <div className="shrink-0 flex h-10 w-10 items-center justify-center rounded-xl bg-primary/12 text-primary">
                {idx === 0 ? (
                  <BookOpen className="h-5 w-5" />
                ) : idx === 1 ? (
                  <Award className="h-5 w-5" />
                ) : (
                  <Gift className="h-5 w-5" />
                )}
              </div>
              <div>
                <span className="inline-block rounded-full bg-cta px-2 py-0.5 text-[10px] font-bold uppercase text-cta-foreground">
                  Bono Gratis
                </span>
                <h3 className="mt-0.5 text-sm font-bold text-foreground">{bonus.title}</h3>
                <p className="text-xs text-muted-foreground">{bonus.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <button
        type="button"
        onClick={onProceedToCheckout}
        className="cta-3d mt-6 w-full rounded-2xl py-4 px-6 text-base font-bold uppercase tracking-wide cursor-pointer"
      >
        QUIERO EL LIBRO AHORA
      </button>
      <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
        <Lock className="h-3.5 w-3.5 text-cta" />
        Serás dirigido al pago seguro en USD
      </p>

      {SHOW_SOCIAL_PROOF && (
        <section className="mt-8 w-full text-left">
          <h2 className="text-xl font-bold text-center text-foreground">
            Mira la reacción de quienes ya lo recibieron
          </h2>
          <p className="mt-1 text-xs text-center text-muted-foreground">
            Testimonios reales de familias que sorprendieron a sus pequeños
          </p>
          <div className="mt-4 space-y-3">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="rounded-2xl border border-border bg-card p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-foreground">{t.name}</p>
                    <p className="text-[11px] text-muted-foreground">{t.meta}</p>
                  </div>
                  <div className="flex items-center gap-0.5 text-gold">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                  &ldquo;{t.text}&rdquo;
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="mt-6 w-full rounded-2xl border border-warm-border bg-warm-surface/70 p-4 flex items-center gap-3 text-left">
        <ShieldCheck className="h-8 w-8 shrink-0 text-cta" />
        <p className="text-xs leading-relaxed text-muted-foreground">
          <strong className="font-semibold text-foreground">
            Garantía de 7 días y ajustes gratis.
          </strong>{" "}
          Si deseas cambiar cualquier detalle de la historia o el personaje, lo hacemos sin costo.
        </p>
      </div>

      <button
        type="button"
        onClick={onProceedToCheckout}
        className="cta-3d mt-5 w-full rounded-2xl py-4 px-6 text-base font-bold uppercase tracking-wide cursor-pointer"
      >
        FINALIZAR MI LIBRO AHORA
      </button>
    </div>
  );
}
