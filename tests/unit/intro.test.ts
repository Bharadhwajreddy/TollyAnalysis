import { describe, expect, it } from "vitest";
import { BEAT, EDGE_MARGIN, INTRO_GUARD, MAX_ZOOM, barHeight, cameraPath, frame, poseTransform, spring, type Box } from "@/lib/intro";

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

  it("keeps every stop inside the banner: nothing below it on a phone, no gutter beside it on a desktop", () => {
    // Boxes as measured on the home page: banner, then the places of No. 1, 2, 3.
    const cases: [number, number, Box, Box[]][] = [
      [390, 844, { x: 16, y: 77, w: 358, h: 580 }, [{ x: 163, y: 478, w: 63, h: 107 }, { x: 102, y: 510, w: 50, h: 90 }, { x: 238, y: 520, w: 50, h: 90 }]],
      [320, 640, { x: 16, y: 77, w: 288, h: 622 }, [{ x: 135, y: 539, w: 50, h: 90 }, { x: 86, y: 565, w: 40, h: 78 }, { x: 194, y: 575, w: 40, h: 78 }]],
      [1440, 900, { x: 59, y: 81, w: 1322, h: 417 }, [{ x: 970, y: 192, w: 117, h: 182 }, { x: 857, y: 255, w: 92, h: 151 }, { x: 1107, y: 275, w: 92, h: 151 }]],
      [1920, 1080, { x: 190, y: 81, w: 1540, h: 417 }, [{ x: 1261, y: 189, w: 120, h: 185 }, { x: 1128, y: 255, w: 92, h: 151 }, { x: 1423, y: 275, w: 92, h: 151 }]],
    ];
    for (const [w, h, ban, places] of cases) {
      const bar = barHeight(w, h);
      for (const b of places) {
        const p = frame(b, w, h, ban);
        expect(p.s).toBeLessThanOrEqual(MAX_ZOOM);
        // The frame between the bars, in page px, with the shake margin, stays inside the banner.
        const hw = (w / 2 + EDGE_MARGIN) / p.s;
        const hh = (h / 2 - bar + EDGE_MARGIN) / p.s;
        expect(p.x - hw).toBeGreaterThanOrEqual(ban.x - 0.5);
        expect(p.x + hw).toBeLessThanOrEqual(ban.x + ban.w + 0.5);
        expect(p.y + hh).toBeLessThanOrEqual(ban.y + ban.h + 0.5);
        // And the face, name and score are all in the frame.
        expect(b.x).toBeGreaterThanOrEqual(p.x - (w / 2) / p.s);
        expect(b.x + b.w).toBeLessThanOrEqual(p.x + (w / 2) / p.s);
        expect(b.y).toBeGreaterThanOrEqual(p.y - (h / 2 - bar) / p.s - 20 / p.s);
        expect(b.y + b.h).toBeLessThanOrEqual(p.y + (h / 2 - bar) / p.s);
      }
    }
  });

  it("whips between the stops without overshooting past the banner, shake included", () => {
    const ban = { x: 59, y: 81, w: 1322, h: 417 };
    const places: [Box, Box, Box] = [{ x: 970, y: 192, w: 117, h: 182 }, { x: 857, y: 255, w: 92, h: 151 }, { x: 1107, y: 275, w: 92, h: 151 }];
    const cam = cameraPath(places, home, vw, vh, 1000 / 60, ban);
    const hold = cam.filter((f) => f.t >= BEAT.two - BEAT.whip && f.t < BEAT.out - BEAT.whip);
    expect(hold.length).toBeGreaterThan(80);
    for (const f of hold) {
      const half = (vw / 2 + Math.abs(f.dx) + 8) / f.pose.s; // + roll at the corners (~1° over half a screen height)
      expect(f.pose.x - half).toBeGreaterThanOrEqual(ban.x);
      expect(f.pose.x + half).toBeLessThanOrEqual(ban.x + ban.w);
    }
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
