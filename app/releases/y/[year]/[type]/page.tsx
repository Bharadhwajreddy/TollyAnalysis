import type { Metadata } from "next";
import { withSeo } from "@/lib/seo";
import { RELEASES_META, ReleasesView, releaseView, releaseViews } from "../../../releases-view";

/*
 * One year (and type) of /releases. Visitors never see this path: next.config.ts rewrites /releases?year=Y&type=T
 * here, so each view is a prerendered page and the server does no work per visit.
 */
export async function generateStaticParams() {
  return releaseViews();
}

export async function generateMetadata(props: PageProps<"/releases/y/[year]/[type]">): Promise<Metadata> {
  const { year } = releaseView((await props.params).year);
  return withSeo({ title: `Releases of ${year}`, description: RELEASES_META.description }, `/releases?year=${year}`);
}

export default async function ReleasesYearPage(props: PageProps<"/releases/y/[year]/[type]">) {
  const { year, type } = await props.params;
  return <ReleasesView {...releaseView(year, type === "all" ? undefined : type)} />;
}
