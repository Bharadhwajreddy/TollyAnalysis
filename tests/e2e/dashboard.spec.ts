import { expect, test } from "@playwright/test";

test.describe("One ranking", () => {
  test("the old Tolly Index, Star Score and Rankings pages open the Heroes page", async ({ page }) => {
    for (const path of ["/tolly-index", "/star-score", "/rankings"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/heroes$/);
    }
    await expect(page.getByRole("heading", { level: 1 })).toContainText("leaderboard");
  });

  test("old changelog and removed hero links open a live page", async ({ page }) => {
    await page.goto("/changelog");
    await expect(page).toHaveURL(/\/annexure\/changelog$/);
    for (const slug of ["dulquer-salmaan", "rajinikanth", "panja-vaisshnav-tej"]) {
      await page.goto(`/hero/${slug}`);
      await expect(page).toHaveURL(/\/heroes$/);
    }
  });

  test("your top 3: results stay hidden until you vote", async ({ request }) => {
    const r = await request.get("/api/user-ranking");
    expect(r.status()).toBe(200);
    const j = await r.json();
    expect(j.results).toEqual([]);
    expect((await request.post("/api/user-ranking", { data: { picks: ["prabhas", "prabhas", "nani"] } })).status()).toBe(400);
    expect((await request.post("/api/user-ranking", { data: { picks: ["prabhas", "nani", "not-a-hero"] } })).status()).toBe(400);
  });
});

