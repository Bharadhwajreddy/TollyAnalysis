import { expect, test } from "@playwright/test";

/** The Friday hub (/friday): this week, last week with sourced collections, the next four Fridays, and its links. */

test.describe("Friday hub", () => {
  test("renders this Friday, last Friday, the next four Fridays and the update stamp", async ({ page }) => {
    await page.goto("/friday");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Friday at the box office/i);
    await expect(page.locator("#this-friday").getByRole("heading", { name: "Opening this week" })).toBeVisible();
    await expect(page.locator("#last-friday").getByRole("heading", { name: /last week/i })).toBeVisible();
    await expect(page.locator("#upcoming .fh-upw")).toHaveCount(4);
    await expect(page.getByTestId("friday-stamp")).toContainText(/Last updated \d{1,2} [A-Z][a-z]{2} \d{4}/);
    // No horizontal scroll at any width.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("every number carries a source link, and the recovery bar is a labelled meter", async ({ page }) => {
    await page.goto("/friday");
    const cards = page.getByTestId("friday-film");
    expect(await cards.count()).toBeGreaterThan(0);
    // Each shown amount sits next to its source.
    const unsourced = await page.locator(".fh-money dd").evaluateAll((dds) => dds.filter((dd) => dd.querySelector("b") && !dd.querySelector(".fh-src")).length);
    expect(unsourced).toBe(0);
    for (const a of await page.locator(".fh-src a[target=_blank]").all()) await expect(a).toHaveAttribute("href", /^https:\/\//);
    const meters = page.getByRole("meter");
    if (await meters.count()) {
      const m = meters.first();
      await expect(m).toHaveAttribute("aria-valuenow", /^\d+(\.\d+)?$/);
      await expect(m).toHaveAttribute("aria-valuetext", /% of the (budget|trade’s break-even)/);
    }
  });

  test("the day-by-day table opens from the keyboard", async ({ page }) => {
    await page.goto("/friday");
    const summary = page.locator(".fh-days > summary").first();
    test.skip((await summary.count()) === 0, "no film has day-wise reports in this build");
    await summary.focus();
    await page.keyboard.press("Enter");
    const table = page.locator(".fh-days[open] table").first();
    await expect(table).toBeVisible();
    await expect(table.getByRole("columnheader", { name: "Total so far" })).toBeVisible();
  });

  test("its internal links all open a real page", async ({ page, request }) => {
    await page.goto("/friday");
    const hrefs = await page.locator(".fh a[href^='/']").evaluateAll((as) => [...new Set(as.map((a) => (a as HTMLAnchorElement).getAttribute("href") as string))]);
    expect(hrefs.length).toBeGreaterThan(0);
    for (const h of hrefs) {
      const res = await request.get(h);
      expect(res.status(), h).toBe(200);
    }
  });

  test("the home page's Every Friday card links to the hub", async ({ page }) => {
    await page.goto("/");
    const link = page.locator("#coming").getByRole("link", { name: /Friday hub/ });
    await expect(link).toHaveAttribute("href", "/friday");
    await link.click();
    await expect(page).toHaveURL(/\/friday$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/Friday/i);
  });

  test("the header links to the hub", async ({ page, isMobile }) => {
    await page.goto("/heroes");
    if (isMobile) {
      await page.locator("header.site").getByRole("button", { name: /menu/i }).click();
      await page.locator("#msheet").getByRole("link", { name: /Friday hub/ }).click();
    } else {
      await page.locator("header.site").getByRole("link", { name: "Friday", exact: true }).click();
    }
    await expect(page).toHaveURL(/\/friday$/);
  });
});
