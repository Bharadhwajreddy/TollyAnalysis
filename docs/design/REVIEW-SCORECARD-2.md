# Tollywood Analysis: design review, round 2

Build: http://localhost:3100 (production build of 7a6cf78, BUILD_ID newer than HEAD). Viewports: 360, 390 (isMobile + touch), 768, 1440. Light (Wine), dark (Night show), and reduced motion.
Shots: `/tmp/claude-0/-home-user/cfdbb0be-0be4-55cb-9b15-6957269073b0/scratchpad/expert/r2/` (pg/ = 390 light, dk/ = 390 dark, tab/ = 768, desk/ = 1440 light and dark, int/ = interactions). Motion was captured with a CDP screencast at about 16 ms a frame (`int/*_SHEET.png`, read left to right). Scripts: `expert/s/lib2.js`, `r2_*.js`, plus the round-1 `audit.js` and `sweep.js`.
Audit logs: `r2/a360l.txt`, `a390l.txt`, `a390d.txt`, `a768l.txt`, `a1440d.txt`.

Test vote: I cast one "Blockbuster" call on **Reality** (week of 25 Dec) through the real poll API. Clear it before launch, together with the two round-1 votes.

Note on method: Playwright `fullPage` screenshots reset touch emulation, which makes the "Ctrl K" chip show up in the sweep images. A viewport screenshot (`int/banner_touch.png`) shows the chip correctly hidden on touch. I ignored that artefact.

---

## 1. Scores

| Area | R1 | R2 /10 |
|---|---|---|
| Visual design | 7.5 | 8.5 |
| Mobile UX | 6.5 | 8.0 |
| Interaction design | 7 | 8.5 |
| Motion | 6 | 8.5 |
| Copy | 7.5 | 8.0 |
| Consistency across pages | 6 | 7.5 |

This is a big step up. All four round-1 headline problems are solved:
- Ranks now agree everywhere.
- Night show tickets are distinct: OKLCH ΔL is 27.7 for B/H and 22.0 for F/D, and every letter is at least 4.98:1.
- I found no double-exposed transition frame in any capture.
- The phone layouts have been redesigned: the matrix is a pairing list, compare fits 3 heroes at 390, the scatter enlarges the tapped dot and links through, and the cast is a face rail.

What keeps it from 9+ is a smaller set of new or leftover issues: a ticket key that clips on phones, a legacy annexure page that still shows "Star Score", the Friday section's desktop empty state, and a scatter of copy and consistency details.

Automated results: no page-level horizontal overflow (only inside scroll containers), CLS 0.000 on every page, no console errors or preload warnings, and no text under 12 px. The only contrast flags are false positives: selected segmented-control labels sit on a pill drawn by a pseudo-element.

---

## 2. Round-1 status

