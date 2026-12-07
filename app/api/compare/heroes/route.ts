import { NextResponse } from "next/server";
import { getCompare } from "@/lib/heroes/data";

/**
 * The compare page's hero data for heroes added or swapped in on the page, so the page can update in place
 * (no navigation, no page transition). Same shapes the page renders on the server: the five parts out of 100,
 * plain counts and reported grosses. Never weights, raw ratings or vote counts.
 */
export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("heroes") ?? "";
  const slugs = [...new Set(raw.split(",").map((s) => s.trim()))].filter((s) => /^[a-z0-9-]{1,80}$/.test(s)).slice(0, 4);
  if (!slugs.length) return NextResponse.json({ error: "heroes is required" }, { status: 400 });
  const { heroes } = await getCompare(slugs);
  return NextResponse.json({ heroes }, { headers: { "Cache-Control": "public, max-age=300" } });
}
