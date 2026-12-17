import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FONT_PAIRING } from "@/app/fonts/pairing";

const css = readFileSync("app/globals.css", "utf8");
const src = readFileSync("app/fonts/pairing.ts", "utf8");

describe("font pairing switch", () => {
  it("is on the owner's pick, Teko + Hind", () => {
    expect(FONT_PAIRING).toBe("teko-hind");
  });
  it("has a token block for every pairing on the bench", () => {
    const names = [...src.matchAll(/"([a-z-]+)"/g)].map((m) => m[1]).filter((n) => n !== "teko-hind");
    expect(new Set(names)).toEqual(new Set(["barlow-inter", "rozha-mukta", "ramabhadra-guntur"]));
    // Barlow + Inter are the :root defaults, so every other pairing needs its own token block.
    for (const n of [...new Set([...names, FONT_PAIRING])].filter((x) => x !== "barlow-inter")) {
      const block = css.slice(css.indexOf(`html[data-fonts="${n}"]`));
      expect(block).toMatch(/--disp:[^;]+;[\s\S]*--body:/);
    }
  });
});
