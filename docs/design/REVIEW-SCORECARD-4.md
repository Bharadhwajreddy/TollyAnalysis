# Tollywood Analysis: design review, round 4 (sign-off check)

**Build:** http://localhost:3100, a production build of 6774f0e (BUILD_ID 08:33, newer than HEAD at 08:31).

**Viewports:** 320, 360, 390 (isMobile + touch), 768, 1440. Light, dark, and reduced motion.

**Shots:** `/tmp/claude-0/-home-user/cfdbb0be-0be4-55cb-9b15-6957269073b0/scratchpad/expert/r4/`
- `p320/`, `p360/` (dark), `pg/` (390 light), `dk/` (390 dark), `tab/` (768), `desk/` (1440 dark), `int/` (interactions)

**Logs:** `r4/ovf{320,360,390,768}.txt`, `r4/a{320l,360d,390l,390d,768l,1440d}.txt`, `r4/o_*.txt`

---

## 1. Scores

| Area | R1 | R2 | R3 | R4 /10 |
|---|---|---|---|---|
| Visual design | 7.5 | 8.5 | 9.0 | 9.0 |
| Mobile UX | 6.5 | 8.0 | 8.5 | 9.0* |
| Interaction design | 7 | 8.5 | 9.0 | 9.0 |
| Motion | 6 | 8.5 | 9.0 | 9.0 |
| Copy | 7.5 | 8.0 | 9.0 | 8.5 |
| Consistency across pages | 6 | 7.5 | 9.0 | 8.5 |

