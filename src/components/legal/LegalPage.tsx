import type { ReactNode } from "react";
import { BrandHeader } from "@/components/funnel/BrandHeader";
import { LEGAL } from "@/lib/legal-info";

const LINKS = [
  { href: "/terminos", label: "Términos y condiciones" },
  { href: "/privacidad", label: "Privacidad" },
  { href: "/reembolsos", label: "Reembolsos" },
  { href: "/mi-libro", label: "Abrir mi libro" },
] as const;

/** Enlaces legales para el pie de cualquier pantalla. */
export function LegalFooter() {
  return (
    <footer className="w-full py-4 text-center text-xs text-muted-foreground">
      <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5">
        {LINKS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="underline-offset-4 hover:text-foreground hover:underline"
          >
            {link.label}
          </a>
        ))}
      </nav>
      <p className="mt-2">
        © {new Date().getFullYear()} {LEGAL.brand}. Una marca de {LEGAL.owner}.
      </p>
    </footer>
  );
}

export function H2({ children }: { children: ReactNode }) {
  return <h2 className="mt-7 text-lg font-bold text-foreground">{children}</h2>;
}

/** Marco común de las páginas legales. */
export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background px-4 py-6">
      <div className="mx-auto w-full max-w-2xl">
        <a href="/" aria-label="Volver al inicio" className="block">
          <BrandHeader compact />
        </a>
        <main className="mt-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-8">
          <h1 className="text-2xl font-bold text-foreground sm:text-3xl">{title}</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            Última actualización: {LEGAL.updatedAt}
          </p>
          <div className="mt-4 space-y-3 text-sm leading-relaxed text-foreground/85 [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
            {children}
          </div>
        </main>
        <div className="mt-4">
          <a
            href="/"
            className="block text-center text-sm font-semibold text-primary underline underline-offset-4"
          >
            Volver al inicio
          </a>
          <LegalFooter />
        </div>
      </div>
    </div>
  );
}
