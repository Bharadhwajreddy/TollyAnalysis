# Tollywood Analysis: design review, round 8 (owner brief R7)

**Build:** http://localhost:3100, production build of HEAD 622c3ea.
**Scoring sheet:** docs/design/OWNER-BRIEF-R7.md (O1–O8), plus the six categories.
**Artefacts:** `/tmp/claude-0/-home-user/cfdbb0be-0be4-55cb-9b15-6957269073b0/scratchpad/expert/r8/`

| Folder or file | Contents |
|---|---|
| `intro/` | Timed sheets, `whip_1440.png`, `camlog.txt` |
| `font/` | Cold-load captures under throttling, `cmp390.png`, `cmp1440.png` |
| `o1/`, `o3/`, `o6/`, `o7/`, `pg/`, `int/`, `copy/` | Per-item captures and the copy dump |
| `ovf*.txt` | Overflow scan at 5 widths |
| `a320l.txt`, `a390d.txt`, `a1440l.txt`, `a1920d.txt` | Audits |

---

## 1. O1–O8 scores

| # | Item | R7 | R8 | Evidence |
|---|---|---|---|---|
| O1 | Wine by day, Night show by dark | 8 | **9.5** | **Light:** banner average rgb(112,52,65), hue 347° (344° at 390). Unchanged, and it reads wine. **Dark:** the head is now a blue-black gradient, #1d222a to #101318. It has a 12% blue glow and no gold wash. The average is rgb(60,57,56), saturation 0.03 at 1440 and 0.01 at 390. It reads as "night", not brown (`o1/home_1440_dark.png`). Gold now appears only as type, podium and buttons. |
| O2 | Intro and real-life camera | 8 | **9** | **Letterbox bars:** they now hold from the whip to the pull-out at both sizes (`intro/390_light_SHEET.png` 2.1–4.5 s). **Landing jolts:** frame-to-frame jumps of 28–44 px with 1.13° roll, then a correction step, as in `intro/camlog.txt` (2057 ms: dx +27.8, roll 1.13; 3056 ms: dx −43.7). It feels handheld now. **Whips:** no page filter; a streak overlay replaces it. Camera samples at 1440 went from 284 to 419 in the same window. **Skip and repeat:** Space skips at scrollY 0; click, tap and reduced motion work; without JS the overlay clears at about 2.3 s; the second visit is skipped. **Timing:** about 5.7–5.9 s. Intro CLS is 0.007 at 1440 and 0 at 390. **Scrollbar gutter:** black during the camera. **Two framing nits left:** R8-3 and R8-4. |
| O3 | No duplicate banner CTAs; top-5 podium | 9 | **9.5** | The home banner has search plus five podium links: 1 Allu Arjun, 2 Nani, 3 Jr NTR, 4 Mahesh Babu, 5 Prabhas. They read cleanly at 320, 390, 768 and 1440 in both themes. The **/heroes banner CTAs are gone**. No page-top link duplicates the header nav. |
| O4 | Copy in the persona | 7 | **9** | All seven R7 copy defects are fixed, details in section 2. Reading all 34 routes aloud turned up no false claim, no absurd generated line and no banned phrasing. The voice now carries the ranking rule well, for example "Not true, and Thalaivar fans noticed" (changelog) and "Somebody please book that multistarrer". |
| O5 | Side gutters | 9 | **9** | 59 px at 1440 and 190 px at 1920, unchanged. Long text stays inside its measure. |
| O6 | One colour per hero in head-to-head | 9 | **9** | **Duel card:** A is #7a1f3d (light) and #e8b84a (dark); B is #2a6fb0 and #4f8fe0. A's colour is the same in every row and on the ring, and so is B's. Contrast is 5:1 or better. **/compare:** hero C is now magenta, which fixes the ochre clash. Two small leftovers on /compare (R8-5). |
| O7 | Theme switch top-right | 9 | **9.5** | Present at all five widths. The System icon is now half sun, half moon. The button is 40×40 on desktop. The menu works by keyboard and screen reader, and the choice persists. |
| O8 | Basic UX checklist | 7 | **8** | The checklist is clean apart from one new **major regression**: brand fonts on a cold visit (R8-1). Earlier rounds had no way to catch it, because it only appears under network throttling. |

### Six categories

| Category | Score | Why |
|---|---|---|
| Visual design | **8** | Capped by R8-1. On a first visit over slow 4G, the display face never shows. |
| Mobile UX | 9 | |
| Interaction | 9 | |
| Motion | 9 | |
| Copy | 9 | |
| Consistency | 9 | |

---

## 2. REVIEW-7 items