\* Mobile is 9 for every page the product nav reaches. /annexure/registry (new #1) is the exception.

**The core product passes.** Home, heroes, hero, directors, director, compare, films, film, releases, methodology, the annexure overview, the evidence pages, data credits, the footer and 404 all reach the bar at every width and in both themes:
- `ovf.js` finds **no clipped element at 320, 360, 390 or 768** on 16 pages.
- CLS is 0.000 and there are no console errors.
- Nothing regressed in the interaction captures: Friday, leaderboard re-sort, show fewer, page transition, back navigation, theme, menu, search, compare add/remove, hero filter, releases year, and reduced motion.

**I am not signing off because of the annexure pages I had not swept before:**
- /annexure/registry is about 82,000 px tall on a phone.
- /annexure/coverage and /annexure/changelog still show legacy-pipeline numbers and wording that contradict the rest of the site.

I missed these in rounds 2 and 3 because my sweeps covered only /annexure/sources and /annexure/heroes/*. That is my gap, not a regression. They are linked from the annexure tab bar, which the footer's "Film-by-film evidence" link opens, so a reader can get there.

---

## 2. REVIEW-3 status

| # | Item | Status | Evidence |
|---|---|---|---|
| R3-1 | Director page clipping at 360/320 | **Fixed** | The year folds into the meta line and the full gross fits ("₹1,300 cr") at 320 (`int/dir_films_320.png`). Pair cards fit (`int/dir_heroes_320.png`). The hero "Every film" table fits at 320 (`int/hero_films_320.png`). `ovf.js` is clean |
| R3-2 | Releases total column | **Fixed** | "165 + 0 + 11 → **176**" in one row at 360 (`int/rel_total_360.png`). The sums check out (2023: 177 + 1 + 15 = 193) |
| R3-3 | 320 rough edges | **Fixed** | No 40 px filter button. No overflow on the /films axis title. No truncation of "Athili Sattibabu LKG" or of the 404 placeholder (`a320l.txt`, `ovf320.txt`) |
| R3-4 / R2-25 | Footer columns | **Fixed** | Short labels, rows line up, and "About us" spans both columns (`pg/_annexure_changelog_390_light_00.png`) |
| R3-5 | Friday title under the arrows | **Fixed** | The arrows sit on a plate, so the sliding title is cut cleanly behind it (`int/fri_next_390light_SHEET.png`, frame 13) |
| R3-6 | Annexure footnote alignment | **Fixed** | Inside the padding (`int/fn_both.png`, bottom) |
| R3-7 | Footnote line height | **Fixed** | Even leading (`int/fn_both.png`, top) |

**Measured regression checks:**
- Back restore: 960 → 960.
- `#duel` top: 1650 on all five Friday hovers.
- Show fewer: button 399.2 → 398.7.
- Filter and year controls: still within 0.1 px.
- Count-up: done about 580 ms after arrival.
- Reduced motion: navigation instant, 0 animations.

**Intentional horizontal scrollers, judged acceptable:**

| Scroller | Width / viewport | Why it is fine |
|---|---|---|
| Rank-by and decade segmented rows | 340 / 252 px at 320 | Edge mask; the active pill scrolls into view |
| Cast photo wall | — | A snap rail that reads as a rail |
| Annexure tab strip | — | Active tab is centred |
| Hero × director grid at 768 | — | Sticky director column, the selected pair visible on load, and "Swipe for more heroes →" (`tab/_directors_768_light_01.png`) |
| Registry and coverage tables | 720 px | "Swipe for more →" is shown. Acceptable in principle, but see new #1 for the registry's row heights |

---

## 3. New workables

**1. /annexure/registry is about 82,000 px tall on phones and reads like a raw export.** **Major** · /annexure/registry · every width, worst on phones.
- **Repro at 390:** page scrollHeight is 81,724 px for 89 rows. Each row is about 440 px tall because the "Excluded credits" column (215 px wide, off-screen to the right) lists every rejected credit. The visible columns (Person, Industry, Status) therefore sit on about 400 px of blank space per row (`pg/_annexure_registry_390_light_00.png`, `_01.png`).
- **At 1440:** about 45,000 px of "Kurumbu · supporting · credit not approved" repeated hundreds of times in red (`desk/_annexure_registry_1440_dark_00.png`).
- **Leftover internals:** an 11 px "Default roster" badge (the only sub-12 px text left on the site), and wording such as "Editorially excluded from the roster and seed data".
- **Fix:**
  - On phones, show one card per hero: name, industry, status and eligible lead films on one line.
  - Collapse the exclusions into `<details><summary>12 credits not counted</summary>…</details>`, grouped by reason ("supporting · 10, cameo · 2"), with the list shown only when opened.
  - Do the same on desktop. Keep the table, but replace the Excluded column with the summary toggle.
  - Use neutral ink for reasons, not red.
  - Raise the badge to 12 px, or drop "Tier" and the badge entirely.
  - Rewrite the intro in site voice, e.g. "Every hero we track, how many of his films count as a lead role, and the ones we left out with the reason."
- **Check:** at 390 the page is under 15,000 px tall, no table row is taller than 120 px when collapsed, and the audit reports no sub-12 px text.

**2. /annexure/coverage and /annexure/changelog contradict the rest of the site.** **Major** (consistency and trust) · /annexure/coverage, /annexure/changelog.
- **Repro:** /annexure/coverage says:
  - "Scored (full evidence) **0** / 1,688 · 0%"
  - "Provisional 1,257"
  - "Audience evidence present **0** / 1,688"

  But /methodology says "1,467 films scored · 120 provisional". The hero pages show Audience parts worked out from "23 of his 24 films with a full film score", and the home page says 1,682 films (`pg/_annexure_coverage_390_light_00.png`).
- /annexure/changelog shows "dataset · real-snapshot · by importer … pending editorial review" in monospace pipeline language (`pg/_annexure_changelog_390_light_00.png`).
- **Fix:**
  - Compute the coverage cards from the same model the Tolly Index uses (films scored, provisional, audience-rated, with box-office result, with gross), so the numbers match /methodology and /hero.
  - Use one film total across the site (1,682 or 1,688, not both).
  - Rewrite changelog entries as dated human sentences ("25 Nov 2026 · Film data refreshed from Wikipedia and Wikidata: 2,789 films, 1,739 lead credits."), drop the internal tags, and never say "pending review" on a published page.
- **Check:** every count on /annexure/coverage equals the matching figure on /methodology or /hero pages, and grep the rendered HTML for "real-snapshot", "importer" and "seed data", with no matches.

**3. Director card sub-labels truncate at ≤360.** **Minor** · /film/[slug] "Where they stood" director card · 320 and 360.
- "with our h…" and "from 11 re…" are cut with an ellipsis (`int/film_em_320.png`).
- **Fix:** let these `em` labels wrap onto two lines (the hero card already does), or shorten them to "with our heroes" → "tracked" and "from 11 results" → "of 11".

**4. Empty-looking rows in the 768 pairing grid.** **Polish** · /directors at 768.
- "S. V. Krishna Reddy" and "Jeevitha Rajasekhar" show no circle in the visible columns, because their heroes sit off to the right (`tab/_directors_768_light_01.png`).
- **Fix:** order the hero columns so that each director's most frequent hero is in the first 7, or add a faint "→ 3" count at the row's right edge.

---

## 4. Counts

- **New workables:** 0 blocker, 2 major (#1, #2, both on annexure data pages), 1 minor, 1 polish.
- **REVIEW-3:** 7 of 7 fixed, plus R2-25 fixed.
- **Everything from rounds 1–3:** closed.

## 5. Verdict

**NOT SATISFIED: only the annexure pages stand in the way.**

The product itself meets the bar. Every product page is at 9 or better on visuals, mobile, interaction and motion, with no clipping at any width and no motion or interaction regressions.

Copy and consistency drop to 8.5 because of the annexure data pages:
- the registry is an 82,000 px raw export on phones;
- coverage and changelog numbers and wording contradict /methodology and the hero pages.

To get to SATISFIED, choose one of these:
1. **Fix #1 and #2:** registry cards with collapsed exclusions, coverage computed from the Tolly Index model, and a human-written changelog.
2. **Remove the three pages from the annexure tab bar and the sitemap until they are redone.** This is the quickest route; an intermediate state is fine.

With either done, plus #3, I would sign off at 9 or above in every category.
