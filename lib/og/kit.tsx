import "server-only";
/* eslint-disable @next/next/no-img-element -- Satori draws <img>, not next/image */
import type { CSSProperties, ReactNode } from "react";
import type { Outcome } from "@/lib/ledger-types";
import { publicFile } from "@/lib/og/public-file";
import { SITE_HOST, SITE_NAME, type CardSize } from "@/lib/og/site";

/*
 * The building blocks every share card uses: the Stadium fonts (Barlow Condensed for display, Inter for text)
 * loaded from the repo, the Wine poster palette, the frame with the site name and address, faces and tickets.
 * Satori lays out with flexbox only, so every box with more than one child says display: flex.
 */

// In public/ so every host can reach them: read from disk where the files sit beside the server (node, Vercel, which
// traces them into the card route), read through the static-assets binding where they do not (Cloudflare Workers).
const FONT_PATH = "/og-fonts";
// Barlow Condensed and Inter: SIL Open Font License 1.1. Static TTF cuts of the faces the site already ships.
const fontFiles = [
  { name: "Barlow Condensed", file: "barlow-condensed-600.ttf", weight: 600 },
  { name: "Barlow Condensed", file: "barlow-condensed-700.ttf", weight: 700 },
  { name: "Inter", file: "inter-400.ttf", weight: 400 },
  { name: "Inter", file: "inter-600.ttf", weight: 600 },
  { name: "Inter", file: "inter-800.ttf", weight: 800 },
] as const;

type FontDef = { name: string; data: ArrayBuffer; weight: 400 | 600 | 700 | 800; style: "normal" };

async function fontData(file: string, origin?: string): Promise<ArrayBuffer> {
  const data = await publicFile(`${FONT_PATH}/${file}`, origin);
  if (!data) throw new Error(`Card font ${file} not found`);
  return data;
}

let fontsP: Promise<FontDef[]> | null = null;
/** The card fonts, loaded once per server instance. `origin` is the fallback when they are not on disk. */
export function cardFonts(origin?: string): Promise<FontDef[]> {
  fontsP ??= Promise.all(fontFiles.map(async (f) => ({ name: f.name, data: await fontData(f.file, origin), weight: f.weight, style: "normal" as const }))).catch((err) => {
    fontsP = null;
    throw err;
  });
  return fontsP;
}

/** Wine by day on the site; on a card it is the poster: deep wine, gold accents, cream type. */
export const C = {
  bg: "linear-gradient(160deg, #6a1a38 0%, #4a1226 48%, #2c0a17 100%)",
  ink: "#f8ecee",
  soft: "rgba(248,236,238,0.74)",
  faint: "rgba(248,236,238,0.5)",
  rule: "rgba(248,236,238,0.16)",
  panel: "rgba(0,0,0,0.22)",
  gold: "#e8b84a",
  goldSoft: "#d8a86b",
  /** Head to head: hero A always gold, hero B always sky blue (distinct for colour-blind eyes, ≥ 3:1 on the wine). */
  a: "#e8b84a",
  b: "#7fb4f0",
} as const;

/** Ticket colours per result (the Night show set, which reads on the wine). */
export const RES: Record<Outcome, { c: string; tc: string; l: string }> = {
  blockbuster: { c: "#1f9a58", tc: "#ffffff", l: "B" },
  hit: { c: "#7fd6a0", tc: "#0b1a10", l: "H" },
  average: { c: "#e6b33a", tc: "#1d1404", l: "A" },
  flop: { c: "#f28b7c", tc: "#2a0b06", l: "F" },
  disaster: { c: "#c8463a", tc: "#ffffff", l: "D" },
  unknown: { c: "#8c958f", tc: "#111111", l: "–" },
  recent: { c: "#7ea6ec", tc: "#0b1426", l: "N" },
  ott: { c: "#8c958f", tc: "#111111", l: "–" },
};

