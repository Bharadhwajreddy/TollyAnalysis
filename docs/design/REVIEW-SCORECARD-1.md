# Tollywood Analysis: design review, round 1

Build reviewed: http://localhost:3100 (production). Viewports: 360 and 390 phones (isMobile, hasTouch), Pixel 7 (412), 768, 1440. Light (Wine) and dark (Night show). Reduced motion checked.
Shots: `/tmp/claude-0/-home-user/cfdbb0be-0be4-55cb-9b15-6957269073b0/scratchpad/expert/` (home/, pg/, int/, dk/, tab/). Frame sequences are in `int/*_SHEET.png` (contact sheets, about 80–120 ms per frame, read left to right, top to bottom).
Scripts: `.../expert/s/` (sweep.js, audit.js, i_*.js).

Test votes: I cast one prediction on "Pocket Rockkets" (Hit) and one 2★ rating on "Alias Rukmini" through the real poll API. Clear them before launch.

---

## 1. Verdict

**Not yet.** The Scorecard direction is in place and it reads well. The cricket-table metaphor works, the ticket stubs are a strong, ownable idea, and the Wine and Night show palettes look professional. Every section in the agreed home-page order is there, in the right order. Nav is Heroes, Directors and Compare only, and there is no Star Score anywhere. Copy is mostly human and warm.

It does not yet meet the "seamless, highly detailed, beautiful on phones" bar, for four reasons:

1. **The ticket system is incomplete and, in dark mode, illegible.** The legend leaves out Disaster and Not reported. In Night show, Blockbuster and Hit are near-identical greens, and Flop and Disaster near-identical reds. The letters inside the stubs are white on light fills, at about 2:1 contrast.
2. **Rank numbers contradict each other across pages.** Prabhas is "No. 4" on his page, in search and in compare, but 5th on the leaderboard. RRR is 3rd on the home films list but "No. 19 of all films" on its own page.
3. **Several transitions show double-exposed text.** This happens on leaderboard re-sorts, Friday week slides, theme switches, page transitions and adding a hero on Compare. There is also a blank frame on "Show fewer" and a scroll jump on arriving at a page.
4. **Several phone layouts are compromises rather than designs.** The 3+2 wrapped segmented controls, the hero × director matrix that hides its own selected pair, the compare table that clips its third hero, and the scatter's tap-dense cluster all fall in this group.

| Area | Score /10 |
|---|---|
| Visual design | 7.5 |
| Mobile UX | 6.5 |
| Interaction design | 7 |
| Motion | 6 |
| Copy | 7.5 |
| Consistency across pages | 6 |

Automated results: no horizontal page overflow on any page tested. CLS is 0.000 everywhere. No console errors (only preload warnings on hero and compare pages). Text contrast passes AA in both themes apart from the items listed below. Sub-12 px text is limited to a few role labels and chart labels.

---

## 2. Workables

Format for each item: priority · where (page / viewport / theme) · likely files · problem (screenshot) · fix · acceptance check.

### P0: broken or contradictory

**1. Tied ranks shown differently in different places.** P0 · /, /heroes, /hero/prabhas, /compare, search palette, Friday and film hero cards · all viewports.
- Files: `lib/home/data.ts` (`rank: t.rank`), `components/home2/leaderboard.tsx` (shows `pos = i+1`), `app/hero/[slug]/page.tsx`, `components/compare/compare.tsx`, `components/search/command-palette.tsx`.
- Problem: Mahesh Babu and Prabhas are both 71.2. The leaderboard numbers them 4 and 5. The hero page says "No. 4 of 56" while its arrows read "‹ #4 · #6 ›". Compare shows "#4 Prabhas" and "#4 Mahesh Babu". Search shows both as "No. 4".
- Screenshots: `pg/_hero_prabhas_390_light_00.png`, `pg/_compare_heroes_prabhas_nani_mahesh-babu_390_light_00.png`, `int/search_pra.png`, `home/__390_light_00.png`.
- Fix: produce one rank per hero, in one place. Either break ties on the unrounded index, or show a shared rank as "=4" everywhere (leaderboard included), with prev/next arrows going to #3 and #6.
- Check: for every hero, the rank on the leaderboard, hero page header, prev/next arrows, search, compare chips, Friday card and film card is identical.

