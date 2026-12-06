import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  BuildingScreen,
  FullBookScreen,
  PreviewScreen,
  type BuildStatus,
} from "@/components/book/BookScreens";
import { CharacterSteps } from "@/components/funnel/CharacterSteps";
import { ExtraSteps } from "@/components/funnel/ExtraSteps";
import { IntroScreen } from "@/components/funnel/IntroScreen";
import { SocialProofScreen } from "@/components/funnel/SocialProofScreen";
import { StorySteps } from "@/components/funnel/StorySteps";
import { UpsellStep } from "@/components/funnel/UpsellStep";
import {
  BetaCodeRequiredError,
  COLORING_EXTRA_ID,
  COVER_KEY,
  coloringKey,
  fetchImage,
  fetchStory,
  pageImageRequest,
  runLimited,
} from "@/lib/book-client";
import { PREVIEW_PAGES, type Book } from "@/lib/book-types";
import {
  INITIAL_FUNNEL_STATE,
  SHOW_SOCIAL_PROOF,
  type FunnelScreen,
  type FunnelState,
} from "@/lib/funnel-data";

const IDLE_STATUS: BuildStatus = { phase: "idle", artDone: 0, artTotal: 0, error: "" };
/** Ilustraciones que se piden al mismo tiempo al completar el libro. */
const ART_CONCURRENCY = 3;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Había una vez — Crea el cuento personalizado de tu pequeño" },
      {
        name: "description",
        content:
          "Crea en 1 minuto un libro infantil ilustrado personalizado con el nombre, apariencia e historia de tu hijo(a), nieto(a) o sobrino(a).",
      },
      { property: "og:title", content: "Había una vez — Crea el cuento personalizado de tu pequeño" },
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
  const [book, setBook] = useState<Book | null>(null);
  const [images, setImages] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<BuildStatus>(IDLE_STATUS);
  // Copias siempre actuales para los pasos asíncronos de generación.
  const bookRef = useRef<Book | null>(null);
  const imagesRef = useRef<Record<string, string>>({});
  const runningRef = useRef(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [screen]);

  const handleUpdate = useCallback((patch: Partial<FunnelState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleNavigate = useCallback((next: FunnelScreen) => {
    setScreen(next);
  }, []);

  const addImage = useCallback((key: string, image: string) => {
    imagesRef.current = { ...imagesRef.current, [key]: image };
    setImages(imagesRef.current);
    setStatus((prev) => ({ ...prev, artDone: prev.artDone + 1 }));
  }, []);

  const failWith = useCallback((error: unknown) => {
    setStatus((prev) => ({
      ...prev,
      error: error instanceof BetaCodeRequiredError ? "code" : "failed",
    }));
  }, []);

  /** Escribe el cuento e ilustra la portada y las páginas de la vista previa. */
  const buildPreview = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    try {
      let current = bookRef.current;
      if (!current) {
        setStatus({ phase: "story", artDone: 0, artTotal: 0, error: "" });
        current = await fetchStory(state);
        bookRef.current = current;
        setBook(current);
      }
      const story = current;
      const previewKeys = Array.from({ length: PREVIEW_PAGES }, (_, i) => String(i));
      const pending = previewKeys.filter((key) => !imagesRef.current[key]);
      const needsCover = !imagesRef.current[COVER_KEY];
      setStatus({
        phase: "preview-art",
        artDone: PREVIEW_PAGES + 1 - pending.length - (needsCover ? 1 : 0),
        artTotal: PREVIEW_PAGES + 1,
        error: "",
      });
      if (needsCover) {
        const cover = await fetchImage({
          kind: "cover",
          scene: story.coverScene,
          characterSheet: story.characterSheet,
          supportingCast: story.supportingCast,
        });
        addImage(COVER_KEY, cover.image);
      }
      await runLimited(pending, ART_CONCURRENCY, async (key) => {
        const result = await fetchImage(
          pageImageRequest(story, Number(key), imagesRef.current[COVER_KEY]),
        );
        addImage(key, result.image);
      });
      setStatus((prev) => ({ ...prev, phase: "preview-ready" }));
      setScreen("result");
    } catch (error) {
      failWith(error);
    } finally {
      runningRef.current = false;
    }
  }, [state, addImage, failWith]);

  /** Ilustra el resto de las páginas y abre el libro completo. */
  const buildFullBook = useCallback(async () => {
    const story = bookRef.current;
    if (!story || runningRef.current) return;
    runningRef.current = true;
    try {
      const pageKeys = story.pages.map((_, i) => String(i));
      const pending = pageKeys.filter((key) => !imagesRef.current[key]);
      const wantsColoring = state.step11Extras.includes(COLORING_EXTRA_ID);
      const pendingColoring = wantsColoring
        ? pageKeys.filter((key) => !imagesRef.current[coloringKey(Number(key))])
        : [];
      const total = story.pages.length * (wantsColoring ? 2 : 1);
      setStatus({
        phase: "full-art",
        artDone: total - pending.length - pendingColoring.length,
        artTotal: total,
        error: "",
      });
      await runLimited(pending, ART_CONCURRENCY, async (key) => {
        const result = await fetchImage(
          pageImageRequest(story, Number(key), imagesRef.current[COVER_KEY]),
        );
        addImage(key, result.image);
      });
      // La versión para colorear se dibuja a partir de cada ilustración ya terminada.
      await runLimited(pendingColoring, ART_CONCURRENCY, async (key) => {
        const source = imagesRef.current[key];
        if (!source) return;
        const result = await fetchImage({
          kind: "coloring",
          scene: "",
          characterSheet: "",
          supportingCast: "",
          reference: source,
        });
        addImage(coloringKey(Number(key)), result.image);
      });
      setStatus((prev) => ({ ...prev, phase: "done" }));
      setScreen("book");
    } catch (error) {
      failWith(error);
    } finally {
      runningRef.current = false;
    }
  }, [state.step11Extras, addImage, failWith]);

  useEffect(() => {
    if (screen === "loading") void buildPreview();
    // Solo al entrar a la pantalla de espera; los reintentos usan el botón.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen]);

  const handleStartNew = useCallback(() => {
    setState(INITIAL_FUNNEL_STATE);
    bookRef.current = null;
    imagesRef.current = {};
    setBook(null);
    setImages({});
    setStatus(IDLE_STATUS);
    setScreen("intro");
  }, []);

  return (
    <main className="funnel-bg min-h-screen w-full px-4 py-6 sm:py-10 flex justify-center">
      <div className="w-full max-w-[460px]">
        {screen === "intro" && (
          <IntroScreen onStart={() => handleNavigate(SHOW_SOCIAL_PROOF ? "social" : "step-1")} />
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
        {screen === "result" && book && (
          <PreviewScreen
            state={state}
            book={book}
            images={images}
            status={status}
            onUnlock={() => void buildFullBook()}
          />
        )}
        {screen === "book" && book && (
          <FullBookScreen
            book={book}
            images={images}
            coloring={state.step11Extras.includes(COLORING_EXTRA_ID)}
            onStartNew={handleStartNew}
          />
        )}
      </div>
    </main>
  );
}
