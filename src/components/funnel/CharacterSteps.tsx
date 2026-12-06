import { useEffect, useState } from "react";
import { Check, Feather, Sparkles } from "lucide-react";
import { BrandHeader } from "./BrandHeader";
import {
  AGE_OPTIONS,
  EYE_COLOR_OPTIONS,
  GENDER_OPTIONS,
  HAIR_COLOR_OPTIONS,
  HAIR_TYPE_OPTIONS,
  SKIN_TONE_OPTIONS,
  type FunnelScreen,
  type FunnelState,
} from "@/lib/funnel-data";
import hairLiso from "@/assets/hair-liso.webp";
import hairRizado from "@/assets/hair-rizado.webp";
import hairCrespo from "@/assets/hair-crespo.webp";

const HAIR_TYPE_IMAGES: Record<string, string> = {
  liso: hairLiso,
  rizado: hairRizado,
  crespo: hairCrespo,
};

/** Ojo ilustrado con el color del iris de cada opción. */
function EyeArt({ id, iris }: { id: string; iris: string }) {
  const grad = `iris-${id}`;
  return (
    <svg
      viewBox="0 0 120 80"
      className="h-20 w-28 transition-transform group-hover:scale-110"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={grad} cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor={iris} stopOpacity="0.75" />
          <stop offset="70%" stopColor={iris} />
          <stop offset="100%" stopColor="#1a1a1a" />
        </radialGradient>
        <clipPath id={`${grad}-clip`}>
          <path d="M8 42 Q60 0 112 42 Q60 78 8 42 Z" />
        </clipPath>
      </defs>
      <path d="M8 42 Q60 0 112 42 Q60 78 8 42 Z" fill="#fff" />
      <g clipPath={`url(#${grad}-clip)`}>
        <circle cx="60" cy="40" r="25" fill={`url(#${grad})`} />
        <circle cx="60" cy="40" r="11" fill="#111" />
        <circle cx="68" cy="31" r="6" fill="#fff" />
        <circle cx="52" cy="48" r="2.5" fill="#fff" opacity="0.8" />
      </g>
      <path
        d="M8 42 Q60 0 112 42"
        fill="none"
        stroke="#2b1d16"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M8 42 Q60 78 112 42"
        fill="none"
        stroke="#2b1d16"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.5"
      />
      <path
        d="M100 30 l9 -8 M88 20 l6 -10 M73 14 l3 -11"
        stroke="#2b1d16"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface CharacterStepsProps {
  screen: Extract<
    FunnelScreen,
    "step-1" | "step-2" | "step-3" | "step-4" | "step-5" | "step-6" | "fb-face"
  >;
  state: FunnelState;
  onUpdate: (patch: Partial<FunnelState>) => void;
  onNavigate: (next: FunnelScreen) => void;
}

export function CharacterSteps({ screen, state, onUpdate, onNavigate }: CharacterStepsProps) {
  const [sketchReady, setSketchReady] = useState(false);
  const displayName = state.childName.trim() || "tu pequeño";

  useEffect(() => {
    if (screen !== "fb-face") {
      setSketchReady(false);
      return;
    }
    const timer = window.setTimeout(() => setSketchReady(true), 1200);
    return () => window.clearTimeout(timer);
  }, [screen]);

  if (screen === "step-1") {
    const canContinue = state.childName.trim().length > 0 && state.ageRange !== "";
    return (
      <div className="animate-step-in flex flex-col items-center">
        <BrandHeader stepNumber={1} compact />
        <h1 className="mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground">
          ¡Vamos a conocer al <span className="text-primary">héroe de la historia!</span>
        </h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          ¿Cómo se llama y cuántos años tiene?
        </p>

        <div className="mt-6 w-full space-y-5">
          <div>
            <label
              htmlFor="child-name"
              className="block text-xs font-bold tracking-wider uppercase text-foreground"
            >
              NOMBRE DEL NIÑO O NIÑA
            </label>
            <input
              id="child-name"
              type="text"
              value={state.childName}
              onChange={(e) => onUpdate({ childName: e.target.value })}
              placeholder="Ej: Sofía, Mateo, Valentina…"
              maxLength={40}
              className="mt-2 w-full rounded-2xl border border-input bg-muted/45 px-4 py-3.5 text-base font-medium text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary"
            />
          </div>

          <div>
            <p className="text-xs font-bold tracking-wider uppercase text-foreground">EDAD</p>
            <div className="mt-2 grid grid-cols-2 gap-3">
              {AGE_OPTIONS.map((age) => {
                const selected = state.ageRange === age.id;
                return (
                  <button
                    key={age.id}
                    type="button"
                    onClick={() => onUpdate({ ageRange: age.id })}
                    className={`rounded-2xl border-2 px-3 py-4 text-center transition-all cursor-pointer ${
                      selected
                        ? "border-primary bg-primary/8 shadow-xs"
                        : "border-transparent bg-muted/65 hover:bg-muted"
                    }`}
                  >
                    <div className="text-base font-bold text-foreground">{age.label}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">{age.hint}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={!canContinue}
            onClick={() => onNavigate("step-2")}
            className="cta-3d w-full rounded-2xl py-4 px-5 text-base font-bold cursor-pointer"
          >
            {state.childName.trim()
              ? `¡Vamos a Crear el Personaje de ${state.childName.trim()}!`
              : "¡Vamos a Crear el Personaje!"}
          </button>
        </div>
      </div>
    );
  }

  if (screen === "step-2") {
    return (
      <div className="animate-step-in flex flex-col items-center">
        <BrandHeader stepNumber={2} compact />
        <h1 className="mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground">
          ¿El personaje <span className="text-primary">de {displayName}</span> es niño o niña?
        </h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Esto define la apariencia del personaje en las siguientes etapas.
        </p>
        <div className="mt-5 w-full space-y-3.5">
          {GENDER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                onUpdate({ gender: opt.id });
                onNavigate("step-3");
              }}
              className="tile-card block w-full h-48 text-left cursor-pointer"
            >
              <img
                src={opt.image}
                alt={opt.label}
                className="h-full w-full object-cover object-top"
              />
              <div className="tile-card-scrim absolute inset-0 flex items-end p-4">
                <span className="text-xl font-bold text-scrim-text">{opt.label}</span>
              </div>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onNavigate("step-1")}
          className="mt-5 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer"
        >
          ← Volver
        </button>
      </div>
    );
  }

  if (screen === "step-3") {
    const isBoy = state.gender === "nino";
    return (
      <div className="animate-step-in flex flex-col items-center">
        <BrandHeader stepNumber={3} compact />
        <h1 className="mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground">
          ¿Cuál es el tono de piel <span className="text-primary">de {displayName}</span>?
        </h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Elige el tono más parecido al de {displayName}.
        </p>
        <div className="mt-5 w-full space-y-3.5">
          {SKIN_TONE_OPTIONS.map((tone) => {
            const label = isBoy ? tone.labelM : tone.labelF;
            return (
              <button
                key={tone.id}
                type="button"
                onClick={() => {
                  onUpdate({ skinTone: tone.id });
                  onNavigate("step-4");
                }}
                className="tile-card block w-full h-44 text-left cursor-pointer"
              >
                <img
                  src={tone.image}
                  alt={label}
                  className="h-full w-full object-cover object-center"
                />
                <div className="absolute bottom-3 left-3">
                  <span className="inline-block rounded-full bg-foreground px-4 py-1.5 text-xs font-bold tracking-wider uppercase text-primary-foreground shadow-sm">
                    {label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => onNavigate("step-2")}
          className="mt-5 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer"
        >
          ← Volver
        </button>
      </div>
    );
  }

  if (screen === "step-4") {
    return (
      <div className="animate-step-in flex flex-col items-center">
        <BrandHeader stepNumber={4} compact />
        <h1 className="mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground">
          ¿Cuál es el color de cabello <span className="text-primary">de {displayName}</span>?
        </h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Elige el color más parecido al de {displayName}.
        </p>
        <div className="mt-6 grid w-full grid-cols-2 gap-3.5">
          {HAIR_COLOR_OPTIONS.map((hair) => (
            <button
              key={hair.id}
              type="button"
              onClick={() => {
                onUpdate({ hairColor: hair.id });
                onNavigate("step-5");
              }}
              className="group rounded-2xl border-2 border-border/70 bg-card p-5 flex flex-col items-center gap-3 shadow-xs transition-all hover:border-cta hover:-translate-y-0.5 cursor-pointer"
            >
              <span
                className="h-16 w-16 rounded-full shadow-inner ring-4 ring-muted transition-transform group-hover:scale-105"
                style={{
                  background: `radial-gradient(circle at 30% 30%, ${hair.swatch}, ${hair.accent})`,
                }}
              />
              <span className="text-base font-bold text-foreground">{hair.label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onNavigate("step-3")}
          className="mt-6 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer"
        >
          ← Volver
        </button>
      </div>
    );
  }

  if (screen === "step-5") {
    return (
      <div className="animate-step-in flex flex-col items-center">
        <BrandHeader stepNumber={5} compact />
        <h1 className="mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground">
          ¿Y cómo es el tipo de cabello <span className="text-primary">de {displayName}</span>?
        </h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Elige el tipo más parecido al de {displayName}.
        </p>
        <div className="mt-6 grid w-full grid-cols-3 gap-2.5">
          {HAIR_TYPE_OPTIONS.map((type) => (
            <button
              key={type.id}
              type="button"
              onClick={() => {
                onUpdate({ hairType: type.id });
                onNavigate("step-6");
              }}
              className="group overflow-hidden rounded-2xl border-2 border-border/70 bg-card text-center shadow-xs transition-all hover:border-cta hover:-translate-y-0.5 cursor-pointer"
            >
              <img
                src={HAIR_TYPE_IMAGES[type.id]}
                alt={`Cabello ${type.label}`}
                className="aspect-[10/11] w-full object-cover transition-transform group-hover:scale-105"
              />
              <div className="px-1.5 py-2.5">
                <p className="text-sm font-bold leading-tight text-foreground sm:text-base">
                  {type.label}
                </p>
                <p className="mt-0.5 text-[11px] leading-tight text-muted-foreground">
                  {type.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onNavigate("step-4")}
          className="mt-6 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer"
        >
          ← Volver
        </button>
      </div>
    );
  }

  if (screen === "step-6") {
    return (
      <div className="animate-step-in flex flex-col items-center">
        <BrandHeader stepNumber={6} compact />
        <h1 className="mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground">
          ¿De qué color son los ojitos <span className="text-primary">de {displayName}</span>?
        </h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          El detalle que hace que el personaje cobre vida.
        </p>
        <div className="mt-6 grid w-full grid-cols-2 gap-3.5">
          {EYE_COLOR_OPTIONS.map((eye) => (
            <button
              key={eye.id}
              type="button"
              onClick={() => {
                onUpdate({ eyeColor: eye.id });
                onNavigate("fb-face");
              }}
              className="group rounded-2xl border-2 border-border/70 bg-card p-5 flex flex-col items-center gap-3 shadow-xs transition-all hover:border-cta hover:-translate-y-0.5 cursor-pointer"
            >
              <EyeArt id={eye.id} iris={eye.iris} />
              <span className="text-base font-bold text-foreground">{eye.label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => onNavigate("step-5")}
          className="mt-6 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer"
        >
          ← Volver
        </button>
      </div>
    );
  }

  // Interstitial 1: fb-face
  return (
    <div className="animate-step-in flex flex-col items-center text-center py-4">
      <BrandHeader compact />
      <div className="mt-8 flex h-24 w-24 items-center justify-center rounded-full bg-warm-surface border border-warm-border shadow-sm">
        <Feather className="h-11 w-11 text-gold animate-pulse" />
      </div>
      <h1 className="mt-6 text-2xl sm:text-3xl font-bold leading-snug text-foreground">
        ¡Genial! Ya estamos bocetando el rostrito{" "}
        <span className="text-primary">de {displayName}</span>
      </h1>
      <p className="mt-2.5 text-sm text-muted-foreground">
        Mientras tanto, vamos a definir la historia de {displayName}.
      </p>

      <div className="mt-7 flex h-12 w-12 items-center justify-center rounded-full bg-accent text-cta">
        {sketchReady ? (
          <Check className="h-6 w-6 stroke-[2.5]" />
        ) : (
          <span className="h-5 w-5 rounded-full border-2 border-cta border-t-transparent animate-spin" />
        )}
      </div>

      {sketchReady && (
        <button
          type="button"
          onClick={() => onNavigate("step-7")}
          className="cta-3d mt-7 w-full rounded-2xl py-4 px-6 text-base font-bold uppercase tracking-wide cursor-pointer animate-step-in"
        >
          CONTINUAR LA HISTORIA DE {displayName.toUpperCase()}
        </button>
      )}
    </div>
  );
}
