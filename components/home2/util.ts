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
/** First and last initial ("S. S. Rajamouli" → "SR", "Murali Kanth Devasoth" → "MD"); one-word names give two letters. */
export const initials = (n: string) => {
  const w = n
    .replace(/\([^)]*\)/g, " ")
    .replace(/\./g, " ")
    .split(/\s+/)
    .filter((x) => /^[A-Za-z]/.test(x));
  if (w.length > 1) return (w[0][0] + w[w.length - 1][0]).toUpperCase();
  // One word ("Suhas", "Sivaji"): two letters, so the faces without a photo can be told apart; capitals like the
  // two-word ones ("SU", "SI" beside "SN", "KP").
  return w[0] ? (w[0][0] + (w[0][1] ?? "")).toUpperCase() : "?";
};
export const verdictOf = (f: Pick<HFilm, "o" | "v">) => (f.v ? (VERD[f.v] ?? OUT[f.o][1]) : OUT[f.o][1]);
/** "Pokiri (2006): Hit · ₹70 cr" — the text of a film's tooltip. */
export const filmTip = (f: HFilm) => `${f.t}${f.y ? ` (${f.y})` : ""}: ${verdictOf(f)}${f.g ? ` · ${inr(f.g)}` : ""}`;

/* ── Motion ──
 * The one motion token set (mirrors --t-fast / --t / --t-slow / --ease in app/globals.css; documented there).
 * fast: state changes, fades, presses · base: panels, slides, swaps · slow: things that travel (re-sorts, morphs).
 * Count-ups never run longer than COUNT_MAX and start only once their number is on screen.
 */
export const DUR = { fast: 160, base: 280, slow: 420 } as const;
export const COUNT_MAX = 600;
export const EASE = "cubic-bezier(.22,1,.36,1)";
export const motionOK = () => typeof window !== "undefined" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** A touch screen (no hover, coarse pointer). */
export const coarse = () => typeof window !== "undefined" && window.matchMedia("(hover: none), (pointer: coarse)").matches;

/**
 * Cross-fades an element's content in place: the old content (`oldHTML`, drawn by a ghost copy outside React's
 * nodes) fades out, then the element's current content fades in. Never shows both at once.
 */
export function fadeSwap(el: HTMLElement, oldHTML: string) {
  if (!motionOK()) return;
  const parent = el.parentElement;
  if (!parent) return;
  if (getComputedStyle(parent).position === "static") parent.style.position = "relative";
  const ghost = el.cloneNode(false) as HTMLElement;
  ghost.innerHTML = oldHTML;
  ghost.setAttribute("aria-hidden", "true");
  ghost.removeAttribute("id");
  const right = parent.clientWidth - (el.offsetLeft + el.offsetWidth);
  const align = getComputedStyle(el).textAlign;
  Object.assign(ghost.style, { position: "absolute", top: `${el.offsetTop}px`, margin: "0", pointerEvents: "none", whiteSpace: "nowrap" });
  if (align === "right" || align === "end" || getComputedStyle(parent).justifyContent === "flex-end") ghost.style.right = `${right}px`;
  else ghost.style.left = `${el.offsetLeft}px`;
  if (getComputedStyle(el).textAlign === "center") Object.assign(ghost.style, { left: `${el.offsetLeft}px`, width: `${el.offsetWidth}px` });
  parent.appendChild(ghost);
  ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DUR.fast, easing: "linear", fill: "forwards" }).finished.finally(() => ghost.remove());
  el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: DUR.fast, delay: DUR.fast, easing: "linear", fill: "backwards" });
}
export function anim(el: Element | null | undefined, kf: Keyframe[], o: KeyframeAnimationOptions): Animation | null {
  if (!el || !motionOK() || !("animate" in el)) return null;
  return el.animate(kf, { easing: EASE, ...o });
}

const NUMRE = /^([^\d−-]*)(-?[\d,]*\.?\d+)(.*)$/;
const tw = new WeakMap<Element, number>();
/**
 * Counts a number in an element from `from` to `to` (keeps prefix/suffix such as ₹, %, /5).
 *
 * Safe under rapid changes: every call first cancels the count already running on the element (even when this
 * call has nothing to animate), and a count stops for good as soon as anything else writes the element (React
 * committing a newer value), so a stale count can never finish on top of a newer number. Pass the value the
 * element should end on as `to` (React's value, e.g. from a data attribute), never its current text, which may
 * be a count still in flight.
 */
export function tweenText(el: HTMLElement, to: string, from: string | null | undefined, dur: number = DUR.slow) {
  dur = Math.min(dur, COUNT_MAX);
  const id = (tw.get(el) ?? 0) + 1;
  tw.set(el, id);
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
  let wrote = from ?? to;
  const step = (t: number) => {
    // A newer count took over, or React (or anyone) wrote the element since our last frame: stop here.
    if (tw.get(el) !== id || el.textContent !== wrote) return;
    const p = Math.min(1, (t - t0) / dur);
    const e = 1 - Math.pow(1 - p, 3);
    const v = a + (b - a) * e;
    wrote = p >= 1 ? to : m[1] + (comma ? Math.round(v).toLocaleString("en-IN") : v.toFixed(dec)) + m[3];
    el.textContent = wrote;
    if (p < 1) requestAnimationFrame(step);
  };
  el.textContent = wrote;
  requestAnimationFrame(step);
}

/** Smooth scroll that knows about the sticky header. */
export function scrollToEl(el: Element, { center = false, smooth = true } = {}) {
  const hdr = document.querySelector(".site")?.getBoundingClientRect().bottom ?? 0;
  const r = el.getBoundingClientRect();
  const y = center ? r.top + scrollY - (innerHeight + hdr) / 2 + Math.min(r.height, innerHeight - hdr) / 2 : r.top + scrollY - hdr - 12;
  window.scrollTo({ top: Math.max(0, y), behavior: smooth && motionOK() ? "smooth" : "instant" });
}