| # | Item | Status | Evidence |
|---|---|---|---|
| 1 | Tied ranks | **Fixed** | Leaderboard shows 4 / 4 for Mahesh and Prabhas. Prabhas page reads "No. 4 of 56" with ‹#4 · #6›. Compare shows #4 / #4. Search shows "No. 4" (`pg/__390_light_00.png`, `pg/_compare…_00.png`, `int/search_pra.png`) |
| 2 | Film rank vs home list | **Fixed** | RRR: "No. 3 of 1,156 Telugu films", matching home #3 (`pg/_film_rrr-2022_390_light_00.png`) |
| 3 | Ticket key incomplete | **Partly** | Key now lists only the marks present, Disaster and No result included. But film pages ("Best of 2022", "Came in on") show tickets with no key, and the 7-item key clips at ≤390 (new #1) |
| 4 | Night show ticket colours | **Fixed** | Dark letter contrast: B 4.98, H 10.3, A 9.4, F 7.6, D 5.9. ΔL B/H 27.7, F/D 22.0 (`dk/_hero_nani_390_dark_00.png`) |
| 5 | Rank-by wraps 3+2 | **Fixed** | One scrolling row with an edge fade at 360 and 390 |
| 6 | Re-sort double exposure | **Fixed** | Rank column fixed, moving rows opaque, value fades out then the ₹ figure fades in, with no count across units (`int/lb_box_mid.png`, `int/lb_box_light_SHEET.png`) |
| 7 | Show fewer blank frame | **Fixed** | No empty frame. Button y 399.2 → 398.7 (`int/lb_fewer_light_SHEET.png`) |
| 8 | Page transition | **Partly** | No double exposure, and the new page's first frame is its top (`int/nav_hero_light_SHEET.png`). The face morph from row to banner is still not perceptible (polish, new #24) |
| 9 | Back navigation | **Partly** | No flash of the top, but it restores to 925 against 900, which is 25 px off where ≤ 4 was asked (`int/nav_back_light_SHEET.png`) |
| 10 | Friday week slide | **Fixed** (new details) | Weeks slide side by side with no overlap and the swipe follows the finger (`int/fri_next_390light_SHEET.png`). See new #5–#9 |
| 11 | Theme switch | **Fixed** | Circular reveal from the toggle, with no half-themed text (`int/theme_SHEET.png`) |
| 12 | Pairing matrix on phones | **Fixed** | A list of director → hero chips with rings (`pg/_directors_390_light_02.png`) |
| 13 | Compare clips 3rd hero | **Fixed** | 3 columns fit at 390, with a "Tolly Index parts" group header (`pg/_compare…_01.png`) |
| 14 | Compare add/remove page fade | **Fixed** | Banner never fades and the new chip grows in (`int/cmp_add_SHEET.png`). There is a small layout snap (new #21) |
| 15 | Scatter tapping | **Fixed** (mostly) | Tapped dot enlarges with a ring, and the tooltip has "Open Sree Vishnu's page →" (`int/sc_tap_0.3.png`). Labels collide (new #11) |
| 16 | Share on head to head | **Fixed** | Copies `/?duel=allu-arjun,nani#duel` when Web Share is unavailable (`int/duel_share.png`) |
| 17 | Ctrl K on touch | **Fixed** | Hidden on touch (`int/banner_touch.png`) |
| 18 | Releases chart colours and axis | **Fixed** | 2026 is neutral and dashed, labelled "2026 so far", with 176 above it (`pg/_releases_390_light_00.png`) |
| 19 | Triple /heroes links | **Fixed** | Face rail on phone, 12+12 on desktop, and a 2×2 "Keep digging" grid |
| 20 | Stat lines wrapping | **Fixed** | Two-line stats ("48% / hit rate / 25 of 52") |
| 21 | Friday ARIA orientation | **Fixed** (code) | `aria-orientation` comes from the layout. The selected chip is not scrolled into view (new #5) |
| 22 | Podium digit clipped | **Fixed** | |
| 23 | Unit on value | **Fixed** | "₹5,046 cr" |
| 24 | Expand pushes rows | **Fixed** | Height animates and the bars stagger (`int/lb_expand_light_SHEET.png`) |
| 25 | Nested tap targets | **Fixed** | On touch the whole row expands, and the panel holds "Open Nani's page →". Roving tabindex is in place |
| 26 | Menu open | **Fixed** | The sheet reveals as one unit and the content follows. Rows now have icons and one-line descriptions (`int/menu_open_SHEET.png`) |
| 27 | Search palette | **Fixed** | Matches are underlined, results are grouped, and the placeholder no longer truncates (`int/search_pra.png`) |
| 28 | Poll percentages from one vote | **Fixed** | Counts only below 10 votes. The copy is still stiff (new #13) |
| 29 | 3-stat banner orphan | **Fixed** | 3 columns on /directors, /releases and /methodology |
| 30 | Director film rows | **Fixed** | Same 3-line structure on every row |
| 31 | Initials | **Fixed** | "KP" for Kishore Kumar Pardasani. "Su" / "SN" casing is mixed (new #23) |
| 32 | Up-and-coming copy | **Fixed** | "1 more result", and no "with Vishwak Sen" on his own card |
| 33 | Releases type filter and jump | **Fixed** | OTT 0 is disabled, and the year picker stays at y 399.36 → 399.36 |
| 34 | Theatres chip on every row | **Fixed** | Chips only for dubbed and OTT, and the status ticket sits in a fixed slot |
| 35 | Dangling separator | **Fixed** | |
| 36 | Film quote | **Fixed** | "Reported as a blockbuster by the film's Wikipedia article ↗" |
| 37 | Hero About copy | **Fixed** | "Son of …; nephew of Krishnam Raju", "SIIMA" |
| 38 | Fame denominator | **Fixed** | "8th of 51 · 5 heroes have no follower data" |
| 39 | Terminology and device copy | **Partly** | Still says "Success vs. films" (`components/home2/scatter.tsx:11`), shows "Tap any hero…" on desktop (`leaderboard.tsx:53`), and "tap another to change it" on desktop (`poll.tsx:141`) |
| 40 | "Better ↗" contrast | **Fixed** | Not flagged by the audit |
| 41 | Sub-12 px text | **Fixed** | 0 flagged |
| 42 | Footer targets | **Fixed** | |
| 43 | Hero filter jump | **Fixed** | Segmented control y 398.94 → 398.94 (`int/hero_flt_SHEET.png`) |
| 44 | Hamburger at 768 | **Fixed** | Inline nav (`tab/__768_light_00.png`) |
| 45 | Preload warnings | **Fixed** | None |
| 46 | Friday arrow destination | **Fixed** | "Next: Fri 18 Dec" under the arrow. On the last week the label reads oddly (new #8) |
| 47 | Motion tokens | **Fixed** | Count-ups end in about 520 ms. Menu, swap and theme run 280–420 ms. Reduced motion is instant (`int/rm_nav_SHEET.png`, podium final at 300 ms) |

Totals: 40 Fixed, 5 Partly (#3, #8, #9, #39, and #21 in practice), 0 Not fixed, 0 Regressed. The key overflow in new #1 was introduced by the #3 fix.

---

## 3. New workables

**1. Ticket key clips its last item on phones.** **Major** · /heroes, /hero/*, /directors ("Up and coming"), and every 7-item TicketKey · 360–390, both themes.
- Repro: open /hero/nani at 390. Below the career chart the key reads "Blockbuster · Hit · Average · Flo", cut at the card edge. At 360 on /heroes the probe finds `.key.key-g > span` at right=379 inside a 360 viewport. See `dk/_hero_nani_390_dark_00.png` and `pg/_directors_390_light_04.png`.
- Fix: `.key-g` should be `display:grid; grid-template-columns:repeat(auto-fill,minmax(104px,1fr)); gap:6px 12px` with `min-width:0` on items. No fixed 4-column track wider than the container. At ≤ 400 px, three columns reading B H A / F D N / – is fine.
- Check: no key item's right edge is beyond its card's content box at 320, 360 and 390.

**2. Legacy annexure hero page still shows "Star Score" and contradicting numbers.** **Major** · /annexure/heroes/prabhas (and all 89 heroes) · reachable from footer "Film-by-film evidence" → /annexure → Heroes.
- Repro: open /annexure/heroes/prabhas. It shows "Star Score 77.6/100", "Overall score 44.8/100", "Audience score — 0/24 insufficient", "Low confidence" and "Methodology mv-2026-09-demo", while the hero page says Tolly Index 71.2 with Audience 69. It also uses unstyled native selects and table rows with large blank heights. See `pg/_annexure_heroes_prabhas_390_light_00.png`.
- Fix: remove the Star Score row and the legacy metric set (`app/annexure/heroes/[slug]/page.tsx` KEYS). Show the five Tolly Index parts with the same values as /hero/[slug] and the coverage beside each, and drop "demo" from the methodology label. Restyle the filters with the site's `.seg` and select styles. If the page is not ready, unlink /annexure/heroes until it is.
- Check: `grep -ri "star score" .next/server/app` returns nothing, and the numbers on /annexure/heroes/prabhas equal those on /hero/prabhas.

**3. Friday on desktop: a one-film week leaves a tall empty list column.** **Major** · / Every Friday · 1440, both themes (this week's default state).
- Repro: at 1440, "This week" has one film. The left column is about 330 × 500 px of empty tinted panel beside the card (`desk/__1440_dark_02.png`). In Night show that panel is a warm brown (#22211e-ish) that does not belong to the cool palette.
- Fix: when a week has ≤ 2 films, let the list column show a compact "Next Friday" preview below the current films (faces, title, date, linking to the next week), or collapse the list into a header row and give the card the full width. Use the Night show `--surface-2` token for the column.
- Check: no empty region taller than 120 px inside the Friday card at 1440 for 1-, 2- and 3-film weeks.

**4. "1 films that we track".** **Minor** · Friday director card and the film-page director card.
- Repro: / → next week (Alcohol). The director card reads "1 / films / that we track" (`int/fri_390light_wk2.png`).
- Fix: pluralise the label (`film`/`films`, `hit`/`hits`, `result`/`results`) in `friday.tsx` `fc-stats` and on the film page. When the hit rate is "–" and hits are 0, show one line, "First film with a hero we track", instead of three empty stats.
- Check: grep the rendered home for "1 films" and "1 hits", with no matches.

**5. Selected Friday chip stays cut off on phones.** **Minor** · / Friday · 390.
- Repro: go to the week of 25 Dec and tap "King 100". The card swaps, but the chip stays clipped at the right edge ("King 10") in every frame (`int/fri3_swap_w3_390_SHEET.png`).
- Fix: on select, call `chip.scrollIntoView({inline:'nearest', block:'nearest', behavior: reduced ? 'auto' : 'smooth'})` on the strip only (it must not scroll the page).
- Check: the selected chip's bounding box is fully inside the strip after the tap.

**6. The strip's edge fade is a visible hard-edged block.** **Minor** · / Friday · phone, both themes.
- Repro: the right-edge fade is painted in `--surface` over the tinted `.fri-head`, so a paler (light) or darker (dark) rectangle with a hard top edge shows (`int/crop_fade.png`, `int/crop_fade_d.png`).
- Fix: use `mask-image: linear-gradient(to right, #000 calc(100% - 32px), transparent)` on `.fri-list` instead of an overlay. It then works on any background.
- Check: at 3× zoom there is no visible rectangle at the strip's right edge in either theme.

**7. Swiping a week reveals a blank area.** **Minor** · / Friday · phone.
- Repro: drag the card left by 120 px. The content follows the finger, but the space it uncovers is empty surface, and the arrows float over a blank panel (`int/fri_390light_swipe_mid.png`).
- Fix: during the drag, render the adjacent week's layer at `translateX(100% + gap)` so it peeks in. Add rubber-band resistance (×0.35) at the first and last weeks.
- Check: in a mid-swipe screenshot, the next week's title is visible on the right.

**8. Last week: the label under the disabled "next" arrow reads "Back: Fri 18 Dec".** **Minor** · / Friday.
- Fix: on the last week, either hide the label or show "Last announced week". "Back:" belongs under the ‹ arrow, if anywhere.

**9. Desktop Friday hover changes the card height, so the page below jumps.** **Minor** · / Friday · 1440.
- Repro: in the week of 25 Dec, hover "King 100" after "Dada". The card shrinks and "Settle the debate" moves up by about 30 px mid-hover (`int/fri3_swap_w3_1440_SHEET.png`, frames 8–12). Moving the mouse over the list can make content shift under the cursor.
- Fix: give `.fri-stagebox` a `min-height` equal to the tallest card in the current week (measure once per week), or animate the height over `DUR.base` and never shrink while the pointer is inside the list.
- Check: `getBoundingClientRect().top` of `#duel` does not change while hovering across films in one week.

**10. Back restores 25 px off.** **Minor** · back from /hero/nani to / · phone (round-1 #9).
- Repro: scrollY 900 before, 925 after (`r2/o_nav.txt`).
- Fix: restore after the expanded-panel state resets, or keep the open row's state in history state so the height above the anchor matches. A cheaper option is to restore relative to the leaderboard row's `id` and offset, not raw scrollY.
- Check: |restored − saved| ≤ 4 px.

**11. Scatter labels collide when a dot is tapped.** **Minor** · / scatter · 390.
- Repro: tap the cluster centre. "Sree Vishnu" is drawn on top of the "Prabhas" label (`int/sc_tap_0.3.png`).
- Fix: while one dot is selected, hide the fixed labels within 40 px of it, or run a simple label-collision pass (nudge on y, or drop the lower-priority label).

**12. Device- and term-specific copy.** **Minor** · /, /heroes.
- "Success vs. films" (`scatter.tsx:11`) should be "Hit % vs. films", to match the axis and the rest of the site.
- "Tap any hero to see every film he has done" is shown at 1440 (`leaderboard.tsx:53`). Use "Open any hero to see every film he has done", or switch the verb with `(hover:hover)`.
- "Your call: Blockbuster · tap another to change it" is shown on desktop (`poll.tsx:141`). Use "pick another to change it".

**13. Poll status copy is mechanical.** **Minor** · Friday poll and film-page rating.
- "2 calls so far · Early votes: shares appear from 10" should become "2 calls so far. Percentages show once 10 people have called it."

**14. Releases list: some titles render in muted grey and look disabled.** **Minor** · /releases · all.
- Repro: "Aakasamlo Oka Tara", "ENE Repeat", "Jayannth & the Jingo Pen", "Summer Holidays" and "321" are grey (`a.ext`), while other titles are ink (`pg/_releases_390_light_01.png`).
- Fix: all titles in ink. Mark the external link with a small ↗ after the title, not with colour.

**15. Releases chart intro reads like instructions to a robot.** **Polish** · /releases.
- "Tap a year for its numbers and tap again to open its films below; with a mouse, point and click." should be "Pick a year to see its numbers and open its films below." (`app/releases/page.tsx:229`).

**16. Tickets without a key on film pages.** **Minor** · /film/* ("Best of 2022" list, "Came in on", "His films before").
- Fix: add the shared `<TicketKey present={…}>` under the "Best of" table and under the hero/director cards, as the home Friday card already does.

**17. Week navigation differs between / and /releases.** **Minor** · /releases "This Friday at the movies" uses text tabs (This week / Next week / Week of 25 Dec), while home uses arrows plus a chip list.
- Fix: reuse the home Friday component, or at least the same arrow and "Next: Fri 18 Dec" pattern, so the same section behaves the same everywhere.

**18. Head to head is offset on desktop.** **Polish** · / · 1440.
- The section's heading and content start at x≈364, while every other section starts at x≈141 (`desk/__1440_dark_02.png`, `_03.png`). Left-align it to the shared content edge, or make the centring deliberate by centring the kicker and title too.

**19. Annexure tables scroll sideways with no cue, and the copy is jargon.** **Minor** · /annexure/sources · 390.
- Columns are cut mid-word ("Film gro 4.0", "CC (tex"), with no fade or hint (`pg/_annexure_sources_390_light_00.png`). "Every source feeding the benchmarks…", "Tier 3" and "claims" are internal terms, and "Wikidata 0 claims" next to "Licensed dataset" looks like an error.
- Fix: on phones, stack each row as a card (Source as the title, then Type, Tier, Claims and Licence as labelled lines), or add the right-edge mask plus a "Swipe →" hint. Rewrite the intro in plain words ("Where our numbers come from and what we may do with them"). Explain or hide "Tier".

**20. Compare shows the same parts at two precisions.** **Polish** · /compare.
- "Part by part" shows 69.2, 67.7, 70.9 while "Every number → Tolly Index parts" shows 69, 68, 71. Use one decimal in both places.

**21. Compare add: the summary cards snap from 2-up to 3-up before the new card fades in.** **Polish** · /compare · 390 (`int/cmp_add_SHEET.png`, frame 6, where Nani's card jumps from the right edge to the middle).
- Fix: FLIP the existing summary cards to their new positions over `DUR.base`, then fade in the new one.

**22. Hero page jargon: "film scores vary by 10.0".** **Polish** · /hero/* Career part.
- Use "steady: most films land within 10 points of each other", or show it as a small range bar.

**23. Small inconsistencies on /directors.** **Polish**
- "4 films with one of these heroes" against "3 of these heroes": use numerals throughout.
- Initials are mixed case ("Su" for Sujeeth, "Si", "Sr" on the scatter) against "SN", "KP": use two capitals ("SU") or one letter.

**24. Face morph on page transition is still not perceptible.** **Polish** · / → /hero/*.
- From the row panel link the banner avatar simply appears. Either give the panel link's navigation the `face-${slug}` shared name, or drop the morph code. Separately, the hero banner background fades in from about 40% while its text is already solid (frames 2–4 of `int/nav_hero_light_SHEET.png`). Have the banner arrive opaque, or fade text and background together.

**25. Phone footer is about 1,000 px of single-column links.** **Polish** · every page · 390.
- Put the three link groups in a 2-column grid on phones, and keep rows at 44 px.

**26. Budget-vs-gross chart labels truncate.** **Polish** · /films · 390.
- "Baahubali 2: The C…" and "Baahubali: The Beg…" Use short labels ("Baahubali 2", "Baahubali 1"), or place labels left of the dot when there is no room on the right.

---

## 4. Counts

New workables: 0 blocker, 3 major (#1, #2, #3), 15 minor, 8 polish.

## 5. Verdict

**NOT SATISFIED.**

Motion, interaction and mobile are now close to the bar. Every category is below 9, however, and three majors remain. To get to SATISFIED:

1. Fix the ticket key overflow on phones (#1).
2. Remove "Star Score" and the legacy numbers from /annexure/heroes/*, or unlink them (#2).
3. Design the Friday desktop state for 1–2-film weeks (#3).
4. Clear the Friday details (#4–#9), the device and term copy (#12, #13, #15), the releases title colour (#14) and the film-page keys (#16) to lift copy and consistency to 9.
5. Back restore within 4 px (#10).

With those done, I expect scores of 9+ across the board.
