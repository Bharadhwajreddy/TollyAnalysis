import type { Metadata } from "next";
import { requestOrigin } from "@/lib/og/meta";
import { askedRaw, CompareView, compareMetadata } from "../compare-view";

/*
 * A shared compare link. Visitors never see this path: next.config.ts rewrites /compare?heroes=a,b (or ?h=) here,
 * so plain /compare stays a prerendered page and only a shared pair is rendered per visit.
 */
export async function generateMetadata(props: PageProps<"/compare/v">): Promise<Metadata> {
  return compareMetadata(askedRaw(await props.searchParams), await requestOrigin());
}

export default async function ComparePairPage(props: PageProps<"/compare/v">) {
  return <CompareView raw={askedRaw(await props.searchParams)} />;
}
