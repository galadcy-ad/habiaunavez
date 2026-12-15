import { Lock } from "lucide-react";
import type { Book } from "@/lib/book-types";
import { coverTitle } from "@/lib/book-title";
import { COVER_KEY, coloringKey } from "@/lib/book-client";

interface BookViewerProps {
  book: Book;
  images: Record<string, string>;
  /** Cuántas páginas mostrar; el resto aparece como bloqueado. */
  visiblePages: number;
  /** Agrega al final las páginas para colorear (extra comprado). */
  coloring?: boolean;
  /** Texto para las ilustraciones que aún no existen y no se están pintando. */
  missingLabel?: string;
  /** Páginas (desde 0) cuya ilustración sí se está pintando ahora. Por defecto, todas. */
  paintingPages?: number;
}

function Illustration({
  src,
  alt,
  ratio,
  missingLabel,
}: {
  src: string | undefined;
  alt: string;
  ratio: string;
  missingLabel?: string | undefined;
}) {
  if (!src && missingLabel) {
    return (
      <div
        className={`${ratio} w-full bg-gradient-to-br from-warm-surface to-accent flex flex-col items-center justify-center gap-2 px-6 text-center text-sm font-semibold text-foreground/80`}
      >
        <Lock className="h-7 w-7 text-cta" />
        {missingLabel}
      </div>
    );
  }
  if (!src) {
    return (
      <div
        className={`${ratio} w-full animate-pulse bg-gradient-to-br from-warm-surface to-accent flex items-center justify-center text-xs font-semibold text-muted-foreground`}
      >
        Ilustrando esta página…
      </div>
    );
  }
  return <img src={src} alt={alt} className={`${ratio} w-full object-cover`} />;
}

export function BookViewer({
  book,
  images,
  visiblePages,
  coloring = false,
  missingLabel,
  paintingPages,
}: BookViewerProps) {
  const shown = book.pages.slice(0, visiblePages);
  const cover = coverTitle(book.titleEs);
  const lockedCount = book.pages.length - shown.length;

  return (
    <div className="book w-full space-y-5">
      <article className="book-page relative overflow-hidden rounded-3xl border-4 border-card bg-card shadow-xl">
        <Illustration
          src={images[COVER_KEY]}
          alt={`Portada: ${book.titleEs}`}
          ratio="aspect-[3/4]"
        />
        <div className="cover-scrim absolute inset-x-0 top-0 px-5 pt-6 pb-16 text-center">
          <h2 className="cover-title text-3xl font-bold leading-tight sm:text-4xl">
            {cover.title}
          </h2>
          {cover.subtitle && (
            <p className="cover-subtitle mt-1.5 text-base font-bold leading-snug">
              {cover.subtitle}
            </p>
          )}
          <p className="cover-subtitle mt-1 text-xs font-semibold italic">{book.titleEn}</p>
        </div>
      </article>

      <article className="book-page rounded-3xl border border-warm-border bg-warm-surface px-6 py-8 text-center">
        <p className="text-lg font-semibold leading-relaxed text-foreground">{book.dedicationEs}</p>
        <p className="mt-3 text-sm italic leading-relaxed text-muted-foreground">
          {book.dedicationEn}
        </p>
      </article>

      {shown.map((page, index) => (
        <article
          key={index}
          className="book-page overflow-hidden rounded-3xl border border-border bg-card shadow-md"
        >
          <Illustration
            src={images[String(index)]}
            alt={`Ilustración de la página ${index + 1}`}
            ratio="aspect-[4/3]"
            missingLabel={
              paintingPages === undefined || index < paintingPages ? undefined : missingLabel
            }
          />
          <div className="px-5 py-5 text-left">
            <p className="text-[17px] font-semibold leading-relaxed text-foreground">
              {page.textEs}
            </p>
            <p className="mt-3 border-t border-border pt-3 text-sm italic leading-relaxed text-muted-foreground">
              {page.textEn}
            </p>
            <p className="mt-3 text-right text-xs font-bold text-muted-foreground">{index + 1}</p>
          </div>
        </article>
      ))}

      {coloring && lockedCount === 0 && (
        <>
          <article className="book-page rounded-3xl border border-warm-border bg-warm-surface px-6 py-8 text-center">
            <p className="text-2xl font-bold text-foreground">¡Ahora te toca colorear!</p>
            <p className="mt-2 text-sm italic text-muted-foreground">
              Now it&apos;s your turn to color!
            </p>
          </article>
          {book.pages.map((_, index) => (
            <article
              key={`coloring-${index}`}
              className="book-page overflow-hidden rounded-3xl border border-border bg-white shadow-md"
            >
              <Illustration
                src={images[coloringKey(index)]}
                alt={`Dibujo para colorear de la página ${index + 1}`}
                ratio="aspect-[4/3]"
              />
              <p className="px-5 py-3 text-right text-xs font-bold text-muted-foreground">
                Para colorear · {index + 1}
              </p>
            </article>
          ))}
        </>
      )}

      {lockedCount > 0 && (
        <div className="no-print rounded-3xl border-2 border-dashed border-cta/45 bg-card/80 px-6 py-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/12 text-primary">
            <Lock className="h-7 w-7" />
          </div>
          <p className="mt-3 text-xl font-bold text-foreground">¿Qué pasará después?</p>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Quedan {lockedCount} páginas ilustradas por descubrir en esta historia.
          </p>
        </div>
      )}
    </div>
  );
}
