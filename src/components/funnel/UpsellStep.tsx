import { useEffect, useState } from "react";
import { BookOpen, Check, Gift } from "lucide-react";
import extraColorir from "@/assets/extra-colorir.webp";
import extraChars from "@/assets/extra-chars.webp";
import { BrandHeader } from "./BrandHeader";
import {
  bonusTitle,
  calculateOrderTotals,
  CHECKOUT_BONUSES,
  formatUsd,
  PRICING,
  QUIZ_EXTRAS_ENABLED,
  STEP11_EXTRAS,
  type FunnelScreen,
  type FunnelState,
} from "@/lib/funnel-data";
import { getBetaCode } from "@/lib/book-client";
import { isExtraAvailable } from "@/lib/checkout-config";

interface UpsellStepProps {
  screen: Extract<FunnelScreen, "step-11" | "loading">;
  state: FunnelState;
  onUpdate: (patch: Partial<FunnelState>) => void;
  onNavigate: (next: FunnelScreen) => void;
}

const EXTRA_ICONS = {
  colorir: extraColorir,
  "extras-chars": extraChars,
} as const;

export function UpsellStep({ screen, state, onUpdate, onNavigate }: UpsellStepProps) {
  const [showDiscountModal, setShowDiscountModal] = useState(false);
  const [progress, setProgress] = useState<[number, number, number]>([0, 0, 0]);
  const displayName = state.childName.trim() || "tu pequeño";
  // Solo se ofrecen los extras que ya tienen oferta en Hotmart (en beta, todos).
  const [beta, setBeta] = useState(false);
  useEffect(() => setBeta(getBetaCode().length > 0), []);
  const extras = QUIZ_EXTRAS_ENABLED
    ? STEP11_EXTRAS.filter((extra) => beta || isExtraAvailable(extra.id))
    : [];
  const chosen = QUIZ_EXTRAS_ENABLED ? state.step11Extras : [];

  useEffect(() => {
    if (screen !== "step-11" || state.discountActivated) return;
    const timer = window.setTimeout(() => setShowDiscountModal(true), 1200);
    return () => window.clearTimeout(timer);
  }, [screen, state.discountActivated]);

  useEffect(() => {
    if (screen !== "loading") {
      setProgress([0, 0, 0]);
      return;
    }
    let tick = 0;
    const interval = window.setInterval(() => {
      tick += 1;
      const p1 = Math.min(100, tick * 12);
      const p2 = tick > 6 ? Math.min(100, (tick - 6) * 12) : 0;
      const p3 = tick > 13 ? Math.min(100, (tick - 13) * 14) : 0;
      setProgress([p1, p2, p3]);
      if (p3 >= 100) {
        window.clearInterval(interval);
        window.setTimeout(() => onNavigate("result"), 500);
      }
    }, 180);
    return () => window.clearInterval(interval);
  }, [screen, onNavigate]);

  function toggleExtra(id: string) {
    const exists = state.step11Extras.includes(id);
    const next = exists
      ? state.step11Extras.filter((item) => item !== id)
      : [...state.step11Extras, id];
    onUpdate({ step11Extras: next });
  }

  if (screen === "loading") {
    const bars = [
      { label: "Personalizando la apariencia", pct: progress[0] },
      { label: "Escribiendo la aventura", pct: progress[1] },
      { label: "Ilustrando las páginas", pct: progress[2] },
    ];
    return (
      <div className="animate-step-in flex flex-col items-center text-center py-6">
        <BrandHeader compact />
        <div className="mt-7 flex h-24 w-24 items-center justify-center rounded-3xl bg-warm-surface border border-warm-border shadow-sm">
          <BookOpen className="h-12 w-12 text-primary animate-bounce" />
        </div>
        <h1 className="mt-6 text-2xl sm:text-3xl font-bold leading-snug text-foreground">
          Preparando el libro personalizado <span className="text-primary">de {displayName}</span>
        </h1>
        <div className="mt-7 w-full space-y-5 text-left">
          {bars.map((bar) => (
            <div key={bar.label}>
              <div className="flex items-center justify-between text-sm font-semibold text-foreground">
                <span>{bar.label}</span>
                <span className="text-primary">{bar.pct}%</span>
              </div>
              <div className="mt-2 h-3 w-full rounded-full bg-track overflow-hidden">
                <div
                  className="h-full rounded-full bg-cta transition-all duration-200 ease-out"
                  style={{ width: `${bar.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const totals = calculateOrderTotals(state.discountActivated, chosen, []);

  return (
    <div className="animate-step-in flex flex-col items-center">
      <BrandHeader stepNumber={12} compact />
      <h1 className="mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground">
        {extras.length > 0 ? (
          <>
            Haz el regalo <span className="text-primary">de {displayName}</span> aún más completo
          </>
        ) : (
          <>
            Revisa el regalo <span className="text-primary">de {displayName}</span>
          </>
        )}
      </h1>
      <p className="mt-2 text-center text-sm text-muted-foreground">
        {extras.length > 0
          ? "Aprovecha el descuento especial de Navidad y añade estos extras a tu cuento:"
          : "Aprovecha el descuento especial de Navidad en tu cuento:"}
      </p>

      <div className="mt-4 w-full rounded-2xl border border-warm-border bg-warm-surface px-4 py-3 text-center text-xs font-semibold text-foreground">
        ✓ Ya incluido: 1 Libro Personalizado Ilustrado y Bilingüe (español e inglés) · PDF
        descargable para leer e imprimir
      </div>

      <div className="mt-3 w-full rounded-2xl border-2 border-dashed border-primary/45 bg-primary/10 px-4 py-3 text-left">
        <p className="text-center text-sm font-bold text-foreground">
          Con el libro de {displayName} te llevas estos bonus de regalo:
        </p>
        <ul className="mt-2 space-y-1.5">
          {CHECKOUT_BONUSES.map((bonus) => (
            <li
              key={bonus.title}
              className="flex items-start gap-2 text-sm font-semibold text-foreground"
            >
              <Gift className="mt-0.5 h-4 w-4 shrink-0 text-cta" />
              <span>
                {bonusTitle(bonus.title, state.childName)}{" "}
                <span className="font-bold uppercase text-cta">Gratis</span>
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3 w-full space-y-3.5">
        {extras.map((extra) => {
          const checked = chosen.includes(extra.id);
          const iconSrc = EXTRA_ICONS[extra.id];
          return (
            <div
              key={extra.id}
              onClick={() => toggleExtra(extra.id)}
              role="checkbox"
              aria-checked={checked}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toggleExtra(extra.id);
                }
              }}
              className={`rounded-2xl border-2 bg-card overflow-hidden transition-all cursor-pointer ${
                checked ? "border-cta shadow-md" : "border-border/80 hover:border-cta/50 shadow-xs"
              }`}
            >
              <div className="p-4 flex items-start gap-3.5">
                <div className="relative shrink-0 h-20 w-20">
                  <img src={iconSrc} alt="" className="h-20 w-20 object-contain" />
                  {"badge" in extra && (
                    <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-cta px-2 py-0.5 text-[9px] font-bold tracking-wide uppercase text-cta-foreground">
                      {extra.badge}
                    </span>
                  )}
                </div>
                <div className="flex-1 text-left">
                  <h2 className="text-base font-bold text-foreground leading-snug">
                    {extra.title}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{extra.desc}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-xs line-through text-muted-foreground">
                      {formatUsd(extra.originalUsd)}
                    </span>
                    <span className="text-sm font-bold text-cta">{formatUsd(extra.priceUsd)}</span>
                  </div>
                </div>
              </div>
              <div
                className={`px-4 py-3 flex items-center gap-2.5 text-xs font-semibold ${checked ? "bg-accent text-foreground" : "bg-muted/65 text-foreground/85"}`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${
                    checked ? "border-cta bg-cta text-cta-foreground" : "border-input bg-card"
                  }`}
                >
                  {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </span>
                {extra.checkLabel}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 w-full rounded-2xl border border-border bg-card p-4 space-y-2 text-sm">
        <div className="flex items-center justify-between text-muted-foreground">
          <span>Libro Ilustrado Personalizado (PDF)</span>
          <span className="font-semibold text-foreground">{formatUsd(totals.baseUsd)}</span>
        </div>
        {state.discountActivated && (
          <div className="flex items-center justify-between text-cta font-semibold">
            <span>Descuento de Navidad</span>
            <span>-{formatUsd(totals.discountUsd)}</span>
          </div>
        )}
        {totals.step11Usd > 0 && (
          <div className="flex items-center justify-between text-muted-foreground">
            <span>Extras seleccionados ({chosen.length})</span>
            <span className="font-semibold text-foreground">+{formatUsd(totals.step11Usd)}</span>
          </div>
        )}
        <div className="pt-2 border-t border-border flex items-center justify-between text-base font-bold text-foreground">
          <span>Total a Pagar</span>
          <span className="text-cta">{formatUsd(totals.totalUsd)}</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          if (!state.discountActivated) {
            setShowDiscountModal(true);
            return;
          }
          onNavigate(chosen.includes("extras-chars") ? "extra-chars" : "loading");
        }}
        className="cta-3d mt-5 w-full rounded-2xl py-4 px-6 text-base font-bold uppercase tracking-wide cursor-pointer"
      >
        VER EL LIBRO DE {displayName.toUpperCase()}
      </button>

      <button
        type="button"
        onClick={() => onNavigate("step-10")}
        className="mt-4 text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer"
      >
        ← Volver
      </button>

      {showDiscountModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/55 p-4 backdrop-blur-xs">
          <div className="animate-step-in w-full max-w-sm rounded-3xl bg-card p-6 text-center shadow-2xl border border-border">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/12 text-primary">
              <Gift className="h-9 w-9" />
            </div>
            <h2 className="mt-4 text-2xl font-bold leading-tight text-foreground">
              ¡Ganaste un <span className="text-primary">descuento de Navidad!</span>
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
              Para celebrar la Navidad, liberamos{" "}
              <strong className="font-bold text-foreground">
                {formatUsd(PRICING.christmasDiscountUsd)} de descuento
              </strong>{" "}
              en el libro de {displayName} — pero expira al salir de esta pantalla.
            </p>
            <button
              type="button"
              onClick={() => {
                onUpdate({ discountActivated: true });
                setShowDiscountModal(false);
              }}
              className="cta-3d mt-6 w-full rounded-2xl py-3.5 px-5 text-base font-bold uppercase tracking-wide cursor-pointer"
            >
              ACTIVAR MI DESCUENTO
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
