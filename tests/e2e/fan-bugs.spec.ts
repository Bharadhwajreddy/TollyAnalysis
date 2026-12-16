import { expect, test } from "@playwright/test";

/** Fixes from the fan test (docs/design/FAN-VERDICT-1.md): duel switching, nickname search, the phone scatter. */

test.describe("Head to head under rapid switching", () => {
  test.use({ reducedMotion: "no-preference" });

  test("quick picks while numbers are still counting end on the right hero's numbers", async ({ page }) => {
    await page.goto("/#duel");
    const duel = page.locator("#duel");
    const a = duel.getByLabel("First hero");
    const b = duel.getByLabel("Second hero");
    await expect(a).toBeEnabled();
    // Switch both menus back and forth faster than a count lasts.
    for (const [x, y] of [
      ["prabhas", "mahesh-babu"],
      ["ram-charan", "mahesh-babu"],
      ["ram-charan", "nani"],
      ["allu-arjun", "nani"],
      ["ram-charan", "mahesh-babu"],
    ]) {
      await a.selectOption(x);
      await b.selectOption(y);
      await page.waitForTimeout(40);
    }
    await page.waitForTimeout(1200);
    // Every number on the card ends on React's own value for the heroes now picked.
    const off = await duel.evaluate((el) => [...el.querySelectorAll<HTMLElement>("[data-tw]")].filter((n) => n.textContent !== n.dataset.tw).map((n) => `${n.textContent} ≠ ${n.dataset.tw}`));
    expect(off).toEqual([]);
    await expect(duel.getByRole("list", { name: "Ram Charan against Mahesh Babu, factor by factor" })).toBeVisible();
  });
});

test.describe("Search knows fan nicknames", () => {
  test("“tarak” opens on Jr NTR and “og” on They Call Him OG", async ({ page }) => {
    await page.goto("/heroes");
    await page.keyboard.press("/");
    const input = page.getByRole("combobox", { name: "Search heroes, directors and films" });
    await input.fill("tarak");
    const first = page.getByRole("listbox", { name: "Results" }).getByRole("option").first();
    await expect(first).toContainText("Jr NTR");
    await input.fill("og");
    await expect(first).toContainText("They Call Him OG");
    await expect(page.getByRole("listbox", { name: "Results" })).not.toContainText("Yogi");
  });
});

test.describe("Scatter on a phone", () => {
  test("faces shrink to dots, the top five keep faces and names, and you can spot your own hero", async ({ page, isMobile }) => {
    test.skip(!isMobile, "phone layout only");
    await page.goto("/#pareto");
    const box = page.locator("#pareto .pbox");
    await expect(box).toBeVisible();
    const sizes = await box.locator(".pdot:not([data-top])").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
    expect(sizes.length).toBeGreaterThan(20);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(14);
    await expect(box.locator(".pdot[data-top] .lab").first()).toBeVisible();
    await page.locator("#pareto").getByLabel("Spot your hero").selectOption("ram-charan");
    const charan = box.locator('.pdot[data-s="ram-charan"]');
    await expect(charan).toHaveClass(/\bpin\b/);
    await expect(charan.locator(".lab")).toBeVisible();
    await expect(charan.locator(".lab")).toHaveText("Ram Charan");
  });
});
