/** Session flag: the opening has been shown (or skipped) in this browser session. */
export const INTRO_KEY = "ta-intro-seen";

/**
 * Runs before first paint (inlined in the layout) and decides whether the opening plays: only on a fresh landing on
 * the home page itself (no #section or ?duel= link), once per browser session, and never for reduced motion.
 * html[data-intro] is "play" or "skip"; the CSS hides the overlay on "skip", so it never flashes. A click, tap, key
 * or scroll before the page's scripts have woken up skips it too (the CSS alone hides it). Space, Page Down, arrows,
 * Home and End only skip while it plays: they never also scroll the page.
 */
/** Keys that would scroll the page: while the opening plays they only skip it (the page stays at the top). */
export const SCROLL_KEYS = [" ", "Spacebar", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "End", "Home"];
export const INTRO_GUARD = `try{var d=document.documentElement;d.dataset.intro=location.pathname!=="/"||location.hash||location.search||sessionStorage.getItem("${INTRO_KEY}")||matchMedia("(prefers-reduced-motion: reduce)").matches?"skip":"play";if(d.dataset.intro==="play"){var K=${JSON.stringify(SCROLL_KEYS)};var k=function(e){var s=d.dataset.intro;if(s!=="play"&&s!=="cam")return;if(e.type==="keydown"&&K.indexOf(e.key)>=0&&!e.defaultPrevented)e.preventDefault();if(s==="play"){d.dataset.intro="skip";try{sessionStorage.setItem("${INTRO_KEY}","1")}catch(x){}}};addEventListener("keydown",k,{capture:true});["pointerdown","wheel","touchmove"].forEach(function(t){addEventListener(t,k,{capture:true,passive:true})})}}catch(e){document.documentElement.dataset.intro="skip"}`;

/* ── The camera ──
 * After the clap, a handheld "camera" (a transform on the page wrapper, #stage) whips to No. 1 on the podium, then
 * No. 2, then No. 3, and pulls out to the whole page. Everything here is pure maths, so it is unit tested; the
 * component samples it into one Web Animations keyframe list (transform + filter only: composited on the GPU).
 */

/** A camera pose: the page point (x, y) at the centre of the screen, at zoom s. */
export interface Pose {
  x: number;
  y: number;
  s: number;
}
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** When each beat starts, in ms from the first frame of the overlay (the CSS in globals.css is timed to match). */
export const BEAT = {
  /** The overlay whips away and the camera lands on No. 1. */
  whip: 1500,
  /** Whip-pans to No. 2 and No. 3. */
  two: 2480,
  three: 3380,
  /** The pull-out to the full page, and the end of it all. */
  out: 4260,
  end: 5250,
} as const;
/** If the page wakes up later than this into the overlay's clock, the camera is skipped and the CSS ends the opening. */
export const LATEST_TAKEOVER = 1250;

/** Height of the letterbox bars on a portrait screen, as a share of its height (globals.css, .intro-bar). */
export const PORTRAIT_BAR = 0.11;

/** Height of the letterbox bars on screen (globals.css, .intro-bar: 11vh on a portrait screen, else clamp(26px, 7vh, 76px)). */
export const barHeight = (vw: number, vh: number) => (vh > vw * 1.15 ? PORTRAIT_BAR * vh : Math.min(Math.max(0.07 * vh, 26), 76));

/** Screen px kept between the banner's edge and the frame's edge, so the handheld jolts and roll never show past it. */
export const EDGE_MARGIN = 30;
/** The closest the camera goes when it has to zoom in to keep the frame inside the banner (a narrow phone banner). */
export const MAX_ZOOM = 4.2;

/**
 * Frames a podium place (face, name and score): about half the screen high, never closer than 3.2× on its own.
 * On a portrait screen (a phone) the place's top sits just under the top letterbox bar instead of the centre, so
 * the close-up is faces and names, not the search field right above the podium.
 * `bounds` (the banner, in page coordinates) keeps every stop inside it: the frame between the letterbox bars never
 * shows the page past the banner's edges (the cream page and the next card's kicker below it on a phone, the cream
 * gutter beside it on a desktop), with EDGE_MARGIN to spare for the shake. Where the banner is too small for the
 * frame at that zoom, the camera goes closer (up to MAX_ZOOM) rather than show past it.
 */
