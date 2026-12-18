import { expect, test, type Page } from "@playwright/test";

/** UX review: things a fan landing on a phone tripped over, each pinned so it stays fixed. */

/** Text boxes of two elements overlap (by more than a couple of pixels). */
async function overlaps(page: Page, a: string, b: string) {
  const [ra, rb] = await Promise.all([page.locator(a).first().boundingBox(), page.locator(b).first().boundingBox()]);
  if (!ra || !rb) return false;
  const ox = Math.min(ra.x + ra.width, rb.x + rb.width) - Math.max(ra.x, rb.x);
  const oy = Math.min(ra.y + ra.height, rb.y + rb.height) - Math.max(ra.y, rb.y);
  return ox > 2 && oy > 2;
}

test.describe("Heroes search box", () => {
  test("finds heroes by the nicknames fans type", async ({ page }) => {
    await page.goto("/heroes");
    const box = page.getByRole("searchbox", { name: "Find a hero" });
    await box.fill("chiru");
    await expect(page.locator("#ix-table tbody tr.r")).toHaveCount(1);
    await expect(page.locator("#ix-table tbody tr.r").first()).toContainText("Chiranjeevi");
    await box.fill("bunny");
    await expect(page.locator("#ix-table tbody tr.r").first()).toContainText("Allu Arjun");
    await box.fill("tarak");
    await expect(page.locator("#ix-table tbody tr.r", { hasText: "Jr NTR" })).toHaveCount(1);
  });
});

test.describe("Sort survives the back button", () => {
  test("leaderboard sorted by Hit % is still sorted by Hit % after opening a hero and coming back", async ({ page, isMobile }) => {
    test.skip(isMobile, "on touch the name opens the row; the link sits in the panel");
    await page.goto("/heroes");
    const sorts = page.locator("#ix-sort");
    await sorts.getByRole("radio", { name: "Hit %" }).click();
    await expect(page).toHaveURL(/\?sort=rate/);
    const first = await page.locator("#ix-table tbody tr.r").first().getAttribute("data-s");
    await page.locator("#ix-table tbody a.nmlink").nth(2).click();
    await expect(page).toHaveURL(/\/hero\//);
    await page.goBack();
    await expect(sorts.getByRole("radio", { name: "Hit %" })).toHaveAttribute("aria-checked", "true");
    await expect(page.locator("#ix-table tbody tr.r").first()).toHaveAttribute("data-s", first!);
  });

  test("a shared /heroes?sort= link opens sorted that way", async ({ page }) => {
    await page.goto("/heroes?sort=hits");
    await expect(page.locator("#ix-sort").getByRole("radio", { name: "Hits" })).toHaveAttribute("aria-checked", "true");
  });
});

test.describe("Film page money", () => {
  test("gross and budget ranges never run into each other", async ({ page }) => {
    await page.goto("/film/pushpa-2-the-rule-2024");
    expect(await overlaps(page, ".fnum > div:nth-child(1) strong", ".fnum > div:nth-child(2) strong")).toBe(false);
    expect(await overlaps(page, ".fnum > div:nth-child(2) strong", ".fnum > div:nth-child(3) strong")).toBe(false);
  });
});

test.describe("Friday hub", () => {
  test("a released film with no numbers gets one line, not three empty boxes", async ({ page }) => {
    await page.goto("/friday");
    for (const card of await page.getByTestId("friday-film").all()) {
      if ((await card.getByTestId("no-numbers").count()) === 0) continue;
      await expect(card.locator(".fh-money")).toHaveCount(0);
      await expect(card.getByText("Not reported")).toHaveCount(0);
    }
    // Wherever the Budget box says Not reported, the card does not say it a second time.
    for (const card of await page.getByTestId("friday-film").all()) {
      const noBudget = await card.locator(".fh-money div", { hasText: "Budget" }).locator(".fh-none").count();
      if (noBudget) await expect(card.getByText("Budget still a secret")).toHaveCount(0);
    }
  });
});

test.describe("Calls", () => {
  test("before the first call the heading is not repeated under itself", async ({ page }) => {
    await page.goto("/calls");
    const me = page.locator(".cg-me");
    await expect(me.getByRole("heading", { level: 2 })).toBeVisible();
    const h = (await me.getByRole("heading", { level: 2 }).innerText()).trim().toLowerCase();
    const line = (await me.getByTestId("calls-line").innerText()).trim().toLowerCase();
    expect(line).not.toBe(h);
  });
});
