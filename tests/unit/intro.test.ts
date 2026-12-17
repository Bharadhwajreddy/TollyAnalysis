import { describe, expect, it } from "vitest";
import * as intro from "@/lib/intro";
import { INTRO_GUARD, INTRO_MS } from "@/lib/intro";

describe("the opening (lib/intro)", () => {
  it("is the clapperboard alone: short, with no camera move on the podium", () => {
    expect(INTRO_MS).toBeLessThanOrEqual(2600);
    expect("cameraPath" in intro).toBe(false);
    expect(INTRO_GUARD).not.toContain("cam");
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
