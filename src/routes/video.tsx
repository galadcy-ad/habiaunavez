import { createFileRoute } from "@tanstack/react-router";
import { VideoPage } from "@/components/book/VideoPage";

export const Route = createFileRoute("/video")({
  head: () => ({
    meta: [
      { title: "El video de su cuento — Había una vez" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => <VideoPage />,
});