| # | Status | Evidence |
|---|---|---|
| W1 ranking claim | **Fixed** | Methodology, /heroes, generated lines, changelog and coverage now all state the real rule: same rules for everyone, plus a hand check of Telugu box office for stars from other industries. They name Rajinikanth, Dulquer Salmaan and Karthi as cleared. Coverage reads "56 ranked (3 of them from other industries) … 16 … still waiting", which matches the Heroes page. |
| W2 self-directed film | **Fixed** | "Vishwak Sen directed himself here, his 3rd time calling action on his own film: 1 hit from 2 with a result." |
| W3 Rajamouli 12/12 | **Fixed** | "Twelve films with a result, twelve hits. Not one miss on the record." |
| W4 letterbox bars | **Fixed** | Bars hold through stop 3 at both sizes. |
| W5 /heroes CTAs | **Fixed** | Removed. |
| W6 dark head brown | **Fixed** | Saturation 0.01–0.03, blue-black. |
| W7 Space scrolls | **Fixed** | scrollY 0 after Space. |
| W8 jerks too polite | **Fixed** | 28–44 px jolts and 1.1° roll, with a correction step. |
| W9 blur filter performance | **Fixed** | No filter. Camera samples 284 → 419 at 1440. |
| W10 390 framing | **Partly fixed** | The search field is out of frame. The framing now overcorrects, see R8-3. |
| W11 fresh films show score bars | **Fixed** | Bars are hidden. The text now reads "Once the dust settles it gets our own 0–100 film score…". |
| W12 touch wording | **Fixed** | Phones read "Tap a row… his page is one more tap away inside it" and "Tap a bar to name its film, and again to open it". Desktop says "Click" and "Point". |
| W13 compare hero C = Average | **Partly fixed** | Hero C is now magenta. Two new issues, see R8-5. |
| W14 two links to /methodology | **Fixed** | One link per hero page and per film page. |
| W15 home CLS | **Improved** | Measured at 0.015 (1440 light) and 0.010 (1920 dark) with reduced motion, against 0.026/0.032 in R7. The claimed ~0.0001 was not reproduced; see R8-6. Every other route measures 0.000. |
| W16 privacy text | **Fixed** | "Your Friday call and your stars…", including the cookie lifetime. |
| W17 multistarrer line | **Fixed** | "Somebody please book that multistarrer." |
| W18 straight apostrophes | **Fixed** | The only ones left are inside data titles: "Don't Trouble The Trouble", "Nani's Gang Leader", "President's Secretariat". |
| W19 "source ledger" | **Fixed** | No occurrences left. |
| W20 meta and 404 title | **Fixed** | The 404 title is "Show cancelled · Tollywood Analysis". Each page has its own description. |
| W21 System icon and size | **Fixed** | |
| W22 data slips | **Fixed** | The credit now reads "(via silverscreen.in)". "Raghu Jaya" no longer has a trailing period. The Allari Pidugu cast is no longer duplicated. Zero "direct to OTT" counts are hidden. |
| W23 long measure | **Fixed** | Nothing over 100 characters per line on photo credits. |
| W24 scrollbar strip during camera | **Fixed** | `html[data-intro=cam]{background:#000}` |
| W25 "third decimal" | **Fixed** | Now "…once you look past the decimal we show…". |

**Totals:** 22 fixed, 1 improved, 2 partly fixed.

---

## 3. Font check on a cold first visit

The site uses next/font with `display: "optional"` for Inter and Barlow Condensed, the display face the owner calls "Stadium". Playfair is set to `swap`.

**Method:** a new browser context for each run, with the cache disabled and the network throttled through CDP. Each run took a home screenshot, then a client-side navigation to /heroes.

| Profile | Load | FCP | Heading in |
|---|---|---|---|
| Unthrottled | 0.3 s | 0.28 s | Barlow Condensed ✓ |
| 4G (9 Mbps, 60 ms) | 0.7 s | 0.38–0.42 s | Barlow Condensed ✓ |
| **Slow 4G (1.6 Mbps, 150 ms)** | 3.2–3.4 s | 1.3 s | **Fallback** ✗ |
| **3G (750 kbps, 300 ms)** | 7.2–7.5 s | 2.4 s | **Fallback** ✗ |

**What the fallback looks like.** On slow 4G and 3G, the banner h1 renders in the metric fallback, which is Arial at size-adjust 76%. It is not condensed and it is visibly lighter. The heading goes from two tight lines to three loose ones: "WHO IS / TOLLYWOOD'S / BIGGEST HERO?" (`font/cmp390.png`, `font/cmp1440.png`). Inter falls back to Arial as well.

**It also lasts.** With `optional`, a font that misses the first paint is never swapped in for the life of that document. Client-side navigation keeps the same document, so /heroes after the cold landing is still in the fallback: "THE FULL / LEADERBOARD" in Arial, with the stat labels wrapping (`font/cold_390_3g_next.png`). The brand type only appears after a hard reload. For many Indian mobile visitors, the whole first session will not show the accepted Stadium face.

---

## 4. Workables

### R8-1. Major. The brand display face is missing for the whole first session on slow networks.

