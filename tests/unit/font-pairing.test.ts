import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FONT_PAIRING } from "@/app/fonts/pairing";

const css = readFileSync("app/globals.css", "utf8");
const src = readFileSync("app/fonts/pairing.ts", "utf8");

describe("font pairing switch", () => {
  it("keeps today's Barlow + Inter until the owner switches", () => {
    expect(FONT_PAIRING).toBe("barlow-inter");
  });
  it("has a token block for every pairing on the bench", () => {
    const names = [...src.matchAll(/"([a-z-]+)"/g)].map((m) => m[1]).filter((n) => n !== "barlow-inter");
    expect(new Set(names)).toEqual(new Set(["teko-hind", "rozha-mukta", "ramabhadra-guntur"]));
    for (const n of names) {
      const block = css.slice(css.indexOf(`html[data-fonts="${n}"]`));
      expect(block).toMatch(/--disp:[^;]+;[\s\S]*--body:/);
    }
  });
});
