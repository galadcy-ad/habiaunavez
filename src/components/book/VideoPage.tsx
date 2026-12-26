import { useEffect, useRef, useState } from "react";
import { Check, Download, Lock, Play } from "lucide-react";
import { WhatsAppFloat } from "@/components/book/WhatsAppFloat";
import { BrandHeader } from "@/components/funnel/BrandHeader";
import { LegalFooter } from "@/components/legal/LegalPage";
import {
  COVER_KEY,
  fetchOrderById,
  fetchVideoStatus,
  getBetaCode,
  getSavedOrderId,
  getSavedOrderName,
  videoOfferSeenKey,
} from "@/lib/book-client";
import type { OrderView, VideoStatus } from "@/lib/book-types";
import { coverTitle } from "@/lib/book-title";
import {
  orderPriceUsd,
  VIDEO_CHECKOUT_URL,
  VIDEO_OFFER_CODE,
  VIDEO_PRICE_USD,
} from "@/lib/checkout-config";
import { formatUsd } from "@/lib/funnel-data";
import { trackPixel, trackPixelOnce } from "@/lib/pixel";

const WIDGET_SRC = "https://checkout.hotmart.com/lib/hotmart-checkout-elements.js";
const STATUS_POLL_MS = 8000;

interface CheckoutElements {
  init: (
    kind: string,
    options: Record<string, unknown>,
  ) => { mount: (target: HTMLElement) => void };
}

function loadWidget(): Promise<CheckoutElements> {
  return new Promise((resolve, reject) => {
    const ready = () => (window as { checkoutElements?: CheckoutElements }).checkoutElements;
    const existing = ready();
    if (existing) return resolve(existing);
    const script = document.createElement("script");
    script.src = WIDGET_SRC;
    script.async = true;
    script.onload = () => {
      const loaded = ready();
      if (loaded) resolve(loaded);
      else reject(new Error("widget"));
    };
    script.onerror = () => reject(new Error("widget"));
    document.head.appendChild(script);
  });
}

/**
 * Página del video del cuento. Con afterBookPurchase es la página de gracias del
 * libro (/upsell-1a): siempre muestra la oferta y mide la compra del libro.
 */
