import { expect, test, type Page } from "@playwright/test";

/** Page-to-page motion (app/motion.css, components/layout/motion-keeper.tsx) and the smaller transitions around it. */

const isMobile = () => test.info().project.name === "mobile";

type Vt = { band: string; parts: number; vt: string | undefined; face: string };
/** Records, at the moment each view transition starts, what the old page's band is called. */
async function watchTransitions(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { vts: Vt[] };
    w.vts = [];
    const o = document.startViewTransition?.bind(document);
    if (!o) return;
    document.startViewTransition = ((a: never) => {
      const band = document.querySelector(".banner, .pband, .phead:not(.lite), .hband");
      w.vts.push({
        band: band ? getComputedStyle(band).viewTransitionName : "",
        parts: band ? [...band.children].filter((c) => getComputedStyle(c).viewTransitionName !== "none").length : 0,
        vt: document.documentElement.dataset.vt,
        face: [...document.querySelectorAll(".ph-aside .pod img, img.ph-face")].map((i) => getComputedStyle(i).viewTransitionName).join(" "),
      });
      return o(a);
    }) as typeof document.startViewTransition;
  });
}
const transitions = (page: Page) => page.evaluate(() => (window as unknown as { vts: Vt[] }).vts);

/** Opens a page and waits until its clicks are answered (the motion layer is listening). */
async function open(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator("html[data-motion='on']")).toBeAttached();
}

/** Goes to /directors the way a reader would: the header tab, or the menu sheet on a phone. */
async function toDirectors(page: Page) {
  if (isMobile()) {
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.locator("#msheet a[href='/directors']").click();
  } else await page.locator("header.site nav.nav a[href='/directors']").click();
  await expect(page).toHaveURL(/\/directors$/);
  await expect(page.locator("h1")).toContainText(/Who makes/i);
}

test.describe("Page to page", () => {
  test.use({ reducedMotion: "no-preference" });

  test("heroes to directors from the top: the band stays and reshapes, its words swap, and the state clears after", async ({ page }) => {
    await open(page, "/heroes");
    await watchTransitions(page);
    await toDirectors(page);
    const vts = await transitions(page);
    test.skip(!vts.length, "this browser has no view transitions");
    expect(vts[0]).toMatchObject({ band: "band", vt: "top" });
    expect(vts[0].parts).toBeGreaterThan(0);
    // Once the new page has played in, nothing is left named or pending.
    await expect(page.locator("html")).not.toHaveAttribute("data-vt", /.*/, { timeout: 3000 });
    await expect(page.locator("html")).not.toHaveAttribute("data-pending", /.*/, { timeout: 3000 });
    expect(await page.locator(".phead").first().evaluate((e) => getComputedStyle(e).viewTransitionName)).toBe("none");
  });

  test("from deep in a page the band is not lifted out (its picture would be off screen)", async ({ page }) => {
    await open(page, "/heroes");
    await page.evaluate(() => window.scrollTo({ top: 1400, behavior: "instant" }));
    await watchTransitions(page);
    await toDirectors(page);
    const vts = await transitions(page);
    test.skip(!vts.length, "this browser has no view transitions");
    expect(vts[0]).toMatchObject({ band: "none", vt: "deep" });
  });

  test("from a little way down, the next page is at its top in its very first frame (no paint mid-page, then a jump)", async ({ page }) => {
    await open(page, "/heroes");
    await page.evaluate(() => window.scrollTo({ top: 180, behavior: "instant" }));
    await page.evaluate(() => {
      const w = window as unknown as { firstY: number[]; vtAt: string[] };
      w.firstY = [];
      w.vtAt = [];
      const o = document.startViewTransition?.bind(document);
      if (!o) return;
      document.startViewTransition = ((a: never) => {
        w.vtAt.push(`${document.documentElement.dataset.vt} ${window.scrollY}`);
        const v = o(a);
        // ready: the new page's picture has just been taken, and this is what shows first.
        v.ready.then(() => w.firstY.push(window.scrollY)).catch(() => {});
        return v;
      }) as typeof document.startViewTransition;
    });
    // Pressed where they sit on screen: a locator click would first scroll the sticky header's spot into view.
    const press = async (sel: string) => {
      const bb = (await page.locator(sel).first().boundingBox())!;
      if (isMobile()) await page.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height / 2);
      else await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2);
    };
    if (isMobile()) {
      await press("button.menu-btn");
      await expect(page.locator("#msheet a[href='/directors']")).toBeVisible();
      await page.waitForTimeout(400);
      await press("#msheet a[href='/directors']");
    } else await press("header.site nav.nav a[href='/directors']");
    await expect(page).toHaveURL(/\/directors$/);
    const { ys, vtAt } = await page.evaluate(() => {
      const w = window as unknown as { firstY: number[]; vtAt: string[] };
      return { ys: w.firstY, vtAt: w.vtAt };
    });
    test.skip(!ys.length, "this browser has no view transitions");
    expect(ys[0]).toBeLessThan(1);
    // Short of the top, the band does not carry over: its trip up would read as a jump.
    expect(vtAt[0]).toBe("deep 180");
  });

  test("back to the heroes page restores the band morph from the top and lands at the top", async ({ page }) => {
    await open(page, "/heroes");
    await toDirectors(page);
    await watchTransitions(page);
    await page.goBack();
    await expect(page).toHaveURL(/\/heroes$/);
    const vts = await transitions(page);
    if (vts.length) expect(vts[0]).toMatchObject({ band: "band", vt: "top" });
    expect(await page.evaluate(() => window.scrollY)).toBeLessThan(5);
  });

  test("the header underline sets off for the clicked tab at once, before the next page arrives", async ({ page }) => {
    test.skip(isMobile(), "the tabs are in the menu sheet on phones");
    await open(page, "/heroes");
    const at = await page.evaluate(() => {
      const a = document.querySelector<HTMLAnchorElement>("header.site nav.nav a[href='/directors']")!;
      const ul = document.querySelector<HTMLElement>("header.site nav.nav .ul")!;
      a.click();
      // Same task as the click: the next page cannot be here yet.
      return { move: ul.style.transform, want: a.offsetLeft + 12, going: a.hasAttribute("data-going"), path: location.pathname };
    });
    expect(at.path).toBe("/heroes");
    expect(at.going).toBe(true);
    // It moves by transform only, so the move stays on the compositor.
    expect(at.move).toContain(`translateX(${at.want}px)`);
    await expect(page).toHaveURL(/\/directors$/);
    await expect(page.locator("header.site nav.nav a[data-going]")).toHaveCount(0);
    // The tab was measured at its final weight, so the move does not get a second, small re-target once the page lands.
    const after = await page.evaluate(() => document.querySelector<HTMLElement>("header.site nav.nav .ul")!.style.transform);
    expect(after).toBe(at.move);
  });

  test("a slow page shows a bar under the header, and it goes once the page is there", async ({ page }) => {
    // Hold the next page's data back for a moment (its prefetch too, so the click has to wait for it).
    await page.route(/\/directors(\?|\.|$)/, async (r) => {
      await new Promise((f) => setTimeout(f, 1200));
      await r.continue().catch(() => {});
    });
    await open(page, "/heroes");
    const bar = () => page.evaluate(() => {
      const s = getComputedStyle(document.querySelector("header.site")!, "::after");
      return { o: Number(s.opacity), pending: document.documentElement.dataset.pending };
    });
    const nav = toDirectors(page);
    await expect.poll(async () => (await bar()).o, { timeout: 3000, intervals: [50] }).toBeGreaterThan(0.5);
    await nav;
    await expect.poll(async () => (await bar()).pending ?? "gone", { timeout: 3000 }).toBe("gone");
    expect((await bar()).o).toBe(0);
  });

  test("a director's face on the podium and on his page share one name, so it travels between them", async ({ page }) => {
    await open(page, "/directors");
    const first = page.locator(".ph-aside .pod.p1 a");
    const href = (await first.getAttribute("href"))!;
    const slug = href.split("/").pop();
    await watchTransitions(page);
    await first.click();
    await expect(page).toHaveURL(href);
    // React names the pair while the transition runs: the podium face carries the director's name as it leaves.
    const vts = await transitions(page);
    test.skip(!vts.length, "this browser has no view transitions");
    expect(vts[0].face.split(" ")).toContain(`dface-${slug}`);
    // And his page's face carries the same name on the way back.
    await watchTransitions(page);
    await page.goBack();
    await expect(page.locator(".ph-aside .pod.p1 img")).toBeVisible();
    const back = await transitions(page);
    if (back.length) expect(back[0].face.split(" ")).toContain(`dface-${slug}`);
  });
});

