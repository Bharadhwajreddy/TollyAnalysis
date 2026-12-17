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

/** Words a screen reader or a hover reads out: aria-labels, tooltips, placeholders and menu options. */
const ATTR_PAGES = ["/", "/heroes", "/directors", "/friday", "/calls", "/methodology"];

test.describe("voice lint, labels and tooltips", () => {
  for (const path of ATTR_PAGES) {
    test(`labels on ${path} follow the voice rule`, async ({ page }) => {
      await page.goto(path);
      const words = await page.evaluate(() => {
        const out: string[] = [];
        for (const el of document.querySelectorAll<HTMLElement>("header, main, footer")) {
          for (const n of el.querySelectorAll<HTMLElement>("[aria-label], [title], [placeholder]")) {
            if (n.closest("[data-quote], blockquote")) continue;
            for (const a of ["aria-label", "title", "placeholder"]) {
              const v = n.getAttribute(a);
              if (v) out.push(v);
            }
          }
          for (const o of el.querySelectorAll("option, svg title")) if (o.textContent) out.push(o.textContent);
        }
        return out;
      });
      expect(words.length, path).toBeGreaterThan(0);
      const bad = words.map((l) => l.trim()).filter(Boolean).flatMap((l) => voiceProblems(stripNames(l)).map((p) => `${p} :: ${l.slice(0, 200)}`));
      expect([...new Set(bad)], path).toEqual([]);
    });
  }
});

test.describe("voice lint, sections that need a state or an anchor", () => {
  test("the recipe sections on /methodology (#formula, #director-index)", async ({ page }) => {
    await page.goto("/methodology#formula");
    for (const id of ["#formula", "#director-index"]) {
      const text = await page.locator(id).innerText();
      expect(text.length, id).toBeGreaterThan(200);
      const bad = text.split("\n").map((l) => l.trim()).filter(Boolean).flatMap((l) => voiceProblems(stripNames(l)));
      expect(bad, id).toEqual([]);
    }
  });

  // Your top 3 after a vote, for one voter and for many. The ballot is served by a stub, so no real vote is cast.
  for (const voters of [1, 12]) {
    test(`Your top 3 on /heroes after a vote (${voters} ${voters === 1 ? "voter" : "voters"})`, async ({ page }) => {
      await page.route("**/api/user-ranking", (r) =>
        r.request().method() === "GET"
          ? r.fulfill({
              json: {
                voted: true,
                voters,
                mine: ["prabhas", "nani", "jr-ntr"],
                persistent: false,
                results: [
                  { slug: "prabhas", points: 3, first: 1, second: 0, third: 0 },
                  { slug: "nani", points: 2, first: 0, second: 1, third: 0 },
                  { slug: "jr-ntr", points: 1, first: 0, second: 0, third: 1 },
                ],
              },
            })
          : r.continue(),
      );
      await page.goto("/heroes#fans-pick");
      const box = page.locator("#fans-pick");
      await expect(box.getByRole("list", { name: "Fans’ pick" })).toBeVisible();
      const text = await box.innerText();
      const bad = text.split("\n").map((l) => l.trim()).filter(Boolean).flatMap((l) => voiceProblems(stripNames(l)).map((p) => `${p} :: ${l}`));
      expect(bad).toEqual([]);
    });
  }
});
