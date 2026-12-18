import type { Metadata } from "next";
import { CompareView, compareMetadata } from "./compare-view";

/** Plain /compare: the default pair, prerendered. A shared pair (?heroes=a,b) is rewritten to ./v (next.config.ts). */
export async function generateMetadata(): Promise<Metadata> {
  return compareMetadata("");
}

export default function ComparePage() {
  return <CompareView raw="" />;
}