export function frame(b: Box, vw: number, vh: number, bounds?: Box): Pose {
  const portrait = vh > vw * 1.15;
  let s = Math.min(Math.max(Math.min((0.44 * vw) / b.w, (0.5 * vh) / b.h), 1.6), 3.2);
  // Half the visible height (between the bars), in screen px.
  const halfH = vh / 2 - barHeight(vw, vh);
  if (bounds) {
    // Close enough that the frame fits inside the banner; on a phone, also with the place's top under the bar and
    // the banner's bottom edge at or below the frame's bottom (faces, names, scores and steps, nothing under them).
    const need = Math.max(
      (vw + 2 * EDGE_MARGIN) / bounds.w,
      (2 * halfH + 2 * EDGE_MARGIN) / bounds.h,
      portrait ? (2 * halfH + 10 + EDGE_MARGIN) / Math.max(bounds.y + bounds.h - b.y, 1) : 0,
    );
    s = Math.min(Math.max(s, need), MAX_ZOOM);
  }
  let x = b.x + b.w / 2;
  let y = portrait ? b.y + (halfH - 10) / s : b.y + b.h / 2;
  if (bounds) {
    const hw = (vw / 2 + EDGE_MARGIN) / s;
    const hh = (halfH + EDGE_MARGIN) / s;
    x = Math.min(Math.max(x, bounds.x + hw), bounds.x + bounds.w - hw);
    // If both cannot hold, the bottom edge wins (above the banner is the header; below it, the cream page).
    y = Math.min(Math.max(y, bounds.y + hh), bounds.y + bounds.h - hh);
  }
  return { x, y, s };
}

/** Step response of a damped spring (0 → 1 with overshoot when zeta < 1): a camera operator landing a move. */
export function spring(t: number, zeta: number, omega: number): number {
  if (t <= 0) return 0;
  if (zeta >= 1) return 1 - Math.exp(-omega * t) * (1 + omega * t);
  const wd = omega * Math.sqrt(1 - zeta * zeta);
  return 1 - Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
}

/** Slow handheld drift: a few incommensurate sines, so it never visibly repeats (−1 … 1). */
const drift = (t: number, p: number) => 0.55 * Math.sin(2 * Math.PI * 0.47 * t + p) + 0.3 * Math.sin(2 * Math.PI * 1.31 * t + 2.1 * p) + 0.15 * Math.sin(2 * Math.PI * 2.93 * t + 0.7 * p);

/** Micro-jitter while holding: the operator's pulse and breathing in the grip, fast and tiny (−1 … 1). */
const jitter = (t: number, p: number) => 0.5 * Math.sin(2 * Math.PI * 8.3 * t + p) + 0.3 * Math.sin(2 * Math.PI * 12.7 * t + 1.9 * p) + 0.2 * Math.sin(2 * Math.PI * 17.9 * t + 0.4 * p);

/** How long the landing jolt takes to die down (s): a hard stop that rings for a few cycles, then settles. */
const JOLT_DECAY = 0.12;
/** The jolt when the operator stops hard: a fast, damped shake (0 before the stop). */
const jolt = (t: number, f: number, p: number) => (t < 0 ? 0 : Math.exp(-t / JOLT_DECAY) * Math.sin(2 * Math.PI * f * t + p));

/**
 * The operator's correction: having stopped a touch off the mark, he nudges onto it ~250 ms after landing, a quick
 * 40 ms step (0 … 1 of the miss: drifts off after the jolt, then snaps back).
 */
const CORRECT_AT = 0.25;
const correction = (t: number) => (t < 0 ? 0 : t < CORRECT_AT ? 1 - Math.exp(-t / 0.07) : (1 - Math.exp(-CORRECT_AT / 0.07)) * Math.exp(-(t - CORRECT_AT) / 0.04));

