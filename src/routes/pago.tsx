import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Clock, Gift, Lock, Sparkles } from "lucide-react";
import { WhatsAppFloat } from "@/components/book/WhatsAppFloat";
import { BrandHeader } from "@/components/funnel/BrandHeader";
import { LegalFooter } from "@/components/legal/LegalPage";
import {
  COVER_KEY,
  fetchOrderById,
  getBetaCode,
  getSavedOrderId,
  getSavedOrderName,
} from "@/lib/book-client";
import type { OrderView } from "@/lib/book-types";
import { coverTitle } from "@/lib/book-title";
import {
  buildCheckoutUrl,
  CHECKOUT_PAGE_BUMP,
  HOTMART_FULL_CHECKOUT,
  HOTMART_OFFERS,
  offerKey,
} from "@/lib/checkout-config";
import {
  bonusTitle,
  calculateOrderTotals,
  CHECKOUT_BONUSES,
  CHECKOUT_EXTRA_ID,
  formatUsd,
  PRICING,
  SOCIAL_GALLERY,
  STEP11_EXTRAS,
} from "@/lib/funnel-data";
import { trackPixelOnce } from "@/lib/pixel";

export const Route = createFileRoute("/pago")({
  head: () => ({
    meta: [{ title: "Completa tu pedido — Había una vez" }, { name: "robots", content: "noindex" }],
  }),
  component: Payment,
});

const WIDGET_SRC = "https://checkout.hotmart.com/lib/hotmart-checkout-elements.js";

interface CheckoutElement {
  mount: (target: HTMLElement) => void;
}
interface CheckoutElements {
  init: (kind: string, options: Record<string, unknown>) => CheckoutElement;
}
declare global {
  interface Window {
    checkoutElements?: CheckoutElements;
  }
}

function loadWidget(): Promise<CheckoutElements> {
  return new Promise((resolve, reject) => {
    if (window.checkoutElements) return resolve(window.checkoutElements);
    const script = document.createElement("script");
    script.src = WIDGET_SRC;
    script.async = true;
    script.onload = () =>
      window.checkoutElements ? resolve(window.checkoutElements) : reject(new Error("widget"));
    script.onerror = () => reject(new Error("widget"));
    document.head.appendChild(script);
  });
}

/** Portada real del libro, ilustrada para este pedido, con el título encima. */
function RealCover({ src, title }: { src: string; title: string }) {
  const cover = coverTitle(title);
  return (
    <div className="relative mt-4 w-64 overflow-hidden rounded-2xl border-4 border-card shadow-xl sm:w-72">
      <img
        src={src}
        alt={`Portada del libro: ${cover.title}`}
        className="aspect-[3/4] w-full object-cover"
      />
      <div className="cover-scrim absolute inset-x-0 top-0 px-4 pt-4 pb-12 text-center">
        <p className="cover-title text-2xl font-bold leading-tight">{cover.title}</p>
        {cover.subtitle && (
          <p className="cover-subtitle mt-1 text-sm font-bold leading-snug">{cover.subtitle}</p>
        )}
      </div>
    </div>
  );
}

const URGENCY_MS = 15 * 60_000;

/** Cuenta regresiva de 15 minutos desde que se abre el pago. */
function HoldTimer() {
  const [start] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const left = Math.max(0, URGENCY_MS - (now - start));
  const pad = (n: number) => String(n).padStart(2, "0");
  const m = Math.floor(left / 60_000);
  const sec = Math.floor((left % 60_000) / 1000);
  return (
    <div className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-3 text-sm font-bold text-primary-foreground shadow-sm">
      <Clock className="h-4 w-4 shrink-0" />
      {left > 0 ? (
        <span>
          Libro reservado por{" "}
          <span className="tabular-nums">
            {pad(m)}:{pad(sec)}
          </span>
        </span>
      ) : (
        <span>¡Aún estás a tiempo! Completa tu pedido ahora</span>
      )}
    </div>
  );
}

/** Portada de respaldo si la ilustración no llegó: "{Nombre} y su gran aventura". */
function BasicCover({ title }: { title: string }) {
  const { name } = coverTitle(title);
  return (
    <div
      className="basic-cover mt-4 flex aspect-[3/4] w-52 flex-col items-center justify-center rounded-r-2xl rounded-l-md px-5 text-center shadow-xl sm:w-60"
      role="img"
      aria-label={`Portada del libro: ${name} y su gran aventura`}
    >
      <Sparkles className="h-7 w-7 text-cta" />
      <p className="mt-3 text-3xl font-bold leading-tight text-primary">{name}</p>
      <p className="mt-2 text-xs font-bold uppercase leading-snug tracking-widest text-primary/80">
        y su gran aventura
      </p>
    </div>
  );
}

