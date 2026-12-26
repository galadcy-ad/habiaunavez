import { useState } from "react";
import {
  BookOpen,
  Check,
  CreditCard,
  Lock,
  Mail,
  Printer,
  ShieldCheck,
  Sparkles,
  Star,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { BrandHeader } from "./BrandHeader";
import {
  calculateOrderTotals,
  CHECKOUT_BUMPS,
  formatUsd,
  getScenarioVisual,
  PRICING,
  saveOrderRecord,
  SHOW_SOCIAL_PROOF,
  TESTIMONIALS,
  type FunnelState,
  type SavedOrder,
} from "@/lib/funnel-data";

interface CheckoutScreenProps {
  mode: "checkout" | "confirmed";
  state: FunnelState;
  completedOrder: SavedOrder | null;
  onUpdate: (patch: Partial<FunnelState>) => void;
  onOrderComplete: (order: SavedOrder) => void;
  onBackToOffer: () => void;
  onStartNew: () => void;
}

export function CheckoutScreen({
  mode,
  state,
  completedOrder,
  onUpdate,
  onOrderComplete,
  onBackToOffer,
  onStartNew,
}: CheckoutScreenProps) {
  const [buyerName, setBuyerName] = useState(state.dedicationFrom);
  const [buyerEmail, setBuyerEmail] = useState(state.email);
  const [buyerPhone, setBuyerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "paypal">("card");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [formError, setFormError] = useState("");

  const displayName = state.childName.trim() || "Tu Pequeño";
  const scenario = getScenarioVisual(state.scenario, state.customScenario);
  const moralStoryMap: Record<string, string> = {
    heroe: "la valentía y la superación",
    amistad: "la amistad verdadera",
    fe: "la fe y la confianza",
    obediencia: "el amor y la obediencia",
  };
  const moralPhrase = moralStoryMap[state.moral] ?? "la valentía";
  const protagonistPhrase =
    state.gender === "nina"
      ? `una valiente protagonista llamada ${displayName}`
      : `un valiente protagonista llamado ${displayName}`;
  const totals = calculateOrderTotals(true, state.step11Extras, state.checkoutBumps);

  function toggleBump(id: string) {
    const exists = state.checkoutBumps.includes(id);
    const next = exists
      ? state.checkoutBumps.filter((item) => item !== id)
      : [...state.checkoutBumps, id];
    onUpdate({ checkoutBumps: next });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!buyerName.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyerEmail.trim())) {
      setFormError("Completa tu nombre y un correo electrónico válido para recibir tu libro.");
      return;
    }
    if (paymentMethod === "card" && cardNumber.replace(/\D/g, "").length < 12) {
      setFormError("Ingresa un número de tarjeta de prueba (al menos 12 dígitos) o elige PayPal.");
      return;
    }
    setFormError("");
    const order: SavedOrder = {
      id: `HUV-${Math.floor(100000 + Math.random() * 900000)}`,
      createdAt: new Date().toISOString(),
      buyerName: buyerName.trim(),
      buyerEmail: buyerEmail.trim(),
      buyerPhone: buyerPhone.trim(),
      paymentMethod,
      totalUsd: totals.totalUsd,
      bookTitle: `${displayName} y la Gran Aventura`,
      scenarioLabel: scenario.label,
      scenarioImage: scenario.image,
      state: { ...state, email: buyerEmail.trim() },
    };
    saveOrderRecord(order);
    toast.success("¡Pedido registrado con éxito!");
    onOrderComplete(order);
  }

  if (mode === "confirmed" && completedOrder) {
    return (
      <div className="animate-step-in flex flex-col items-center text-center">
        <BrandHeader compact />
        <div className="mt-5 flex h-16 w-16 items-center justify-center rounded-full bg-accent text-cta">
          <Check className="h-9 w-9 stroke-[3]" />
        </div>
        <h1 className="mt-4 text-2xl sm:text-3xl font-bold text-foreground">
          ¡El cuento de <span className="text-primary">{displayName}</span> está confirmado!
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Pedido <strong>#{completedOrder.id}</strong> guardado para{" "}
          <strong>{completedOrder.buyerEmail}</strong>. Puedes consultarlo cuando quieras en{" "}
          <strong>Mis pedidos</strong>.
        </p>

        <div className="mt-5 w-full rounded-2xl border border-border bg-card overflow-hidden text-left shadow-md">
          <div className="relative h-44 w-full">
            <img
              src={completedOrder.scenarioImage}
              alt={completedOrder.bookTitle}
              className="h-full w-full object-cover"
            />
            <div className="tile-card-scrim absolute inset-0 flex flex-col justify-end p-4 text-scrim-text">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-scrim-text/85">
                Vista previa de tu cuento · 15 páginas PDF
              </span>
              <h2 className="text-xl font-bold">{completedOrder.bookTitle}</h2>
            </div>
          </div>
          <div className="p-4 space-y-2.5 text-xs text-muted-foreground">
            <p className="text-sm font-semibold text-foreground italic">
              &ldquo;Había una vez en {completedOrder.scenarioLabel}, {protagonistPhrase}, que
              descubrió el verdadero poder de {moralPhrase}…&rdquo;
            </p>
            <div className="pt-2 border-t border-border flex items-center justify-between">
              <span>
                Dedicatoria: Con amor,{" "}
                {completedOrder.state.dedicationFrom || completedOrder.buyerName}
              </span>
              <span className="font-bold text-cta">{formatUsd(completedOrder.totalUsd)}</span>
            </div>
          </div>
        </div>

        <div className="mt-5 w-full rounded-2xl bg-warm-surface border border-warm-border p-3.5 text-left text-xs text-muted-foreground">
          <strong className="font-semibold text-foreground">Modo demostración:</strong> Este
          checkout es una simulación local sin cobro real. El pedido se guardó en este navegador
          para que pruebes el flujo completo y &ldquo;Mis pedidos&rdquo;.
        </div>

        <div className="mt-5 flex w-full flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-foreground/20 bg-card py-3.5 px-4 text-sm font-bold text-foreground hover:bg-muted cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Imprimir comprobante
          </button>
          <button
            type="button"
            onClick={onStartNew}
            className="cta-3d flex-1 inline-flex items-center justify-center gap-2 rounded-2xl py-3.5 px-4 text-sm font-bold uppercase cursor-pointer"
          >
            <BookOpen className="h-4 w-4" />
            Crear otro libro
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-step-in flex flex-col items-center">
      <BrandHeader compact />

      <div className="mt-4 w-full rounded-2xl bg-accent/80 border border-border px-4 py-3 text-center text-xs font-medium text-foreground">
        Entrega digital instantánea tras el pago y también en tu correo electrónico.
      </div>

      <form onSubmit={handleSubmit} className="mt-5 w-full space-y-5">
        <div className="rounded-2xl border border-border bg-card p-4 space-y-3.5 shadow-xs">
          <h1 className="text-base font-bold text-foreground">1. Tus datos de entrega</h1>
          <div>
            <label htmlFor="buyer-name" className="block text-xs font-semibold text-foreground">
              Nombre completo
            </label>
            <input
              id="buyer-name"
              type="text"
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder="Tu nombre y apellido"
              className="mt-1 w-full rounded-xl border border-input bg-muted/35 px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
          <div>
            <label htmlFor="buyer-email" className="block text-xs font-semibold text-foreground">
              Correo electrónico
            </label>
            <input
              id="buyer-email"
              type="email"
              value={buyerEmail}
              onChange={(e) => setBuyerEmail(e.target.value)}
              placeholder="tucorreo@ejemplo.com"
              className="mt-1 w-full rounded-xl border border-input bg-muted/35 px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <Mail className="h-3 w-3 text-primary" />
              ¿Todo bien con el correo? Tu librito llegará directamente allí.
            </p>
          </div>
          <div>
            <label htmlFor="buyer-phone" className="block text-xs font-semibold text-foreground">
              WhatsApp / Teléfono (opcional)
            </label>
            <input
              id="buyer-phone"
              type="tel"
              value={buyerPhone}
              onChange={(e) => setBuyerPhone(e.target.value)}
              placeholder="+1 555 123 4567"
              className="mt-1 w-full rounded-xl border border-input bg-muted/35 px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
          </div>
        </div>

        {/* Checkout Order Bumps */}
        <div className="space-y-3">
          {CHECKOUT_BUMPS.map((bump) => {
            const checked = state.checkoutBumps.includes(bump.id);
            return (
              <div
                key={bump.id}
                onClick={() => toggleBump(bump.id)}
                role="checkbox"
                aria-checked={checked}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    toggleBump(bump.id);
                  }
                }}
                className={`rounded-2xl border-2 border-dashed p-3.5 text-left transition-all cursor-pointer ${
                  checked
                    ? "border-cta bg-accent/70"
                    : "border-primary/50 bg-warm-surface/75 hover:border-primary"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border-2 ${
                      checked ? "border-cta bg-cta text-cta-foreground" : "border-primary bg-card"
                    }`}
                  >
                    {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </span>
                  <div className="flex-1">
                    <p className="inline-flex items-center gap-1 text-[11px] font-bold uppercase text-primary">
                      <Sparkles className="h-3 w-3" />
                      ¡SÍ, ACEPTO ESTA OFERTA ESPECIAL!
                    </p>
                    <p className="mt-0.5 text-xs font-bold text-foreground">
                      {bump.title} — <span className="text-cta">+{formatUsd(bump.priceUsd)}</span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{bump.desc}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Payment Method & Summary */}
        <div className="rounded-2xl border border-border bg-card p-4 space-y-4 shadow-xs">
          <h2 className="text-base font-bold text-foreground">2. Método de pago</h2>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setPaymentMethod("card")}
              className={`rounded-xl border-2 p-3 text-left transition-all cursor-pointer ${
                paymentMethod === "card" ? "border-cta bg-accent/60" : "border-border bg-muted/35"
              }`}
            >
              <span className="inline-block rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                ${PRICING.christmasDiscountUsd.toFixed(0)} OFF
              </span>
              <div className="mt-1.5 flex items-center gap-1.5 text-xs font-bold text-foreground">
                <CreditCard className="h-4 w-4 text-cta" />
                Tarjeta
              </div>
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod("paypal")}
              className={`rounded-xl border-2 p-3 text-left transition-all cursor-pointer ${
                paymentMethod === "paypal" ? "border-cta bg-accent/60" : "border-border bg-muted/35"
              }`}
            >
              <span className="inline-block rounded-full bg-cta px-2 py-0.5 text-[10px] font-bold text-cta-foreground">
                ${PRICING.christmasDiscountUsd.toFixed(0)} OFF
              </span>
              <div className="mt-1.5 flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Wallet className="h-4 w-4 text-cta" />
                PayPal / Express
              </div>
            </button>
          </div>

          {paymentMethod === "card" ? (
            <div className="space-y-3">
              <input
                type="text"
                inputMode="numeric"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                placeholder="Número de tarjeta (ej. 4242 4242 4242 4242)"
                className="w-full rounded-xl border border-input bg-muted/35 px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={cardExpiry}
                  onChange={(e) => setCardExpiry(e.target.value)}
                  placeholder="MM/AA"
                  className="w-full rounded-xl border border-input bg-muted/35 px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
                <input
                  type="password"
                  value={cardCvv}
                  onChange={(e) => setCardCvv(e.target.value)}
                  placeholder="CVV"
                  maxLength={4}
                  className="w-full rounded-xl border border-input bg-muted/35 px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
            </div>
          ) : (
            <p className="rounded-xl bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
              Al pulsar <strong>Pagar ahora</strong>, se aprobará al instante tu acceso al libro
              digital de {displayName} y sus bonos incluidos.
            </p>
          )}

          <div className="rounded-xl bg-muted/45 p-3.5 space-y-1.5 text-xs">
            <div className="flex justify-between text-muted-foreground">
              <span>Libro personalizado de {displayName}</span>
              <span>{formatUsd(totals.baseUsd)}</span>
            </div>
            <div className="flex justify-between font-semibold text-cta">
              <span>Descuento de Navidad</span>
              <span>-{formatUsd(totals.discountUsd)}</span>
            </div>
            {totals.step11Usd > 0 && (
              <div className="flex justify-between text-muted-foreground">
                <span>Extras del libro</span>
                <span>+{formatUsd(totals.step11Usd)}</span>
              </div>
            )}
            {totals.bumpsUsd > 0 && (
              <div className="flex justify-between text-muted-foreground">
                <span>Ofertas especiales</span>
                <span>+{formatUsd(totals.bumpsUsd)}</span>
              </div>
            )}
            <div className="pt-2 border-t border-border flex justify-between text-base font-bold text-foreground">
              <span>Total a pagar</span>
              <span className="text-cta">{formatUsd(totals.totalUsd)}</span>
            </div>
          </div>

          {formError && <p className="text-xs font-semibold text-destructive">{formError}</p>}

          <button
            type="submit"
            className="cta-3d w-full rounded-2xl py-4 px-5 text-base font-bold uppercase tracking-wide cursor-pointer"
          >
            PAGAR AHORA · {formatUsd(totals.totalUsd)}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
            <Lock className="h-3.5 w-3.5 text-cta" />
            Pago seguro encriptado · Modo simulación de demostración
          </p>
        </div>
      </form>

      <button
        type="button"
        onClick={onBackToOffer}
        className="mt-4 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer"
      >
        ← Volver al resumen
      </button>

      <div className="mt-6 w-full space-y-2.5 text-left">
        {SHOW_SOCIAL_PROOF &&
          TESTIMONIALS.map((t) => (
            <div key={t.name} className="rounded-xl border border-border/70 bg-card/85 p-3.5">
              <div className="flex items-center gap-1 text-gold">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-3 w-3 fill-current" />
                ))}
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">&ldquo;{t.text}&rdquo;</p>
              <p className="mt-1 text-[11px] font-bold text-foreground">{t.name}</p>
            </div>
          ))}
      </div>

      <div className="mt-5 flex items-center gap-2 text-[11px] text-muted-foreground">
        <ShieldCheck className="h-4 w-4 text-cta" />
        Había una vez · Ediciones Digitales
      </div>
    </div>
  );
}