export function VideoPage({ afterBookPurchase = false }: { afterBookPurchase?: boolean }) {
  const [order, setOrder] = useState<OrderView | null>(null);
  const [missing, setMissing] = useState(false);
  const [status, setStatus] = useState<VideoStatus | null>(null);
  const [justPaid, setJustPaid] = useState(false);

  // Hotmart abre la página de gracias dentro del marco del pago: se pasa a la ventana completa.
  useEffect(() => {
    if (window.top && window.top !== window.self) window.top.location.href = window.location.href;
  }, []);
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!afterBookPurchase && params.get("estado") === "aprobado") setJustPaid(true);
    const linkId = params.get("pedido") ?? "";
    const id = /^[a-f0-9]{24}$/.test(linkId) ? linkId : getSavedOrderId();
    if (!id) {
      // Pagó desde otro navegador: no hay pedido guardado, va directo a su libro.
      if (afterBookPurchase) window.location.replace("/mi-libro?estado=aprobado");
      else setMissing(true);
      return;
    }
    window.localStorage.setItem(videoOfferSeenKey(id), "1");
    fetchOrderById(id)
      .then((found) => (found ? setOrder(found) : setMissing(true)))
      .catch(() => setMissing(true));
  }, [afterBookPurchase]);

  // Página de gracias del libro: la compra se mide una vez, cuando Hotmart la confirma.
  const paid = Boolean(order?.paid);
  const extrasKey = (order?.extras ?? []).join("+");
  const bookOrderId = order?.orderId ?? "";
  useEffect(() => {
    if (!afterBookPurchase || !bookOrderId || getBetaCode()) return;
    if (paid) {
      trackPixelOnce(`purchase_${bookOrderId}`, "Purchase", {
        value: orderPriceUsd(extrasKey ? extrasKey.split("+") : []),
        currency: "USD",
      });
      return;
    }
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      if (tries > 20) return window.clearInterval(timer);
      fetchOrderById(bookOrderId)
        .then((found) => found?.paid && setOrder(found))
        .catch(() => undefined);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [afterBookPurchase, bookOrderId, paid, extrasKey]);

  const owned = Boolean(order?.video);
  const orderId = order?.orderId ?? "";

  // Tras pagar, el aviso de Hotmart puede tardar unos segundos en llegar.
  useEffect(() => {
    if (!orderId || owned || !justPaid) return;
    const timer = window.setInterval(() => {
      fetchOrderById(orderId)
        .then((found) => found?.video && setOrder(found))
        .catch(() => undefined);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [orderId, owned, justPaid]);

  // Con el video pagado: se consulta el avance hasta que esté listo.
  useEffect(() => {
    if (!orderId || !owned) return;
    let timer = 0;
    let stopped = false;
    const check = () => {
      fetchVideoStatus(orderId)
        .then((next) => {
          if (stopped) return;
          setStatus(next);
          if (next.state !== "done") timer = window.setTimeout(check, STATUS_POLL_MS);
        })
        .catch(() => {
          if (!stopped) timer = window.setTimeout(check, STATUS_POLL_MS * 2);
        });
    };
    check();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [orderId, owned]);

  const [savedName, setSavedName] = useState("");
  useEffect(() => setSavedName(getSavedOrderName()), []);
  const title = order?.book.titleEs ?? "";
  const name = (title.includes(" y ") ? coverTitle(title).name : savedName) || "tu pequeño";

  return (
    <main className="funnel-bg mx-auto flex min-h-screen w-full flex-col items-center px-4 py-6 text-center">
      <div className="flex w-full max-w-xl flex-col items-center">
        <BrandHeader compact />
        {missing && (
          <div className="mt-8 w-full rounded-2xl border border-border bg-card p-6">
            <p className="text-base font-bold text-foreground">No encontramos tu libro aquí.</p>
            <a href="/mi-libro" className="mt-3 inline-block text-sm font-semibold underline">
              Abrir mi libro
            </a>
          </div>
        )}
        {!missing && !order && (
          <p className="mt-10 animate-pulse text-sm font-semibold text-muted-foreground">
            Un momento…
          </p>
        )}
        {order && owned && <VideoDelivery order={order} status={status} name={name} />}
        {order && !owned && justPaid && (
          <div className="mt-8 w-full rounded-2xl border-2 border-primary/35 bg-primary/10 p-5">
            <p className="text-lg font-bold text-foreground">¡Gracias! Confirmando tu pago…</p>
            <p className="mt-1 animate-pulse text-sm font-semibold text-foreground/85">
              Apenas se confirme, empezamos a crear el video de {name}. No cierres esta página.
            </p>
          </div>
        )}
        {order && !owned && !justPaid && <VideoOffer order={order} name={name} />}
        <div className="mt-8 w-full border-t border-border/60 pt-2">
          <LegalFooter />
        </div>
      </div>
      <WhatsAppFloat message={`Hola, tengo una pregunta sobre el video del cuento de ${name}`} />
    </main>
  );
}

/** La portada del libro moviéndose despacio, como un video a punto de empezar. */
function CoverPlayer({ src, title }: { src: string | undefined; title: string }) {
  return (
    <div className="relative mt-5 aspect-video w-full overflow-hidden rounded-2xl border-4 border-card bg-foreground/90 shadow-xl">
      {src && (
        <>
          <img
            src={src}
            alt=""
            aria-hidden
            className="absolute inset-0 h-full w-full scale-125 object-cover opacity-60 blur-xl"
          />
          <img
            src={src}
            alt={`Portada del libro: ${title}`}
            className="video-cover-zoom absolute inset-y-0 left-1/2 h-full -translate-x-1/2 object-contain"
          />
        </>
      )}
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-card/90 shadow-lg">
          <Play className="ml-1 h-8 w-8 fill-cta text-cta" />
        </span>
      </div>
      <p className="absolute inset-x-0 bottom-0 bg-foreground/55 px-3 py-2 text-sm font-bold text-card">
        {title}
      </p>
    </div>
  );
}

const BENEFITS = [
  "Sus ilustraciones cobran vida: los personajes se mueven en cada página",
  "Una narradora le cuenta su historia con voz cálida, en español",
  "Con el texto en español e inglés en pantalla y música suave de fondo",
  "Lo descargas y lo envías por WhatsApp a toda la familia",
  "Es tuyo para siempre: para verlo hoy y cuando ya sea grande",
];

function VideoOffer({ order, name }: { order: OrderView; name: string }) {
  const formRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [widgetFailed, setWidgetFailed] = useState(false);
  const bookUrl = `/mi-libro?pedido=${encodeURIComponent(order.orderId)}`;
  const available = Boolean(VIDEO_OFFER_CODE);
  const directUrl = (() => {
    if (!VIDEO_CHECKOUT_URL) return "";
    const url = new URL(VIDEO_CHECKOUT_URL);
    if (VIDEO_OFFER_CODE) url.searchParams.set("off", VIDEO_OFFER_CODE);
    url.searchParams.set("checkoutMode", "10");
    url.searchParams.set("sck", order.orderId);
    if (order.email) url.searchParams.set("email", order.email);
    return url.toString();
  })();

  useEffect(() => {
    if (getBetaCode()) return;
    trackPixelOnce(`video_oferta_${order.orderId}`, "ViewContent", {
      content_name: "Oferta video del cuento",
      value: VIDEO_PRICE_USD,
      currency: "USD",
    });
  }, [order.orderId]);

  useEffect(() => {
    if (!open || !formRef.current || !available) return;
    const target = formRef.current;
    target.replaceChildren();
    const prefilledInfo: Record<string, string> = { sck: order.orderId };
    if (order.email) prefilledInfo["email"] = order.email;
    let cancelled = false;
    const done = `/video?pedido=${encodeURIComponent(order.orderId)}&estado=aprobado`;
    loadWidget()
      .then((elements) => {
        if (cancelled) return;
        elements
          .init("inlineCheckout", {
            offer: VIDEO_OFFER_CODE,
            prefilledInfo,
            payment: {
              onSuccess: () => window.location.assign(done),
              onAnalysis: () => window.location.assign(done),
            },
          })
          .mount(target);
        target.scrollIntoView({ behavior: "smooth", block: "start" });
      })
      .catch(() => setWidgetFailed(true));
    return () => {
      cancelled = true;
    };
  }, [open, available, order.orderId, order.email]);

  return (
    <>
      <p className="mt-5 rounded-full bg-primary/15 px-4 py-1.5 text-xs font-bold uppercase tracking-wide text-foreground">
        ¡Tu compra está aprobada! Tu libro ya se está creando
      </p>
      <h1 className="mt-4 text-2xl font-bold leading-snug text-foreground sm:text-3xl">
        {name} va a crecer. Su cuento puede quedarse para siempre.
      </h1>
      <p className="mt-2 text-base text-foreground/85">
        Antes de abrir tu libro: convertimos el cuento de {name} en un{" "}
        <strong>video animado y narrado</strong>, para que lo vea, lo escuche y lo guarden como un
        recuerdo de familia.
      </p>
      <CoverPlayer src={order.images[COVER_KEY]} title={order.book.titleEs} />
      <p className="mt-4 text-base font-semibold text-foreground">
        Imagina su carita cuando vea <em>su</em> cuento en la pantalla, con su nombre y sus
        personajes moviéndose. Y dentro de unos años, cuando ya no quepa en tu regazo, van a poder
        volver a verlo juntos.
      </p>
      <ul className="mt-4 w-full space-y-2 rounded-2xl border border-border bg-card p-4 text-left">
        {BENEFITS.map((benefit) => (
          <li
            key={benefit}
            className="flex items-start gap-2 text-sm font-semibold text-foreground"
          >
            <Check className="mt-0.5 h-4 w-4 shrink-0 stroke-[3] text-cta" />
            <span>{benefit}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 w-full rounded-2xl border-2 border-cta/35 bg-card p-4 shadow-sm">
        <p className="text-sm text-muted-foreground">
          El video completo del cuento de {name}, listo en unos 20 minutos
        </p>
        <p className="mt-1 text-base font-semibold text-foreground">
          Un solo pago de{" "}
          <span className="text-2xl font-extrabold text-cta">{formatUsd(VIDEO_PRICE_USD)}</span>
        </p>
        <p className="mt-1 text-xs font-semibold text-muted-foreground">
          Sin mensualidades. Es tuyo para siempre.
        </p>
      </div>
      {available ? (
        !open && (
          <button
            type="button"
            onClick={() => {
              setOpen(true);
              trackPixel("AddToCart", {
                content_name: "Video del cuento",
                value: VIDEO_PRICE_USD,
                currency: "USD",
              });
            }}
            className="cta-3d mt-4 w-full cursor-pointer rounded-2xl px-6 py-4 text-base font-bold uppercase tracking-wide"
          >
            Sí, quiero el video de {name}
          </button>
        )
      ) : (
        <p className="mt-4 w-full rounded-2xl border border-border bg-card p-4 text-sm font-semibold text-foreground">
          El pago del video todavía no está activo.
        </p>
      )}
      <div ref={formRef} className="mt-4 w-full overflow-hidden rounded-2xl bg-card" />
      {open && widgetFailed && directUrl && (
        <a
          href={directUrl}
          className="cta-3d mt-2 inline-flex w-full items-center justify-center rounded-2xl px-6 py-4 text-base font-bold uppercase tracking-wide"
        >
          Continuar al pago seguro
        </a>
      )}
      {open && (
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="h-3.5 w-3.5 text-cta" /> Pago seguro con Hotmart.
        </p>
      )}
      <a
        href={bookUrl}
        className="mt-5 text-sm font-semibold text-foreground/75 underline underline-offset-4 hover:text-primary"
      >
        No, gracias. Solo quiero abrir mi libro
      </a>
    </>
  );
}

function VideoDelivery({
  order,
  status,
  name,
}: {
  order: OrderView;
  status: VideoStatus | null;
  name: string;
}) {
  const bookUrl = `/mi-libro?pedido=${encodeURIComponent(order.orderId)}`;
  const done = status?.state === "done" && status.url;
  return (
    <>
      <h1 className="mt-5 text-2xl font-bold leading-snug text-foreground sm:text-3xl">
        {done ? `¡El video de ${name} está listo!` : `Estamos creando el video de ${name}`}
      </h1>
      {done ? (
        <>
          <video
            src={status.url}
            controls
            playsInline
            poster={order.images[COVER_KEY]}
            className="mt-5 aspect-video w-full rounded-2xl border-4 border-card bg-foreground shadow-xl"
          />
          <a
            href={status.url}
            download
            target="_blank"
            rel="noreferrer"
            className="cta-3d mt-4 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-6 py-4 text-base font-bold uppercase tracking-wide"
          >
            <Download className="h-5 w-5" /> Descargar el video
          </a>
          <p className="mt-3 text-sm text-foreground/85">
            Guárdalo en tu teléfono y compártelo con la familia. Este enlace también queda
            disponible para volver a verlo.
          </p>
        </>
      ) : (
        <>
          <p className="mt-2 text-sm text-foreground/85">
            Cada página se anima y se narra una por una. Tarda unos 20 minutos. Puedes cerrar esta
            página: el video se sigue creando y lo encuentras aquí mismo o desde tu libro.
          </p>
          <CoverPlayer src={order.images[COVER_KEY]} title={order.book.titleEs} />
          <div className="mt-5 w-full text-left">
            <div className="flex items-center justify-between text-sm font-semibold text-foreground">
              <span>Animando y narrando el cuento…</span>
              <span className="text-primary">{status?.progress ?? 0}%</span>
            </div>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-track">
              <div
                className="h-full rounded-full bg-cta transition-all duration-500 ease-out"
                style={{ width: `${Math.max(3, status?.progress ?? 0)}%` }}
              />
            </div>
          </div>
        </>
      )}
      <a
        href={bookUrl}
        className="mt-5 text-sm font-semibold text-foreground/80 underline underline-offset-4 hover:text-primary"
      >
        Abrir mi libro
      </a>
    </>
  );
}
