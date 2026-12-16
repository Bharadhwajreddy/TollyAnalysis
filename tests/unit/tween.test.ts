import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { tweenText } from "@/components/home2/util";

/** A fake element and a hand-cranked animation clock, so a count can be stepped frame by frame. */
let frames: FrameRequestCallback[] = [];
let now = 0;
const tick = (ms: number) => {
  now += ms;
  const run = frames;
  frames = [];
  run.forEach((f) => f(now));
};
const settle = () => {
  for (let i = 0; i < 100 && frames.length; i++) tick(50);
};
const el = () => ({ textContent: "" }) as unknown as HTMLElement;

beforeEach(() => {
  frames = [];
  now = 0;
  vi.stubGlobal("window", { matchMedia: () => ({ matches: false }) });
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => frames.push(f));
  vi.stubGlobal("performance", { now: () => now });
});
afterEach(() => vi.unstubAllGlobals());

describe("count-up under rapid switching (head to head)", () => {
  it("counts to the target", () => {
    const n = el();
    tweenText(n, "65.1", "74.4");
    tick(100);
    expect(Number(n.textContent)).toBeGreaterThan(65.1);
    settle();
    expect(n.textContent).toBe("65.1");
  });

  it("a later call with nothing to animate still cancels the running count", () => {
    const n = el();
    tweenText(n, "74.4", "65.1"); // first pick starts counting up to 74.4
    tick(50);
    tweenText(n, "—", "74.4"); // second pick has no number: shown at once
    settle();
    expect(n.textContent).toBe("—");
  });

  it("a later call to the same number cancels the old count too", () => {
    const n = el();
    tweenText(n, "74.4", "65.1");
    tick(50);
    tweenText(n, "65.1", "65.1");
    settle();
    expect(n.textContent).toBe("65.1");
  });

  it("stops when React writes a newer value mid-count", () => {
    const n = el();
    tweenText(n, "74.4", "65.1");
    tick(50);
    n.textContent = "70.0"; // React commits a newer value without a new count
    settle();
    expect(n.textContent).toBe("70.0");
  });
});
