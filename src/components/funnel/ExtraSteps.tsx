import { BrandHeader } from "./BrandHeader";
import {
  THEME_OPTIONS,
  type ExtraCharacter,
  type FunnelScreen,
  type FunnelState,
} from "@/lib/funnel-data";

interface ExtraStepsProps {
  screen: Extract<FunnelScreen, "theme" | "extra-chars">;
  state: FunnelState;
  onUpdate: (patch: Partial<FunnelState>) => void;
  onNavigate: (next: FunnelScreen) => void;
}

const EMPTY_CHARACTER: ExtraCharacter = { name: "", relation: "", description: "" };
const MAX_EXTRA_CHARACTERS = 2;

export function ExtraSteps({ screen, state, onUpdate, onNavigate }: ExtraStepsProps) {
  const displayName = state.childName.trim() || "tu pequeño";

  if (screen === "theme") {
    return (
      <div className="animate-step-in flex flex-col items-center">
        <BrandHeader stepNumber={10} compact />
        <h1 className="mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground">
          ¿Qué tipo de historia <span className="text-primary">le encantaría a {displayName}?</span>
        </h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">
          Elegimos el tono del cuento según lo que más disfruta.
        </p>
        <div className="mt-5 grid w-full grid-cols-2 gap-3">
          {THEME_OPTIONS.map((theme) => {
            const selected = state.theme === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                onClick={() => {
                  onUpdate({ theme: theme.id });
                  onNavigate("step-10");
                }}
                className={`rounded-2xl border-2 bg-card p-4 text-left transition-all cursor-pointer ${
                  selected ? "border-cta shadow-md" : "border-border/80 hover:border-cta/50"
                }`}
              >
                <span className="text-3xl" aria-hidden>
                  {theme.emoji}
                </span>
                <span className="mt-2 block text-base font-bold text-foreground">
                  {theme.label}
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">
                  {theme.desc}
                </span>
              </button>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => onNavigate("step-9")}
          className="mt-5 self-start text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer"
        >
          ← Volver
        </button>
      </div>
    );
  }

  const characters: ExtraCharacter[] = Array.from(
    { length: MAX_EXTRA_CHARACTERS },
    (_, i) => state.extraCharacters[i] ?? EMPTY_CHARACTER,
  );
  const canContinue = (characters[0]?.name.trim().length ?? 0) > 0;

  function updateCharacter(index: number, patch: Partial<ExtraCharacter>) {
    const next = characters.map((c, i) => (i === index ? { ...c, ...patch } : c));
    onUpdate({ extraCharacters: next });
  }

  return (
    <div className="animate-step-in flex flex-col items-center">
      <BrandHeader compact />
      <h1 className="mt-4 text-center text-2xl sm:text-3xl font-bold leading-snug text-foreground">
        ¿Quién acompaña a <span className="text-primary">{displayName}</span> en la historia?
      </h1>
      <p className="mt-2 text-center text-sm text-muted-foreground">
        Pueden ser hermanos, abuelos, amigos o mascotas. Aparecerán en el cuento y en las
        ilustraciones.
      </p>

      <div className="mt-5 w-full space-y-4">
        {characters.map((character, index) => (
          <fieldset key={index} className="rounded-2xl border border-border bg-card p-4 text-left">
            <legend className="px-1 text-xs font-bold tracking-wider uppercase text-foreground">
              Personaje {index + 1} {index > 0 && <span className="font-medium">(opcional)</span>}
            </legend>
            <div className="space-y-3">
              <input
                type="text"
                value={character.name}
                onChange={(e) => updateCharacter(index, { name: e.target.value })}
                placeholder="Nombre. Ej: Abuela Rosa, Max"
                maxLength={40}
                aria-label={`Nombre del personaje ${index + 1}`}
                className="w-full rounded-xl border border-input bg-muted/45 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              <input
                type="text"
                value={character.relation}
                onChange={(e) => updateCharacter(index, { relation: e.target.value })}
                placeholder="¿Quién es? Ej: su hermano mayor, su perrito"
                maxLength={60}
                aria-label={`Parentesco del personaje ${index + 1}`}
                className="w-full rounded-xl border border-input bg-muted/45 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              <textarea
                rows={2}
                value={character.description}
                onChange={(e) => updateCharacter(index, { description: e.target.value })}
                placeholder="¿Cómo es? Ej: cabello blanco y lentes, siempre con delantal; o perro salchicha café muy travieso"
                maxLength={200}
                aria-label={`Descripción del personaje ${index + 1}`}
                className="w-full rounded-xl border border-input bg-muted/45 px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
            </div>
          </fieldset>
        ))}
      </div>

      <button
        type="button"
        disabled={!canContinue}
        onClick={() => onNavigate("loading")}
        className="cta-3d mt-5 w-full rounded-2xl py-4 px-6 text-base font-bold uppercase tracking-wide cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        CREAR EL LIBRO DE {displayName.toUpperCase()}
      </button>
      <button
        type="button"
        onClick={() => onNavigate("step-11")}
        className="mt-4 text-sm font-semibold text-foreground/80 hover:text-primary cursor-pointer"
      >
        ← Volver
      </button>
    </div>
  );
}
