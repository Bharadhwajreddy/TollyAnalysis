import { expect, test } from "@playwright/test";
import { stripNames, voiceProblems } from "../voice-rules";

/**
 * The owner's copy rule on the rendered site (docs/design/VOICE.md): no semicolons, no em dashes, no spaced en dash
 * outside a number range, no dramatic "...", none of the banned AI ticks. Film titles, people's names and text quoted
 * from a source keep their own spelling and are left out of the check.
 */
const PAGES = [
  "/",
  "/heroes",
  "/directors",
  "/compare",
  "/friday",
  "/calls",
  "/releases",
  "/films",
  "/methodology",
  "/annexure",
  "/annexure/sources",
  "/careers",
  "/contact",
  "/privacy",
  "/terms",
  "/this-page-does-not-exist",
  "/hero/chiranjeevi",
  "/hero/vishwak-sen",
  "/director/s-s-rajamouli",
  "/director/trivikram-srinivas",
  "/film/baahubali-2-the-conclusion-2017",
  "/film/andhrawala-2004",
  "/film/narappa-2021",
  "/film/cult-2026",
];

test.describe("voice lint", () => {
  for (const path of PAGES) {
    test(`copy on ${path} follows the voice rule`, async ({ page }) => {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(path.includes("does-not-exist") ? 404 : 200);
      const text = await page.evaluate(() => {
        // Quoted source text keeps the source's words, so it is hidden while the copy is read.
        const quotes = [...document.querySelectorAll<HTMLElement>("[data-quote], blockquote")];
        quotes.forEach((q) => q.style.setProperty("display", "none", "important"));
        const parts = [...document.querySelectorAll<HTMLElement>("header, main, footer")].map((el) => el.innerText);
        quotes.forEach((q) => q.style.removeProperty("display"));
        return parts.join("\n");
      });
      expect(text.length, path).toBeGreaterThan(40);
      const bad = text
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean)
        .flatMap((l) => voiceProblems(stripNames(l)).map((p) => `${p} :: ${l.slice(0, 200)}`));
      expect([...new Set(bad)], path).toEqual([]);
    });
  }
});
