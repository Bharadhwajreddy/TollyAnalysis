import { NextResponse, type NextRequest } from "next/server";
import { gameState, meState } from "@/lib/calls";
import { currentDevice } from "@/lib/device";
import { getFilmPollStore } from "@/lib/repositories/film-polls";

/**
 * The poll game for this browser: the open and closed polls with their results, this device's calls and record,
 * and the callers' table. `?part=me` returns only the record (the Friday card's "Your calls" line).
 */
export async function GET(req: NextRequest) {
  const device = await currentDevice();
  const headers = { "cache-control": "no-store" };
  if (req.nextUrl.searchParams.get("part") === "me") {
    return NextResponse.json({ persistent: getFilmPollStore().persistent, me: await meState(device) }, { headers });
  }
  return NextResponse.json(await gameState(device), { headers });
}
