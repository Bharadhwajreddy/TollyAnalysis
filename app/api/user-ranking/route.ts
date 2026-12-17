import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { currentDevice, deviceOrNew, setDeviceCookie } from "@/lib/device";
import { userRankingEnabled } from "@/lib/features";
import { getHeroSummaries } from "@/lib/ledger-rows";
import { getUserRankingStore, type Picks } from "@/lib/repositories/user-rankings";
import { clientIp, rateLimit } from "@/lib/security/rate-limit";

const slug = z.string().regex(/^[a-z0-9-]{1,80}$/);
const body = z.object({ picks: z.tuple([slug, slug, slug]) }).refine((b) => new Set(b.picks).size === 3, {
  message: "Three different heroes, bro. Same hero twice doesn’t count.",
});

const disabled = () => NextResponse.json({ error: "Fans’ pick is switched off" }, { status: 404 });
const noStore = { "cache-control": "no-store" };

/** Ranked heroes only: the same list the leaderboard shows. */
async function rankedSlugs() {
  return new Set((await getHeroSummaries()).filter((h) => h.qualified).map((h) => h.slug));
}

/** Results only once this browser has voted: everyone picks before seeing the crowd. */
async function payload(mine: Picks | null) {
  const store = getUserRankingStore();
  const known = await rankedSlugs();
  if (!mine) return { voted: false, voters: null, results: [], mine: null, persistent: store.persistent };
  const all = await store.results();
  return { voted: true, voters: all.voters, results: all.results.filter((r) => known.has(r.slug)).slice(0, 20), mine, persistent: store.persistent };
}

export async function GET() {
  if (!userRankingEnabled()) return disabled();
  const deviceId = await currentDevice();
  const mine = deviceId ? await getUserRankingStore().mine(deviceId) : null;
  return NextResponse.json(await payload(mine), { headers: noStore });
}

/** One ballot per browser. Voting again replaces it. */
export async function POST(req: NextRequest) {
  if (!userRankingEnabled()) return disabled();
  const ip = clientIp(req.headers);
  const limit = rateLimit(`fan:${ip}`, 20, 60 * 60_000);
  if (!limit.ok) return NextResponse.json({ error: "Easy, bro. Too many votes from this network. Try again in a bit." }, { status: 429, headers: { "retry-after": String(limit.retryAfterSec) } });
  // JSON only: a cross-site form cannot send it without a CORS preflight.
  if (!req.headers.get("content-type")?.includes("application/json")) return NextResponse.json({ error: "Send JSON" }, { status: 415 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid ballot" }, { status: 400 });
  const known = await rankedSlugs();
  if (!parsed.data.picks.every((p) => known.has(p))) return NextResponse.json({ error: "Pick from the ranked heroes only." }, { status: 400 });

  const dev = await deviceOrNew(ip);
  if ("limited" in dev) return NextResponse.json({ error: "Easy, bro. Too many new voters from this network. Try again in a bit." }, { status: 429, headers: { "retry-after": String(dev.limited) } });
  await getUserRankingStore().submit(dev.id, parsed.data.picks as Picks);
  const res = NextResponse.json(await payload(parsed.data.picks as Picks), { headers: noStore });
  if (dev.isNew) setDeviceCookie(res, dev.id);
  return res;
}
