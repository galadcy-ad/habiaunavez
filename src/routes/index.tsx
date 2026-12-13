import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BuildingScreen, PreviewScreen, type BuildStatus } from "@/components/book/BookScreens";
import { CharacterSteps } from "@/components/funnel/CharacterSteps";
import { ExtraSteps } from "@/components/funnel/ExtraSteps";
import { IntroScreen } from "@/components/funnel/IntroScreen";
import { SocialProofScreen } from "@/components/funnel/SocialProofScreen";
import { StorySteps } from "@/components/funnel/StorySteps";
import { UpsellStep } from "@/components/funnel/UpsellStep";
import {
  BetaCodeRequiredError,
  createOrder,
  DailyLimitError,
  fetchOrderById,
  getSavedOrderId,
  getSavedOrderName,
  RequestFailedError,
  generateImages,
  previewImageKeys,
} from "@/lib/book-client";
import type { OrderView } from "@/lib/book-types";
import {
  INITIAL_FUNNEL_STATE,
  SHOW_SOCIAL_PROOF,
  type FunnelScreen,
  type FunnelState,
} from "@/lib/funnel-data";

const IDLE_STATUS: BuildStatus = { phase: "idle", artDone: 0, artTotal: 0, error: "" };

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Había una vez — Crea el cuento personalizado de tu pequeño" },
      {
        name: "description",
        content:
          "Crea en 1 minuto un libro infantil ilustrado personalizado con el nombre, apariencia e historia de tu hijo(a), nieto(a) o sobrino(a).",
      },
      {
        property: "og:title",
        content: "Había una vez — Crea el cuento personalizado de tu pequeño",
      },
      {
        property: "og:description",
        content:
          "Crea en 1 minuto un libro infantil ilustrado personalizado con el nombre, apariencia e historia de tu pequeño.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HabiaUnaVezFunnel,
});

function HabiaUnaVezFunnel() {
  const [screen, setScreen] = useState<FunnelScreen>("intro");
  const [state, setState] = useState<FunnelState>(INITIAL_FUNNEL_STATE);
  const [order, setOrder] = useState<OrderView | null>(null);
  const [images, setImages] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<BuildStatus>(IDLE_STATUS);
  // Copias siempre actuales para los pasos asíncronos de generación.
  const orderRef = useRef<OrderView | null>(null);
  const imagesRef = useRef<Record<string, string>>({});
  const runningRef = useRef(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [screen]);

  // Si este navegador ya creó un libro sin pagar, se ofrece retomarlo en vez de crear otro.
  const [savedOrder, setSavedOrder] = useState<OrderView | null>(null);
  useEffect(() => {
    const savedId = getSavedOrderId();
    if (!savedId) return;
    fetchOrderById(savedId)
      .then((found) => {
        if (found && !found.paid) setSavedOrder(found);
      })
      .catch(() => undefined);
  }, []);

  const resumeSavedOrder = useCallback(() => {
    if (!savedOrder || savedOrder.expired) return;
    orderRef.current = savedOrder;
    imagesRef.current = savedOrder.images;
    setOrder(savedOrder);
    setImages(savedOrder.images);
    setState((prev) => ({ ...prev, childName: prev.childName || getSavedOrderName() }));
    setScreen("loading");
  }, [savedOrder]);

  const handleUpdate = useCallback((patch: Partial<FunnelState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleNavigate = useCallback((next: FunnelScreen) => {
    setScreen(next);
  }, []);

  /** Escribe el cuento, abre el pedido e ilustra la portada y las páginas de muestra. */
  const buildPreview = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    try {
      let current = orderRef.current;
      if (!current) {
        setStatus({ phase: "story", artDone: 0, artTotal: 0, error: "" });
        current = await createOrder(state);
        orderRef.current = current;
        imagesRef.current = current.images;
        setOrder(current);
        setImages(current.images);
      }
      const keys = previewImageKeys();
      setStatus({
        phase: "preview-art",
        artDone: keys.filter((key) => imagesRef.current[key]).length,
        artTotal: keys.length,
        error: "",
      });
      await generateImages(current.orderId, keys, imagesRef.current, (key, image) => {
        imagesRef.current = { ...imagesRef.current, [key]: image };
        setImages(imagesRef.current);
        setStatus((prev) => ({ ...prev, artDone: prev.artDone + 1 }));
      });
      setStatus((prev) => ({ ...prev, phase: "preview-ready" }));
      // La portada se muestra directo en el checkout (sin pantalla de vista previa).
      window.location.assign(`/pago?pedido=${encodeURIComponent(current.orderId)}`);
    } catch (error) {
      setStatus((prev) => ({
        ...prev,
        error:
          error instanceof BetaCodeRequiredError
            ? "code"
            : error instanceof DailyLimitError
              ? "limit"
              : "failed",
        detail: error instanceof RequestFailedError ? error.reason : "conexion",
      }));
    } finally {
      runningRef.current = false;
    }
  }, [state]);

  useEffect(() => {
    if (screen === "loading") void buildPreview();
    // Solo al entrar a la pantalla de espera; los reintentos usan el botón.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  return (
    <main className="funnel-bg min-h-screen w-full px-4 py-6 sm:py-10 flex justify-center">
      <div className="w-full max-w-[460px]">
        {screen === "intro" && (
          <IntroScreen
            onStart={() => handleNavigate(SHOW_SOCIAL_PROOF ? "social" : "step-1")}
            resume={
              savedOrder
                ? {
                    title: savedOrder.book.titleEs,
                    expired: savedOrder.expired === true,
                    childName: getSavedOrderName(),
                    onResume: resumeSavedOrder,
                  }
                : undefined
            }
          />
        )}
        {screen === "social" && <SocialProofScreen onContinue={() => handleNavigate("step-1")} />}
        {(screen === "step-1" ||
          screen === "step-2" ||
          screen === "step-3" ||
          screen === "step-4" ||
          screen === "step-5" ||
          screen === "step-6" ||
          screen === "fb-face") && (
          <CharacterSteps
            screen={screen}
            state={state}
            onUpdate={handleUpdate}
            onNavigate={handleNavigate}
          />
        )}
        {(screen === "step-7" ||
          screen === "step-8" ||
          screen === "fb-adventure" ||
          screen === "step-9" ||
          screen === "step-10" ||
          screen === "fb-final") && (
          <StorySteps
            screen={screen}
            state={state}
            onUpdate={handleUpdate}
            onNavigate={handleNavigate}
          />
        )}
        {(screen === "theme" || screen === "extra-chars") && (
          <ExtraSteps
            screen={screen}
            state={state}
            onUpdate={handleUpdate}
            onNavigate={handleNavigate}
          />
        )}
        {screen === "step-11" && (
          <UpsellStep
            screen={screen}
            state={state}
            onUpdate={handleUpdate}
            onNavigate={handleNavigate}
          />
        )}
        {screen === "loading" && (
          <BuildingScreen state={state} status={status} onRetry={() => void buildPreview()} />
        )}
        {screen === "result" && order && (
          <PreviewScreen state={state} order={order} images={images} />
        )}
      </div>
    </main>
  );
}
