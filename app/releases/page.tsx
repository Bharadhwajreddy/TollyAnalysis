import type { Metadata } from "next";
import { listingJsonLd, JsonLd, withSeo } from "@/lib/seo";
import { RELEASES_META, ReleasesView, releaseView } from "./releases-view";

export const metadata: Metadata = withSeo(RELEASES_META, "/releases");

/** The latest year. Other years and types (/releases?year=…&type=…) are their own prerendered views, see ./y. */
export default function ReleasesPage() {
  return (
    <>
      <JsonLd data={listingJsonLd({ path: "/releases", name: "Releases", description: RELEASES_META.description })} />
      <ReleasesView {...releaseView()} />
    </>
  );
}
