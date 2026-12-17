/** Share cards and share links: names, sizes and URLs (client-safe). */

export const SITE_NAME = "Tollywood Analysis";
/** The public address printed on every card and used for absolute preview URLs. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
  "https://tollyanalysis.com"
).replace(/\/$/, "");
export const SITE_HOST = SITE_URL.replace(/^https?:\/\//, "");

export type CardKind = "duel" | "hero" | "top5" | "poll" | "called";
export const CARD_KINDS: readonly CardKind[] = ["duel", "hero", "top5", "poll", "called"];

/** story: portrait for WhatsApp status and Instagram stories; og: the link preview. */
export type CardSize = "story" | "og";
export const CARD_SIZE: Record<CardSize, { width: number; height: number }> = {
  story: { width: 1080, height: 1350 },
  og: { width: 1200, height: 630 },
};

export type CardParams = Record<string, string>;

const qs = (p: CardParams) => new URLSearchParams(Object.entries(p).sort(([a], [b]) => a.localeCompare(b))).toString();

/** The PNG for a card (a route handler renders it). */
export function cardPath(kind: CardKind, params: CardParams = {}, size: CardSize = "story"): string {
  const q = qs({ ...params, size });
  return `/api/card/${kind}?${q}`;
}

/** A link that unfurls with the matching card, then sends a visitor on to the page itself. */
export function sharePath(kind: CardKind, params: CardParams = {}): string {
  const q = qs(params);
  return `/share/${kind}${q ? `?${q}` : ""}`;
}

/** Image file name for "Download image". */
export function cardFileName(kind: CardKind, params: CardParams = {}): string {
  const bits = Object.values(params).filter(Boolean).join("-");
  return `tolly-${kind}${bits ? `-${bits}` : ""}.png`.replace(/[^a-z0-9.-]+/gi, "-");
}

export const isSlug = (s: string | null | undefined): s is string => !!s && /^[a-z0-9-]{1,120}$/.test(s);
