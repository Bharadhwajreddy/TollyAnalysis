import "server-only";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { rateLimit } from "@/lib/security/rate-limit";

/**
 * The anonymous id a browser votes and plays under: a random UUID in an httpOnly cookie. No account, no personal
 * data. One vote per poll per id; new ids are rate limited per network so clearing cookies is not a ballot-stuffing
 * trick.
 */
export const DEVICE_COOKIE = "ta_device";
export const validDevice = (id: string | undefined | null): id is string => !!id && /^[0-9a-f-]{36}$/.test(id);

/** This browser's id, if it has one. */
export async function currentDevice(): Promise<string | null> {
  const id = (await cookies()).get(DEVICE_COOKIE)?.value;
  return validDevice(id) ? id : null;
}

/** This browser's id, or a fresh one (refused when this network has made too many new ids in the last hour). */
export async function deviceOrNew(ip: string): Promise<{ id: string; isNew: boolean } | { limited: number }> {
  const id = await currentDevice();
  if (id) return { id, isNew: false };
  const lim = rateLimit(`newdev:${ip}`, 60, 60 * 60_000);
  if (!lim.ok) return { limited: lim.retryAfterSec };
  return { id: crypto.randomUUID(), isNew: true };
}

export function setDeviceCookie(res: NextResponse, id: string) {
  res.cookies.set(DEVICE_COOKIE, id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });
}
