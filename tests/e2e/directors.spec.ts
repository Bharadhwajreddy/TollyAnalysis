import { expect, test, type Page } from "@playwright/test";

/** /directors: the selection rule, filters, sorts and search, all kept in the URL. */

const count = (page: Page) => page.locator(".dstat [role=status]");
const rowsOf = (page: Page) => page.locator("#dir-table tbody tr.r");
const isMobile = () => test.info().project.name === "mobile";
/** Opens the page and waits until its controls are live. */
async function open(page: Page, url = "/directors") {
  await page.goto(url);
  await expect(page.locator("#ranked[data-live]")).toBeAttached();
}
/** On phones the filters sit behind one button. */
async function filters(page: Page) {
  if (isMobile()) {
    const tg = page.getByRole("button", { name: /^Filters/ });
    if ((await tg.getAttribute("aria-expanded")) !== "true") await tg.click();
  }
  return page.locator("#dfil-p");
}

test.describe("Directors board", () => {
  test("states who is on the list, counts them, and filters by career with the URL following", async ({ page }) => {
    await open(page, "/directors");
    const board = page.locator("#ranked");
    await expect(board.locator(".dcrit")).toContainText(/Who makes the list: directors with at least 4 Telugu films since 2000 that have a box-office verdict/);
    await expect(count(page)).toHaveText(/^Showing (\d+) of \1 directors/);
    const total = Number((await count(page).innerText()).match(/of (\d+)/)![1]);
    expect(total).toBeGreaterThan(30);

    // A same-page change: no view transition, no navigation.
    await page.evaluate(() => {
      (window as unknown as { vt: number }).vt = 0;
      const o = document.startViewTransition?.bind(document);
      if (o) document.startViewTransition = ((a: never) => ((window as unknown as { vt: number }).vt++, o(a))) as typeof document.startViewTransition;
    });
    const f = await filters(page);
    await f.getByRole("radio", { name: /^Working now/ }).click();
    await expect(page).toHaveURL(/\/directors\?era=now$/);
    await expect(count(page)).toContainText(new RegExp(`^Showing \\d+ of ${total} directors · numbers are places in the full table`));
    const shown = Number((await count(page).innerText()).match(/Showing (\d+)/)![1]);
    expect(shown).toBeLessThan(total);
    await expect(rowsOf(page)).toHaveCount(shown);
    expect(await page.evaluate(() => (window as unknown as { vt: number }).vt)).toBe(0);
    await expect(page.getByRole("list", { name: "Filters on" })).toContainText("Working now");

    // Back and forward step through the views.
    await page.goBack();
    await expect(page).toHaveURL(/\/directors$/);
    await expect(count(page)).toHaveText(new RegExp(`^Showing ${total} of ${total}`));
    await page.goForward();
    await expect(page).toHaveURL(/era=now/);
    await expect(rowsOf(page)).toHaveCount(shown);
  });

  test("sorts: the value column follows, ranks are competition ranks, and name sorts A to Z", async ({ page }) => {
    await open(page, "/directors");
    const sorts = page.getByRole("radiogroup", { name: "Rank by" });
    await sorts.getByRole("radio", { name: "Box office" }).click();
    await expect(page).toHaveURL(/sort=gross/);
    await expect(page.locator("#dir-h")).toHaveText("Ranked by box office");
    await expect(page.locator("#dir-table thead th").last()).toHaveText("Box office");
    await expect(page.locator("#dir-table thead th").last()).toHaveAttribute("aria-sort", "descending");
    const first = rowsOf(page).first();
    await expect(first).toContainText("S. S. Rajamouli");
    await expect(first.locator(".valcol strong")).toHaveText(/^₹[\d,]+ cr$/);
    // Directors with too few box-office figures go last, without a rank.
    await page.getByRole("button", { name: /Show all/ }).click();
    await expect(rowsOf(page).last().locator("td.pos .pn")).toHaveText("–");

    const more = page.getByLabel("More sorts");
    await more.selectOption("score");
    await expect(page).toHaveURL(/sort=score/);
    const ranks = await rowsOf(page).locator("td.pos .pn").allInnerTexts();
    const nums = ranks.filter((r) => r !== "–").map(Number);
    // Competition ranking: never decreasing, and a tie skips the places it shares.
    nums.forEach((n, i) => i && expect(n).toBeGreaterThanOrEqual(nums[i - 1]));
    nums.forEach((n, i) => i && n !== nums[i - 1] && expect(n).toBe(i + 1));

    await more.selectOption("name");
    await expect(page.locator("#dir-h")).toHaveText("A to Z");
    await expect(count(page)).toContainText("# is his place on the Director Index");
    const all = await rowsOf(page).evaluateAll((trs) => trs.map((tr) => tr.querySelector(".who .nmlink")?.textContent ?? ""));
    expect(all).toEqual([...all].sort((a, b) => a.localeCompare(b)));
  });

  test("the Director Index is the default, with a podium, a films filter and a way back to the top", async ({ page }) => {
    await open(page, "/directors");
    await expect(page.locator("#dir-h")).toHaveText("Ranked by Director Index");
    await expect(page.locator("#dir-table thead th").last()).toHaveText("Score");
    // No duplicate hit rate column when it is not the sort.
    await expect(page.locator("#dir-table thead th.c-rate")).toHaveCount(1);
    await page.getByRole("radiogroup", { name: "Rank by" }).getByRole("radio", { name: "Hit %" }).click();
    await expect(page.locator("#dir-table thead th.c-rate")).toBeHidden();
    await expect(page.locator("#dir-table thead th").last()).toHaveText(/Hit/);

    const podium = page.getByRole("list", { name: "Top three directors" });
    await expect(podium.getByRole("listitem")).toHaveCount(3);
    await expect(podium.getByRole("link").first()).toHaveAttribute("aria-label", /^(Joint )?No\. \d: .+, Director Index \d+\.\d$/);

    await open(page, "/directors");
    const films = page.getByRole("radiogroup", { name: "Films directed" });
    const total = Number((await count(page).innerText()).match(/of (\d+)/)![1]);
    await films.getByRole("radio", { name: /^10\+/ }).click();
    await expect(page).toHaveURL(/films=10/);
    const shown = Number((await count(page).innerText()).match(/Showing (\d+)/)![1]);
    expect(shown).toBeLessThan(total);
    expect(shown).toBeGreaterThan(0);

    await open(page, "/directors");
    await page.getByRole("button", { name: /Show all/ }).click();
    const back = page.getByRole("button", { name: "Back to top 20" });
    await expect(back).toBeVisible();
    await back.click();
    await expect(rowsOf(page)).toHaveCount(20);
    await expect(page.locator("#dir-h")).toBeInViewport();
  });

  test("a shared link opens the same view; chips remove one filter, Clear all removes them all", async ({ page }) => {
    await open(page, "/directors?hero=jr-ntr&bb=1&sort=bb");
    await expect(page.locator("#dir-h")).toHaveText("Ranked by blockbusters");
    const chips = page.getByRole("list", { name: "Filters on" });
    await expect(chips).toContainText("With Jr NTR");
    await expect(chips).toContainText("Has a blockbuster");
    const bbs = (await rowsOf(page).locator(".valcol strong").allInnerTexts()).map(Number);
    expect(bbs.length).toBeGreaterThan(1);
    bbs.forEach((n, i) => i && expect(n).toBeLessThanOrEqual(bbs[i - 1]));
    for (const r of await rowsOf(page).all()) await expect(r.locator(".dwith")).toHaveText(/^With Jr NTR: \d+ films?, \d+ hits?$/);
    const f = await filters(page);
    await expect(f.getByLabel("Worked with")).toHaveValue("jr-ntr");
    await expect(f.getByRole("button", { name: /Has a blockbuster/ })).toHaveAttribute("aria-pressed", "true");

    await chips.getByRole("button", { name: "Remove filter: Has a blockbuster" }).click();
    await expect(page).toHaveURL(/\/directors\?sort=bb&hero=jr-ntr$/);
    await open(page, "/directors?hero=jr-ntr&bb=1&sort=bb");
    await chips.getByRole("button", { name: "Clear all" }).click();
    // The sort stays: it is how you look at the list, not who is on it.
    await expect(page).toHaveURL(/\/directors\?sort=bb$/);
    await expect(chips).toHaveCount(0);
  });

  test("search keeps the URL in step, and an impossible mix gets a friendly empty state", async ({ page }) => {
    await open(page, "/directors");
    const box = page.getByRole("searchbox", { name: "Find a director" });
    await box.fill("puri");
    await expect(page).toHaveURL(/q=puri/);
    await expect(rowsOf(page)).toHaveCount(1);
    await expect(rowsOf(page).first()).toContainText("Puri Jagannadh");
    await page.getByRole("button", { name: "Clear the search" }).click();
    await expect(page).toHaveURL(/\/directors$/);

    await open(page, "/directors?q=zzzz&rate=75");
    await expect(count(page)).toHaveText(/^Showing 0 of \d+ directors/);
    await expect(page.locator("#dir-table td.empty")).toContainText("No director ticks every one of those boxes.");
    await expect(page.getByRole("button", { name: "Clear all" })).toBeVisible();
  });

  test("filters are keyboard friendly and every control is a comfortable target", async ({ page }) => {
    await open(page, "/directors");
    const f = await filters(page);
    const rate = f.getByRole("radiogroup", { name: "Hit rate" });
    await rate.getByRole("radio", { name: /^Any/ }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(rate.getByRole("radio", { name: /^75%\+/ })).toBeFocused();
    await expect(rate.getByRole("radio", { name: /^75%\+/ })).toHaveAttribute("aria-checked", "true");
    await expect(page).toHaveURL(/rate=75/);
    if (isMobile()) {
      for (const el of await f.locator("button, select").all()) {
        const b = await el.boundingBox();
        expect(b!.height).toBeGreaterThanOrEqual(44);
      }
      await expect(page.getByRole("button", { name: /^Filters/ })).toContainText("1");
    }
  });
});