interface Move {
  /** Start, in ms on the beat clock. */
  at: number;
  to: Pose;
  zeta: number;
  omega: number;
  /** How far the operator "breathes" out (zoom) in the middle of a whip. */
  breathe: number;
  /** Shake strength on landing (screen px), and how far off the mark the operator stops before correcting. */
  shake: number;
  miss: { x: number; y: number };
}

export interface CameraFrame {
  /** ms from BEAT.whip */
  t: number;
  pose: Pose;
  /** Screen-space handheld offset (px) and roll (deg). */
  dx: number;
  dy: number;
  roll: number;
  /** Whip strength (0–7, in px of an equivalent motion blur), from the screen speed. The page itself is never
   *  filtered: the component turns this into a cheap streak overlay (opacity + transform only). */
  blur: number;
  /** Which way the page is travelling on screen during a whip: 1 right, −1 left. */
  dir: number;
}

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mix = (a: Pose, b: Pose, k: number, breathe: number): Pose => {
  const s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), k)) * (1 - breathe * Math.sin(Math.PI * Math.min(Math.max(k, 0), 1)));
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), s };
};

/**
 * The whole move, sampled every `step` ms from BEAT.whip to BEAT.end.
 * `targets` are No. 1, 2, 3 (page boxes), `home` is the pose that shows the page as it is (zoom 1), and `bounds`
 * the banner (a page box) that every stop stays inside.
 */
