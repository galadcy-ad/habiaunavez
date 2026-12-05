import { Lock, ShieldCheck, Star } from "lucide-react";
import { BrandHeader } from "./BrandHeader";
import { SOCIAL_GALLERY } from "@/lib/funnel-data";

interface SocialProofScreenProps {
  onContinue: () => void;
}

export function SocialProofScreen({ onContinue }: SocialProofScreenProps) {
  const marqueeItems = [...SOCIAL_GALLERY, ...SOCIAL_GALLERY];

  return (
    <div className="animate-step-in flex flex-col items-center text-center">
      <BrandHeader compact />

      <h1 className="mt-5 text-2xl sm:text-3xl font-bold leading-snug text-foreground">
        Más de <span className="text-primary">4.187 libros</span> ya fueron creados por familias como la
        tuya
      </h1>

      <div className="mt-5 w-full overflow-hidden rounded-2xl py-1">
        <div className="marquee-track gap-3">
          {marqueeItems.map((item, idx) => (
            <div
              key={`${item.caption}-${idx}`}
              className="relative h-36 w-36 shrink-0 overflow-hidden rounded-2xl shadow-sm border border-border/60"
            >
              <img
                src={item.image}
                alt={`Niño feliz con su cuento personalizado — ${item.caption}`}
                className="h-full w-full object-cover"
              />
              <div className="tile-card-scrim absolute inset-x-0 bottom-0 px-2.5 py-2 text-left">
                <span className="text-xs font-semibold text-scrim-text">{item.caption}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 w-full rounded-2xl bg-muted/75 border border-border/70 p-4 text-left">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary/15 text-base font-bold text-primary">
            FM
          </div>
          <div>
            <p className="text-sm font-bold text-foreground">Fernanda M. — mamá de Isabela, 5 años</p>
            <div className="mt-0.5 flex items-center gap-0.5 text-gold" aria-label="5 de 5 estrellas">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-3.5 w-3.5 fill-current" />
              ))}
            </div>
          </div>
        </div>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          Mi hija se <strong className="font-semibold text-foreground">emocionó muchísimo</strong> cuando
          vio al personaje con el cabello rizado igual al suyo. ¡Lo leemos todas las noches antes de
          dormir!
        </p>
        <p className="mt-2 text-[11px] font-medium text-muted-foreground/85">
          Compradora verificada · Hace 2 días
        </p>
      </div>

      <button
        type="button"
        onClick={onContinue}
        className="cta-3d mt-6 w-full rounded-2xl py-4 px-6 text-base font-bold tracking-wide uppercase cursor-pointer"
      >
        ¡VAMOS A EMPEZAR! →
      </button>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-foreground/85">
          <Lock className="h-3.5 w-3.5 text-cta" />
          Compra 100% Segura
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-foreground/85">
          <ShieldCheck className="h-3.5 w-3.5 text-cta" />
          Garantía de Ajustes
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-foreground/85">
          <Star className="h-3.5 w-3.5 text-cta" />
          4.9/5 de Valoración
        </span>
      </div>
    </div>
  );
}