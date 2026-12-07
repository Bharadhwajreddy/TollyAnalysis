/** Audience poll shapes shared by the API route and the home page (client-safe). */
export const PREDICTIONS = ["blockbuster", "hit", "average", "flop"] as const;
export type Prediction = (typeof PREDICTIONS)[number];

export interface PollResults {
  slug: string;
  released: boolean;
  predict: { total: number; counts: Record<Prediction, number> };
  rate: { total: number; counts: Record<"1" | "2" | "3" | "4" | "5", number>; avg: number | null };
  mine: { predict?: Prediction; rate?: number };
}
