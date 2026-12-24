import { createFileRoute } from "@tanstack/react-router";
import CityExperience from "@/game/CityExperience";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({ meta: [
    { title: "Osu — On two wheels" },
    { name: "description", content: "Take the scenic route through a warm, illustrated Osu-inspired neighborhood. Ride, wander, and discover your next favorite place." },
    { property: "og:title", content: "Osu — On two wheels" },
    { property: "og:description", content: "A little city. A lot to discover. Your playable neighborhood adventure." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: CityExperience,
});
