import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { CalledCard, DuelCard, HeroCard, MissingCard, PollCard, Top5Card } from "@/lib/og/cards";
import { calledData, cardHero, duelData, pollData, top5Data } from "@/lib/og/data";
import { cardFonts } from "@/lib/og/kit";
import { CARD_KINDS, CARD_SIZE, isSlug, type CardKind, type CardSize } from "@/lib/og/site";

/**
 * Share cards as PNG: /api/card/{duel|hero|top5|poll|called}?…&size=story|og.
 * story is 1080×1350 (WhatsApp status, Instagram), og is 1200×630 (link previews).
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/card/[kind]">) {
  const { kind } = await ctx.params;
  const q = req.nextUrl.searchParams;
  const size: CardSize = q.get("size") === "og" ? "og" : "story";
  const origin = req.nextUrl.origin;
  if (!(CARD_KINDS as readonly string[]).includes(kind)) return new Response("Unknown card", { status: 404 });

  let el: React.ReactElement | null = null;
  // Rankings change with each data update; polls move with every vote.
  let maxAge = 3600;
  switch (kind as CardKind) {
    case "duel": {
      const a = q.get("a");
      const b = q.get("b");
      const d = isSlug(a) && isSlug(b) ? await duelData(a, b, origin) : null;
      if (d) el = <DuelCard a={d.a} b={d.b} size={size} />;
      break;
    }
    case "hero": {
      const h = q.get("h");
      const d = isSlug(h) ? await cardHero(h, origin) : null;
      if (d) el = <HeroCard h={d} size={size} />;
      break;
    }
    case "top5":
      el = <Top5Card heroes={await top5Data(origin)} size={size} />;
      break;
    case "poll": {
      const f = q.get("f");
      const d = isSlug(f) ? await pollData(f) : null;
      if (d) el = <PollCard p={d} size={size} />;
      maxAge = 60;
      break;
    }
    case "called": {
      const id = q.get("id");
      const d = id ? await calledData(id) : null;
      if (d) el = <CalledCard d={d} size={size} />;
      maxAge = 60;
      break;
    }
  }
  const missing = !el;
  return new ImageResponse(el ?? <MissingCard size={size} />, {
    ...CARD_SIZE[size],
    fonts: await cardFonts(origin),
    status: missing ? 404 : 200,
    headers: { "cache-control": missing ? "no-store" : `public, max-age=${maxAge}, s-maxage=${maxAge}, stale-while-revalidate=86400` },
  });
}
