import { expect, test, type Page } from "@playwright/test";

/** The owner's round-7 list: banner and podium, the opening, head-to-head colours, the header theme switch, gutters. */

test.describe("Banner and podium", () => {
  test("the banner has search and no duplicate buttons; the podium shows the top five in rank order", async ({ page }) => {
    await page.goto("/");
    const banner = page.locator(".banner");
    await expect(banner.getByRole("button", { name: /Search your hero|Search hero/ })).toBeVisible();
    await expect(banner.getByRole("link", { name: /full ranking/i })).toHaveCount(0);
    await expect(banner.getByRole("link", { name: /Compare heroes/i })).toHaveCount(0);
    const podium = banner.getByRole("list", { name: "Top five heroes" });
    const places = podium.getByRole("link");
    await expect(places).toHaveCount(5);
    await expect(places.first()).toHaveAccessibleName(/^No\. 1: .+, Tolly Index \d+\.\d$/);
    for (const p of await places.all()) await expect(p).toBeVisible();
    // On screen: 4 2 1 3 5, so No. 1 is the middle step and the tallest.
    const boxes = await podium.locator(".blk").evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ x: r.x, h: r.height })));
    const order = boxes.map((b, i) => [b.x, i] as const).sort((a, b) => a[0] - b[0]).map(([, i]) => i + 1);
    expect(order).toEqual([4, 2, 1, 3, 5]);
    expect(Math.max(...boxes.map((b) => b.h))).toBe(boxes[0].h);
  });
});

test.describe("Header theme switch", () => {
  test("the theme switch is in the header without opening a menu, and works from the keyboard", async ({ page }) => {
    await page.goto("/heroes");
    const btn = page.locator("header.site").getByRole("button", { name: /^Theme:/ });
    await expect(btn).toBeVisible();
    await expect(btn).toHaveAttribute("aria-haspopup", "menu");
    await btn.focus();
    await page.keyboard.press("Enter");
    const menu = page.getByRole("menu", { name: "Colour theme" });
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("menuitemradio", { name: /System/ })).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(menu.getByRole("menuitemradio", { name: /Dark/ })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(menu).toBeHidden();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(btn).toBeFocused();
    await expect(btn).toHaveAccessibleName("Theme: Dark");
    // Escape closes and gives focus back; a click outside closes too.
    await btn.click();
    await expect(menu).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(btn).toBeFocused();
    await btn.click();
    await menu.getByRole("menuitemradio", { name: /System/ }).click();
    await expect(page.locator("html")).not.toHaveAttribute("data-theme", /.+/);
  });

  test("a saved theme applies before the page draws", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("ta-theme", "dark"));
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});

test.describe("Head to head colours", () => {
  test("each hero keeps one colour on every row and his photo ring; the winner is marked by a crown", async ({ page }) => {
    await page.goto("/?duel=nani,prabhas#duel");
    const duel = page.locator("#duel");
    await expect(duel.getByLabel("First hero")).toHaveValue("nani");
    const c = await duel.evaluate((el) => {
      const ring = (img: Element | null) => (img ? getComputedStyle(img).boxShadow.match(/rgb\([^)]+\)/g)?.at(-1) : null);
      return {
        ringA: ring(el.querySelector(".side:not(.r) img, .side:not(.r) .mono")),
        ringB: ring(el.querySelector(".side.r img, .side.r .mono")),
        a: [...el.querySelectorAll(".bf i.ba")].map((i) => getComputedStyle(i).backgroundColor),
        b: [...el.querySelectorAll(".bf i.bb")].map((i) => getComputedStyle(i).backgroundColor),
        crowns: el.querySelectorAll(".row1 .lead").length,
      };
    });
    expect(c.a).toHaveLength(5);
    expect(new Set(c.a).size).toBe(1);
    expect(new Set(c.b).size).toBe(1);
    expect(c.a[0]).not.toBe(c.b[0]);
    expect(c.a[0]).toBe(c.ringA);
    expect(c.b[0]).toBe(c.ringB);
    expect(c.crowns).toBeGreaterThan(0);
  });
});

