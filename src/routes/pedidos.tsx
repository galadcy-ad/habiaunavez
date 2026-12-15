import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, BookOpen, MessageCircle, RefreshCw } from "lucide-react";
import { BookViewer } from "@/components/book/BookViewer";
import { BrandHeader } from "@/components/funnel/BrandHeader";
import {
  BetaCodeRequiredError,
  extendOrderHold,
  fetchAllOrders,
  fetchOrderById,
  getBetaCode,
  setBetaCode,
} from "@/lib/book-client";
import type { OrderSummary, OrderView } from "@/lib/book-types";
import { orderPriceUsd } from "@/lib/checkout-config";
import { recoveryLink, whatsappNumber } from "@/lib/recovery";

export const Route = createFileRoute("/pedidos")({
  head: () => ({
    meta: [{ title: "Pedidos — Había una vez" }, { name: "robots", content: "noindex" }],
  }),
  component: Orders,
});

type Filter = "todos" | "pagados" | "sin-pagar";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("es-EC", { dateStyle: "medium", timeStyle: "short" });
}

/** Página interna: todos los pedidos y sus libros. */
function Orders() {
  const [orders, setOrders] = useState<OrderSummary[] | null>(null);
  const [code, setCode] = useState("");
  const [needsCode, setNeedsCode] = useState(false);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<Filter>("todos");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<OrderView | null>(null);
  const [opening, setOpening] = useState("");
  const [openPaid, setOpenPaid] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setOrders(await fetchAllOrders());
      setNeedsCode(false);
    } catch (failure) {
      if (failure instanceof BetaCodeRequiredError) setNeedsCode(true);
      else setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setCode(getBetaCode());
    void load();
  }, [load]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (orders ?? []).filter(
      (order) =>
        (filter === "todos" || (filter === "pagados") === order.paid) &&
        (!term ||
          order.email.includes(term) ||
          order.childName.toLowerCase().includes(term) ||
          order.title.toLowerCase().includes(term)),
    );
  }, [orders, filter, search]);

  const paid = (orders ?? []).filter((order) => order.paid);
  const revenue = paid.reduce((sum, order) => sum + orderPriceUsd(order.paidExtras), 0);

  async function openBook(orderId: string, paidOrder: boolean) {
    setOpening(orderId);
    setOpenPaid(paidOrder);
    try {
      setOpen(await fetchOrderById(orderId));
      window.scrollTo(0, 0);
    } catch {
      setError(true);
    } finally {
      setOpening("");
    }
  }

  if (open) {
    return (
      <div className="min-h-screen bg-background px-4 py-6">
        <div className="mx-auto w-full max-w-xl">
          <div className="no-print flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setOpen(null)}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" /> Volver a pedidos
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl bg-foreground px-4 py-2 text-sm font-semibold text-primary-foreground cursor-pointer"
            >
              Guardar en PDF
            </button>
          </div>
          <p className="no-print mt-3 text-xs text-muted-foreground">
            {open.email || "Sin correo"} · {openPaid ? "Pagado" : "Sin pagar"}. Aquí no se generan
            ilustraciones nuevas: solo se muestran las que ya existen.
          </p>
          <div className="mt-4">
            <BookViewer
              book={open.book}
              images={open.images}
              visiblePages={open.book.pages.length}
              paintingPages={0}
              missingLabel="Ilustración aún no generada"
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-4 py-6">
      <div className="mx-auto w-full max-w-3xl">
        <BrandHeader compact />
        <div className="mt-4 flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-foreground">Pedidos</h1>
          <button
            type="button"
            onClick={() => void load()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-sm font-semibold text-foreground cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Actualizar
          </button>
        </div>

        {needsCode && (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              setBetaCode(code);
              void load();
            }}
            className="mt-5 rounded-2xl border border-border bg-card p-5"
          >
            <p className="text-sm font-semibold text-foreground">
              Esta página es privada. Escribe el código de acceso.
            </p>
            <input
              type="password"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="Código de acceso"
              className="mt-3 w-full rounded-xl border border-input bg-muted/40 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <button
              type="submit"
              className="cta-3d mt-3 w-full rounded-2xl py-3 text-sm font-bold uppercase cursor-pointer"
            >
              Entrar
            </button>
          </form>
        )}

        {error && (
          <p className="mt-4 rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-foreground">
            No se pudo cargar. Pulsa Actualizar para intentar otra vez.
          </p>
        )}

        {orders && (
          <>
            <div className="mt-5 grid grid-cols-3 gap-3 text-center">
              {[
                { label: "Libros creados", value: String(orders.length) },
                { label: "Pagados", value: String(paid.length) },
                { label: "Ventas (USD)", value: revenue.toFixed(2) },
              ].map((stat) => (
                <div key={stat.label} className="rounded-2xl border border-border bg-card p-3">
                  <p className="text-xl font-bold text-foreground">{stat.value}</p>
                  <p className="text-[11px] font-semibold text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              {(["todos", "pagados", "sin-pagar"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setFilter(option)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer ${
                    filter === option
                      ? "bg-primary text-primary-foreground"
                      : "border border-border bg-card text-foreground"
                  }`}
                >
                  {option === "todos" ? "Todos" : option === "pagados" ? "Pagados" : "Sin pagar"}
                </button>
              ))}
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar por correo, nombre o título"
                className="min-w-0 flex-1 rounded-xl border border-input bg-card px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>

            <div className="mt-4 space-y-2.5">
              {visible.length === 0 && (
                <p className="text-sm text-muted-foreground">No hay pedidos con ese filtro.</p>
              )}
              {visible.map((order) => (
                <div
                  key={order.orderId}
                  className="flex flex-wrap items-center gap-3 rounded-2xl border border-border bg-card p-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-bold text-foreground">{order.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {order.childName || "Sin nombre"} · {order.email || "Sin correo"}
                      {order.phone ? " · " + order.phone : ""}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {formatDate(order.createdAt)} · {order.imagesReady} ilustraciones ·{" "}
                      {order.pages} páginas
                      {order.transaction ? ` · Hotmart ${order.transaction}` : ""}
                      {" · IA: Claude US$" + order.costClaudeUsd.toFixed(3)}
                      {" + Gemini US$" + order.costGeminiUsd.toFixed(2)}
                    </p>
                    {!order.paid && (
                      <p className="mt-0.5 text-[11px] font-semibold text-muted-foreground">
                        {new Date(order.expiresAt).getTime() < Date.now()
                          ? "Reserva vencida"
                          : `Reservado hasta ${formatDate(order.expiresAt)}`}{" "}
                        ·{" "}
                        <button
                          type="button"
                          onClick={() => void extendOrderHold(order.orderId).then(setOrders)}
                          className="font-bold text-primary underline underline-offset-2 cursor-pointer"
                        >
                          Dar 24 h más
                        </button>
                      </p>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      order.paid ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {order.paid
                      ? `Pagado $${orderPriceUsd(order.paidExtras).toFixed(2)}`
                      : "Sin pagar"}
                  </span>
                  {!order.paid && order.phone && (
                    <a
                      href={recoveryLink(order)}
                      target="_blank"
                      rel="noreferrer"
                      title={
                        whatsappNumber(order.phone)
                          ? "Abre WhatsApp con el mensaje listo"
                          : "El número no tiene código de país: elige el contacto en WhatsApp"
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl bg-cta px-3.5 py-2 text-sm font-semibold text-cta-foreground"
                    >
                      <MessageCircle className="h-4 w-4" />
                      {whatsappNumber(order.phone)
                        ? "Recuperar por WhatsApp"
                        : "Recuperar (sin código de país)"}
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => void openBook(order.orderId, order.paid)}
                    disabled={opening === order.orderId}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-foreground px-3.5 py-2 text-sm font-semibold text-primary-foreground cursor-pointer disabled:opacity-60"
                  >
                    <BookOpen className="h-4 w-4" />
                    {opening === order.orderId ? "Abriendo…" : "Ver libro"}
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
