import { useEffect, useState } from "react";
import { Download, Music } from "lucide-react";
import { fetchSongsStatus } from "@/lib/book-client";
import type { SongsStatus } from "@/lib/book-types";

/** Canciones del cuento: avisa mientras se crean y luego deja escucharlas y descargarlas. */
export function SongsCard({ orderId, childName }: { orderId: string; childName: string }) {
  const [status, setStatus] = useState<SongsStatus | null>(null);

  useEffect(() => {
    let active = true;
    let timer: number | undefined;
    const check = async () => {
      try {
        const next = await fetchSongsStatus(orderId);
        if (!active) return;
        setStatus(next);
        if (next.state === "working") timer = window.setTimeout(check, 8000);
      } catch {
        if (active) timer = window.setTimeout(check, 15000);
      }
    };
    void check();
    return () => {
      active = false;
      if (timer) window.clearTimeout(timer);
    };
  }, [orderId]);

  if (!status || status.state === "none") return null;
  const working = status.state === "working";
  return (
    <section className="mt-6 w-full rounded-2xl border-2 border-cta/35 bg-card p-4 text-left shadow-sm print:hidden">
      <h2 className="flex items-center gap-2 font-display text-lg font-bold text-foreground">
        <Music className="h-5 w-5 text-cta" aria-hidden />
        Las canciones de este cuento
      </h2>
      {status.songs.map((song) => (
        <div key={song.style} className="mt-4">
          <p className="text-sm font-bold text-foreground">{song.title}</p>
          <audio controls preload="none" src={song.url} className="mt-2 w-full" />
          <a
            href={song.url}
            download={`${childName || "cuento"} - ${song.title}.mp3`}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-cta underline"
          >
            <Download className="h-4 w-4" aria-hidden />
            Descargar
          </a>
        </div>
      ))}
      {working && (
        <p className="mt-3 text-sm text-muted-foreground">
          {status.songs.length > 0
            ? "Falta una canción más, ya casi está."
            : `Estamos componiendo las canciones${childName ? ` de ${childName}` : ""}. Tardan unos 5 minutos: puedes quedarte aquí o volver después.`}
        </p>
      )}
      {status.state === "error" && (
        <p className="mt-3 text-sm text-muted-foreground">
          Una canción está tardando más de lo normal. Escríbenos por WhatsApp y la terminamos por
          ti.
        </p>
      )}
    </section>
  );
}
