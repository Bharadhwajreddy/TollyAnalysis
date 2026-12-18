import type { MetadataRoute } from "next";
import { SITE_DESCRIPTION, SITE_LANGUAGE, SITE_NAME, THEME_COLOR } from "@/lib/seo";

/** Web App Manifest served at /manifest.webmanifest (Next links it from every page). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: `${SITE_NAME}, Telugu heroes ranked`,
    short_name: "TollyAnalysis",
    description: SITE_DESCRIPTION,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: THEME_COLOR,
    theme_color: THEME_COLOR,
    lang: SITE_LANGUAGE,
    dir: "ltr",
    categories: ["entertainment"],
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
    shortcuts: [
      { name: "Heroes", short_name: "Heroes", description: "Where does your hero stand?", url: "/heroes" },
      { name: "This Friday", short_name: "Friday", description: "What’s releasing this week", url: "/friday" },
      { name: "Hero vs hero", short_name: "Compare", description: "Line them up and settle it", url: "/compare" },
    ],
  };
}
