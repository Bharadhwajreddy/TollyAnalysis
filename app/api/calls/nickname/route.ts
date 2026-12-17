import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { forgetTable } from "@/lib/calls";
import { deviceOrNew, setDeviceCookie } from "@/lib/device";
import { checkNickname } from "@/lib/nickname";
import { getFilmPollStore } from "@/lib/repositories/film-polls";
import { clientIp, rateLimit } from "@/lib/security/rate-limit";

const body = z.object({ nickname: z.string().max(200).nullable() });

/** Set (or clear, with null) this browser's nickname on the callers' table. */
export async function POST(req: NextRequest) {
  const ip = clientIp(req.headers);
  const limit = rateLimit(`nick:${ip}`, 60, 60 * 60_000);
  if (!limit.ok) return NextResponse.json({ error: "Too many name changes. Even superstars keep one screen name; try later." }, { status: 429, headers: { "retry-after": String(limit.retryAfterSec) } });
  if (!req.headers.get("content-type")?.includes("application/json")) return NextResponse.json({ error: "Send JSON" }, { status: 415 });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid nickname" }, { status: 400 });
  let nickname: string | null = null;
  if (parsed.data.nickname !== null && parsed.data.nickname.trim() !== "") {
    const c = checkNickname(parsed.data.nickname);
    if (!c.ok) return NextResponse.json({ error: c.reason }, { status: 422 });
    nickname = c.value;
  }
  const dev = await deviceOrNew(ip);
  if ("limited" in dev) return NextResponse.json({ error: "Easy, bro. Too many new players from this network; try again in a bit." }, { status: 429 });
  const mine = rateLimit(`nick-dev:${dev.id}`, 6, 60 * 60_000);
  if (!mine.ok) return NextResponse.json({ error: "Too many name changes. Even superstars keep one screen name; try later." }, { status: 429, headers: { "retry-after": String(mine.retryAfterSec) } });
  const p = await getFilmPollStore().setNickname(dev.id, nickname);
  forgetTable();
  const res = NextResponse.json({ nickname: p.nickname, publicId: p.publicId }, { headers: { "cache-control": "no-store" } });
  if (dev.isNew) setDeviceCookie(res, dev.id);
  return res;
}