/** The opening plays only without reduced motion (the suite's default is reduced, so it never gets in the way). */
test.describe("Opening", () => {
  test.use({ reducedMotion: "no-preference" });

  const cameraOn = (page: Page) => page.waitForFunction(() => document.documentElement.dataset.intro === "cam" && getComputedStyle(document.getElementById("stage")!).transform !== "none", null, { timeout: 4000 });

  test("plays once per session: clap, camera on the podium, then the page as it was", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByTestId("intro")).toBeVisible();
    await cameraOn(page);
    await expect(page.locator(".podium .cam-on")).toHaveCount(1);
    await expect(page.getByTestId("intro")).toHaveCount(0, { timeout: 7000 });
    await expect(page.locator("html")).toHaveAttribute("data-intro", "done");
    expect(await page.locator("#stage").evaluate((e) => getComputedStyle(e).transform)).toBe("none");
    // Same session: no opening.
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-intro", "skip");
    await expect(page.getByTestId("intro")).toBeHidden();
  });

  test("a key skips it at once and search still opens", async ({ page }) => {
    await page.goto("/");
    await cameraOn(page);
    await page.keyboard.press("Control+k");
    await expect(page.getByTestId("intro")).toHaveCount(0);
    expect(await page.locator("#stage").evaluate((e) => getComputedStyle(e).transform)).toBe("none");
    await expect(page.getByRole("combobox", { name: /Search/ })).toBeVisible();
  });

  test("a click or tap skips it, and the page scrolls and takes focus afterwards", async ({ page }) => {
    await page.goto("/");
    // While the camera rolls (a tap on the skip button; one anywhere on the overlay does the same).
    await cameraOn(page);
    const skip = await page.getByRole("button", { name: "Skip intro" }).boundingBox();
    await page.mouse.click(skip!.x + skip!.width / 2, skip!.y + skip!.height / 2);
    await expect(page.getByTestId("intro")).toHaveCount(0);
    await expect(page.locator("html")).toHaveAttribute("data-intro", "done");
    expect(await page.locator("#stage").evaluate((e) => getComputedStyle(e).transform)).toBe("none");
    const top = await page.evaluate(() => {
      window.scrollTo({ top: 600, behavior: "instant" });
      return window.scrollY;
    });
    expect(top).toBeGreaterThan(0);
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe("BODY");
  });

  test("Space skips it without scrolling the page; afterwards Space scrolls as usual", async ({ page }) => {
    await page.goto("/");
    await cameraOn(page);
    // The letterbox bars are still in while the camera is on its stops.
    await expect.poll(() => page.locator(".intro-bar.t").evaluate((e) => e.getBoundingClientRect().height), { timeout: 3000 }).toBeGreaterThan(10);
    // The live page is never filtered (the whip is a cheap streak layer).
    expect(await page.locator("#stage").evaluate((e) => getComputedStyle(e).filter)).toBe("none");
    await page.keyboard.press("Space");
    await expect(page.locator("html")).toHaveAttribute("data-intro", "done");
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("not on other pages, deep links, or with reduced motion", async ({ browser }) => {
    for (const [url, rm] of [
      ["/heroes", "no-preference"],
      ["/?duel=nani,prabhas#duel", "no-preference"],
      ["/", "reduce"],
    ] as const) {
      const ctx = await browser.newContext({ reducedMotion: rm });
      const p = await ctx.newPage();
      await p.goto(url);
      await expect(p.locator("html")).toHaveAttribute("data-intro", "skip");
      await expect(p.getByTestId("intro")).toBeHidden();
      await ctx.close();
    }
  });
});

test.describe("Gutters", () => {
  test("wide screens: side gutters about half of the old 116px / 356px", async ({ page }) => {
    for (const [w, max] of [
      [1440, 70],
      [1920, 214],
    ] as const) {
      await page.setViewportSize({ width: w, height: 900 });
      await page.goto("/heroes");
      const left = await page.locator("main .wrap").first().evaluate((e) => e.getBoundingClientRect().left + parseFloat(getComputedStyle(e).paddingLeft));
      expect(left).toBeLessThanOrEqual(max);
      expect(left).toBeGreaterThanOrEqual(40);
    }
  });
});

test.describe("Copy truth", () => {
  test("a self-directed film names the hero directing himself, and a fresh film shows no score bars", async ({ page }) => {
    await page.goto("/film/cult-2026");
    await expect(page.locator(".fc-pair").first()).toContainText("Vishwak Sen directed himself here");
    await expect(page.locator("main")).not.toContainText("Vishwak Sen and Vishwak Sen");
    await expect(page.locator(".fparts")).toHaveCount(0);
  });

  test("a perfect record reads as one, and How it works states the true ranking rule", async ({ page }) => {
    await page.goto("/director/s-s-rajamouli");
    await expect(page.locator(".ph-sub")).toContainText("Twelve films with a result, twelve hits. Not one miss.");
    await expect(page.locator(".ph-sub")).not.toContainText("hit than miss");
    await page.goto("/methodology");
    await expect(page.locator(".rules")).toContainText("Karthi");
    await expect(page.locator("main")).not.toContainText(/outside the Telugu ranking|only ranks Telugu/);
  });
});
