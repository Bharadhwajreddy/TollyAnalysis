import { describe, expect, it } from "vitest";
import { BEAT, INTRO_GUARD, cameraPath, frame, poseTransform, spring, type Box } from "@/lib/intro";

// A 1440 × 900 screen, the page wrapper at the top-left, and podium boxes roughly where the home page has them.
const vw = 1440;
const vh = 900;
const boxes: [Box, Box, Box] = [
  { x: 1010, y: 160, w: 120, h: 190 },
  { x: 880, y: 225, w: 96, h: 160 },
  { x: 1150, y: 245, w: 96, h: 160 },
];
const home = { x: vw / 2, y: vh / 2, s: 1 };
const path = cameraPath(boxes, home, vw, vh);
const at = (ms: number) => path.reduce((a, b) => (Math.abs(b.t - ms) < Math.abs(a.t - ms) ? b : a));

describe("the opening's camera (lib/intro)", () => {
  it("runs about 5 seconds in all, and the camera part under 4", () => {
    expect(BEAT.end).toBeLessThanOrEqual(6000);
    expect(path.at(-1)!.t).toBe(BEAT.end - BEAT.whip);
    expect(path.length).toBeGreaterThan(200);
  });

  it("frames each podium place close up (1.6× to 3.2×)", () => {
    for (const b of boxes) {
      const p = frame(b, vw, vh);
      expect(p.s).toBeGreaterThanOrEqual(1.6);
      expect(p.s).toBeLessThanOrEqual(3.2);
    }
  });

  it("holds on No. 1, then No. 2, then No. 3, each centred within a few px", () => {
    for (const [i, ms] of [
      [0, BEAT.two - 80],
      [1, BEAT.three - 80],
      [2, BEAT.out - 80],
    ] as const) {
      const f = at(ms - BEAT.whip);
      const b = boxes[i];
      expect(Math.abs(f.pose.x - (b.x + b.w / 2))).toBeLessThan(3);
      expect(Math.abs(f.pose.y - (b.y + b.h / 2))).toBeLessThan(3);
      expect(f.blur).toBe(0);
    }
  });

  it("overshoots and shakes on arrival (handheld), with motion blur between stops", () => {
    // The whip to No. 2 passes its mark before settling back.
    const b2 = boxes[1].x + boxes[1].w / 2;
    const from = at(BEAT.two - BEAT.whip - 20).pose.x;
    const xs = path.filter((f) => f.t > BEAT.two - BEAT.whip && f.t < BEAT.three - BEAT.whip).map((f) => f.pose.x);
    const beyond = Math.sign(b2 - from) > 0 ? Math.max(...xs) - b2 : b2 - Math.min(...xs);
    expect(beyond).toBeGreaterThan(1);
    const shake = path.filter((f) => f.t > BEAT.two - BEAT.whip + 150 && f.t < BEAT.two - BEAT.whip + 450).map((f) => Math.abs(f.dx));
    expect(Math.max(...shake)).toBeGreaterThan(2);
    expect(Math.max(...path.filter((f) => f.t > BEAT.two - BEAT.whip && f.t < BEAT.two - BEAT.whip + 250).map((f) => f.blur))).toBeGreaterThan(1);
  });

  it("lands like a real operator: a 16–24px jolt, a 0.8–1.2° roll that rings out, then a nudge onto the mark", () => {
    for (const beat of [BEAT.whip, BEAT.two, BEAT.three]) {
      const win = path.filter((f) => f.t > beat - BEAT.whip && f.t < beat - BEAT.whip + 600);
      const jolt = Math.max(...win.map((f) => Math.hypot(f.dx, f.dy)));
      expect(jolt).toBeGreaterThanOrEqual(16);
      expect(jolt).toBeLessThanOrEqual(26);
      const roll = Math.max(...win.map((f) => Math.abs(f.roll)));
      expect(roll).toBeGreaterThanOrEqual(0.8);
      expect(roll).toBeLessThanOrEqual(1.3);
      // Damped: half a second after the stop it is back to a handheld few px.
      const late = path.filter((f) => f.t > beat - BEAT.whip + 700 && f.t < beat - BEAT.whip + 850);
      expect(Math.max(...late.map((f) => Math.hypot(f.dx, f.dy)))).toBeLessThan(8);
    }
    // Still alive while holding (micro-jitter): the offset keeps changing frame to frame.
    const hold = path.filter((f) => f.t > BEAT.two - BEAT.whip - 300 && f.t < BEAT.two - BEAT.whip - 100);
    expect(new Set(hold.map((f) => f.dx.toFixed(2))).size).toBeGreaterThan(hold.length * 0.8);
    // The pull-out stays calm.
    const out = path.filter((f) => f.t > BEAT.out - BEAT.whip + 300);
    expect(Math.max(...out.map((f) => Math.abs(f.roll)))).toBeLessThan(0.5);
  });

  it("on a phone, frames each face just under the top bar (not the search field above the podium)", () => {
    const b = { x: 150, y: 470, w: 90, h: 120 };
    const p = frame(b, 390, 844);
    // The place's top edge sits just below the 11vh bar on screen.
    const top = 844 / 2 - (p.y - b.y) * p.s;
    expect(top).toBeGreaterThan(0.11 * 844);
    expect(top).toBeLessThan(0.11 * 844 + 20);
  });

  it("ends exactly on the page as laid out (no transform), and never zooms out past it", () => {
    const last = path.at(-1)!;
    expect(poseTransform(last, vw, vh, 0, 0)).toBe("none");
    expect(Math.min(...path.map((f) => f.pose.s))).toBeGreaterThanOrEqual(1);
  });

  it("a damped spring settles on 1 and overshoots only when underdamped", () => {
    expect(spring(2, 0.62, 14)).toBeCloseTo(1, 3);
    expect(Math.max(...Array.from({ length: 100 }, (_, i) => spring(i / 100, 0.62, 14)))).toBeGreaterThan(1.02);
    expect(Math.max(...Array.from({ length: 100 }, (_, i) => spring(i / 100, 1, 8.5)))).toBeLessThanOrEqual(1);
  });

  it("the guard only plays on a fresh landing on the home page", () => {
    expect(INTRO_GUARD).toContain('location.pathname!=="/"');
    expect(INTRO_GUARD).toContain("prefers-reduced-motion: reduce");
    expect(INTRO_GUARD).toContain("ta-intro-seen");
    // Space and the other scroll keys skip without scrolling.
    expect(INTRO_GUARD).toContain("preventDefault");
    expect(INTRO_GUARD).toContain('" "');
  });
});
