import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CharacterSteps } from "@/components/funnel/CharacterSteps";
import { CheckoutScreen } from "@/components/funnel/CheckoutScreen";
import { IntroScreen } from "@/components/funnel/IntroScreen";
import { OfferScreen } from "@/components/funnel/OfferScreen";
import { SocialProofScreen } from "@/components/funnel/SocialProofScreen";
import { StorySteps } from "@/components/funnel/StorySteps";
import { UpsellStep } from "@/components/funnel/UpsellStep";
import {
  INITIAL_FUNNEL_STATE,
  type FunnelScreen,
  type FunnelState,
  type SavedOrder,
} from "@/lib/funnel-data";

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
  const [completedOrder, setCompletedOrder] = useState<SavedOrder | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [screen]);

  const handleUpdate = useCallback((patch: Partial<FunnelState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleNavigate = useCallback((next: FunnelScreen) => {
    setScreen(next);
  }, []);

  const handleStartNew = useCallback(() => {
    setState(INITIAL_FUNNEL_STATE);
    setCompletedOrder(null);
    setScreen("intro");
  }, []);

  return (
    <main className="funnel-bg min-h-screen w-full px-4 py-6 sm:py-10 flex justify-center">
      <div className="w-full max-w-[460px]">
        {screen === "intro" && <IntroScreen onStart={() => handleNavigate("social")} />}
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
        {(screen === "step-11" || screen === "loading") && (
          <UpsellStep
            screen={screen}
            state={state}
            onUpdate={handleUpdate}
            onNavigate={handleNavigate}
          />
        )}
        {screen === "result" && (
          <OfferScreen
            state={state}
            onProceedToCheckout={() => handleNavigate("checkout")}
          />
        )}
        {(screen === "checkout" || screen === "confirmed") && (
          <CheckoutScreen
            mode={screen}
            state={state}
            completedOrder={completedOrder}
            onUpdate={handleUpdate}
            onOrderComplete={(order) => {
              setCompletedOrder(order);
              handleNavigate("confirmed");
            }}
            onBackToOffer={() => handleNavigate("result")}
            onStartNew={handleStartNew}
          />
        )}
      </div>
    </main>
  );
}
