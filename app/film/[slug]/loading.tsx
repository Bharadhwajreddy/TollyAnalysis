import { PageSkeleton } from "@/components/scorecard/skeleton";

/** Film page skeleton: the same blocks as the page, so nothing jumps when it arrives. */
export default function Loading() {
  return <PageSkeleton label="Loading film" />;
}