test.describe("Page to page, reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("nothing travels: the band is never lifted out and the page swaps at once", async ({ page }) => {
    await open(page, "/heroes");
    await watchTransitions(page);
    await toDirectors(page);
    const vts = await transitions(page);
    for (const v of vts) expect(v.band).toBe("none");
    const anim = await page.evaluate(() => getComputedStyle(document.querySelector(".ph-aside .pod .blk") ?? document.body).animationDuration);
    expect(parseFloat(anim)).toBeLessThan(0.01);
  });
});

test.describe("Smaller transitions", () => {
  test("Back to top folds the list and lands on its top at once, with no smooth run past the sections below", async ({ page }) => {
    await open(page, "/directors");
    await expect(page.locator("#ranked[data-live]")).toBeAttached();
    await page.getByRole("button", { name: /Show all/ }).click();
    const back = page.getByRole("button", { name: "Back to top 20" });
    await page.locator("#dir-table tbody tr.r").last().scrollIntoViewIfNeeded();
    await back.click();
    // Straight there: right after the click the list's heading is at the top, not on its way.
    const top = await page.locator("#dir-h").evaluate((h) => Math.round(h.getBoundingClientRect().top));
    expect(top).toBeGreaterThan(-1);
    expect(top).toBeLessThan(260);
    await expect(page.locator("#dir-h")).toBeFocused();
  });

  test("Calls: a placeholder holds the cards' place while the polls load, so the footer never jumps", async ({ page }) => {
    await page.route("**/api/calls", async (r) => {
      await new Promise((f) => setTimeout(f, 800));
      await r.continue();
    });
    await page.goto("/calls");
    const skel = page.locator(".cg-skel[aria-busy='true']");
    await expect(skel).toBeVisible();
    await expect(skel).toContainText("Loading polls");
    const footTop = await page.locator("footer.site-foot").evaluate((e) => e.getBoundingClientRect().top);
    expect(footTop).toBeGreaterThan(await page.evaluate(() => innerHeight));
    await expect(page.locator(".cg.cg-in")).toBeVisible({ timeout: 5000 });
    await expect(skel).toHaveCount(0);
  });

  test("a details panel folds open (its content box grows instead of appearing in one frame)", async ({ page }) => {
    await open(page, "/directors");
    const supported = await page.evaluate(() => CSS.supports("selector(::details-content)"));
    test.skip(!supported, "no ::details-content in this browser");
    const t = await page.locator("details.moredet").first().evaluate((d) => getComputedStyle(d, "::details-content").transitionProperty);
    expect(t).toContain("block-size");
  });
});
