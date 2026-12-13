import { Languages, Lock, ShieldCheck } from "lucide-react";
import { BrandHeader } from "./BrandHeader";
import { SOCIAL_GALLERY } from "@/lib/funnel-data";

interface SocialProofScreenProps {
  onContinue: () => void;
}

/** Pantalla previa al quiz: niños con su cuento (imágenes ilustrativas) y botón para empezar. */
export function SocialProofScreen({ onContinue }: SocialProofScreenProps) {
  const marqueeItems = [...SOCIAL_GALLERY, ...SOCIAL_GALLERY];

  return (
    <div className="animate-step-in flex flex-col items-center text-center">
      <BrandHeader compact />

      <h1 className="mt-5 text-2xl sm:text-3xl font-bold leading-snug text-foreground">
        Así se ponen cuando ven <span className="text-primary">su nombre en la portada</span>
      </h1>

      <div className="mt-5 w-full overflow-hidden rounded-2xl py-1">
        <div className="marquee-track gap-3">
          {marqueeItems.map((item, idx) => (
            <figure key={`${item.caption}-${idx}`} className="w-40 shrink-0">
              <div className="h-48 w-40 overflow-hidden rounded-2xl border border-border/60 shadow-sm">
                <img
                  src={item.image}
                  alt={`Niño feliz con su cuento personalizado de ${item.caption}`}
                  className="h-full w-full object-cover"
                />
              </div>
              <figcaption className="mt-1 text-[11px] text-muted-foreground">
                Ilustrativa
              </figcaption>
            </figure>
          ))}
        </div>
      </div>

      <div className="mt-5 w-full rounded-2xl border border-border/70 bg-muted/75 p-4 text-left">
        <p className="text-sm leading-relaxed text-foreground">
          Su nombre en la portada, un personaje que se parece a él o ella y una aventura escrita
          solo para tu peque. <strong>15 páginas ilustradas, en español e inglés</strong>, para leer
          juntos antes de dormir.
        </p>
      </div>

      <button
        type="button"
        onClick={onContinue}
        className="cta-3d mt-6 w-full rounded-2xl py-4 px-6 text-base font-bold tracking-wide uppercase cursor-pointer"
      >
        ¡Empecemos! →
      </button>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-foreground/85">
          <Lock className="h-3.5 w-3.5 text-cta" />
          Compra 100% segura
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-foreground/85">
          <ShieldCheck className="h-3.5 w-3.5 text-cta" />
          Garantía de 7 días
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-foreground/85">
          <Languages className="h-3.5 w-3.5 text-cta" />
          Español + inglés
        </span>
      </div>
    </div>
  );
}
