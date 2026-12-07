import { PageSkeleton } from "@/components/scorecard/skeleton";

/** Skeleton for a director page, in the page's own shape so nothing jumps when it arrives. */
export default function Loading() {
  return <PageSkeleton label="Loading director" />;
}