export function cameraPath(targets: [Box, Box, Box], home: Pose, vw: number, vh: number, step = 1000 / 60, bounds?: Box): CameraFrame[] {
  const [p1, p2, p3] = targets.map((b) => frame(b, vw, vh, bounds));
  // Lands on No. 1 coming in from the right and a little wide, as if the camera was swung off the clapperboard.
  const start: Pose = { x: p1.x + (0.32 * vw) / p1.s, y: p1.y - (0.06 * vh) / p1.s, s: p1.s * 0.82 };
  const moves: Move[] = [
    // A real operator lands hard: a ~20px jolt with a ~1° roll that rings out over a few cycles, then a nudge.
    { at: BEAT.whip, to: p1, zeta: 0.6, omega: 14, breathe: 0, shake: 22, miss: { x: 6, y: -3 } },
    { at: BEAT.two, to: p2, zeta: 0.62, omega: 15, breathe: 0.1, shake: 22, miss: { x: -5, y: 3 } },
    { at: BEAT.three, to: p3, zeta: 0.62, omega: 15, breathe: 0.1, shake: 22, miss: { x: 5, y: 2 } },
    // The pull-out stays calm and never overshoots (zoom below 1 would show past the page's edges): a small bump.
    { at: BEAT.out, to: home, zeta: 1, omega: 10, breathe: 0, shake: 3, miss: { x: 0, y: 0 } },
  ];
  // The whips between stops overshoot; near the banner's edge the overshoot stops at the edge instead of showing
  // past it (the first move swings in from off the board under the overlay, and the pull-out is meant to show all).
  const halfH = vh / 2 - barHeight(vw, vh);
  const inside = (p: Pose, i: number): Pose => {
    if (!bounds || i < 1 || i > 2) return p;
    const hw = (vw / 2 + EDGE_MARGIN) / p.s;
    const hh = (halfH + EDGE_MARGIN) / p.s;
    const x = 2 * hw <= bounds.w ? Math.min(Math.max(p.x, bounds.x + hw), bounds.x + bounds.w - hw) : p.x;
    const y = 2 * hh <= bounds.h ? Math.min(p.y, bounds.y + bounds.h - hh) : p.y;
    return { x, y, s: p.s };
  };
  // Where each move starts: wherever the previous one had got to when this one begins.
  const starts: Pose[] = [start];
  for (let i = 1; i < moves.length; i++) {
    const m = moves[i - 1];
    starts.push(inside(mix(starts[i - 1], m.to, spring((moves[i].at - m.at) / 1000, m.zeta, m.omega), 0), i - 1));
  }
  const out: CameraFrame[] = [];
  let prev: { x: number; y: number } | null = null;
  const total = BEAT.end - BEAT.whip;
  for (let ms = 0; ms <= total + 0.01; ms += step) {
    const clock = BEAT.whip + Math.min(ms, total);
    let i = 0;
    while (i + 1 < moves.length && clock >= moves[i + 1].at) i++;
    const m = moves[i];
    const t = (clock - m.at) / 1000;
    const pose = inside(mix(starts[i], m.to, spring(t, m.zeta, m.omega), m.breathe), i);
    // The landing jolt starts when the move first reaches its mark (about the peak of the overshoot).
    const wd = m.omega * Math.sqrt(Math.max(1 - m.zeta * m.zeta, 1e-4));
    const landed = t - (m.zeta < 1 ? Math.PI / wd : 2.4 / m.omega);
    const shake = m.shake;
    const tt = clock / 1000;
    // Handheld: always a little alive while zoomed in, fading to stillness as the camera reaches the full page.
    const live = Math.min(Math.max((pose.s - 1) / 0.6, 0), 1);
    // The handheld wobble dies away over the last 200ms, so the camera comes to rest exactly.
    const settle = Math.min(1, Math.max(0, (total - ms) / 200));
    const k = shake / 20;
    const fix = correction(landed);
    const dx = settle * (live * (4 * drift(tt, 0.3) + 0.9 * jitter(tt, 0.8)) + shake * jolt(landed, 11, 0) + m.miss.x * fix);
    const dy = settle * (live * (3 * drift(tt, 1.7) + 0.7 * jitter(tt, 2.3)) + shake * 0.75 * jolt(landed, 13, 1.1) + m.miss.y * fix);
    const roll = settle * (live * (0.15 * drift(tt, 2.9) + 0.05 * jitter(tt, 1.3)) + 1.05 * k * jolt(landed, 9, 0.4));
    // Screen speed of the page point under the centre of the screen, in px per second.
    const sx = pose.x * pose.s;
    const sy = pose.y * pose.s;
    let blur = 0;
    let dir = 1;
    if (prev) {
      const v = Math.hypot(sx - prev.x, sy - prev.y) / (step / 1000);
      blur = Math.min(Math.max((v - 700) / 520, 0), 7);
      // The page point under the centre moves right on the page, so the page itself slides left on screen.
      dir = sx >= prev.x ? -1 : 1;
    }
    prev = { x: sx, y: sy };
    if (ms >= total - step / 2) break;
    out.push({ t: ms, pose, dx, dy, roll, blur: Math.round(blur * 10) / 10, dir });
  }
  // The last frame is exactly the page as laid out, so ending (or skipping) never jumps.
  out.push({ t: total, pose: home, dx: 0, dy: 0, roll: 0, blur: 0, dir: 1 });
  return out;
}

/**
 * The CSS transform for a pose on a wrapper with transform-origin 0 0 whose top-left corner is at (ox, oy) on screen:
 * the page point (x, y) lands at the screen centre, rolled about that centre.
 */
export function poseTransform(f: Pick<CameraFrame, "pose" | "dx" | "dy" | "roll">, vw: number, vh: number, ox: number, oy: number): string {
  const { x, y, s } = f.pose;
  const r = (n: number) => Math.round(n * 100) / 100;
  if (f.roll === 0 && f.dx === 0 && f.dy === 0 && Math.abs(s - 1) < 1e-6 && Math.abs(vw / 2 - ox - x) < 0.01 && Math.abs(vh / 2 - oy - y) < 0.01) return "none";
  return `translate(${r(vw / 2 - ox + f.dx)}px, ${r(vh / 2 - oy + f.dy)}px) rotate(${r(f.roll * 100) / 100}deg) translate(${r(-s * x)}px, ${r(-s * y)}px) scale(${Math.round(s * 10000) / 10000})`;
}
