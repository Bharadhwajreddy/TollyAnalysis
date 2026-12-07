/** Audience poll shapes shared by the API route and the home page (client-safe). */
export const PREDICTIONS = ["blockbuster", "hit", "average", "flop"] as const;
export type Prediction = (typeof PREDICTIONS)[number];

/** Below this many votes a poll shows counts ("Early votes"), not percentages: one vote is not "100%". */
export const POLL_MIN_SHARE = 10;

export interface PollResults {
  slug: string;
  released: boolean;
  predict: { total: number; counts: Record<Prediction, number> };
  rate: { total: number; counts: Record<"1" | "2" | "3" | "4" | "5", number>; avg: number | null };
  mine: { predict?: Prediction; rate?: number };
}
