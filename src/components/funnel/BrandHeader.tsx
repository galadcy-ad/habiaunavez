import brandLogo from "@/assets/brand-logo.webp";

interface BrandHeaderProps {
  stepNumber?: number;
  totalSteps?: number;
  compact?: boolean;
}

export function BrandHeader({ stepNumber, totalSteps = 12, compact = false }: BrandHeaderProps) {
  const progressPct = stepNumber ? Math.min(100, Math.round((stepNumber / totalSteps) * 100)) : 0;

  return (
    <header className="w-full flex flex-col items-center">
      <img
        src={brandLogo}
        alt="Había una vez — Cuentos mágicos"
        className={`${compact ? "h-16" : "h-20"} w-auto object-contain mix-blend-multiply`}
      />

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
