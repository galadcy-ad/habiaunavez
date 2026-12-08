import { createFileRoute } from "@tanstack/react-router";

/** Dashboard de Meta Ads con diseño Liquid Glass. La página vive en public/dashboard-glass.html. */
export const Route = createFileRoute("/dashboard-2")({
  head: () => ({
    meta: [{ title: "Informe Meta Ads | GALADCY" }, { name: "robots", content: "noindex" }],
  }),
  component: DashboardGlass,
});

function DashboardGlass() {
  return (
    <iframe
      src="/dashboard-glass.html"
      title="Informe Meta Ads | GALADCY"
      className="fixed inset-0 h-full w-full border-0 bg-[#070B1A]"
    />
  );
}
