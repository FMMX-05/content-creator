import { createFileRoute } from "@tanstack/react-router";
import { ContentStudio } from "@/components/studio/ContentStudio";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Content Producer Studio | ModNexus" },
      { name: "description", content: "A sample workspace for requesting, reviewing and approving insurance marketing content." },
      { property: "og:title", content: "Content Producer Studio | ModNexus" },
      { property: "og:description", content: "A sample workspace for requesting, reviewing and approving insurance marketing content." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  return <ContentStudio />;
}
