/** Small client-safe helpers shared by the home page sections (formatting, motion). */
import type { Outcome } from "@/lib/ledger-types";
import type { HFilm } from "@/lib/home/types";

export const OUT: Record<Outcome, [string, string]> = {
  blockbuster: ["B", "Blockbuster"],
  hit: ["H", "Hit"],
  average: ["A", "Average"],
  flop: ["F", "Flop"],
  disaster: ["D", "Disaster"],
  unknown: ["–", "Not reported"],
  ott: ["–", "Direct to OTT"],
  recent: ["N", "New"],
};
export const VERD: Record<string, string> = {
  blockbuster: "Blockbuster",
  super_hit: "Super hit",
  hit: "Hit",
  above_average: "Above average",
  average: "Average",
  below_average: "Below average",
  flop: "Flop",
  disaster: "Disaster",
};
/** Bar height level for a result (taller = better). */
export const LV: Partial<Record<Outcome, number>> = { blockbuster: 5, hit: 4, average: 3, flop: 2, disaster: 1 };

export const inr = (g: number | null | undefined) => (g == null ? "—" : `₹${Math.round(g).toLocaleString("en-IN")} cr`);
export const num = (g: number | null | undefined) => (g == null ? "—" : Math.round(g).toLocaleString("en-IN"));
export const pct = (x: number) => `${Math.round(x * 100)}%`;
/** First and last name: "S. S. Rajamouli" → "SR", "Murali Kanth Devasoth" → "MD". */
export const initials = (n: string) => {
  const w = n
    .replace(/\(.*?\)/g, " ")
    .replace(/\./g, " ")
    .split(/\s+/)
    .filter(Boolean);
  return (w.length > 1 ? w[0][0] + w[w.length - 1][0] : (w[0]?.[0] ?? "")).toUpperCase();
};
export const verdictOf = (f: Pick<HFilm, "o" | "v">) => (f.v ? (VERD[f.v] ?? OUT[f.o][1]) : OUT[f.o][1]);
/** "Pokiri (2006): Hit · ₹70 cr" — the text of a film's tooltip. */
export const filmTip = (f: HFilm) => `${f.t}${f.y ? ` (${f.y})` : ""}: ${verdictOf(f)}${f.g ? ` · ${inr(f.g)}` : ""}`;

/* ── Motion ── */
export const EASE = "cubic-bezier(.22,1,.36,1)";
export const motionOK = () => typeof window !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export function anim(el: Element | null | undefined, kf: Keyframe[], o: KeyframeAnimationOptions): Animation | null {
  if (!el || !motionOK() || !("animate" in el)) return null;
  return el.animate(kf, { easing: EASE, ...o });
}

const NUMRE = /^([^\d−-]*)(-?[\d,]*\.?\d+)(.*)$/;
const tw = new WeakMap<Element, number>();
/** Counts a number in an element from `from` to `to` (keeps prefix/suffix such as ₹, %, /5). */
export function tweenText(el: HTMLElement, to: string, from: string | null | undefined, dur = 520) {
  const m = NUMRE.exec(to);
  const f = from == null ? null : NUMRE.exec(String(from));
  if (!m || !f || !motionOK()) {
    el.textContent = to;
    return;
  }
  const a = parseFloat(f[2].replace(/,/g, ""));
  const b = parseFloat(m[2].replace(/,/g, ""));
  const dec = (m[2].split(".")[1] || "").length;
  const comma = m[2].includes(",") || b >= 1000;
  if (!isFinite(a) || !isFinite(b) || a === b) {
    el.textContent = to;
    return;
  }
  const t0 = performance.now();
  const id = (tw.get(el) ?? 0) + 1;
  tw.set(el, id);
  const step = (t: number) => {
    if (tw.get(el) !== id) return;
    const p = Math.min(1, (t - t0) / dur);
    const e = 1 - Math.pow(1 - p, 3);
    const v = a + (b - a) * e;
    el.textContent = p >= 1 ? to : m[1] + (comma ? Math.round(v).toLocaleString("en-IN") : v.toFixed(dec)) + m[3];
    if (p < 1) requestAnimationFrame(step);
  };
  el.textContent = from ?? to;
  requestAnimationFrame(step);
}

/** Smooth scroll that knows about the sticky header. */
export function scrollToEl(el: Element, { center = false, smooth = true } = {}) {
  const hdr = document.querySelector(".site")?.getBoundingClientRect().bottom ?? 0;
  const r = el.getBoundingClientRect();
  const y = center ? r.top + scrollY - (innerHeight + hdr) / 2 + Math.min(r.height, innerHeight - hdr) / 2 : r.top + scrollY - hdr - 12;
  window.scrollTo({ top: Math.max(0, y), behavior: smooth && motionOK() ? "smooth" : "instant" });
}