**2. Film rank on film pages contradicts the home films list.** P0 · /film/rrr-2022, /film/baahubali-2-the-conclusion-2017 · all viewports.
- Files: `app/film/[slug]/page.tsx`, `lib/home/data.ts` (the loved list).
- Problem: the home list ("Telugu-made films only") ranks Baahubali 2 #1 and RRR #3. Their pages say "No. 5 of all 1,473 scored films" and "No. 19 of all 1,473". "Best of 2017" also includes Mersal and Thondimuthalum Driksakshiyum while the home list says Telugu-made only.
- Screenshots: `dk/_film_rrr-2022_412_dark_00.png`, `pg/_film_baahubali-2-the-conclusion-2017_390_light_00.png`, `pg/_film_baahubali-2-the-conclusion-2017_390_light_01.png`.
- Fix: use the same population everywhere, or label both. For example: "No. 3 of 1,331 Telugu films · No. 19 counting dubbed films". The year list should do the same, or say "including dubbed".
- Check: the rank on RRR's page equals its position in the home "Most loved" list (or the label says why it differs).

**3. The ticket key is missing two of its marks.** P0 · every TicketKey (home leaderboard, /heroes, hero career, director career, compare, directors) · all.
- Files: `components/home2/tickets.tsx` (`TicketKey` items).
- Problem: Disaster (D) tickets appear in nearly every list (Allu Arjun's last 5 starts H D B…) and grey dashed "–" tickets are everywhere on /heroes and /releases, yet the key shows only Blockbuster, Hit, Average, Flop and New. /methodology has the full key, so the site contradicts itself.
- Screenshots: `pg/_heroes_390_light_03.png`, `home/__390_light_00.png`, `pg/_methodology_390_light_01.png`.
- Fix: add "Disaster" and "No result / OTT" to `TicketKey`. Lay it out as 7 items in a 4+3 grid on phones (not a centred wrap with an orphan). Show only the outcomes present in that table, keeping the order fixed.
- Check: every ticket letter visible on a page has a matching key entry on that page.

### P1: clearly below the bar

**4. Night show result colours can't be told apart, and the letters in the tickets are unreadable.** P1 · dark mode, every ticket and career bar chart.
- Files: `app/globals.css` lines 131–137 and 174–180 (`--r-bb #3fbf7a` vs `--r-h #67c98c`, `--r-f #f0705f` vs `--r-d #d4513f`), and `components/home2/tickets.tsx` (letter fill `#fff`).
- Problem: B and H differ only slightly in lightness, as do F and D. In Nani's dark career chart, blockbuster and hit bars look the same. White letters on #67c98c, #e6b33a and #f0705f are about 2.0–2.3:1.
- Screenshots: `dk/_hero_nani_412_dark_00.png`, `home/__360_dark_03.png` ("Comes in on" F F – D D: F and D are the same red).
- Fix: in dark, spread lightness so the pairs separate. Blockbuster should be a deep saturated green (about #1f9d5c) with a white letter, and Hit a lighter green (#7fd6a0) with a dark-ink letter. Disaster should be a deep oxblood (#a3352a) with a white letter, and Flop a coral (#f28b7c) with a dark letter. Pick the letter colour per fill so each letter reaches 4.5:1. In light, check that A (#c48d0c) with white text (3.0:1) also passes, or switch to a dark letter.
- Check: in dark, adjacent B/H and F/D tickets have a ΔL of at least 15 (OKLCH). Every ticket letter is at least 4.5:1 against its fill.

**5. Rank-by controls wrap 3+2 on phones.** P1 · /, /heroes (Tolly Index | Box office | Hit % / Hits | Form) and /films lists (3+1) · 360–412.
- Files: `components/home2/seg.tsx`, `app/globals.css` `.seg` (around line 795).
- Problem: the pill wraps into two rows with ragged widths. It looks like a form, not a scoreboard switch, and the pill glides diagonally between rows.
- Screenshots: `home/__390_light_00.png`, `pg/_films_390_light_00.png`.
- Fix: on phones, make the segmented control one row that scrolls sideways (`overflow-x:auto; scroll-snap`), with a fade mask on the right edge. Keep the active pill auto-scrolled into view. Alternatively use shorter labels ("Index · ₹ · Hit % · Hits · Form") to fit 5 across at 360.
- Check: at 360 the control is one row high (≤ 48 px), and the selected option is always fully visible.

**6. Re-sorting the leaderboard double-exposes rows and counts across units.** P1 · / and /heroes · phone.
- Files: `components/home2/leaderboard.tsx` (`changeSort` FLIP), `components/home2/util.ts` (`tweenText`).
- Problem: during the FLIP, rows are transparent and overlap, so "Prabhas" and "Allu Arjun" text sits on top of each other at frames 1–2. Rank numbers travel with the rows and then change. The right-hand figure counts from 75.5 up to "₹5,046", an animation between two different units.
- Screenshot: `int/lb_box_SHEET.png`.
- Fix: give moving rows an opaque background (`--surface`) and raise rows that move up (`z-index`, `position:relative`). Keep the `#` column fixed: animate only the hero cell and value cell, and cross-fade rank digits in place. When the metric's unit changes, cross-fade the number (about 120 ms out, 180 ms in). Count only when the unit is the same.
- Check: no frame in a 40 ms capture shows two names overlapping. Numbers never show a value in a different unit mid-animation.

**7. "Show fewer" flashes an empty frame and jumps.** P1 · / leaderboard (also directors and films tables) · phone.
- Files: `components/home2/show-more.tsx` (shrink path with the `hold()` scroll-lock).
- Problem: after "Show all 56" then "Show fewer", one frame is completely empty (page background only). The next frame lands in a different place before settling.
- Screenshot: `int/lb_fewer_SHEET.png` (frame 2).
- Fix: keep the button pinned with a single `scrollTo` at the start, and animate height with `clip-path`/`max-height` on the wrapper rather than counter-scrolling every frame. Or collapse instantly and scroll the section top into view in one smooth motion. Do not call `flushSync`+`cancel` while a scroll correction is in flight.
- Check: a 30 ms frame capture of "Show fewer" has no frame without table content, and the button's on-screen y changes by ≤ 8 px.

**8. Page transitions double-expose, then jump to the top.** P1 · all page-to-page navigation · phone, both themes.
- Files: `app/layout.tsx` (`<ViewTransition default="page">`), `app/globals.css` lines 4951–5010, `components/home2/leaderboard.tsx` (`morph`).
- Problem: tapping Nani on the home leaderboard gives about 100 ms where the old leaderboard and the new career chart are both semi-transparent on top of each other. The new page first paints at the old scroll offset (mid-page, no banner), then jumps to the top. The face morph is not perceptible on phones.
- Screenshots: `int/nav_hero_SHEET.png` (frames 4–6), and the same with reduced motion in `int/rm_nav_SHEET.png` (frame 2).
- Fix: scroll to top before the snapshot is taken (`scroll={true}` and set `scrollTo(0,0)` in `onClick` before `startTransition`). Use an opaque new page that slides or fades up 12 px over the old one, with the old page fading out underneath (not a symmetrical cross-fade). Make sure the face element has the same `view-transition-name` in both trees (the leaderboard face and the hero-page avatar) so it morphs over about 350 ms.
- Check: in a 20 ms capture, no frame shows text from both pages, the new page's first visible frame is its top, and the avatar visibly moves from the row to the banner.

**9. Back navigation lands about 90 px off and shows the top of the page first.** P1 · back from /hero/* to / · phone.
- Files: the scroll-restoration setup in `app/layout.tsx` / `next.config.ts`, and the view-transition interaction.
- Problem: scrollY was 949, and back restored 863. The first frame after back shows the home banner, then it scrolls down.
- Screenshot: `int/nav_back_SHEET.png`.
- Fix: restore scroll before the transition snapshot (`history.scrollRestoration='manual'`, store `scrollY` per history key, and restore it in a layout effect before paint). Count-up and reveal elements should not change height after restoring.
- Check: back returns to within 4 px of the previous scrollY, and the top of the page is never shown in between.

**10. Friday week slide double-exposes.** P1 · / Friday · phone.
- Files: `components/home2/swap.tsx`, `components/home2/friday.tsx`, `app/pages2.css` (fri-*).
- Problem: on the next week arrow (and swipe), both weeks' headers, chips and cards are visible at once at partial opacity. "THIS WEEK / NEXT WEEK" and two card bodies overlap. Switching film cards shows the same thing briefly.
- Screenshots: `int/fri_next_SHEET.png` (frame 1), `int/fri_tap_SHEET.png` (frame 2).
- Fix: set `overflow:hidden` on the stage and give layers an opaque `--surface` background. Slide the full width (100%) so the layers sit side by side, not on top of each other. Or run the leaving layer to opacity 0 within the first 40% before the incoming one passes 30%. Let the swipe follow the finger (translate with touchmove, snap on release), not trigger only on touchend.
- Check: no frame shows text from two weeks overlapping, and during a swipe the card moves with the finger.

**11. Theme switch shows half-themed frames with invisible text.** P1 · menu sheet and footer Theme toggle · both directions.
- Files: `components/layout/theme-toggle.tsx`, `app/globals.css` (colour transitions).
- Problem: at about 200 ms, menu labels and the "Announced for 2027" titles disappear (text colour transitions to the background colour before the background changes). The "Home" pill stays light on a dark sheet.
- Screenshot: `int/theme_SHEET.png` (frame 1).
- Fix: switch the theme in one frame. Use `document.startViewTransition` with a short root cross-fade (about 200 ms) or a circular reveal from the toggle, and turn off per-element `color`/`background` transitions while switching (add `.theming * { transition:none !important }` for one frame).
- Check: no frame has text with contrast below 3:1 against its own background during a switch.

**12. Hero × director matrix hides its own selection on phones.** P1 · /directors "Who works with whom" · 360–412.
- Files: `components/scorecard/pairings.tsx`, `app/pages2.css`.
- Problem: the default selected pair (E. V. V. Satyanarayana × Allari Naresh) is in a column off-screen to the right, so the highlighted row looks empty. Many visible rows look blank (S. V. Krishna Reddy, G. Ram Prasad, Jeevitha Rajasekhar). There is no hint that the grid scrolls sideways.
- Screenshot: `pg/_directors_390_light_01.png`.
- Fix: on phones, auto-scroll the matrix so the selected cell is centred, add a right-edge fade with "Swipe for more heroes →", and keep the director column sticky with a shadow when scrolled. Better still, swap to a list on phones: one row per pair, sorted by films together, each with a ring and tickets.
- Check: at 390 the selected pair's circle is visible on load, and every row shows at least one circle or the layout makes clear why it is empty.

**13. The compare table clips the third and fourth hero on phones.** P1 · /compare?heroes=prabhas,nani,mahesh-babu · 390.
- Files: `components/compare/compare.tsx`, `app/globals.css` `.cmpt` (around lines 4589–4660).
- Problem: "Every number" shows two columns plus a 10 px sliver of Mahesh Babu, with no scroll hint. The labels "part of the score" repeat five times. Last-5 tickets run off the edge.
- Screenshot: `pg/_compare_heroes_prabhas_nani_mahesh-babu_390_light_01.png`.
- Fix: at ≤ 480 px with 3–4 heroes, fit the columns (min-width about 76 px, value only, sub-line hidden or 12 px) with a sticky label column. Or switch to one card per metric with the heroes as rows (like "Part by part" above it, which works well). Use a sticky header row with coloured dots, and replace the repeated "part of the score" with a group header "Tolly Index parts".
- Check: at 390 with 3 heroes every value is visible without horizontal scroll, and with 4 heroes the table either fits or shows a visible scroll affordance.

**14. Adding or removing a hero on /compare triggers a full-page cross-fade.** P1 · /compare · phone.
- Files: `components/compare/compare.tsx` (`router.replace`/`push` inside the page transition).
- Problem: "+ Add a hero" ghosts the whole page, banner included, as if navigating.
- Screenshot: `int/cmp_add_SHEET.png` (frame 2).
- Fix: update the URL with `history.replaceState` (or `router.replace(url, { scroll:false })` outside the page `ViewTransition`). Animate only the new chip (height grows in, 220 ms), the new summary card and the new column. "+ Add a hero" should open the picker focused instead of silently adding the next hero.
- Check: in a frame capture of adding a hero the banner never changes opacity, and the new chip animates in on its own.

**15. Scatter is hard to tap on phones, and the tooltip is a dead end.** P1 · / "More films, or more hits?" · 360–412.
- Files: `components/home2/scatter.tsx`, `components/layout/tip-layer.tsx`.
- Problem: about 40 avatars of 24 px overlap in the 10–25 films × 40–80% zone, so a tap often hits the wrong hero. Three identical "S" circles and a "TR" can't be told apart. Only one hero label is shown at 390, compared with about 14 on desktop. The tooltip has no way to open the hero, because a second tap only closes it.
- Screenshots: `home/__390_light_02.png`, `int/sc_tip3.png`.
- Fix: snap a tap to the nearest dot (Voronoi or nearest within 22 px) and enlarge the tapped dot to 36 px with a ring. Add "Open Nani's page →" to the tooltip (`data-tip-go` behaviour for `.pdot`). On phones, show labels for the top 5 and for whoever is tapped. Give no-photo heroes full initials ("SR", "SS") and a neutral fill, or a silhouette. Optionally add pinch or "Zoom in on the crowd".
- Check: on Pixel 7, tapping the centre of the cluster ten times selects the intended dot 9 of 10 times, and the tooltip links to the hero page.

**16. "Then send it to the group chat", but there is no share.** P1 · / Head to head · all.
- Files: `components/home2/duel.tsx`.
- Problem: the copy promises sharing, but there is no share button and the pair is not in the URL.
- Fix: add a "Share this" button (Web Share API on phones, copy-link fallback with a toast) that links to `/compare?heroes=a,b`. Keep the pair in `?h2h=a,b` on the home page too.
- Check: tapping Share on a phone opens the native share sheet with a URL that reproduces the pair.

**17. "Ctrl K" keyboard hint shown on phones.** P1 · banner search field and header search · 360–412, touch.
- Files: `components/search/kbd-k.tsx`, `components/home2/banner.tsx`.
- Problem: a keyboard chord is meaningless on touch, and it also truncates the placeholder at 360 ("Find a hero, director or …").
- Screenshot: `home/__360_dark_00.png`.
- Fix: hide `KbdK` under `@media (hover:none), (pointer:coarse)`. Show ⌘K on Apple platforms and Ctrl K elsewhere (check this at runtime).
- Check: at 360 touch the placeholder is not truncated and no Ctrl K chip appears.

**18. The releases chart reuses the OTT colour for "this year so far", and the x-axis misses 2026.** P1 · /releases "Releases per year" · all.
- Files: `components/scorecard/year-chart.tsx`, `components/charts/year-charts.tsx`.
- Problem: the 2026 bar is hatched in the pink used for "Telugu, direct to OTT", but 2026 has 0 OTT releases. The axis ends at 2025 while the last bar is 2026. The "176" label collides with the 2025 bar.
- Screenshot: `int/rel_chart.png`.
- Fix: show the partial year as the same stacked colours with a dashed outline and 50% fill (or diagonal hatch in neutral ink). Add "2026 so far" under the bar and put the 176 label above that bar only.
- Check: no colour in the chart means two things, and the last tick reads 2026.

**19. Three links to /heroes in a row near the bottom of the home page.** P1 · / · all.
- Files: `app/page.tsx`.
- Problem: "Every chart we have" (with a "+" that suggests expanding, but it navigates to /heroes), then "Pick your hero / All heroes →", then "Keep digging / Full ranking · Open →". There are also four "Open →" cards that repeat the menu. This is the most generic-feeling part of the site.
- Fix: remove the "Every chart we have" card, or point it at a real charts page with an arrow icon, not "+". Turn "Keep digging" into one compact row of 4 icon tiles (2×2 on phones) with specific verbs ("See all 56", "Directors' table", "Line them up", "Every Friday since 2000"). On phones, make "Pick your hero" a two-row horizontal face rail (snap-scroll) instead of 8 rows of 3. At 1440, fix the 11+11+2 orphan with 12 per row or a count that divides evenly.
- Check: at most one link to /heroes after the Head-to-head section, and the cast block is ≤ 360 px tall on a 390 phone.

**20. Hero and director stat lines wrap mid-phrase in the Friday and film cards.** P1 · / Friday card, /film/* hero and director cards · 360–412.
- Files: `app/pages2.css` `.tw-hero`, `.fc-*` stat grid.
- Problem: "hit rate · 8 of / 29", "hits in his last / 5", "hit rate · 10 of / 10", "best run of / hits".
- Screenshots: `home/__360_dark_03.png`, `pg/_film_baahubali-2-the-conclusion-2017_390_light_00.png`.
- Fix: use a two-line stat: the big number, then a short label ("hit rate", "best run", "last 5"), with the "8 of 29" detail as its own line, using `white-space:nowrap` on the fragments. Or shorten to "28% · 8/29".
- Check: no stat label in these cards wraps to a line that holds only a number.

**21. The Friday chip strip has the wrong ARIA orientation and keys on phones.** P1 · / Friday · phone.
- Files: `components/home2/friday.tsx` (line 261: `aria-orientation="vertical"`, Up/Down only).
- Problem: on phones the film list is a horizontal chip row, but it is announced as vertical and only answers Up/Down. Left/Right go to weeks. There is also no visible cue that more chips sit off-screen (the 3rd chip is cut at the edge, which helps, but there is no fade).
- Fix: set the orientation from the layout (`matchMedia`). On phones, Left/Right move between films within the tablist and the week buttons handle weeks. Add an edge fade mask on the strip.
- Check: a screen reader announces "tab, 2 of 4, horizontal" on phones, and the arrow keys follow the visual direction.

### P2: polish

**22. Podium "3" block clipped by the banner's bottom edge.** All phones (`home/__390_light_00.png`). In `components/home2/banner.tsx` and CSS, give the podium steps enough height that the digit sits fully inside, or align the digits to the top of each step. Check: the 1/2/3 digits are fully visible at 360–1440.

**23. Leaderboard value lacks its unit on phones.** On /, Box office mode shows "₹5,046" with "cr · 11 films" underneath (`int/lb_box_done.png`). Show "₹5,046 cr" on one line with "11 films" below, so the figure is complete. Same for Hit % ("13 of 19"). Check: every headline number carries its unit.

**24. Expanding a row pushes content before the panel animates.** On / and /heroes (`int/lb_expand_SHEET.png`, frame 0), the next rows jump down immediately while the panel content fades. Animate the panel height from 0 (or use `grid-template-rows: 0fr→1fr`), 280 ms, then stagger the bars. Collapse should mirror it. Check: no frame shows the next row moving by more than half the final distance in the first 40 ms.

**25. Nested tap targets in leaderboard rows.** The row expands but the name is a link (19 px tall), so a tap near the name navigates. Make it clear: the chevron gives expand, the name gives navigate. Add a visible "Open page →" in the row on phones, or make the whole row expand and keep only the in-panel link. On /heroes this also creates 2 tab stops × 56 rows; use roving tabindex. Check: misfire rate in testing (tap the name area 10 times) is consistent with the label.

**26. Menu sheet open is a cross-fade where the links appear before the sheet background.** Phone (`int/menu_open_SHEET.png`, frame 1: "Home Heroes" floats over the banner). Animate the sheet as a single unit (`clip-path: inset(0 0 100% 0)` → `inset(0)` with content fading in 60 ms later). Also consider richer menu rows (an icon and a one-line description, as on the "Keep digging" cards) so the menu feels designed. Check: no frame shows menu text without its background.

**27. Search palette details.** The placeholder is truncated at 390 ("Search heroes, directors, fil…"); use "Search heroes, films…" (`int/search_pra.png`). Bold the matched substring. Show "Recent" and "Top heroes" groups with keyboard hints only on non-touch devices. Results are capped at a height that hides films. Show "See all 12 films" in-list. Check: typing "pra" highlights "Pra" in each result.

**28. Polls show percentages from a single vote.** "Hit 100%" from 1 prediction (`int/poll_changed.png`). Below 10 votes, show counts ("1 call so far") and hide the bars. "One rating per device" sounds like a rule; say "You can change your vote any time". Animate the fill from 0 when results reveal (it currently snaps). Check: with fewer than 10 votes no percentage is shown.

**29. Directors banner and other 3-stat banners leave an orphan.** /directors ("49 up and coming"), /releases, /methodology, and the compare summary with 3 heroes (`pg/_directors_390_light_00.png`, `pg/_methodology_390_light_00.png`). Use 3 columns at ≥ 360 with smaller numerals, or 2+1 with the third spanning full width as a deliberate footer line. Check: no stat sits alone in a half-width cell.

**30. Inconsistent row layout on the director film list.** /director/s-s-rajamouli: the hero name sometimes sits inline after the verdict ("Super hit Prabhas") and sometimes on its own line (`pg/_director_s-s-rajamouli_390_light_01.png`). Always put cast on its own line. Check: every row uses the same three-line structure.

**31. Director initials use the last two words.** "Murali Kanth Devasoth" shows "KD" and "Kishore Kumar Pardasani" shows "KP" (`components/home2/util.ts` `initials`). Use first + last ("MD", "KD") and handle initialled names ("S. S. Rajamouli" → "SR"). Check: initials match first and last name for 10 sampled directors.

**32. Up-and-coming copy.** "One more result…" sits next to "2 more results…" (mixed numeral style). "with Vishwak Sen" appears for director Vishwak Sen. Use numerals consistently ("1 more result") and exclude the director from his own "with". Files: `app/directors/page.tsx`. Check: there are no self-references.

**33. Releases: the type filter persists into years where it is empty, and zero-count tabs stay active.** Choosing OTT, then 2010, gives "No films of this type in 2010" (`int/rel_2010.png`). Disable tabs with 0 and reset to All when the chosen type is empty in the new year. Year change also jumps 330 px to `#list` while the list fades (`int/rel_prev_SHEET.png`). Keep the year picker fixed under the finger. Check: the picker's on-screen y changes by ≤ 8 px on prev/next.

**34. Releases rows repeat a "Theatres" chip on 90% of rows.** `pg/_releases_390_light_01.png`. Show a chip only for OTT and Dubbed. Put the status ticket ("N", "–") in a fixed slot (right-aligned, top), not trailing the title wherever it wraps. Check: chip count equals OTT plus dubbed rows.

**35. Film page tail links wrap with a dangling separator.** "Film article ↗ · How we score films ·" then "Suggest a correction" on its own line (`pg/_film_baahubali-2-the-conclusion-2017_390_light_01.png`). Use a flex-wrap list with gap and no text separators. Check: no line ends in "·".

**36. Film "The result" quote is sometimes not about the result.** RRR quotes a Comic Book Resources review line (`dk/_film_rrr-2022_412_dark_00.png`). Prefer a box-office verdict sentence, or label it "What critics said". Check: each quote supports the verdict shown.

**37. Hero "About" copy reads like a data dump.** "Family: Father Uppalapati Surya Narayana Raju; relatives Krishnam Raju" and "Siima" (it should be SIIMA) (`pg/_hero_prabhas_390_light_03.png`). Write a sentence ("Nephew of Krishnam Raju"), fix acronyms, and skip empty fields. Check: no field reads "relatives X".

**38. Score-part denominators differ without explanation.** "Fame: 8th of 51" while the others are "of 56" (hero page). Add "(5 heroes have no follower data)" or rank everyone. Check: each differing denominator has a reason shown.

**39. Terminology drift.** The scatter says "Success ratio (%)", everywhere else says "Hit %". The films scatter key reads "Hit or blockbuster / Flop or disaster" with ring dots, while the rest of the site uses tickets. "Tap any hero" is shown on desktop. Unify on "Hit %", use ticket-coloured dots with the same key, and use "Tap or click" or device-aware copy. Check: grep shows no "Success ratio".

**40. "Better ↗" label contrast is 3.5:1 at 12 px** (`components/home2/scatter.tsx`, colour `--r-h`). Use `--accent-ink` or a darker green. Check: ≥ 4.5:1 in both themes.

**41. Sub-12 px text on phones.** Role labels "The hero / The director" (11.5 px), "Now showing" badge (11.5), "this film" tag (10.5), /annexure "Section 1" eyebrows (11), /releases "Fri 4 Dec · In theatres" (11), /films chart axes (11), and scatter initials (10). Raise to 12 px minimum. Check: the audit script reports 0 text nodes under 12 px outside SVG tick labels.

**42. Footer theme toggle buttons are 40 px tall** (below 44), and the footer link "data credits" is 15 px tall. Pad to 44. Check: audit shows no footer target under 44 px.

**43. Hero page filter (All / Hits / Flops / Not reported) blanks a block and then scroll-jumps.** `int/hero_flt_SHEET.png` frames 4–7. Keep the segmented control pinned (scroll compensation in a single step) and fold rows from the bottom. Check: the control's on-screen y is stable.

**44. Tablet (768) shows the hamburger even though there is room for Heroes · Directors · Compare.** `tab/__768_light_00.png`. Lower the nav breakpoint to about 720. Check: inline nav at 768.

**45. Preload warnings on hero and compare pages** ("preloaded using link preload but not used"). Only mark the above-the-fold portrait as `priority`. Check: no preload warnings in the console.

**46. Phone friction on the Friday card.** "Comes in on" tickets have no inline key, and the prev/next week arrows have no week label on phones. Show "Next: Fri 11 Dec" under the arrow, or as its accessible text visibly. Check: users can tell where the arrow goes without tapping.

**47. The motion language is not consistent.** The leaderboard uses 560 ms count-ups, the hero banner count-up runs over 1 s (13.7 → 73.1 while the page is already readable), Swap is 360 ms, show-more is 240–520 ms, and the menu fade is about 200 ms. Define three tokens (fast 160, base 280, slow 420 ms, one easing) and cap count-ups at 600 ms, starting only when visible. Check: no UI animation longer than 600 ms except the first podium reveal.

---

## 3. What I need to see next round

1. Tie and rank consistency (#1, #2) verified on Prabhas and Mahesh Babu across all 7 surfaces, and film ranks matching the home list.
2. The complete ticket key everywhere, and Night show tickets with B/H and F/D clearly distinct, all letters ≥ 4.5:1 (a screenshot of `/hero/nani` dark and `/heroes` dark).
3. Frame captures (≤ 40 ms) with **zero double-exposed frames** for: leaderboard re-sort, Friday week slide and film swap, page transition home → hero (with a visible face morph) and back, theme switch, compare add/remove, and Show more / Show fewer.
4. Back navigation restoring to within 4 px, and new pages arriving at their top on the first frame.
5. The phone layouts redesigned, not patched: one-row rank-by control, a phone version of the pairing matrix, a 3-hero compare that fits at 390, a scatter that is tappable with a link-through tooltip, and a compact end-of-home section.
6. A share action on Head to head, polls that hide percentages below 10 votes, and no Ctrl K hint on touch.
7. Re-run `s/audit.js` showing no text under 12 px, no tap targets under 44 px outside inline prose, and no contrast failures in both themes.
