import { expect, test } from "@playwright/test";

/** Round 16: back-to-top pill, director sorts on home, podiums, Your top 3, Friday extras, the sweet spot. */

test.describe("Home lists fold back", () => {
  test("after Show all, a docked Back to top 5 folds the leaderboard and brings its heading back", async ({ page }) => {
    await page.goto("/");
    const index = page.locator("#index");
    const rows = index.locator("#ix-table tbody tr.r");
    await index.getByRole("button", { name: "Show the top 10" }).click();
    await index.getByRole("button", { name: /Show all \d+/ }).click();
    expect(await rows.count()).toBeGreaterThan(40);
    await rows.nth(30).scrollIntoViewIfNeeded();
    const back = index.getByRole("button", { name: "Back to top 5" });
    await expect(back).toBeInViewport();
    await back.click();
    await expect(rows).toHaveCount(5);
    await expect(index.locator("h2")).toBeInViewport();
    await expect(index.locator("h2")).toBeFocused();
  });

  test("home directors sort like the heroes, with a name bar and the same fold back", async ({ page }) => {
    await page.goto("/");
    const dirs = page.locator("#directors");
    const sorts = dirs.getByRole("radiogroup", { name: "Rank directors by" });
    await expect(sorts.getByRole("radio", { name: "Director Index" })).toHaveAttribute("aria-checked", "true");
    await expect(dirs.locator("#dir-valh")).toHaveText("Score");
    await expect(dirs.locator("tbody tr.r .nbar").first()).toBeAttached();
    await sorts.getByRole("radio", { name: "Box office" }).click();
    await expect(dirs.locator("tbody tr.r").first()).toContainText("S. S. Rajamouli");
    await expect(dirs.locator("tbody tr.r").first().locator(".scorev strong")).toContainText("₹");
    await dirs.getByRole("button", { name: "Show the top 10" }).click();
    await dirs.getByRole("button", { name: /Show all \d+/ }).click();
    await dirs.getByRole("button", { name: "Back to top 5" }).click();
    await expect(dirs.locator("tbody tr.r")).toHaveCount(5);
  });

  test("the scatter has a green sweet spot in both modes", async ({ page }) => {
    await page.goto("/");
    const spot = page.locator("#pareto").getByTestId("sweet-spot");
    await expect(spot).toBeAttached();
    const box = await spot.boundingBox();
    const chart = await page.locator("#pareto .pbox").boundingBox();
    expect(box!.x + box!.width).toBeCloseTo(chart!.x + chart!.width, 0);
    expect(box!.y).toBeCloseTo(chart!.y, 0);
  });
});

test.describe("Podiums", () => {
  test("/heroes opens on a 1-2-3 podium with photos", async ({ page }) => {
    await page.goto("/heroes");
    const podium = page.getByRole("list", { name: "Top three heroes" });
    await expect(podium.getByRole("listitem")).toHaveCount(3);
    await expect(podium.locator(".p1 a")).toHaveAttribute("href", "/hero/allu-arjun");
    await expect(podium.locator("img").first()).toHaveAttribute("src", /\/heroes\//);
  });
});

test.describe("Your top 3", () => {
  test("pick three, lock them, see the fans' pick, change them later", async ({ page }) => {
    await page.goto("/heroes");
    const box = page.locator("#fans-pick");
    await expect(box.getByRole("heading", { name: "Your top 3" })).toBeVisible();
    // No results before you vote.
    await expect(box.locator(".ft-bars")).toHaveCount(0);
    const go = box.getByRole("button", { name: "Lock my top 3" });
    await expect(go).toBeDisabled();
    await box.getByLabel("1st pick").selectOption("prabhas");
    await box.getByLabel("2nd pick").selectOption("nani");
    // A hero picked once is off the other lists.
    await expect(box.getByLabel("3rd pick").locator('option[value="prabhas"]')).toHaveAttribute("disabled", "");
    await box.getByLabel("3rd pick").selectOption("jr-ntr");
    await go.click();
    const bars = box.getByRole("list", { name: "Fans’ pick" });
    await expect(bars).toBeVisible();
    await expect(bars.locator("li[data-mine]")).toHaveCount(3);
    await expect(box.getByRole("list", { name: "Your top 3" })).toContainText("Prabhas");
    await expect(box.locator(".ft-temp")).toContainText("Practice round");

    // One ballot per browser: it comes back on reload, and changing it replaces it.
    await page.reload();
    await expect(box.getByRole("list", { name: "Your top 3" })).toContainText("Nani");
    await box.getByRole("button", { name: "Change my picks" }).click();
    await box.getByLabel("1st pick").selectOption("mahesh-babu");
    await box.getByRole("button", { name: "Update my top 3" }).click();
    await expect(box.getByRole("list", { name: "Your top 3" }).locator("li").first()).toContainText("Mahesh Babu");

    // The home card shows the same vote.
    await page.goto("/");
    const home = page.locator("#fans-home");
    await expect(home.getByRole("list", { name: "Your top 3" })).toContainText("Mahesh Babu");
    await expect(home.getByRole("link", { name: /Full fans/ })).toHaveAttribute("href", "/heroes#fans-pick");
  });
});

test.describe("Friday extras", () => {
  test("this week's films carry a hit or flop call, and last week crowns a winner when totals exist", async ({ page }) => {
    await page.goto("/friday");
    const cards = page.locator("#this-friday").getByTestId("friday-film");
    if (await cards.count()) await expect(page.locator("#this-friday .poll").first()).toBeAttached();
    const totals = await page.locator("#last-friday .fh-money dd b").count();
    if (totals) {
      const win = page.getByTestId("week-winner");
      await expect(win).toContainText("Week’s winner");
      await expect(win).toContainText(/₹[\d,.]+ cr/);
    }
    const charts = page.getByTestId("day-chart");
    if (await charts.count()) await expect(charts.first().locator("svg")).toHaveAttribute("aria-label", / collections, from ₹[\d,.]+ cr to ₹[\d,.]+ cr in \d+ reports$/);
  });
});
