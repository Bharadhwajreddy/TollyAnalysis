import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { isReleased, pollFilms } from "@/lib/polls";
import { PREDICTIONS } from "@/lib/polls-shared";
import { getFilmPollStore, tallyPoll } from "@/lib/repositories/film-polls";
import { clientIp, rateLimit } from "@/lib/security/rate-limit";

const DEVICE_COOKIE = "ta_device";
const slugSchema = z.string().regex(/^[a-z0-9-]{1,120}$/);
const voteSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("predict"), value: z.enum(PREDICTIONS) }),
  z.object({ kind: z.literal("rate"), value: z.number().int().min(1).max(5) }),
]);

async function film(ctx: RouteContext<"/api/poll/[slug]">) {
  const { slug } = await ctx.params;
  const ok = slugSchema.safeParse(slug);
  if (!ok.success) return null;
  const films = await pollFilms();
  return films.has(slug) ? { slug, date: films.get(slug) ?? null } : null;
}

const validDevice = (id: string | undefined): id is string => !!id && /^[0-9a-f-]{36}$/.test(id);

/** Results for one film, plus this device's own votes. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/poll/[slug]">) {
  const f = await film(ctx);
  if (!f) return NextResponse.json({ error: "Unknown film" }, { status: 404 });
  const deviceId = (await cookies()).get(DEVICE_COOKIE)?.value;
  const store = getFilmPollStore();
  const [votes, mine] = await Promise.all([store.votes(f.slug), validDevice(deviceId) ? store.mine(f.slug, deviceId) : []]);
  return NextResponse.json(tallyPoll(f.slug, isReleased(f.date), votes, mine), { headers: { "cache-control": "no-store" } });
}

/** One prediction (before release) or one rating (after release) per device; voting again replaces it. */
export async function POST(req: NextRequest, ctx: RouteContext<"/api/poll/[slug]">) {
  const limit = rateLimit(`poll:${clientIp(req.headers)}`, 60, 60 * 60_000);
  if (!limit.ok) return NextResponse.json({ error: "Easy, bro. Too many votes from this network; try again in a bit." }, { status: 429, headers: { "retry-after": String(limit.retryAfterSec) } });
  // JSON only: a cross-site form cannot send it without a CORS preflight.
  if (!req.headers.get("content-type")?.includes("application/json")) return NextResponse.json({ error: "Send JSON" }, { status: 415 });
  const f = await film(ctx);
  if (!f) return NextResponse.json({ error: "Unknown film" }, { status: 404 });
  const parsed = voteSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid vote" }, { status: 400 });
  const released = isReleased(f.date);
  if (parsed.data.kind === "predict" && released) return NextResponse.json({ error: "This one is already in theatres, so rate it instead of predicting." }, { status: 409 });
  if (parsed.data.kind === "rate" && !released) return NextResponse.json({ error: "Stars open once the film releases. For now, make your prediction." }, { status: 409 });

  const jar = await cookies();
  let deviceId = jar.get(DEVICE_COOKIE)?.value;
  const isNew = !validDevice(deviceId);
  if (isNew) deviceId = crypto.randomUUID();
  const store = getFilmPollStore();
  await store.vote(f.slug, deviceId!, { kind: parsed.data.kind, value: String(parsed.data.value) });
  const [votes, mine] = await Promise.all([store.votes(f.slug), store.mine(f.slug, deviceId!)]);
  const res = NextResponse.json(tallyPoll(f.slug, released, votes, mine));
  if (isNew)
    res.cookies.set(DEVICE_COOKIE, deviceId!, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 400,
    });
  return res;
}
