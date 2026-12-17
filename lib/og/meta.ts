import "server-only";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { CARD_SIZE, SITE_NAME, SITE_URL, cardPath, type CardKind, type CardParams } from "@/lib/og/site";

/** This request's own origin (so a preview on a staging host points at that host's cards); the site URL otherwise. */
export async function requestOrigin(): Promise<string> {
  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    if (!host || !/^[a-z0-9.-]+(:\d+)?$/i.test(host)) return SITE_URL;
    const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
    return `${proto.split(",")[0]}://${host}`;
  } catch {
    return SITE_URL;
  }
}

/**
 * Open Graph and Twitter tags that make a link unfurl with its card (1200×630). Pass `origin` on dynamic pages;
 * static pages use the site URL.
 */
export function cardMetadata(kind: CardKind, params: CardParams, m: { title: string; description: string; alt: string; url?: string; origin?: string }): Metadata {
  const image = { url: cardPath(kind, params, "og"), ...CARD_SIZE.og, alt: m.alt, type: "image/png" };
  return {
    metadataBase: new URL(m.origin ?? SITE_URL),
    openGraph: { title: m.title, description: m.description, siteName: SITE_NAME, type: "website", ...(m.url ? { url: m.url } : {}), images: [image] },
    twitter: { card: "summary_large_image", title: m.title, description: m.description, images: [image.url] },
  };
}