export const disp = (size: number, extra: CSSProperties = {}): CSSProperties => ({
  fontFamily: "Barlow Condensed",
  fontWeight: 700,
  fontSize: size,
  lineHeight: 0.95,
  textTransform: "uppercase",
  letterSpacing: "0.01em",
  ...extra,
});
export const body = (size: number, extra: CSSProperties = {}): CSSProperties => ({ fontFamily: "Inter", fontWeight: 400, fontSize: size, lineHeight: 1.3, ...extra });

export const initials = (n: string) =>
  n
    .split(/\s+/)
    .filter((w) => /^[A-Za-z]/.test(w))
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

/** A round portrait with a coloured ring; initials when there is no free photo. */
export function Face({ src, name, size, ring = C.gold, ringW = 6 }: { src: string | null; name: string; size: number; ring?: string; ringW?: number }) {
  const inner = size - ringW * 2;
  return (
    <div style={{ display: "flex", width: size, height: size, borderRadius: size, background: ring, padding: ringW, flexShrink: 0 }}>
      {src ? (
        <img src={src} width={inner} height={inner} alt="" style={{ width: inner, height: inner, borderRadius: inner, objectFit: "cover", objectPosition: "50% 20%" }} />
      ) : (
        <div style={{ display: "flex", width: inner, height: inner, borderRadius: inner, background: "#2c0a17", color: C.ink, alignItems: "center", justifyContent: "center", ...disp(inner * 0.38) }}>{initials(name)}</div>
      )}
    </div>
  );
}

/** One ticket stub coloured by the result, with its letter. */
export function Ticket({ o, w, h }: { o: Outcome; w: number; h: number }) {
  const r = RES[o];
  const open = o === "unknown" || o === "recent" || o === "ott";
  return (
    <div
      style={{
        display: "flex",
        width: w,
        height: h,
        borderRadius: h * 0.16,
        background: open ? "transparent" : r.c,
        border: open ? `3px dashed ${r.c}` : "none",
        alignItems: "center",
        flexShrink: 0,
      }}
    >
      <div style={{ display: "flex", flex: 1, justifyContent: "center", color: open ? r.c : r.tc, ...disp(h * 0.56) }}>{r.l}</div>
      <div style={{ display: "flex", width: 0, height: h * 0.7, borderLeft: `2px dashed ${open ? r.c : r.tc}`, opacity: 0.5, marginRight: w * 0.24 }} />
    </div>
  );
}

/**
 * The frame: kicker top left, the site name top right, the content, and a quiet footer with the address and what
 * the Tolly Index is made of (the ingredients, never the quantities).
 */
export function Frame({ size, kicker, children, foot }: { size: CardSize; kicker: string; children: ReactNode; foot?: string }) {
  const story = size === "story";
  const pad = story ? 64 : 44;
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: C.bg, color: C.ink, padding: pad, fontFamily: "Inter" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ display: "flex", width: story ? 14 : 10, height: story ? 14 : 10, borderRadius: 20, background: C.gold }} />
          <span style={{ ...disp(story ? 34 : 26, { color: C.gold, letterSpacing: "0.08em" }) }}>{kicker}</span>
        </div>
        <span style={{ ...disp(story ? 26 : 20, { color: C.faint, letterSpacing: "0.12em", fontWeight: 600 }) }}>{SITE_NAME}</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", flex: 1, marginTop: story ? 40 : 18 }}>{children}</div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: `1px solid ${C.rule}`, paddingTop: story ? 22 : 12, marginTop: story ? 24 : 12 }}>
        <span style={body(story ? 22 : 16, { color: C.faint, maxWidth: story ? 720 : 860 })}>{foot ?? "Tolly Index. Box office, audience, form, fame and career, cooked into one score."}</span>
        <span style={{ ...body(story ? 24 : 18, { color: C.soft, fontWeight: 600 }) }}>{SITE_HOST}</span>
      </div>
    </div>
  );
}

export const fmt1 = (n: number | null | undefined) => (n == null ? "–" : n.toFixed(1));
export const pctOf = (n: number, d: number) => (d ? `${Math.round((n / d) * 100)}%` : "–");
