# Tollywood Analysis: design review, round 3

Build: http://localhost:3100, a production build of 13a64c0 (BUILD_ID 07:20, newer than HEAD at 07:18).
Viewports: 320, 360, 390 (isMobile + touch), 768, 1440. Light (Wine), dark (Night show), and reduced motion.
Shots: `/tmp/claude-0/-home-user/cfdbb0be-0be4-55cb-9b15-6957269073b0/scratchpad/expert/r3/` (p320/, pg/ = 390 light, dk/ = 390 dark, tab/ = 768, desk/ = 1440, int/ = interactions and CDP screencast sheets).
New scripts in `expert/s/`: `ovf.js` (content clipped past its card, and scroll containers wider than their box), `tw.js`/`tw2.js` (table overflow shots), `r3_chk.js` (Friday, copy and key checks), `count.js` (count-up timing), `copy.js` (pointer-aware copy in a real viewport).
Logs: `r3/a{320l,360d,390l,390d,768l,1440d}.txt`, `r3/ovf{320,360,390}.txt`, `r3/o_*.txt`.

Test votes still to clear before launch: one "Blockbuster" on Reality (round 2), plus the two from round 1.

---

## 1. Scores

| Area | R1 | R2 | R3 /10 |
|---|---|---|---|
| Visual design | 7.5 | 8.5 | 9.0 |
| Mobile UX | 6.5 | 8.0 | 8.5 |
| Interaction design | 7 | 8.5 | 9.0 |
| Motion | 6 | 8.5 | 9.0 |
| Copy | 7.5 | 8.0 | 9.0 |
| Consistency across pages | 6 | 7.5 | 9.0 |

The round-2 list has been worked through properly, and nothing from it regressed in the merge.

Fixed and verified this round:
- The Friday section now holds up in every state: desktop chip row with full-width card, peek on swipe, no layout shift on hover, the selected chip scrolled into view, a real edge mask, and "Last announced week".
- Back navigation restores exactly (960 → 960).
- The annexure is rebuilt around the five Tolly Index parts and matches /hero.
- Copy is pointer-aware and human.
- The face morph is visible.

The audit is clean at every width: CLS 0.000, no console errors, and no text under 12 px apart from a hidden `kbd` on the 404 page.

One thing keeps Mobile below 9: tables and cards on the **director page clip their key figure at 360 and 320 px**. 360 is the most common Android width. That is the last major.

---

## 2. Status of REVIEW-2 items and the round-1 partials

