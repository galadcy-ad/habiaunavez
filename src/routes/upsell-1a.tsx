import { createFileRoute } from "@tanstack/react-router";
import { VideoPage } from "@/components/book/VideoPage";

/** Página de gracias del libro en Hotmart: ofrece el video del cuento antes de abrir el libro. */
export const Route = createFileRoute("/upsell-1a")({
  head: () => ({
    meta: [
      { title: "¡Gracias por tu compra! — Había una vez" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => <VideoPage afterBookPurchase />,
});
