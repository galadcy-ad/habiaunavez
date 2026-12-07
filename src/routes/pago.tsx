import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import { WhatsAppFloat } from "@/components/book/WhatsAppFloat";
import { BrandHeader } from "@/components/funnel/BrandHeader";
import { LegalFooter } from "@/components/legal/LegalPage";
import { COVER_KEY, fetchOrderById, getSavedOrderId, getSavedOrderName } from "@/lib/book-client";
import type { OrderView } from "@/lib/book-types";
import { buildCheckoutUrl, HOTMART_OFFERS, offerKey } from "@/lib/checkout-config";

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

/** Página de pago propia: portada del libro arriba y el formulario de Hotmart debajo. */
function Payment() {
  const [order, setOrder] = useState<OrderView | null>(null);
  const [name, setName] = useState("");
  const [missing, setMissing] = useState(false);
  const [widgetFailed, setWidgetFailed] = useState(false);
  const [widgetReady, setWidgetReady] = useState(false);
  const formRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setName(getSavedOrderName());
    const id = new URLSearchParams(window.location.search).get("pedido") || getSavedOrderId();
    if (!id) return setMissing(true);
    fetchOrderById(id)
      .then((found) => {
        if (!found) return setMissing(true);
        if (found.paid) {
          window.location.replace("/mi-libro?estado=aprobado");
          return;
        }
        setOrder(found);
      })
      .catch(() => setMissing(true));
  }, []);

  useEffect(() => {
    if (!order || !formRef.current) return;
    const target = formRef.current;
    const offer = HOTMART_OFFERS[offerKey(order.extras)] ?? HOTMART_OFFERS[""];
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
              onSuccess: () => window.location.assign("/mi-libro?estado=aprobado"),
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
  }, [order]);

  const displayName = name || "tu pequeño";
  const cover = order?.images[COVER_KEY];
  const directUrl = order ? buildCheckoutUrl(order.orderId, order.email, order.extras) : "";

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
          <div className="mt-5 flex w-full items-center gap-4 rounded-2xl border-2 border-cta/35 bg-card p-4 text-left shadow-sm">
            {cover && (
              <img
                src={cover}
                alt={`Portada del libro de ${displayName}`}
                className="h-32 w-24 shrink-0 rounded-xl object-cover shadow-md sm:h-40 sm:w-30"
              />
            )}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Tu libro está listo para terminarse
              </p>
              <p className="mt-1 text-lg font-bold leading-snug text-foreground">
                {order.book.titleEs}
              </p>
              <p className="mt-2 text-sm font-semibold text-foreground">
                Completa los datos para hacer feliz a {displayName} con su librito.
              </p>
            </div>
          </div>

          {!widgetFailed && !widgetReady && (
            <p className="mt-4 text-sm text-muted-foreground">Cargando el pago seguro...</p>
          )}
          <div ref={formRef} className="mt-4 w-full overflow-hidden rounded-2xl bg-card" />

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