- **Pages:** all of them, worst on the first landing.
- **Repro:** cold cache, Slow 4G (1.6 Mbps, 150 ms RTT). The home h1 renders in the fallback, and it stays that way after client-side navigation.
- **Fix:**
  1. Set Barlow Condensed (the display face) to `display: "swap"`, or `"fallback"`. Leave Inter on `optional` if you want, since body text in Arial is acceptable.
  2. Load only the weights in use. If 500 and 600 are not on screen, ship `weight: ["700"]` only. That cuts roughly two thirds of the display bytes, so it arrives in time far more often.
  3. Make the fallback condensed so any swap is small. Use `src: local("Arial Narrow"), local("Roboto Condensed"), local("Liberation Sans Narrow"), local("Arial")`. Set `font-weight: 700`, and tune `size-adjust`, `ascent-override` and `descent-override` against Barlow Condensed 700 so line count holds (2 lines at 390 and at 1440). Apply `font-stretch: condensed` where supported.
  4. Optionally keep the page heading's box stable with a fixed `min-height` per breakpoint, so a late swap cannot shift layout.
- **Check:** re-run `s/r8_font.js`. At Slow 4G the heading must end in Barlow Condensed, and CLS must stay at or below 0.02.

### R8-2. Minor. Home CLS is still above the claim.

- **Page:** home, desktop.
- **Repro:** with reduced motion, CLS is 0.015 at 1440 light and 0.010 at 1920 dark. That is inside "good" but not the reported ~0.0001.
- **Fix:** log the `layout-shift` entries' `sources` on load at 1440 to find the node, then reserve its box with `aspect-ratio`, `min-height` or explicit image sizes.

### R8-3. Minor. On phones the camera frames a big cream band and giant next-card text.

- **Page:** home intro at 390.
- **Repro:** fresh session, frames from 2.1 to 4.5 s. The lower ~30% of every stop is the cream gap below the banner, with the next card's kicker "TOLLY INDEX · UPDATED 25 NOV 2026" cropped across it in ~30 px type (`intro/390_light_pick/08.png`). The W10 fix overshot.
- **Fix, either option:**
  - In `frame()`, for `vw < 600`, clamp the pose so the bottom of the view stays at or above the banner's bottom edge: `y ≤ bannerBottom − vh/(2s)`.
  - Or fade out the content below the banner while `data-intro=cam` (`.banner ~ * { opacity: 0 }`, then fade back in during the pull-out).

### R8-4. Nit. At 1440, stop 3 shows the banner's right edge.

- **Page:** home intro at 1440.
- **Repro:** at about 3.97–4.10 s a cream strip of the page background sits at the right of frame, beside Prabhas's step (`intro/whip_1440.png`). Jr NTR is left of centre.
- **Fix:** clamp the pose horizontally to the banner's box (`x ≤ bannerRight − vw/(2s)`), or centre on No. 3 with a smaller zoom so the edge stays out.

### R8-5. Minor. /compare colour meaning and contrast.

- **Page:** /compare with 3 or 4 heroes.
- **Repro:**
  - **(a) Contrast.** Hero C magenta #c74a95 as 16 px scorecard numbers on #fffdf9 measures **4.27:1**, below AA for normal text (the audit flags "4/5", "7" and "71.4" at 320 light).
  - **(b) Clash in dark mode.** Hero A gold #e8b84a uses the same colour as the "Average" verdict stub in "Careers, film by film" on the same page. In light mode, hero A wine sits close to the "Disaster" stub (`pg/_compare_heroes_*_1440_dark.png`).
- **Fix:**
  - For (a), darken C in light mode to about #a8327a, which is 5.6:1 or better, and keep #e07bbd in dark.
  - For (b), in the compare career strips, mark each hero's row with its colour as a 3 px left rule, and draw the verdict stubs with their letter visible. Or move hero A in dark to a warm white/cream such as #f3e6c4 and keep gold for UI only.

### R8-6. Nit. /releases says "Tap" on desktop.

- **Page:** /releases at 1440.
- **Repro:** "Tap any year to open its films below."
- **Fix:** use the same pointer-aware wording as /heroes ("Click" on desktop).

### Sweep results

| Check | Result |
|---|---|
| Overflow | Clean on all 34 routes at all 5 widths. Only the accepted scrollers remain. |
| Contrast | No failures apart from R8-5a. The "Loved" segmented label is the known false positive, a label on a pill. The /annexure/sources mobile header cells are visually hidden on purpose, so their clip flags are not real. |
| Console | 0 errors, except the expected 404. |
| Interactions | Search with empty state, back restore, filter empty state, share toast, poll feedback, correction form errors, theme menu, intro skip: all pass. |

---

## 5. Counts

Blocker 0 · Major 1 (R8-1) · Minor 3 (R8-2, R8-3, R8-5) · Nit 2 (R8-4, R8-6)

## 6. Verdict

**NOT SATISFIED.**

O1–O7 now score 9 or more, and five of the six categories are at 9. Visual design is at 8 and O8 at 8 because of one major regression: on a cold, slow first visit, the owner's accepted Stadium display face never appears, and it stays missing through client-side navigation (R8-1).

Fix R8-1 by setting the display face to `swap` with a condensed fallback, and ideally fix R8-3 and R8-5a too. With those done, this should clear every bar.
