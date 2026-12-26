import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, Mail } from "lucide-react";
import { FullBookScreen } from "@/components/book/BookScreens";
import { BrandHeader } from "@/components/funnel/BrandHeader";
import {
  fetchOrderById,
  fetchOrdersByEmail,
  finishStory,
  fullImageKeys,
  getBetaCode,
  generateImages,
  getSavedOrderId,
  getSavedOrderName,
  videoOfferSeenKey,
} from "@/lib/book-client";
import { BOOK_PAGES, HOLD_HOURS, type OrderView } from "@/lib/book-types";
import { bonusTitle, CHECKOUT_BONUSES } from "@/lib/funnel-data";
import { orderPriceUsd, VIDEO_OFFER_CODE } from "@/lib/checkout-config";
import { trackPixel, trackPixelOnce } from "@/lib/pixel";
import { SongsCard } from "@/components/book/SongsCard";
import { WhatsAppButton } from "@/components/book/WhatsAppButton";
import { WhatsAppFloat } from "@/components/book/WhatsAppFloat";
import { timeLeft, WHATSAPP_DISPLAY } from "@/lib/contact";

export const Route = createFileRoute("/mi-libro")({
  head: () => ({
    meta: [
      { title: "Mi libro — Había una vez" },
      { name: "description", content: "Abre y descarga tu cuento personalizado." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MyBook,
});

/** Cada cuánto se vuelve a consultar si el pago ya fue confirmado. */
const PAYMENT_POLL_MS = 6000;

type View =
  | { kind: "loading" }
  | { kind: "email"; notice: "" | "not-found" | "error" }
  | { kind: "waiting"; order: OrderView }
  | { kind: "choose"; orders: OrderView[] }
  | { kind: "building"; order: OrderView; failed: boolean }
  | { kind: "ready"; order: OrderView };

function MyBook() {
  const [view, setView] = useState<View>({ kind: "loading" });
  const [images, setImages] = useState<Record<string, string>>({});
  const [email, setEmail] = useState("");
  const [searching, setSearching] = useState(false);
  const imagesRef = useRef<Record<string, string>>({});
  const runningRef = useRef(false);
  // Hotmart trae aquí al comprador con ?estado=aprobado o ?estado=pendiente.
  const [arrival, setArrival] = useState<"" | "aprobado" | "pendiente">("");
  const [childName, setChildName] = useState("");
  // Hotmart abre la página de gracias dentro del marco del pago: se pasa a la ventana completa.
  useEffect(() => {
    if (window.top && window.top !== window.self) window.top.location.href = window.location.href;
  }, []);
  useEffect(() => {
    setChildName(getSavedOrderName());
    const estado = new URLSearchParams(window.location.search).get("estado");
    if (estado === "aprobado" || estado === "pendiente") setArrival(estado);
  }, []);

  /** Termina de ilustrar un libro pagado y lo muestra. */
  const openBook = useCallback(async (order: OrderView) => {
    if (runningRef.current) return;
    // Recién aprobada la compra: antes del libro se ofrece una vez el video del cuento.
    // El libro se sigue creando en el servidor mientras tanto.
    const justBought =
      new URLSearchParams(window.location.search).get("estado") === "aprobado" &&
      getBetaCode().length === 0;
    if (
      justBought &&
      VIDEO_OFFER_CODE &&
      order.paid &&
      !order.video &&
      !window.localStorage.getItem(videoOfferSeenKey(order.orderId))
    ) {
      trackPixelOnce(`purchase_${order.orderId}`, "Purchase", {
        value: orderPriceUsd(order.extras),
        currency: "USD",
      });
      window.location.replace(`/video?pedido=${encodeURIComponent(order.orderId)}`);
      return;
    }
    runningRef.current = true;
    // Compra real (no acceso beta): se mide una sola vez por pedido.
    if (order.paid && getBetaCode().length === 0) {
      trackPixelOnce(`purchase_${order.orderId}`, "Purchase", {
        value: orderPriceUsd(order.extras),
        currency: "USD",
      });
    }
    imagesRef.current = { ...order.images, ...imagesRef.current };
    setImages(imagesRef.current);
    setView({ kind: "building", order, failed: false });
    try {
      // Antes del pago solo existe la portada: las páginas se escriben ahora.
      let full = order;
      if (full.book.pages.length === 0) {
        full = await finishStory(order.orderId);
        setView({ kind: "building", order: full, failed: false });
      }
      await generateImages(full.orderId, fullImageKeys(full), imagesRef.current, (key, image) => {
        imagesRef.current = { ...imagesRef.current, [key]: image };
        setImages(imagesRef.current);
      });
      setView({ kind: "ready", order: full });
    } catch {
      setView({ kind: "building", order, failed: true });
    } finally {
      runningRef.current = false;
    }
  }, []);

  // Al entrar: si este navegador hizo el quiz, se busca ese pedido directamente.
  useEffect(() => {
    // El enlace que se envía por WhatsApp trae el pedido: /mi-libro?pedido=ID
    const linkId = new URLSearchParams(window.location.search).get("pedido") ?? "";
    const savedId = /^[a-f0-9]{24}$/.test(linkId) ? linkId : getSavedOrderId();
    if (!savedId) {
      setView({ kind: "email", notice: "" });
      return;
    }
    fetchOrderById(savedId)
      .then((order) => {
        if (!order) setView({ kind: "email", notice: "" });
        else if (order.paid) void openBook(order);
        else setView({ kind: "waiting", order });
      })
      .catch(() => setView({ kind: "email", notice: "error" }));
  }, [openBook]);

  // Mientras se espera el pago, se consulta cada pocos segundos.
  useEffect(() => {
    if (view.kind !== "waiting") return;
    const orderId = view.order.orderId;
    const timer = window.setInterval(() => {
      fetchOrderById(orderId)
        .then((order) => {
          if (order?.paid) void openBook(order);
        })
        .catch(() => undefined);
    }, PAYMENT_POLL_MS);
    return () => window.clearInterval(timer);
  }, [view, openBook]);

  async function searchByEmail(e: React.FormEvent) {
    e.preventDefault();
    setSearching(true);
    try {
      const orders = await fetchOrdersByEmail(email.trim());
      const [first] = orders;
      if (!first) setView({ kind: "email", notice: "not-found" });
      else if (orders.length === 1) void openBook(first);
      else setView({ kind: "choose", orders });
    } catch {
      setView({ kind: "email", notice: "error" });
    } finally {
      setSearching(false);
    }
  }

  if (view.kind === "ready") {
    return (
      <Shell>
        <FullBookScreen
          book={view.order.book}
          images={images}
          coloring={view.order.coloring}
          onStartNew={() => window.location.assign("/")}
        />
        {view.order.songs && <SongsCard orderId={view.order.orderId} childName={childName} />}
        {(view.order.video || VIDEO_OFFER_CODE) && (
          <a
            href={`/video?pedido=${encodeURIComponent(view.order.orderId)}`}
            className="mt-6 block w-full rounded-2xl border-2 border-cta/35 bg-card p-4 text-center text-sm font-bold text-foreground shadow-sm print:hidden"
          >
            🎬{" "}
            {view.order.video
              ? "Ver el video de este cuento"
              : "Convierte este cuento en un video animado y narrado"}
          </a>
        )}
        <BonusCard title={view.order.book.titleEs} childName={childName} />
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="animate-step-in flex flex-col items-center text-center">
        <BrandHeader compact />

        {arrival === "aprobado" && (
          <div className="mt-5 w-full rounded-2xl border-2 border-primary/35 bg-primary/10 p-4">
            <p className="text-lg font-bold text-foreground">¡Gracias por tu compra!</p>
            <p className="mt-1 text-sm font-semibold text-foreground/85">
              Tu pago ha sido aprobado. Tu libro se termina de crear aquí y podrás descargarlo en
              PDF.
            </p>
          </div>
        )}
        {arrival === "pendiente" && (
          <div className="mt-5 w-full rounded-2xl border-2 border-warm-border bg-warm-surface p-4">
            <p className="text-lg font-bold text-foreground">¡Gracias! Tu libro ya está creado.</p>
            <p className="mt-1 text-sm font-semibold text-foreground/85">
              Solo falta tu pago. Apenas se confirme, tu libro se libera y podrás descargarlo en PDF
              desde esta página con el correo de tu compra.
            </p>
            <p className="mt-3 text-sm text-foreground/85">
              ¿Pagas en efectivo o tienes una pregunta? Escríbenos por WhatsApp y envíanos tu
              comprobante para confirmar tu pago más rápido.
            </p>
            <WhatsAppButton
              label={`Escribir por WhatsApp (${WHATSAPP_DISPLAY})`}
              message={`Hola, voy a hacer el pago en efectivo del libro de ${childName || "mi niño"}`}
            />
            <p className="mt-3 text-xs font-semibold text-foreground/75">
              Guardamos tu libro reservado por {HOLD_HOURS} horas. Después deja de estar disponible,
              salvo que nos pidas más tiempo por WhatsApp.
            </p>
          </div>
        )}

        {view.kind === "loading" && (
          <p className="mt-8 animate-pulse text-sm font-semibold text-muted-foreground">
            Buscando tu libro…
          </p>
        )}

        {view.kind === "email" && (
          <>
            <h1 className="mt-5 text-2xl font-bold leading-snug text-foreground sm:text-3xl">
              Abre tu libro
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Escribe el correo con el que hiciste la compra.
            </p>
            <form onSubmit={searchByEmail} className="mt-5 w-full text-left">
              <label
                htmlFor="email"
                className="block text-xs font-bold tracking-wider uppercase text-foreground"
              >
                Tu correo
              </label>
              <div className="relative mt-2">
                <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nombre@correo.com"
                  autoComplete="email"
                  className="w-full rounded-2xl border border-input bg-muted/45 py-3.5 pl-11 pr-4 text-base text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
              <button
                type="submit"
                disabled={searching}
                className="cta-3d mt-4 w-full rounded-2xl py-4 text-base font-bold uppercase tracking-wide cursor-pointer disabled:opacity-60"
              >
                {searching ? "Buscando…" : "Ver mi libro"}
              </button>
            </form>
            {view.notice === "not-found" && (
              <p className="mt-4 w-full rounded-2xl border border-border bg-card p-4 text-sm text-foreground">
                No encontramos una compra con ese correo. Si acabas de pagar, espera un minuto y
                vuelve a intentar. Revisa también que sea el mismo correo que usaste en el pago.
              </p>
            )}
            {view.notice === "error" && (
              <p className="mt-4 w-full rounded-2xl border border-border bg-card p-4 text-sm text-foreground">
                No pudimos hacer la búsqueda. Intenta de nuevo en un momento.
              </p>
            )}
            <a
              href="/"
              className="mt-6 text-sm font-semibold text-foreground/80 underline underline-offset-4 hover:text-primary"
            >
              Crear un libro nuevo
            </a>
          </>
        )}

        {view.kind === "choose" && (
          <>
            <h1 className="mt-5 text-2xl font-bold leading-snug text-foreground">Tus libros</h1>
            <div className="mt-4 w-full space-y-3">
              {view.orders.map((order) => (
                <button
                  key={order.orderId}
                  type="button"
                  onClick={() => void openBook(order)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-xs cursor-pointer hover:border-cta/50"
                >
                  <BookOpen className="h-6 w-6 shrink-0 text-primary" />
                  <span className="text-sm font-bold text-foreground">{order.book.titleEs}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {view.kind === "waiting" && (
          <>
            <h1 className="mt-5 text-2xl font-bold leading-snug text-foreground sm:text-3xl">
              Esperando la confirmación de tu pago
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              &ldquo;{view.order.book.titleEs}&rdquo; se abrirá aquí solo apenas Hotmart confirme el
              pago. Suele tardar menos de un minuto.
            </p>
            {view.order.expired ? (
              <div className="mt-4 w-full rounded-2xl border border-border bg-card p-4">
                <p className="text-sm font-semibold text-foreground">
                  La reserva de {HOLD_HOURS} horas de este libro ya venció. Si pagas ahora se libera
                  igual, o escríbenos por WhatsApp para pedir más tiempo.
                </p>
                <WhatsAppButton
                  label="Pedir más tiempo por WhatsApp"
                  message={`Hola, quiero más tiempo para el libro de ${childName || "mi niño"}`}
                />
              </div>
            ) : (
              timeLeft(view.order.expiresAt) && (
                <p className="mt-3 text-xs font-semibold text-foreground/75">
                  Tu libro queda reservado por {timeLeft(view.order.expiresAt)} más.
                </p>
              )
            )}
            <p className="mt-5 animate-pulse text-sm font-semibold text-primary">Consultando…</p>
            <a
              href={`/pago?pedido=${encodeURIComponent(view.order.orderId)}`}
              onClick={() =>
                trackPixel("InitiateCheckout", {
                  value: orderPriceUsd(view.order.extras),
                  currency: "USD",
                  num_items: 1,
                })
              }
              className="cta-3d mt-6 w-full rounded-2xl px-6 py-4 text-base font-bold uppercase tracking-wide"
            >
              Aún no pagué: ir al pago
            </a>
            <button
              type="button"
              onClick={() => setView({ kind: "email", notice: "" })}
              className="mt-4 text-sm font-semibold text-foreground/80 underline underline-offset-4 hover:text-primary cursor-pointer"
            >
              Pagué con otro correo
            </button>
          </>
        )}

        {view.kind === "building" && (
          <BuildingBook
            order={view.order}
            done={fullImageKeys(view.order).filter((key) => images[key]).length}
            failed={view.failed}
            onRetry={() => void openBook(view.order)}
          />
        )}
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="funnel-bg min-h-screen w-full px-4 py-6 sm:py-10 flex justify-center">
      <div className="w-full max-w-[460px]">{children}</div>
      <WhatsAppFloat message="Hola, necesito ayuda con mi libro de Había una vez" />
    </main>
  );
}

/** Bonus de la compra: se descargan aquí o se piden por WhatsApp si aún no tienen enlace. */
function BonusCard({ title, childName }: { title: string; childName: string }) {
  const pending = CHECKOUT_BONUSES.some((bonus) => !bonus.url);
  return (
    <div className="mt-6 w-full rounded-2xl border-2 border-primary/35 bg-primary/10 p-5 text-left print:hidden">
      <p className="text-base font-bold text-foreground">🎁 Tus bonus de regalo</p>
      <ul className="mt-2 space-y-1.5 text-sm font-semibold text-foreground/90">
        {CHECKOUT_BONUSES.map((bonus) => (
          <li key={bonus.title}>
            {bonus.url ? (
              <a href={bonus.url} target="_blank" rel="noreferrer" className="underline">
                {bonusTitle(bonus.title, childName)}
              </a>
            ) : (
              bonusTitle(bonus.title, childName)
            )}
          </li>
        ))}
      </ul>
      {pending && (
        <WhatsAppButton
          label="Recibir mis bonus por WhatsApp"
          message={`Hola, compré el libro "${title}" y quiero recibir mis bonus`}
        />
      )}
    </div>
  );
}

function BuildingBook({
  order,
  done,
  failed,
  onRetry,
}: {
  order: OrderView;
  done: number;
  failed: boolean;
  onRetry: () => void;
}) {
  const writing = order.book.pages.length === 0;
  const total = writing ? 1 + BOOK_PAGES * (order.coloring ? 2 : 1) : fullImageKeys(order).length;
  const pct = Math.round((done / total) * 100);
  return (
    <>
      <h1 className="mt-5 text-2xl font-bold leading-snug text-foreground sm:text-3xl">
        ¡Pago confirmado! Terminando tu libro
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {writing ? "Estamos escribiendo" : "Estamos ilustrando"} &ldquo;{order.book.titleEs}&rdquo;
        {order.coloring ? " y su versión para colorear" : ""}. Tarda unos minutos, no cierres esta
        página.
      </p>
      <div className="mt-6 w-full text-left">
        <div className="flex items-center justify-between text-sm font-semibold text-foreground">
          <span>
            {writing && !failed
              ? "Escribiendo las 15 páginas de la historia…"
              : `Ilustraciones listas: ${done} de ${total}`}
          </span>
          <span className="text-primary">{pct}%</span>
        </div>
        <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-track">
          <div
            className="h-full rounded-full bg-cta transition-all duration-500 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      {failed ? (
        <div className="mt-6 w-full rounded-2xl border border-border bg-card p-5">
          <p className="text-sm font-semibold text-foreground">
            Tu pago está confirmado y tu libro está a salvo. Las ilustraciones están tardando un
            poco más de lo normal: toca el botón y seguimos desde donde quedó.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="cta-3d mt-3 w-full rounded-2xl py-3 text-sm font-bold uppercase cursor-pointer"
          >
            Seguir creando mi libro
          </button>
          <WhatsAppButton
            label="Pedir ayuda por WhatsApp"
            message={`Hola, ya pagué y mi libro "${order.book.titleEs}" no termina de crearse`}
          />
        </div>
      ) : (
        <p className="mt-4 text-xs text-muted-foreground">
          Cada ilustración se pinta una por una. Si alguna tarda, seguimos intentando solos: no
          tienes que hacer nada.
        </p>
      )}
    </>
  );
}