test.describe("Other views", () => {
  test("compare two heroes: parts, every number, careers, add and remove", async ({ page }) => {
    await page.goto("/compare?heroes=nani,prabhas");
    await expect(page.getByRole("heading", { name: "Careers, film by film" })).toBeVisible();
    await expect(page.locator("#numbers table")).toContainText("Prabhas");
    await expect(page.getByRole("list", { name: "Nani against Prabhas, part by part" }).getByRole("listitem")).toHaveCount(5);
    await page.getByRole("radio", { name: "By year" }).click();
    await expect(page.locator("#reels [role=img]").first()).toHaveAttribute("aria-label", /films by year/);
    // "Add a hero" is the picker itself; the page updates in place, with no navigation.
    await page.getByRole("combobox", { name: "Add a hero" }).selectOption("mahesh-babu");
    await expect(page).toHaveURL(/heroes=nani,prabhas,mahesh-babu$/);
    await expect(page.locator("#numbers thead th")).toHaveCount(4);
    await expect(page.locator(".csides .cside")).toHaveCount(3);
    await page.getByRole("button", { name: "Remove Nani" }).click();
    await expect(page).toHaveURL(/heroes=prabhas,[a-z-]+$/);
    await expect(page.locator("main")).not.toContainText(/IMDb|weight/i);
  });

  test("compare defaults to the index No. 1 and No. 2", async ({ page }) => {
    await page.goto("/compare");
    const sides = page.locator(".csides");
    await expect(sides).toContainText("No. 1 ·");
    await expect(sides).toContainText("No. 2 ·");
    await expect(page.getByRole("group", { name: "Heroes being compared" }).locator(".cslot select")).toHaveCount(2);
  });

  test("hero page: the score, the career, what makes his score and every film", async ({ page }) => {
    await page.goto("/hero/prabhas");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Prabhas");
    await expect(page.locator("main")).not.toContainText(/Star Score|IMDb|Letterboxd/);
    await expect(page.getByRole("img", { name: /Prabhas/ }).first()).toBeVisible();
    await expect(page.locator("#standing")).toContainText("Box office");
    const films = page.locator("#films");
    await expect(films).toContainText("Baahubali 2: The Conclusion");
    await films.getByRole("radio", { name: "Flops" }).click();
    await expect(films.locator("tbody")).toContainText("Rebel");
    await expect(films.locator("tbody")).not.toContainText("Baahubali 2");
    await expect(films.getByRole("link", { name: "Rebel" })).toHaveAttribute("href", /\/film\/rebel-2012/);
    await expect(page.locator("#directors").getByRole("link", { name: "S. S. Rajamouli" })).toHaveAttribute("href", "/director/s-s-rajamouli");
    await expect(page.locator("#compare-with a").first()).toHaveAttribute("href", /^\/compare\?heroes=prabhas,/);
  });
  test("each film links to its film page with its result (Kithakithalu is a hit)", async ({ page }) => {
    await page.goto("/hero/allari-naresh");
    const row = page.locator("#films tbody tr", { hasText: "Kithakithalu" });
    await expect(row).toContainText("Hit");
    await expect(row.getByRole("link", { name: "Kithakithalu" })).toHaveAttribute("href", /\/film\/kithakithalu-2006/);
  });
  test("heroes outside the ranking say why, with no rank", async ({ page }) => {
    await page.goto("/hero/suriya");
    // The true rule: same rules as any Telugu hero, plus a hand check of his Telugu box office (never "only Telugu heroes").
    await expect(page.locator(".hband")).toContainText("Not ranked yet, hand check running");
    await expect(page.locator("main")).not.toContainText(/only ranks Telugu heroes/);
    await expect(page.locator("main")).not.toContainText(/No\. \d+ of \d+ · Tolly Index/);
    await page.goto("/hero/sivaji");
    await expect(page.locator(".hband")).toContainText("Not ranked yet");
  });
  test("the full leaderboard: every hero, rank by, search and the groups outside the ranking", async ({ page }) => {
    await page.goto("/heroes");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("leaderboard");
    expect(await page.locator("#index #ix-table tbody tr.r").count()).toBeGreaterThan(40);
    expect(await page.locator("main a[href^='/hero/']").count()).toBeGreaterThan(80);
    await expect(page.locator("#not-ranked")).toContainText("Sivaji");
    await expect(page.locator("#outside")).toContainText("Suriya");
    // No duplicate CTAs in the banner (Compare and How it works live in the header). The podium's faces are links to the top three.
    await expect(page.locator(".pband a:not(.podium a), .pb-links")).toHaveCount(0);
    await expect(page.locator(".pband .podium a")).toHaveCount(3);
    // A ranked star from another industry is said to be ranked, not "outside".
    await expect(page.locator("#outside")).toContainText("Karthi");
    await page.locator("#index").getByRole("radio", { name: "Hits" }).click();
    await expect(page.locator("#ix-valh")).toHaveText("Hits");
    await page.getByPlaceholder("Find a hero").fill("suri");
    await expect(page.locator("main tr.r")).toHaveCount(1);
    await expect(page.locator("#outside")).toContainText("Suriya");
    // No duplicate CTAs in the banner (Compare and How it works live in the header). The podium's faces are links to the top three.
    await expect(page.locator(".pband a:not(.podium a), .pb-links")).toHaveCount(0);
    await expect(page.locator(".pband .podium a")).toHaveCount(3);
    // A ranked star from another industry is said to be ranked, not "outside".
    await expect(page.locator("#outside")).toContainText("Karthi");
    await expect(page.locator("#index")).toContainText("No ranked hero matches");
    await expect(page).toHaveURL(/q=suri/);
    await page.getByRole("button", { name: "Clear the search" }).click();
    await page.locator("#outside tr.r", { hasText: "Suriya" }).locator("td.score").click();
    await expect(page.locator("#outside tr.d")).toContainText("Why he has no rank");
  });

  test("correction form validates and submits privately", async ({ page }) => {
    await page.goto("/annexure/corrections");
    await page.getByRole("button", { name: "Submit correction" }).click();
    await expect(page.getByText("Describe the proposed correction")).toBeVisible();
    await page.getByLabel(/Proposed correction/).fill("The release date is wrong");
    await page.getByLabel(/Source URL/).fill("https://example.org/source");
    await page.getByRole("button", { name: "Submit correction" }).click();
    await expect(page.getByRole("status")).toContainText("private until an editor reviews it");
  });

  test("admin area requires sign-in", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});

test.describe("Responsive layout", () => {
  for (const path of ["/", "/heroes", "/hero/prabhas", "/hero/allari-naresh", "/hero/sivaji", "/compare", "/compare?heroes=prabhas,jr-ntr,ram-charan,nani", "/releases", "/directors", "/director/s-s-rajamouli", "/films", "/film/baahubali-2-the-conclusion-2017", "/methodology", "/annexure", "/annexure/registry", "/annexure/coverage", "/annexure/changelog", "/annexure/heroes/nani", "/annexure/corrections", "/annexure/sources", "/terms", "/privacy", "/careers", "/contact"]) {
    test(`no horizontal page overflow on ${path}`, async ({ page }) => {
      await page.goto(path);
      const [scrollW, clientW] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      expect(scrollW).toBeLessThanOrEqual(clientW);
    });
  }
});

test.describe("Tolly Index", () => {
  test("hero page shows the index, its rank, the five parts and all 15 numbers, without weights", async ({ page }) => {
    await page.goto("/hero/allari-naresh");
    await expect(page.locator(".hband")).toContainText(/No\. \d+ of \d+/);
    const standing = page.locator("#standing");
    for (const p of ["Audience", "Box office", "Recent form", "Fame", "Career"]) await expect(standing).toContainText(p);
    await expect(standing.locator(".pparts > li")).toHaveCount(5);
    await expect(page.locator("main")).not.toContainText(/\b37%|weight|IMDb/i);
  });
  test("how it works publishes the formula without naming data providers", async ({ page }) => {
    await page.goto("/methodology");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("How it works");
    await expect(page.locator("main")).toContainText("our own formula");
    await expect(page.locator("main")).toContainText("secret masala");
    await expect(page.locator("main")).not.toContainText(/IMDb|TMDB|Letterboxd/);
    // The formula is public now: the weights come straight from lib/tolly and lib/director-index.
    const tolly = page.getByTestId("tolly-formula");
    await expect(tolly).toContainText("50% Rating + 30% Reach + 20% Stay");
    await expect(tolly.locator("tr[data-factor]")).toHaveCount(15);
    await expect(tolly.locator('tr[data-factor="audience"] td').first()).toHaveText("37");
    await expect(tolly.locator("tfoot")).toContainText("100");
    const dir = page.getByTestId("director-formula");
    await expect(dir.locator("tr[data-factor]")).toHaveCount(5);
    await expect(dir.locator('tr[data-factor="success"] td').first()).toHaveText("35");
    await expect(page.getByRole("link", { name: /Data credits/ }).first()).toBeVisible();
  });
  test("films explorer: budget against gross, ranked lists, shareable tabs", async ({ page }) => {
    await page.goto("/films?tab=biggest");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.locator("main")).toContainText("Baahubali 2");
    await expect(page.locator("main")).not.toContainText(/IMDb|votes/);
  });

  test("film page: the result, the money, the score, the team and the audience poll", async ({ page }) => {
    await page.goto("/film/baahubali-2-the-conclusion-2017");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Baahubali 2: The Conclusion");
    await expect(page.getByRole("link", { name: "Prabhas" }).first()).toHaveAttribute("href", "/hero/prabhas");
    await expect(page.locator("main")).toContainText("Blockbuster");
    await expect(page.locator("main")).toContainText("Staying power");
    // The hero and director as they came in, and their record together.
    const team = page.locator("#team");
    await expect(team).toContainText("The director");
    await expect(team).toContainText(/Prabhas and S\. S\. Rajamouli have made 3 films together/);
    // Released: the poll asks for stars.
    await expect(page.getByRole("group", { name: /Rate Baahubali 2/ })).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/IMDb|votes/);
  });
  test("careers and contact pages are linked from the footer", async ({ page }) => {
    await page.goto("/");
    const footer = page.locator("footer");
    await expect(footer).not.toContainText(/IMDb|TMDB/);
    await footer.getByRole("link", { name: "Careers" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Careers");
    await expect(page.getByRole("form", { name: "Post a job" })).toBeVisible();
    await page.goto("/contact");
    await expect(page.getByRole("link", { name: "info@tollyanalysis.com" }).first()).toHaveAttribute("href", "mailto:info@tollyanalysis.com");
  });

  test("hero page shows age and profile facts", async ({ page }) => {
    await page.goto("/hero/chiranjeevi");
    const about = page.locator("#about");
    await expect(about).toContainText(/22 Aug 1955.*He is \d+\./);
    await expect(about).toContainText(/Son of .+\./);
    await expect(about).not.toContainText(/relatives |Siima/);
    await expect(about).toContainText("Padma Vibhushan");
  });
});

test.describe("Legal", () => {
  test("every page links the data credits, terms and privacy policy", async ({ page }) => {
    await page.goto("/");
    const footer = page.locator("footer");
    await expect(footer.getByRole("link", { name: "Data credits" }).first()).toHaveAttribute("href", "/annexure/sources");
    await expect(footer.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
    await expect(footer.getByRole("link", { name: "Terms of use" })).toHaveAttribute("href", "/terms");
  });

  test("the source ledger lists each data licence", async ({ page }) => {
    await page.goto("/annexure/sources");
    await expect(page.locator("body")).toContainText("IMDb non-commercial datasets");
    await expect(page.locator("body")).toContainText("CC BY-SA 4.0");
  });

  test("the annexure shows the hero page's five Tolly Index parts, and no legacy score or raw rating", async ({ page }) => {
    const parts = async (path: string) => {
      await page.goto(path);
      return page.locator(".pparts li").evaluateAll((ls) => ls.map((l) => `${l.querySelector("b")?.textContent}=${l.querySelector(".pp-v strong")?.textContent}`));
    };
    const hero = await parts("/hero/prabhas");
    expect(hero).toHaveLength(5);
    expect(await parts("/annexure/heroes/prabhas")).toEqual(hero);
    const text = await page.locator("body").innerText();
    expect(text).not.toMatch(/star score|\d\.\d\/10|imdb/i);
    await expect(page.locator(".pp-b").first()).toContainText("Worked out from");
  });

  test("data coverage counts match How it works, the home page and the heroes page", async ({ page }) => {
    const stat = (label: string) => page.locator(".ph-stat").filter({ has: page.locator("span", { hasText: new RegExp(`^${label}$`) }) }).locator("strong");
    await page.goto("/methodology");
    const scored = await stat("films scored").innerText();
    const provisional = await stat("provisional").innerText();
    await page.goto("/");
    const films = (await page.locator("main").innerText()).match(/from ([\d,]+) films since 2000/)?.[1];
    await page.goto("/annexure/coverage");
    await expect(stat("films scored")).toHaveText(scored);
    await expect(stat("provisional")).toHaveText(provisional);
    await expect(stat("films we track")).toHaveText(films ?? "missing");
    const text = await page.locator("main").innerText();
    expect(text).not.toMatch(/imdb|letterboxd|real-snapshot|importer|seed data|pending/i);
  });

  test("hero registry: one compact row per hero, the films left out folded behind a toggle", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/annexure/registry");
    expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(15000);
    const first = page.locator(".reg details").first();
    await expect(first).not.toHaveAttribute("open", "");
    await first.locator("summary").click();
    await expect(first.locator(".reg-g").first()).toBeVisible();
    await page.goto("/annexure/changelog");
    expect(await page.locator("main").innerText()).not.toMatch(/real-snapshot|importer|pending editorial review|seed data/i);
  });
});

test.describe("Home page", () => {
  test("the leaderboard: top five, show more, and rank-by switches the value column", async ({ page }) => {
    const errors: string[] = [];
    page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("biggest hero");
    const index = page.locator("#index");
    const rows = index.locator("#ix-table tbody tr.r");
    await expect(rows).toHaveCount(5);
    await expect(rows.first().getByRole("link").first()).toHaveAttribute("href", "/hero/allu-arjun");
    await expect(index.locator("#ix-valh")).toHaveText("Score");
    await index.getByRole("radio", { name: "Box office" }).click();
    await expect(index.locator("#ix-valh")).toHaveText("Box office");
    await expect(rows.first().locator(".scorev strong")).toContainText("₹");
    await index.getByRole("radio", { name: "Form" }).click();
    await expect(index.locator("#ix-valh")).toHaveText("Form");
    await expect(rows.first().locator(".scorev strong")).toHaveText(/^\d\/\d$/);
    await index.getByRole("button", { name: "Show the top 10" }).click();
    await expect(rows).toHaveCount(10);
    await index.getByRole("button", { name: /Show all \d+/ }).click();
    expect(await rows.count()).toBeGreaterThan(40);
    // Tapping a row opens his career; the name itself is a link to his page.
    await index.getByRole("radio", { name: "Tolly Index" }).click();
    await rows.nth(1).locator("td.pos").click();
    await expect(index.locator("tr.d")).toContainText("Debut to latest. Taller the bar, bigger the hit.");
    await expect(page.locator("header")).not.toContainText(/Star Score|Tolly Index|Rankings|Trends/);
    await expect(page.locator("body")).not.toContainText(/IMDb|Letterboxd|Panja Vaisshnav Tej/);
    expect(errors).toEqual([]);
  });

  test("directors with photos, films tabs and the scatter coloured by form", async ({ page }) => {
    await page.goto("/");
    const dirs = page.locator("#directors");
    await expect(dirs.locator("tbody tr")).toHaveCount(5);
    await expect(dirs.getByRole("link", { name: "S. S. Rajamouli" })).toHaveAttribute("href", "/director/s-s-rajamouli");
    await expect(dirs.locator("img.dimg").first()).toHaveAttribute("src", /\/directors\/s-s-rajamouli\.jpg/);
    const films = page.locator("#films");
    await expect(films.locator("tbody tr").first()).toContainText("Baahubali 2");
    await films.getByRole("button", { name: "Biggest box office" }).click();
    await expect(films.locator("tbody tr").nth(1)).toContainText("Pushpa 2");
    await expect(films.getByRole("link", { name: "Pushpa 2: The Rule" })).toHaveAttribute("href", /\/film\/pushpa-2/);
    const legend = page.locator("#par-legend");
    for (const t of ["In form", "Steady", "Out of form", "Too new"]) await expect(legend).toContainText(t);
    await expect(legend).not.toContainText("Debut");
    await page.locator("#pareto").getByRole("button", { name: "Loved vs. followed" }).click();
    await expect(page.locator("#par-x")).toContainText("Fame");
  });

  test("this Friday: the card follows the film list, the arrow moves to next week, and the poll takes a vote", async ({ page }) => {
    await page.goto("/");
    const sec = page.locator("#coming");
    const tabs = sec.getByRole("tab");
    expect(await tabs.count()).toBeGreaterThan(0);
    // The visible card is the first one; the layer also holds a hidden card per film for the hover swap.
    const card = () => sec.locator(".layer:not(.leaving) .fri-card h3").first();
    const firstTitle = ((await card().textContent()) ?? "").trim();
    if ((await tabs.count()) > 1) {
      await tabs.nth(1).click();
      await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true");
      await expect(card()).not.toHaveText(firstTitle);
    }
    const head = sec.locator(".layer:not(.leaving) .fri-head h3");
    const before = ((await head.last().textContent()) ?? "").trim();
    const next = sec.getByRole("button", { name: /Next week/ });
    if (await next.isEnabled()) {
      await next.click();
      await expect(head.last()).not.toHaveText(before);
      await expect(sec.getByRole("tab", { selected: true })).toHaveCount(1);
      await sec.getByRole("button", { name: /Previous week/ }).click();
      await expect(head.last()).toHaveText(before);
    }
    // Find a film that has not opened yet and predict it.
    for (let i = 0; i < 8; i++) {
      const hit = sec.locator(".layer:not(.leaving) .poll").getByRole("button", { name: /^Hit/ });
      if (await hit.count()) {
        await hit.click();
        await expect(hit).toHaveAttribute("aria-pressed", "true");
        await expect(sec.locator(".layer:not(.leaving) .poll-foot").first()).toContainText(/\d+ calls? so far/);
        return;
      }
      if (!(await next.isEnabled())) break;
      await next.click();
    }
    // Every listed film is out: rate one instead.
    const star = sec.locator(".layer:not(.leaving) .stars").getByRole("button", { name: "4 out of 5" });
    await star.click();
    await expect(star).toHaveAttribute("aria-pressed", "true");
  });

  test("search with Ctrl-K opens a hero's page", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Control+k");
    const box = page.getByRole("combobox", { name: /Search/ });
    await box.fill("nani");
    await expect(page.getByRole("listbox", { name: "Results" }).getByRole("option", { name: /Nani/ }).first()).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/hero\/nani$/);
  });

  test("head to head compares any two heroes factor by factor", async ({ page }) => {
    await page.goto("/");
    const duel = page.locator("section:has(#duel-h)");
    await duel.getByLabel("First hero").selectOption("prabhas");
    await duel.getByLabel("Second hero").selectOption("mahesh-babu");
    await expect(duel.getByRole("list", { name: "Prabhas against Mahesh Babu, factor by factor" }).getByRole("listitem")).toHaveCount(5);
    await expect(duel.getByRole("link", { name: /Compare every number/ })).toHaveAttribute("href", "/compare?heroes=prabhas,mahesh-babu");
  });

  for (const width of [360, 390]) {
    test(`no horizontal overflow at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto("/");
      const [scrollW, clientW] = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
      expect(scrollW).toBeLessThanOrEqual(clientW);
    });
  }

  test("the career bars name every film on hover or tap", async ({ page }) => {
    await page.goto("/hero/vishwak-sen");
    const bar = page.locator("#career .inn i").first();
    await bar.scrollIntoViewIfNeeded();
    if (test.info().project.name === "mobile") await bar.tap();
    else await bar.hover();
    await expect(page.locator("#tip.on")).toBeVisible();
  });
  test("directors: a scorecard ranked by hit rate, a pairings matrix, and a page per director", async ({ page }) => {
    await page.goto("/directors");
    const ledger = page.locator("#ranked");
    await expect(ledger.getByRole("link", { name: /S\. S\. Rajamouli/ }).first()).toBeVisible();
    // Pairings: E. V. V. Satyanarayana × Allari Naresh reads "8 films, 6 hits".
    if (test.info().project.name === "mobile") {
      // Phones get a list: each director with the heroes he has worked with; the picked pair's films open under his row.
      const chip = page.getByRole("button", { name: /E\. V\. V\. Satyanarayana and Allari Naresh: 8 films, 6 hits/ });
      await expect(chip).toBeVisible();
      await expect(chip).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator(".pmm-card")).toContainText("Kithakithalu");
      await page.getByRole("button", { name: /S\. S\. Rajamouli and Jr NTR: 4 films/ }).tap();
      await expect(page.locator(".pmm-card")).toContainText("RRR");
    } else {
      const cell = page.getByRole("gridcell").getByRole("button", { name: /E\. V\. V\. Satyanarayana × Allari Naresh: 8 films, 6 hits/ });
      // The shared tooltip (aria-hidden: the cell's own label carries the same words). Hover again if the first
      // one landed before the page had hydrated.
      await expect(async () => {
        await page.mouse.move(0, 0);
        await cell.hover();
        await expect(page.locator("#tip")).toContainText("8 films, 6 hits", { timeout: 1000 });
      }).toPass({ timeout: 10_000 });
      // The card under the matrix lists their films.
      await expect(page.locator(".pm-pick")).toContainText("Kithakithalu");
    }
    await expect(page.locator("#rising")).toContainText("Up and coming");
    await ledger.getByRole("link", { name: /S\. S\. Rajamouli/ }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("S. S. Rajamouli");
    await expect(page).toHaveTitle(/S\. S\. Rajamouli · 12 of 12 hits/);
    await expect(page.getByRole("list", { name: /S\. S\. Rajamouli: 12 films, film by film/ })).toBeVisible();
    await expect(page.locator("#heroes")).toContainText("Jr NTR");
    await expect(page.getByRole("link", { name: "Jr NTR" }).first()).toHaveAttribute("href", "/hero/jr-ntr");
  });

  test("releases: this week, releases per year, a year picker, a type filter and each year's film list", async ({ page }) => {
    await page.goto("/releases");
    await expect(page.getByRole("figure", { name: /Telugu releases per year, 2000 to/ })).toBeVisible();
    await expect(page.getByTestId("release-check")).toContainText("Since 2000");
    expect(await page.getByTestId("release-list").locator("li").count()).toBeGreaterThan(30);
    await page.goto("/releases?year=2020#list");
    await expect(page.getByRole("heading", { name: "2020", exact: true })).toBeVisible();
    await page.getByRole("navigation", { name: "Type of release" }).getByRole("link", { name: /OTT/ }).click();
    await expect(page).toHaveURL(/type=ott/);
    await expect(page.getByTestId("release-list")).toContainText("Middle Class Melodies");
    await page.getByRole("link", { name: "Previous year, 2019" }).click();
    await expect(page.getByRole("heading", { name: "2019", exact: true })).toBeVisible();
    await page.goto("/trends");
    await expect(page).toHaveURL(/\/releases$/);
  });

  test("search finds heroes, films and directors from anywhere", async ({ page }) => {
    await page.goto("/releases");
    await page.keyboard.press("/");
    const box = page.getByRole("combobox", { name: /Search heroes/ });
    await box.fill("prab");
    await expect(page.getByRole("option", { name: /Prabhas/ }).first()).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/hero\/prabhas$/);
    await page.getByRole("button", { name: "Search heroes, films and directors" }).click();
    await page.getByRole("combobox", { name: /Search heroes/ }).fill("baahu");
    await expect(page.getByRole("option").first()).toContainText("Baahubali");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/film\/baahubali/);
  });

  test("every film title is a link to its film page", async ({ page }) => {
    await page.goto("/director/s-s-rajamouli");
    await page.getByRole("link", { name: /^RRR/ }).first().click();
    await expect(page).toHaveURL(/\/film\/rrr-2022/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("RRR");
  });
});
