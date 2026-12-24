import { expect, test, type APIResponse } from "@playwright/test";

/** Image share cards (PNG routes, the share button, link previews) and the poll as a game. */

async function pngSize(res: APIResponse) {
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("image/png");
  const buf = await res.body();
  expect([...buf.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  // IHDR: width and height, big-endian, right after the signature and chunk header.
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

test.describe("Share cards", () => {
  test("every card route returns a PNG in story and preview sizes", async ({ request }) => {
    const cards = ["duel?a=allu-arjun&b=nani", "hero?h=ram-charan", "top5", "poll?f=dada-2026"];
    for (const c of cards) {
      const sep = c.includes("?") ? "&" : "?";
      expect(await pngSize(await request.get(`/api/card/${c}`))).toEqual({ w: 1080, h: 1350 });
      expect(await pngSize(await request.get(`/api/card/${c}${sep}size=og`))).toEqual({ w: 1200, h: 630 });
    }
    // Unknown hero: still a branded PNG, with a 404.
    const miss = await request.get("/api/card/hero?h=not-a-hero");
    expect(miss.status()).toBe(404);
    expect(miss.headers()["content-type"]).toBe("image/png");
  });

  test("share links and hero pages unfurl with their card", async ({ request }) => {
    const html = await (await request.get("/share/duel?a=allu-arjun&b=nani")).text();
    expect(html).toMatch(/<meta property="og:image" content="[^"]*\/api\/card\/duel\?a=allu-arjun&amp;b=nani&amp;size=og"/);
    expect(html).toContain('<meta property="og:image:width" content="1200"');
    expect(html).toContain('<meta name="twitter:card" content="summary_large_image"');
    const hero = await (await request.get("/hero/ram-charan")).text();
    expect(hero).toMatch(/og:image" content="[^"]*\/api\/card\/hero\?h=ram-charan&amp;size=og"/);
    const home = await (await request.get("/")).text();
    expect(home).toMatch(/og:image" content="[^"]*\/api\/card\/top5\?size=og"/);
    expect((await request.get("/share/hero?h=not-a-hero")).status()).toBe(404);
  });

  test("a share link sends a visitor on to the page it is about", async ({ page }) => {
    await page.goto("/share/duel?a=allu-arjun&b=nani");
    await expect(page).toHaveURL(/\/\?duel=allu-arjun,nani#duel$/);
  });

  test("without file sharing, Share offers Download image and Copy link", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
    await page.addInitScript(() => {
      // No Web Share at all: the desktop fallback.
      Object.defineProperty(navigator, "canShare", { value: undefined, configurable: true });
      Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
    });
    await page.goto("/?duel=allu-arjun,nani#duel");
    const duel = page.locator("#duel");
    const btn = duel.getByRole("button", { name: "Share this" });
    await btn.click();
    await expect(btn).toHaveAttribute("aria-expanded", "true");
    const dl = duel.getByRole("link", { name: "Download image" });
    await expect(dl).toHaveAttribute("href", /\/api\/card\/duel\?a=allu-arjun&b=nani&size=story$/);
    await expect(dl).toHaveAttribute("download", /\.png$/);
    await expect(duel.getByRole("button", { name: "Share link" })).toHaveCount(0);
    // Escape closes and gives focus back.
    await page.keyboard.press("Escape");
    await expect(btn).toHaveAttribute("aria-expanded", "false");
    await expect(btn).toBeFocused();
    // The old copy-link behaviour is still there.
    await btn.click();
    await duel.getByRole("button", { name: "Copy link" }).click();
    await expect(duel.getByRole("status").filter({ hasText: /Link copied|\/share\/duel/ })).toBeVisible();
  });

  test("with file sharing (phones), Share hands the PNG card to the share sheet", async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __shared?: unknown };
      Object.defineProperty(navigator, "canShare", { value: (d: { files?: File[] }) => !!d.files?.length, configurable: true });
      Object.defineProperty(navigator, "share", {
        value: async (d: { files: File[]; text: string }) => {
          w.__shared = { files: d.files.map((f) => ({ name: f.name, type: f.type, size: f.size })), text: d.text };
        },
        configurable: true,
      });
    });
    await page.goto("/hero/ram-charan");
    await page.getByRole("button", { name: "Share his last 5" }).click();
    const shared = await page.waitForFunction(() => (window as unknown as { __shared?: unknown }).__shared).then((h) => h.jsonValue());
    const s = shared as { files: { name: string; type: string; size: number }[]; text: string };
    expect(s.files[0].type).toBe("image/png");
    expect(s.files[0].name).toMatch(/^tolly-hero-ram-charan\.png$/);
    expect(s.files[0].size).toBeGreaterThan(10_000);
    expect(s.text).toContain("/share/hero?h=ram-charan");
  });
});

test.describe("Poll as a game", () => {
  test("vote, see the split at once from the first vote, and your calls update", async ({ page }) => {
    await page.goto("/calls");
    const card = page.locator(".cg-card").filter({ has: page.locator("button.cg-opt") }).first();
    await expect(card).toBeVisible();
    await expect(card.locator(".pc")).toHaveCount(0); // no peeking before you call
    const hit = card.getByRole("button", { name: /^Hit/ });
    await hit.click();
    await expect(hit).toHaveAttribute("aria-pressed", "true");
    await expect(hit.locator(".cg-you")).toHaveText("Your call");
    await expect(card.locator(".pc")).toHaveCount(4);
    await expect(hit.locator(".pc")).toHaveText(/^\d+%$/);
    await expect(card.locator(".cg-foot")).toContainText(/\d+ calls? so far/);
    await expect(card.getByRole("button", { name: "Share the split" })).toBeVisible();
    // Score display: the record follows the vote.
    await expect(page.getByTestId("calls-line")).toHaveText(/^(\d+ calls? waiting for the verdict|\d+\/\d+ calls right)/);
    await expect(page.getByRole("heading", { name: /waiting|right/ })).toBeVisible();
    // Results reset honestly in memory mode.
    await expect(page.getByRole("note")).toContainText(/reset when the server restarts/);
  });

  test("one vote per poll per browser: calling again switches it, it does not add one", async ({ page }) => {
    await page.goto("/calls");
    // Some weeks only one poll is open, so take the last open one (the second when there are two or more).
    const card = page.locator(".cg-card").filter({ has: page.locator("button.cg-opt") }).last();
    const slug = (await card.getAttribute("id"))!.replace(/^poll-/, "");
    await card.getByRole("button", { name: /^Flop/ }).click();
    await expect(card.getByRole("button", { name: /^Flop/ })).toHaveAttribute("aria-pressed", "true");
    await card.getByRole("button", { name: /^Average/ }).click();
    await expect(card.getByRole("button", { name: /^Average/ })).toHaveAttribute("aria-pressed", "true");
    await expect(card.getByRole("button", { name: /^Flop/ })).toHaveAttribute("aria-pressed", "false");
    // The shared tally moves with other browsers, so check this browser's own ledger: still one call, now Average.
    const state = await (await page.request.get("/api/calls")).json();
    const calls = state.me.calls.filter((c: { slug: string }) => c.slug === slug);
    expect(calls).toHaveLength(1);
    expect(state.polls.find((p: { slug: string }) => p.slug === slug).mine).toBe("average");
    expect(state.me.record.settled + state.me.record.pending).toBe(1);
  });

  test("nicknames are optional and filtered", async ({ page }) => {
    await page.goto("/calls");
    const input = page.getByLabel("Name on the table (optional)");
    await input.fill("fuuuck");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.locator("#cg-nick-hint")).toContainText("Keep it clean");
    await input.fill("FDFS Charan");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.locator("#cg-nick-hint")).toContainText("FDFS Charan");
  });

  test("the API refuses a nickname that slips past the browser", async ({ request }) => {
    const r = await request.post("/api/calls/nickname", { data: { nickname: "b1tch" } });
    expect(r.status()).toBe(422);
  });

  test("the Friday card shows the split and your record after a call", async ({ page }) => {
    await page.goto("/");
    const sec = page.locator("#coming");
    const next = sec.getByRole("button", { name: /Next week/ });
    for (let i = 0; i < 8; i++) {
      const hit = sec.locator(".layer:not(.leaving) .poll").getByRole("button", { name: /^Hit/ });
      if (await hit.count()) {
        await hit.click();
        await expect(hit).toHaveAttribute("aria-pressed", "true");
        await expect(hit.locator(".pc")).toHaveText(/^\d+%$/);
        await expect(sec.locator(".layer:not(.leaving) .cg-line")).toContainText(/calls right|waiting for the verdict|No calls yet/);
        return;
      }
      if (!(await next.isEnabled())) break;
      await next.click();
    }
    test.skip(true, "No upcoming film on the Friday card to call");
  });
});
