import { useEffect, useState } from "react";
import { Check, Compass, Sparkles, Wand2 } from "lucide-react";
import { BrandHeader } from "./BrandHeader";
import {
  MORAL_OPTIONS,
  SCENARIO_OPTIONS,
  type FunnelScreen,
  type FunnelState,
} from "@/lib/funnel-data";

interface StoryStepsProps {
  screen: Extract<
    FunnelScreen,
    "step-7" | "step-8" | "fb-adventure" | "step-9" | "step-10" | "fb-final"
  >;
  state: FunnelState;
  onUpdate: (patch: Partial<FunnelState>) => void;
  onNavigate: (next: FunnelScreen) => void;
}

export function StorySteps({ screen, state, onUpdate, onNavigate }: StoryStepsProps) {
  const [customMode, setCustomMode] = useState(state.scenario === "otro");
  const [readyBtn, setReadyBtn] = useState(false);
  const [emailError, setEmailError] = useState("");
  const displayName = state.childName.trim() || "tu pequeño";

  useEffect(() => {
    if (screen !== "fb-adventure" && screen !== "fb-final") {
      setReadyBtn(false);
      return;
    }
    const timer = window.setTimeout(() => setReadyBtn(true), 1100);
    return () => window.clearTimeout(timer);
  }, [screen]);

  if (screen === "step-7") {
    return (
      <div className="animate-step-in flex flex-col items-center">
        <BrandHeader stepNumber={7} compact />
        <h1 className="mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground">
          ¿Qué enseñanza llevará <span className="text-primary">la historia?</span>
        </h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          La moraleja es el corazón del relato. Elige lo que más importa ahora.
        </p>
        <div className="mt-5 w-full space-y-3.5">
          {MORAL_OPTIONS.map((moral) => (
            <button
              key={moral.id}
              type="button"
              onClick={() => {
                onUpdate({ moral: moral.id });
                onNavigate("step-8");
              }}
              className="tile-card block w-full cursor-pointer"
              aria-label={`${moral.label}: ${moral.desc}`}
            >
              {/* El título y la descripción ya vienen dentro de la imagen. */}
              <img
                src={moral.image}
                alt={`${moral.label}: ${moral.desc}`}
                className="block aspect-[933/387] w-full object-cover"
              />
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onNavigate("step-6")}
          className="mt-5 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer"
        >
          ← Volver
        </button>
      </div>
    );
  }

  if (screen === "step-8") {
    return (
      <div className="animate-step-in flex flex-col items-center">
        <BrandHeader stepNumber={8} compact />
        <h1 className="mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground">
          ¿Dónde ocurrirá la <span className="text-primary">aventura de {displayName}?</span>
        </h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Elige el escenario donde {displayName} vivirá su historia.
        </p>
        <div className="mt-5 w-full space-y-3.5">
          {SCENARIO_OPTIONS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => {
                onUpdate({ scenario: sc.id, customScenario: "" });
                onNavigate("fb-adventure");
              }}
              className="tile-card block w-full h-40 text-left cursor-pointer"
            >
              <img src={sc.image} alt={sc.label} className="h-full w-full object-cover" />
              <div className="tile-card-scrim absolute inset-0 flex items-end p-4">
                <span className="text-xl font-bold text-scrim-text">{sc.label}</span>
              </div>
            </button>
          ))}

          <button
            type="button"
            onClick={() => setCustomMode((prev) => !prev)}
            className="w-full rounded-2xl border-2 border-dashed border-primary/45 bg-warm-surface/55 px-4 py-4 flex items-center justify-center gap-2 text-sm font-bold text-primary hover:bg-warm-surface transition-colors cursor-pointer"
          >
            <Compass className="h-4 w-4" />
            Quiero elegir otro escenario
          </button>

          {customMode && (
            <div className="rounded-2xl border border-border bg-card p-4 space-y-3 animate-step-in">
              <label
                htmlFor="custom-scenario"
                className="block text-xs font-bold uppercase tracking-wider text-foreground"
              >
                DESCRIBE EL ESCENARIO
              </label>
              <input
                id="custom-scenario"
                type="text"
                value={state.customScenario}
                onChange={(e) => onUpdate({ scenario: "otro", customScenario: e.target.value })}
                placeholder="Ej: Una isla tropical, el espacio, una ciudad de dinosaurios…"
                className="w-full rounded-xl border border-input bg-muted/40 px-3.5 py-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              <p className="text-xs text-muted-foreground">
                Puedes escribir libremente — lo usaremos tal como lo describas.
              </p>
              <button
                type="button"
                disabled={!state.customScenario.trim()}
                onClick={() => onNavigate("fb-adventure")}
                className="cta-3d w-full rounded-xl py-3.5 px-4 text-sm font-bold uppercase cursor-pointer"
              >
                ¡Genial, en ese escenario vive {displayName}!
              </button>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => onNavigate("step-7")}
          className="mt-5 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer"
        >
          ← Volver
        </button>
      </div>
    );
  }

  if (screen === "fb-adventure") {
    return (
      <div className="animate-step-in flex flex-col items-center text-center py-4">
        <BrandHeader compact />
        <div className="mt-8 flex h-24 w-24 items-center justify-center rounded-full bg-accent border border-border shadow-sm">
          <Wand2 className="h-11 w-11 text-primary animate-pulse" />
        </div>
        <h1 className="mt-6 text-2xl sm:text-3xl font-bold leading-snug text-foreground">
          ¡<span className="text-primary">{displayName}</span> ya tiene un mundo mágico{" "}
          {state.gender === "nina" ? "esperándola" : "esperándolo"}!
        </h1>
        <p className="mt-2.5 text-sm text-muted-foreground">
          Solo faltan los últimos detalles para que la historia quede completa.
        </p>
        <div className="mt-7 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-cta">
          {readyBtn ? (
            <Check className="h-6 w-6 stroke-[2.5]" />
          ) : (
            <span className="h-5 w-5 rounded-full border-2 border-cta border-t-transparent animate-spin" />
          )}
        </div>
        {readyBtn && (
          <button
            type="button"
            onClick={() => onNavigate("step-9")}
            className="cta-3d mt-7 w-full rounded-2xl py-4 px-6 text-base font-bold uppercase tracking-wide cursor-pointer animate-step-in"
          >
            VER LOS ÚLTIMOS DETALLES DE {displayName.toUpperCase()}
          </button>
        )}
      </div>
    );
  }

  if (screen === "step-9") {
    return (
      <div className="animate-step-in flex flex-col items-center">
        <BrandHeader stepNumber={9} compact />
        <h1 className="mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground">
          ¿Cómo es <span className="text-primary">realmente {displayName}?</span>
        </h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Cuéntanos sobre la personalidad de {displayName} — esto hace la historia aún más real.{" "}
          <span className="font-semibold">(Opcional)</span>
        </p>
        <div className="mt-6 w-full space-y-3">
          <label
            htmlFor="personality"
            className="block text-xs font-bold tracking-wider uppercase text-foreground"
          >
            DESCRIBE SU PERSONALIDAD
          </label>
          <textarea
            id="personality"
            rows={4}
            value={state.personality}
            onChange={(e) => onUpdate({ personality: e.target.value })}
            placeholder="Ej: Es juguetón, valiente, ama los dinosaurios, siempre dice '¡yo puedo!'…"
            maxLength={320}
            className="w-full rounded-2xl border border-input bg-muted/45 p-4 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          <p className="text-xs text-muted-foreground">
            Mientras más detalles compartas, más única quedará la historia.
          </p>
          <button
            type="button"
            onClick={() => onNavigate("theme")}
            className="cta-3d mt-2 w-full rounded-2xl py-4 px-5 text-base font-bold cursor-pointer"
          >
            ¡Perfecto, {displayName} está cobrando vida! →
          </button>
        </div>
        <button
          type="button"
          onClick={() => onNavigate("step-8")}
          className="mt-5 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer"
        >
          ← Volver
        </button>
      </div>
    );
  }

  if (screen === "step-10") {
    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.email.trim());
    const phoneDigits = state.phone.replace(/\D/g, "");
    const validPhone = phoneDigits.length >= 7 && phoneDigits.length <= 15;
    const canFinish = validEmail && validPhone && state.dedicationFrom.trim().length > 0;

    function handleSubmit(e: React.FormEvent) {
      e.preventDefault();
      if (!validEmail) {
        setEmailError("Ingresa un correo electrónico válido para recibir tu libro.");
        return;
      }
      setEmailError("");
      onNavigate("fb-final");
    }

    return (
      <div className="animate-step-in flex flex-col items-center">
        <BrandHeader stepNumber={11} compact />
        <h1 className="mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground">
          ¡Falta poco! ¿Dónde enviamos el libro{" "}
          <span className="text-primary">de {displayName}?</span>
        </h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Recibirás el enlace de descarga y tu libro terminado en este correo electrónico.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 w-full space-y-4">
          <div>
            <label
              htmlFor="parent-email"
              className="block text-xs font-bold tracking-wider uppercase text-foreground"
            >
              TU MEJOR CORREO ELECTRÓNICO
            </label>
            <input
              id="parent-email"
              type="email"
              value={state.email}
              onChange={(e) => {
                onUpdate({ email: e.target.value });
                if (emailError) setEmailError("");
              }}
              placeholder="tucorreo@ejemplo.com"
              className="mt-2 w-full rounded-2xl border border-input bg-muted/45 px-4 py-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            {emailError && (
              <p className="mt-1.5 text-xs font-medium text-destructive">{emailError}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="parent-phone"
              className="block text-xs font-bold tracking-wider uppercase text-foreground"
            >
              TU NÚMERO DE WHATSAPP
            </label>
            <input
              id="parent-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={state.phone}
              onChange={(e) => onUpdate({ phone: e.target.value.slice(0, 20) })}
              placeholder="Ej: +593 98 123 4567"
              className="mt-2 w-full rounded-2xl border border-input bg-muted/45 px-4 py-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <p className="mt-1.5 text-xs text-muted-foreground">
              Con el código de tu país. Lo usamos para ayudarte con tu libro o tu pago.
            </p>
          </div>

          <div>
            <label
              htmlFor="dedication-from"
              className="block text-xs font-bold tracking-wider uppercase text-foreground"
            >
              TU NOMBRE (PARA LA DEDICATORIA)
            </label>
            <input
              id="dedication-from"
              type="text"
              value={state.dedicationFrom}
              onChange={(e) => onUpdate({ dedicationFrom: e.target.value })}
              placeholder="Ej: Mamá Ana, Abuela Rosa, Papá Carlos…"
              maxLength={40}
              className="mt-2 w-full rounded-2xl border border-input bg-muted/45 px-4 py-3.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
            />
            <p className="mt-1.5 text-xs italic text-muted-foreground">
              Vista previa: &ldquo;Con todo mi cariño,{" "}
              {state.dedicationFrom.trim() || "[tu nombre]"}&rdquo;
            </p>
          </div>

          <button
            type="submit"
            disabled={!canFinish}
            className="cta-3d w-full rounded-2xl py-4 px-5 text-base font-bold cursor-pointer"
          >
            ¡Casi listo! Finalizar Personalización
          </button>
        </form>

        <button
          type="button"
          onClick={() => onNavigate("theme")}
          className="mt-5 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer"
        >
          ← Volver
        </button>
      </div>
    );
  }

  // Interstitial 3: fb-final
  return (
    <div className="animate-step-in flex flex-col items-center text-center py-4">
      <BrandHeader compact />
      <div className="mt-8 flex h-24 w-24 items-center justify-center rounded-full bg-warm-surface border border-warm-border shadow-sm">
        <Sparkles className="h-11 w-11 text-primary animate-pulse" />
      </div>
      <h1 className="mt-6 text-2xl sm:text-3xl font-bold leading-snug text-foreground">
        ¡Listo! Las últimas piezas de la historia{" "}
        <span className="text-primary">de {displayName}</span> ya están en su lugar.
      </h1>
      <p className="mt-2.5 text-sm text-muted-foreground">
        Solo falta hacer este regalo aún más especial.
      </p>
      <div className="mt-7 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-cta">
        {readyBtn ? (
          <Check className="h-6 w-6 stroke-[2.5]" />
        ) : (
          <span className="h-5 w-5 rounded-full border-2 border-cta border-t-transparent animate-spin" />
        )}
      </div>
      {readyBtn && (
        <button
          type="button"
          onClick={() => onNavigate("step-11")}
          className="cta-3d mt-7 w-full rounded-2xl py-4 px-6 text-base font-bold uppercase tracking-wide cursor-pointer animate-step-in"
        >
          HACERLO AÚN MÁS ESPECIAL
        </button>
      )}
    </div>
  );
}
