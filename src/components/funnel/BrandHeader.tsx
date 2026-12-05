import brandEmblem from "@/assets/brand-emblem.png";

interface BrandHeaderProps {
  stepNumber?: number;
  totalSteps?: number;
  compact?: boolean;
}

export function BrandHeader({ stepNumber, totalSteps = 12, compact = false }: BrandHeaderProps) {
  const progressPct = stepNumber ? Math.min(100, Math.round((stepNumber / totalSteps) * 100)) : 0;

  return (
    <header className="w-full flex flex-col items-center">
      <div className={compact ? "flex flex-col items-center gap-0.5" : "flex flex-col items-center gap-1"}>
        <img
          src={brandEmblem}
          alt="Había una vez — Cuentos personalizados"
          className={
            compact
              ? "h-16 w-16 object-contain mix-blend-multiply"
              : "h-20 w-20 object-contain mix-blend-multiply"
          }
        />
        <span className="text-xl font-bold tracking-tight leading-none text-foreground">
          Había <span className="text-primary">una vez</span>
        </span>
      </div>

      {stepNumber !== undefined && (
        <div className="w-full mt-5 mb-2">
          <div className="h-2 w-full rounded-full bg-track overflow-hidden">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="mt-2 text-center text-xs font-bold tracking-wider uppercase text-foreground/85">
            PASO {stepNumber} DE {totalSteps}
          </p>
        </div>
      )}
    </header>
  );
}