/** Niños con su cuento (imágenes ilustrativas), igual que en la pantalla previa al quiz. */
function KidsStrip() {
  return (
    <div className="mt-4 grid w-full grid-cols-3 gap-2">
      {SOCIAL_GALLERY.slice(0, 3).map((item) => (
        <figure key={item.caption}>
          <div className="aspect-[5/6] overflow-hidden rounded-2xl border border-border/60 shadow-sm">
            <img
              src={item.image}
              alt="Niño feliz con su cuento"
              className="h-full w-full object-cover"
            />
          </div>
          <figcaption className="mt-1 text-[11px] text-muted-foreground">Ilustrativa</figcaption>
        </figure>
      ))}
    </div>
  );
}

/** Página de pago propia: portada del libro arriba y el formulario de Hotmart debajo. */
function Payment() {
  const [order, setOrder] = useState<OrderView | null>(null);
  const [name, setName] = useState("");
  const [missing, setMissing] = useState(false);
  const [widgetFailed, setWidgetFailed] = useState(false);
  const [widgetReady, setWidgetReady] = useState(false);
  // Extra opcional (versión para colorear): sin marcar, todos pagan solo el libro.
  const [withExtra, setWithExtra] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);
  const extra = STEP11_EXTRAS.find((item) => item.id === CHECKOUT_EXTRA_ID);
  // La versión para colorear ahora se ofrece como order bump dentro del checkout de Hotmart.
  const extraOffered = CHECKOUT_PAGE_BUMP && Boolean(extra && HOTMART_OFFERS[CHECKOUT_EXTRA_ID]);
  const chosen = withExtra && extraOffered ? [CHECKOUT_EXTRA_ID] : [];
  const offer = HOTMART_OFFERS[offerKey(chosen)] ?? HOTMART_OFFERS[""];
  const totalUsd = calculateOrderTotals(true, chosen, []).totalUsd;

  useEffect(() => {
    setName(getSavedOrderName());
    const id = new URLSearchParams(window.location.search).get("pedido") || getSavedOrderId();
    if (!id) return setMissing(true);
    fetchOrderById(id)
      .then((found) => {
        if (!found) return setMissing(true);
        // En modo de pruebas el pedido figura como pagado: igual se muestra el checkout.
        if (found.paid && !getBetaCode()) {
          window.location.replace("/mi-libro?estado=aprobado");
          return;
        }
        setOrder(found);
        const { totalUsd } = calculateOrderTotals(true, [], []);
        trackPixelOnce(`view_${found.orderId}`, "ViewContent", {
          content_name: "Portada del libro",
          value: totalUsd,
          currency: "USD",
        });
        trackPixelOnce(`checkout_${found.orderId}`, "InitiateCheckout", {
          value: totalUsd,
          currency: "USD",
          num_items: 1,
        });
      })
      .catch(() => setMissing(true));
  }, []);

  useEffect(() => {
    // Con el order bump en Hotmart se usa el checkout completo (el formulario
    // incrustado de Hotmart no muestra order bumps).
    if (HOTMART_FULL_CHECKOUT) return;
    if (!order || !formRef.current) return;
    const target = formRef.current;
    // Al marcar o quitar el extra se vuelve a montar el formulario con la otra oferta.
    target.replaceChildren();
    setWidgetReady(false);
    const prefilledInfo: Record<string, string> = { sck: order.orderId };
    if (order.email) prefilledInfo["email"] = order.email;
    let cancelled = false;
    loadWidget()
      .then((elements) => {
        if (cancelled) return;
        elements
          .init("inlineCheckout", {
            offer,
            prefilledInfo,
            payment: {
              onSuccess: () =>
                window.location.assign(`/upsell-1a?pedido=${encodeURIComponent(order.orderId)}`),
              onAnalysis: () => window.location.assign("/mi-libro?estado=pendiente"),
            },
          })
          .mount(target);
        setWidgetReady(true);
      })
      .catch(() => setWidgetFailed(true));
    return () => {
      cancelled = true;
    };
  }, [order, offer]);

  const displayName = name || "tu pequeño";
  const cover = order?.images[COVER_KEY];
  const directUrl = order ? buildCheckoutUrl(order.orderId, order.email, chosen) : "";

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col items-center px-4 py-6 text-center">
      <BrandHeader compact />

      {missing && (
        <div className="mt-8 w-full rounded-2xl border border-border bg-card p-6">
          <p className="text-base font-bold text-foreground">No encontramos tu libro aquí.</p>
          <a href="/" className="mt-3 inline-block text-sm font-semibold underline">
            Volver al inicio
          </a>
        </div>
      )}

      {!missing && !order && (
        <p className="mt-10 text-sm text-muted-foreground">Preparando tu pedido...</p>
      )}

      {order && (
        <>
          <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            ¡El libro de {displayName} está listo!
          </p>
          {cover ? (
            <RealCover src={cover} title={order.book.titleEs} />
          ) : (
            <BasicCover title={order.book.titleEs} />
          )}
          <HoldTimer />
          <div className="mt-4 w-full rounded-2xl border-2 border-dashed border-primary/45 bg-primary/10 p-4 text-left">
            <p className="text-center text-sm font-bold text-foreground">
              Está listo el libro personalizado para {displayName} y, adicional, ganaste estos
              bonus:
            </p>
            <ul className="mt-3 space-y-2">
              {CHECKOUT_BONUSES.map((bonus) => (
                <li
                  key={bonus.title}
                  className="flex items-start gap-2 text-sm font-semibold text-foreground"
                >
                  <Gift className="mt-0.5 h-4 w-4 shrink-0 text-cta" />
                  <span>
                    {bonusTitle(bonus.title, name)}{" "}
                    <span className="font-bold uppercase text-cta">Gratis</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4 w-full rounded-2xl border-2 border-cta/35 bg-card p-4 shadow-sm">
            <p className="text-sm text-muted-foreground">
              Libro completo de 15 páginas, ilustrado, en español e inglés
            </p>
            <p className="mt-1 text-sm font-bold text-foreground">
              Libro digital en PDF: lo recibes en minutos y lo imprimes en casa
            </p>
            <p className="mt-1 text-base font-semibold text-foreground">
              De{" "}
              <span className="text-muted-foreground line-through">
                {formatUsd(PRICING.regularUsd)}
              </span>{" "}
              por solo{" "}
              <span className="text-2xl font-extrabold text-cta">{formatUsd(totalUsd)}</span>
            </p>
            <p className="mt-2 text-sm font-semibold text-foreground">
              Completa tus datos para hacer feliz a {displayName} con su librito.
            </p>
          </div>

          {extra && extraOffered && (
            <label
              className={`mt-4 flex w-full cursor-pointer items-start gap-3 rounded-2xl border-2 border-dashed p-4 text-left transition-colors ${
                withExtra ? "border-cta bg-accent" : "border-border bg-card"
              }`}
            >
              <input
                type="checkbox"
                className="sr-only"
                checked={withExtra}
                onChange={(event) => setWithExtra(event.target.checked)}
              />
              <span
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 ${
                  withExtra ? "border-cta bg-cta text-cta-foreground" : "border-input bg-card"
                }`}
              >
                {withExtra && <Check className="h-4 w-4 stroke-[3]" />}
              </span>
              <span className="text-sm text-foreground">
                <span className="font-bold">
                  Sí, agrega la versión para colorear por solo +{formatUsd(extra.priceUsd)}
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Opcional. Las mismas escenas del libro de {displayName} en trazos para imprimir y
                  pintar.
                </span>
              </span>
            </label>
          )}

          <KidsStrip />

          {HOTMART_FULL_CHECKOUT ? (
            <iframe
              src={directUrl}
              title="Pago seguro con Hotmart"
              allow="payment"
              className="mt-4 h-[1750px] w-full rounded-2xl border border-border bg-card"
            />
          ) : (
            <>
              {!widgetFailed && !widgetReady && (
                <p className="mt-4 text-sm text-muted-foreground">Cargando el pago seguro...</p>
              )}
              <div ref={formRef} className="mt-4 w-full overflow-hidden rounded-2xl bg-card" />
            </>
          )}

          {widgetFailed && (
            <a
              href={directUrl}
              className="cta-3d mt-4 inline-flex w-full items-center justify-center rounded-2xl px-6 py-4 text-base font-bold uppercase tracking-wide"
            >
              Continuar al pago seguro
            </a>
          )}

          <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <Lock className="h-3.5 w-3.5 text-cta" /> Pago seguro con Hotmart. Al confirmar tu pago,
            tu libro se termina de crear y lo podrás descargar en PDF.
          </p>
          {!widgetFailed && (
            <a href={directUrl} className="mt-3 text-xs text-muted-foreground underline">
              ¿No ves el formulario de pago? Ábrelo aquí
            </a>
          )}
        </>
      )}

      <div className="mt-6 w-full border-t border-border/60 pt-2">
        <LegalFooter />
      </div>
      <WhatsAppFloat
        message={`Hola, tengo un problema con el pago del libro de ${name || "mi niño"}`}
      />
    </main>
  );
}