| # | Item | Status | Evidence |
|---|---|---|---|
| R2-1 | Ticket key clips on phones | **Fixed** | 2-column key, no overflow at 320, 360 or 390 (`ovf*.txt`, `p320/_hero_nani_320_light_00.png`, `dk/_directors_390_dark_04.png`) |
| R2-2 | Annexure "Star Score" | **Fixed** | No "Star Score", `starScore` or "demo" in the HTML of /annexure/*. Parts match /hero/prabhas: 69.2 / 83.6 / 42.8 / 78.7 / 49.5 and 71.2, No. 4 (`pg/_annexure_heroes_prabhas_390_light_00.png`) |
| R2-3 | Friday desktop empty column | **Fixed** | Chip row above a full-width card (`int/fri_1440light_0.png`, `desk/__1440_dark_02.png`) |
| R2-4 | "1 films" | **Fixed** | "Not ranked yet: needs 4 films with a result · One earlier film with a hero we track, and it has no result yet." |
| R2-5 | Selected chip cut off | **Fixed** | Chip 169–331 inside a strip at 17–373 |
| R2-6 | Edge-fade block | **Fixed** | `mask-image: linear-gradient(90deg,#000 calc(100% - 32px),transparent)` |
| R2-7 | Swipe reveals blank | **Fixed** | The neighbouring week peeks in, with rubber-band resistance at the ends (`int/fri_swipe_peek.png`, `int/fri_swipe_end.png`) |
| R2-8 | "Back:" label on the last week | **Fixed** | "Last announced week", and next is disabled |
| R2-9 | Hover changes the height | **Fixed** | `#duel` top 1650 on all five hovers |
| R2-10 | Back 25 px off | **Fixed** | 960 → 960 in light and dark |
| R2-11 | Scatter label collision | **Fixed** | The tapped label moves to the free side (`int/sc_tap.png`) |
| R2-12 | Terms and device copy | **Fixed** | "Hit % vs. films". "Open any hero…". Touch: "Tap a bar … and again to open it". Mouse: "Point at a bar … click to open it" |
| R2-13 | Poll copy | **Fixed** | "2 calls so far. Percentages show once 10 people have called it." |
| R2-14 | Grey release titles | **Fixed** | All titles in ink, with ↗ for external links |
| R2-15 | Releases chart intro | **Fixed** | "Pick a year to see its numbers and open its films below." |
| R2-16 | Film-page keys | **Fixed** | 2 keys on /film/rrr-2022 |
| R2-17 | Releases week navigation | **Fixed** | Same arrows plus "Next: Fri 18 Dec" (`pg/_releases_390_light_00.png`) |
| R2-18 | Head-to-head offset | **Fixed** | The section is deliberately centred (kicker, title and intro) |
| R2-19 | Annexure tables on phone | **Fixed** | Stacked cards and plain wording (`pg/_annexure_sources_390_light_00.png`) |
| R2-20 | Compare precision | **Fixed** | One decimal in both places (69.2 / 67.7 / 70.9) |
| R2-21 | Compare summary snap | **Fixed** | Nani's card FLIPs to the middle, then Mahesh fades in (`int/cmp_add_SHEET.png`, frames 15–20) |
| R2-22 | "vary by 10.0" | **Fixed** | "steady: most films land within 10 points of his average" |
| R2-23 | /directors numerals and initials | **Fixed** | "with 3 of these heroes". Initials "SU", "SI", "SR" |
| R2-24 / R1-8 | Face morph | **Fixed** | The face grows from row size to banner size over about 300 ms (`int/nav_hero_light_SHEET.png`). Count-up ends about 580 ms after arrival |
| R2-25 | Long phone footer | **Partly** | Now 2 columns, but labels wrap ("…side by / side", "…year by / year") and the rows go out of line (new #4) |
| R2-26 | Truncated chart labels | **Fixed** | "Baahubali 2", "Baahubali" (`pg/_films_390_light_00.png`) |
| R1-3 | Ticket key everywhere | **Fixed** | |
| R1-9 | Back restore | **Fixed** | 0 px |
| R1-21 | Friday chip strip | **Fixed** | |
| R1-39 | Terminology | **Fixed** | |

Regression checks, all still good:
- Leaderboard re-sort (`int/lb_box_mid.png`).
- Show more / Show fewer: button y 399.2 → 398.7.
- Row expand.
- Theme circular reveal.
- Menu sheet.
- Search palette, including Enter to /film/rrr-2022.
- Keyboard order with roving rows, and ⌘K opens the palette.
- Hero filter and releases year picker stay put (398.94 → 398.94 and 398.86 → 398.86).
- Reduced motion: podium final at 300 ms, navigation instant, 0 running animations.
- Share copies `/?duel=allu-arjun,nani#duel`.

---

## 3. New workables

**1. The director page clips its figures at 360 and 320.** **Major** · /director/[slug] (e.g. s-s-rajamouli) · 360 and 320, both themes.
- Repro at 360: in "Films · Newest first", the Gross column is cut ("₹1,300 c", header "GROS"). The table is 355 px wide in a 326 px box, with no scroll cue (`int/dir_films_360.png`). At 390 it just fits (367 in 356).
- Repro at 320:
  - The Gross column is reduced to "₹1" (`int/dir_films_320.png`).
  - Every "Heroes he works with" card overflows its section by 19 px, so "100%" is cut (`p320/_director_s-s-rajamouli_320_light_01.png`; `ovf320.txt`: `LI.wk r=323 card=304`).
  - The Last-5 stat tickets spill out of their cell (r=308 against 304).
- Fix, films table: give the title cell `min-width:0` and let it wrap. Make Gross `white-space:nowrap; width:1%`. Make the year column narrower (`width:3.2em`) or fold the year into the title's meta line below 400 px. Hide the "reported, worldwide" sub-header below 400 px, or move it to the section intro.
- Fix, heroes-he-works-with cards: `.wk{grid-template-columns:auto minmax(0,1fr) auto}` with `min-width:0` on the middle column. Drop the % to 22 px below 360.
- Fix, stat grid: let the Last-5 tickets wrap or scale (`.tix{flex-wrap:wrap}`, or 0.85× tickets below 360).
- Apply the same table rule to the hero page "Every film" table, which overflows at 320 (301 in 286).
- Check: `ovf.js 320 /director/s-s-rajamouli /hero/nani` and `ovf.js 360 …` report no clipped element and no `.tblwrap` with scrollWidth > clientWidth.

**2. The "= All" total column is hidden on phones.** **Minor** · /releases "How the total adds up" · 360 and 390.
- Repro: the table is 404 px wide in a 356 px box at 390, so the total column (the point of the table) is off-screen with no cue (`int/rel_total_390.png`).
- Fix: fit 5 columns with short headers ("Year · Wikipedia · + missed · + dubbed · Total") and the sub-labels in a caption, or pin Total next to Year.
- Check: no `.tblwrap` overflow on /releases at 360.

**3. Remaining 320 px rough edges.** **Minor** · 320 only.
- /hero/*: the filter "All" is 40×44 (below 44 wide). Give it `min-width:44px`.
- /films: the y-axis title "↑ Gross, reported worldwide (log scale)" runs 8 px past the card (`text … r=312 card=304`). Shorten it to "↑ Gross (log)" below 360.
- /directors: "Athili Sattibabu LKG" is truncated with an ellipsis in the pairing list. Allow it to wrap.
- 404: the search placeholder truncates ("Find a hero, a film or a director"). Use "Find a hero or film" below 360.

**4. The phone footer's two columns go out of line.** **Polish** · every page · 360–390.
- "Compare heroes side by / side" and "Every release, year by / year" wrap onto widow lines, so column 1's rows no longer line up with column 2. "About us" then sits alone with an empty right column (`pg/__390_light_05.png`).
- Fix: shorter labels on phones ("Compare heroes", "Releases by year"), and place "About us" under "About the data" in column 2.

**5. The Friday week title slides under the fixed arrows.** **Polish** · / Friday · phone.
- During the week slide, the incoming "NEXT WEEK" passes beneath the ‹ › buttons for about 2 frames (`int/fri_next_390light_SHEET.png`, frames 3–4).
- Fix: clip the sliding head layer to `right: <arrow cluster width>`, or give the arrow cluster a surface-coloured backplate.

**6. The annexure hero footnote is misaligned.** **Polish** · /annexure/heroes/*.
- "Tolly Index v3.0 · figures as of 25 Nov 2026" sits flush with the card's left border (x=17), outside the 18 px content padding that everything else uses (`pg/_annexure_heroes_prabhas_390_light_01.png`). Move it inside the padded block.

**7. A footnote link adds extra line height.** **Polish** · /directors (and other `…Data as of … How we count →` footers).
- The line holding "2026. How we count →" is visibly taller than the lines above it (`dk/_directors_390_dark_04.png`, bottom). The link's inline-block padding inflates the line box. Use `display:inline; padding-block:0`, or put the link on its own line.

---

## 4. Counts

New workables: 0 blocker, 1 major (#1), 2 minor (#2, #3), 4 polish (#4–#7).
REVIEW-2 items: 25 of 26 fixed, 1 partly (#25 footer). Round-1 partials: all 5 fixed.

## 5. Verdict

**NOT SATISFIED, but very close.**

Five categories are at 9. Mobile is 8.5 because of one major: the director page clips its gross figures at 360 (the most common Android width) and its pairing cards at 320 (#1).

To get to SATISFIED:
1. Fix #1, applying the same table rule to the hero "Every film" table at 320.
2. Make the releases total column visible (#2).
3. Re-run `s/ovf.js` at 320 and 360 and confirm no clipped elements and no overflowing `.tblwrap`.

With those done, I expect to sign off at 9+ everywhere. #3–#7 can follow as polish.
