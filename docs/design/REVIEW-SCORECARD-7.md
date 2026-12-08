# Tollywood Analysis: design review, round 7 (owner brief R7)

**Build:** http://localhost:3100. Production build of HEAD 2582336, which breaks the No. 4 tie: Mahesh Babu is No. 4 and Prabhas No. 5. The intro, gutter, copy and audit captures were taken on 69bb98c. The tie commit changes only ranks, so those results still hold. O3 and the tie copy were re-checked on 2582336.
**Scoring sheet:** docs/design/OWNER-BRIEF-R7.md (O1–O8), scored the way the owner would score it.
**Artefacts:** `/tmp/claude-0/-home-user/cfdbb0be-0be4-55cb-9b15-6957269073b0/scratchpad/expert/r7/`
- `intro/`: screencast frames, timed contact sheets `*_SHEET.png` (1440/390, light/dark), the per-frame camera transform log `camlog.txt`
- `o1/`: banner captures and hue samples. `o3/`: podium captures. `o6/`: duel captures. `o7/`: header and menu captures
- `gutters.txt`, `ovf*.txt` (5 widths), `a320l/a390d/a1440l/a1920d.txt` (audits), `copy/` (all copy, per route), `int/`, `pg/`

---

## 1. O1–O8 scores

| # | Owner item | Score | Evidence |
|---|---|---|---|
| O1 | Wine by day, Night show by dark | **8** | **Light passes.** The banner's average colour is rgb(112,52,65), hue **347°** (344° at 390). The top-right glow quadrant is 343°. It reads as wine/maroon (`o1/home_1440_light.png`). The gradient runs #6a1d36 → #561529 → #3c0d1c. The glow is wine-pink (rgba 181,53,95 at .5), not gold. The hero, compare, heroes and footer heads are all wine. **Dark mode is the problem.** The Night show head is #1b1f25 under a **38% gold radial glow**. The banner averages rgb(77,69,59), hue **33°** (43° at 390), and the glow quadrant is 32°. That reads as olive/brown, which is the very "gold wash browns it" recipe the owner rejected (`o1/home_1440_dark.png`, `pg/top_film_cult-2026_390_dark.png`). See W6. |
| O2 | Intro back, with a real-life camera move | **8** | **What works.** The clapperboard, clap, face burst and wordmark are back, and the camera then lands on No. 1, No. 2, No. 3 and pulls out (`intro/1440_light_SHEET.png`, `intro/390_light_SHEET.png`). Each stop has spring overshoot (ζ≈0.62), a landing jolt of ~10 px measured, roll up to 0.26°, whip blur up to 7 px, and handheld drift. It ends at about 5.9 s from navigation, with `data-intro=done` and the stage transform `none`. It shows once per session (the second visit gets `skip`). It is skipped for reduced motion and skipped by click, tap or key. Without JS the overlay clears by itself in ~2.3 s. Light and dark CLS during the intro is 0.018 at 1440 and 0 at 390. **What falls short.** (a) The letterbox bars drop out right after stop 1 instead of holding until the pull-out (W4). (b) Space skips the intro but also scrolls the page down 624 px (W7). (c) The "jerks" are polite: a 7 px jolt and ≤0.35° roll on a 2.5–3× zoom are barely felt at 1440. It reads as a smooth spring, not the owner's "really cool" handheld (W8). (d) At 390, stop 1 frames a giant cropped search field at the top (W10). (e) A full-page `filter: blur()` during whips drops to ~14 fps in headless 1440 (W9). |
| O3 | No duplicate banner CTAs; podium top 5 | **9** | Checked on 2582336. The home banner holds only the search field and five podium links: "No. 1 Allu Arjun 75.5" … "No. 4 Mahesh Babu 71.2", "No. 5 Prabhas 71.2". The order is 4 2 1 3 5, and names, scores and ranks are readable at 320, 390, 768 and 1440 in both themes. Nothing is clipped and no text is under 12 px (`o3/banner_*`). /methodology explains the split tie ("somebody has to buy the biryani"). Not 10 because the same duplicate-CTA pattern the owner objected to still sits on the **/heroes** banner (W5). |
| O4 | All copy rewritten in the persona | **7** | The voice is present on most pages and it is good. Examples: "Every fan club has an answer, usually shouted from under a cut-out", "Flops and disasters, the ones fans skip in arguments", "Nothing called 'zzqx' in our books. Telugu spellings wander a lot", "This show got cancelled", "No shared podium steps here; somebody has to buy the biryani". No banned phrases turn up anywhere in visible copy. The owner's Telugu lines are kept. But reading every page aloud turns up generated sentences that are **wrong or absurd**, plus a site-wide **false claim** (W1–W3, W11, W12, W16–W18). A fan would screenshot "Vishwak Sen and Vishwak Sen have made 3 films together" and Rajamouli's "12 of 12 … more hit than miss, by a distance". |
| O5 | Side gutters cut to 50–60% | **9** | `--gut: clamp(16px, 7vw − 42px, 60px)` with a 1540 px cap. Gutters are **59 px at 1440** (was 116, 51%) and **190 px at 1920** (was 356, 53%). The content grows into the space: wider tables, the 8-tile hero stat strip, 3-column compare parts. Long text keeps its measure (most paragraphs are 54–75ch). Legal pages keep a narrow reading column on purpose. One paragraph on /annexure/photo-credits runs 1074 px wide (~100 cpl, W23). |
| O6 | Head-to-head: one colour per hero | **9** | Hero A is #7a1f3d in light and #e8b84a in dark. Hero B is #2a6fb0 in light and #4f8fe0 in dark. A's bars, ring, dot and score match in every row, and so do B's (`o6/duel_*`). Contrast on the card is A ≈ 10:1 and B ≈ 5:1 in light, A ≈ 10:1 and B ≈ 6:1 in dark. The pair is colour-blind safe (wine/gold vs blue). The row winner is shown by bold plus a crown, and a tie (71.4–71.4) gets no crown. Not 10 because on /compare with 3–4 heroes, hero C is ochre, the same colour as the "Average" verdict stub on the same page (W13). |
| O7 | Theme switch top-right in the header | **9** | An icon button sits top-right at 320, 390, 768, 1440 and 1920 without opening any menu (`o7/header_*`). It has `aria-haspopup=menu` and a label like "Theme: System (light now)". The menu items are `menuitemradio` with `aria-checked`. Enter opens it on the checked item, arrows move, Enter picks, and Escape closes and returns focus. The choice persists after a reload. Not 10: the System state shows a monitor glyph, which casual users don't read as "dark/light" (W21). |
| O8 | Reviewer catches basic UX misses | **7** | The full checklist ran (section 3). It found 6 majors and 12 minors that earlier rounds signed off past. Most of them are copy accuracy and consistency of meaning. |

**Overall categories:**

| Category | Score |
|---|---|
| Visual design | 8.5 |
| Mobile UX | 9.0 |
| Interaction | 8.5 |
| Motion | 8.0 |
| Copy | 7.0 |
| Consistency | 7.5 |

---

## 2. Intro frame notes (1440 / 390, light and dark)

These are timings from navigation start (`intro/*_SHEET.png`).

| Time | What happens |
|---|---|
| 0–0.5 s | The board drops in |
| 0.55 s | Clap |
| 0.95–1.9 s | Faces burst out and the wordmark "TA. Tollywood Analysis / Lights. Camera. Numbers." appears |
| ~2.0 s | Whip onto No. 1, with letterbox bars in |
| 2.3–3.0 s | Hold on Allu Arjun, with overshoot and jolt |
| 3.05–3.15 s | Whip blur of 5–7 px, then No. 2 Nani |
| 4.0 s | Whip to No. 3 Jr NTR. The bars are **already gone** (1440 frame 3.70 s; 390 frame 3.30 s) |
| 4.85–5.2 s | Pull-out with 7 px blur |
| 5.5–5.9 s | Settle; `done` |

Dark mode behaves the same.

At 1440 the No. 3 framing shows the page's cream edge on the right (4.23 s), and a cream scrollbar strip sits beside the black bars. At 390 the No. 1 frame has "hero, director or film" in giant type across the top.

---

## 3. O8 checklist results (34 routes × 320/390/768/1440/1920, light/dark, reduced motion)

| Check | Result |
|---|---|
| Theme switch reachable | Pass at every width, in the header. A second Light/Dark/System control sits in the footer. That is acceptable, but it is a second control. |
| Duplicate CTAs | Home banner: pass. **/heroes banner: fail** (W5). Hero pages have "How it works →" and "What goes into the score →" both going to /methodology; film pages have "How it works" and "How we score films" (W14). |
| Consistent colour meaning | Head-to-head: pass. /compare hero C ochre = "Average" ochre (W13). The dark head's gold wash vs gold accents (W6). |
| Gutters | Pass (O5). |
| Legibility / contrast | Audits report 0 real contrast failures. The two hits ("System" and "Tolly Index" segmented buttons) are false positives: the label sits on an absolutely positioned pill. Only a hidden 404 `kbd` is under 12 px. |
| Overflow | Clean on all 34 routes at 320, 390, 768, 1440 and 1920. Only the accepted scrollers remain: the annexure tab strip, segmented rows, the photo wall and the 768 pairing table. |
| Navigation / back | Back restores scroll on desktop (1400 → 1400). Prev/next by rank works on hero pages. |
| Search | The palette opens from the header. The empty state is in voice. Results rank sensibly (Mahesh Babu first), and Enter opens the hero. |
| Empty states | Heroes filter: "No hero matches 'qqqq'. Try a piece of the name, like 'NTR' or 'Babu'." Films filters and Friday "no tracked hero" also have empty states. All pass. |
| Feedback after actions | Share: "Link copied. Paste it in the group chat." Poll: the count updates, with "Your call: Blockbuster. Changed your mind". The empty correction form focuses the first invalid field with an inline error and `aria-invalid`. All pass. |
| Console errors | 0, apart from the expected 404 on /nope. |
| Layout shift | Home **CLS 0.026 (1440 light) and 0.032 (1920 dark)** with reduced motion, up from ≤0.006 in R6 (W15). Every other route is 0.000. |
| Reduced motion | No intro and instant theme swap. |

### Missed by earlier rounds

W1, W2, W3, W5, W11, W12 and W13 were all live during R5/R6 sign-off, and W1 dates back to before R1. The R6 claim "Copy 9.0" did not hold.

---

## 4. Workables

### Major

**W1. The site says only Telugu heroes are ranked, but three non-Telugu stars are ranked.**
- **Where:** /methodology, /heroes, /hero/[non-Telugu], /annexure/changelog, /annexure/coverage.
- **Repro:**
  - /methodology says "Stars from other industries … sit outside the Telugu ranking".
  - /heroes "Outside the Telugu ranking" says "the Tolly Index only ranks Telugu heroes".
  - `plainReason()` produces "…only ranks Telugu heroes, so he watches this one from the stands".
  - Yet the leaderboard ranks **Rajinikanth No. 6** (Tamil; his page title reads "Tolly Index 67.6 (#6)"), **Dulquer Salmaan No. 13** (Malayalam) and **Karthi No. 18** (Tamil).
  - Coverage says "56 ranked … 16 from other industries", while /heroes lists 15 outside.
- **Fix:** decide the rule.
  - If qualified non-Telugu stars are meant to be ranked, change the copy. Methodology: "Stars from other industries count only for their films released in Telugu; enough of them, and they get a rank like anyone else." /heroes outside intro: "…they're counted like everyone else, they just haven't got enough Telugu releases with a full score to be ranked yet." `plainReason` for industry ≠ telugu: drop "only ranks Telugu heroes" and give the real reason (not enough scored films). Reconcile the counts 16 vs 15.
  - If they should not be ranked, change `groupOf` so non-Telugu heroes are never `ranked`, and re-run the index.

**W2. A film directed by its own hero gets an absurd "pairing" line.**
- **Where:** /film/cult-2026 (any self-directed film).
- **Repro:** the "form they walked in with" card says "Vishwak Sen and Vishwak Sen have made 3 films together: 1 hit from 2 with a result."
- **Fix:** in `lib/voice.ts`, branch on `hero.slug === director.slug`: "Vishwak Sen directed himself here, his 3rd time calling action on his own film: 1 hit from 2 with a result." Add a unit case.

**W3. The director blurb uses the wrong band for a perfect record.**
- **Where:** /director/s-s-rajamouli.
- **Repro:** the page title says "12 of 12 hits", and the blurb says "More of his films hit than miss, by a distance."
- **Fix:** add a top band to the director-rate templates for hits = judged ≥ 4. Example: "Twelve films, twelve hits. Not one flop since 2001; nobody else on the table comes close." Also add a ≥ 90% band ("one miss in N"). Add unit cases for 100%, 0% and one film.

**W4. The letterbox bars leave after stop 1 instead of holding through stop 3.**
- **Where:** home intro, all sizes.
- **Repro:** in a fresh session the bars are visible at No. 1 and gone at No. 2 and No. 3 (`intro/1440_light_SHEET.png` 3.28 s vs 3.70 s; `intro/390_light_pick/11.png`).
- **Cause:** `components/home2/intro.tsx` ~L148 passes `easing: "cubic-bezier(.22,1,.36,1)"` in the **effect** options. That eases the whole timeline, so the keyframe offsets ("hold until out+260") are reached in the first ~third.
- **Fix:** use `easing: "linear"` on the effect and move the curve to each keyframe: `{ transform:"scaleY(0)", offset:0, easing:"cubic-bezier(.22,1,.36,1)" }` and so on. The bars then hold from ~1.78 s to ~4.5 s on the beat clock.

**W5. Duplicate CTAs on the /heroes banner.**
- **Where:** /heroes.
- **Repro:** the wine banner carries "Compare heroes →" and "How it works →". Both are already in the header nav (`int/heroes_top_1440.png`). This is exactly what the owner had removed from the home banner.
- **Fix:** remove both links from the /heroes page header. If a compare entry is wanted, put "Line up two heroes →" inside the ranking card next to the sort control, where it's contextual.

**W6. The Night show head reads olive-brown.**
- **Where:** home banner and every `--head` surface in dark mode (hero, film, compare and other page heads).
- **Repro:** dark mode at 1440. The banner averages hue 33°, S 0.13, rgb(77,69,59), with a khaki top-right glow (`o1/home_1440_dark.png`).
- **Fix:** in the dark `--head-bg`, cut the gold radial from 0.38 to ≤ 0.14 alpha. Better: make the glow a cool slate/blue-black (e.g. `rgb(79 143 224 / .10)`) and keep gold for the type, podium and buttons only. Target an average banner hue outside 20–45°, or S < 0.08, so it reads "dark", not "brown".

### Minor

**W7. Space skips the intro and also scrolls the page.**
- **Where:** home intro.
- **Repro:** fresh session, wait 2.5 s, press Space. The intro ends with `scrollY` = 624.
- **Fix:** in the INTRO_GUARD keydown handler (and the component's skip handler), call `preventDefault()` for Space, PageDown, ArrowDown and End while `data-intro` is play or cam.

**W8. The camera jerks are too polite for the owner's ask.**
- **Where:** home intro.
- **Repro:** the measured landing jolt is ~7–10 px with ≤ 0.35° roll on a 2.5–3× zoom.
- **Fix:** in `lib/intro.ts`:
  - shake 7/6/6 → ~14/12/12
  - jolt frequency 15 → 11 Hz, decay 85 → 120 ms
  - roll factor 0.35 → 0.9°
  - drift amplitude 2.6/2.0 → 4/3 px
  - add one 40 ms "operator correction" micro-step ~250 ms after each landing (a second smaller spring toward the exact pose).
  - Keep the pull-out calm.

**W9. Whole-page blur filter during the whips.**
- **Where:** home intro.
- **Repro:** at 1440 headless the camera samples arrive 70–200 ms apart during blurred whips; at 390 it runs ~60 fps.
- **Fix:** cap the blur at 4 px. Or apply blur only on frames where it is > 2 px and drop `filter` on the others, so it's `none`, not `blur(0px)`. Or blur a pre-rendered snapshot layer rather than the live #stage. Test on a mid-range Android.

**W10. The phone framing of stop 1 shows a giant search field.**
- **Where:** home intro, 390.
- **Repro:** at 2.4–2.8 s the top of the frame is "hero, director or film" in ~40 px type, cut off.
- **Fix:** bias `frame()` for narrow viewports so the pose centre sits lower (`y + 0.12*b.h`), or keep the bars long enough to cover that band (fixed by W4 on its own if the bar height becomes ~9vh on phones).

**W11. Fresh films say "Not scored yet" and then show score bars.**
- **Where:** /film/cult-2026 and other provisional films.
- **Repro:** "Not scored yet: still too fresh…" sits above Audience 50, Reach 8 and Staying power 83. "Staying power 83" for a five-week-old film reads as nonsense.
- **Fix:** hide the part bars when unscored, or label them "Early read, will move" and drop Staying power until the film is 12+ months old.

**W12. Touch instructions are wrong on phones.**
- **Where:** /heroes and every hero and director career chart.
- **Repro:**
  - /heroes says "Tap a row for every film he has done, or his name for his page". On a phone, tapping the name expands the row and does not navigate (by design in `leaderboard.tsx` L369).
  - Career charts say "Point at a bar to name its film, and click to open it."
- **Fix:** on /heroes, drop "or his name for his page" (the expanded row already has "Go to X's page →"). For the charts, use device-neutral copy, or switch on `(hover:none)`: "Tap a bar to name its film, tap again to open it."

**W13. On /compare, hero C's ochre means two things.**
- **Where:** /compare with 3–4 heroes.
- **Repro:** Prabhas's side colour (ochre) is the same as the "Average" verdict stubs in "Careers, film by film" directly below (`pg/_compare_heroes_*`).
- **Fix:** pick a hero-C colour outside the verdict scale, e.g. teal #1f8a8a (light) and #4fc1c1 (dark). Keep hero D slate. Check the four are distinct for deuteranopia.

**W14. Two links to /methodology on one page.**
- **Where:** hero pages and film pages.
- **Repro:** hero pages have "How it works →" (parts card) and "What goes into the score →" (footer line). Film pages have "How it works" and "How we score films".
- **Fix:** keep one per page, the contextual one next to the score parts, and drop the trailing duplicate.

**W15. Home layout shift is up from R6.**
- **Where:** home page, 1440 and 1920.
- **Repro:** with reduced motion, CLS is 0.026 at 1440 and 0.032 at 1920 (R6: ≤ 0.006).
- **Fix:** find the shifting node with a PerformanceObserver `layout-shift` `sources` dump. Likely suspects: the 5-step podium images or the widened leaderboard. Reserve width and height, or `aspect-ratio`, on podium photos and on any late-mounting home card.

**W16. The privacy page is out of date.**
- **Where:** /privacy.
- **Repro:** it says "Fans' votes (when that feature is on): your top-three choice". The site now has Friday box-office calls and film star ratings.
- **Fix:** "Your Friday call on a release and your star rating for a film, with a random device ID in a cookie so each device counts once."

**W17. Compare's "still pending" implies a film is announced.**
- **Where:** /compare (Allu Arjun vs Nani, for example).
- **Repro:** "Never shared a poster as leads. A multistarrer is still pending."
- **Fix:** "Never shared a poster as leads. Somebody please book that multistarrer."

**W18. Straight apostrophes break the voice-guide rule.**
- **Where:** /annexure/sources ("Credit where it's due"), /annexure/corrections ("don't"), /annexure/registry, /annexure/heroes/[slug] ("Prabhas's page"), /careers, /contact ("you'll", "we'll"), changelog ("Sharwanand's"), film pages ("the film's Wikipedia article").
- **Fix:** replace them with ’ (`&rsquo;` in JSX).

### Nit

**W19.** Terms and Privacy say "source ledger"; the nav and footer say "Data credits". Use "data credits" everywhere.

**W20.** The generic home meta description is reused on /annexure/heroes, /annexure/heroes/[slug], /annexure/sources, /annexure/photo-credits, /admin/login and /nope. The /nope `<title>` is the home title. Give each page its own description, and give the 404 the title "Show cancelled · Tollywood Analysis".

**W21.** The theme button's "System" state is a monitor glyph. Use a half-sun/half-moon glyph for System, or show the resolved sun or moon with a small "A" badge. The desktop target is 36×36; 40×40 would match the search pill height.

**W22.** Data slips that show in the copy:
- Rajinikanth photo credit includes a raw URL "(https://silverscreen.in)"
- director "Raghu Jaya." has a trailing period (/hero/yash)
- "Balakrishna, Nandamuri Balakrishna" appears as duplicate cast (/releases?year=2005)
- "0 direct to OTT" for 2026 is implausible: hide zero counts, or check the tag

**W23.** /annexure/photo-credits has an intro paragraph 1074 px wide at 1440 (~100 cpl). Add `max-width: 68ch`.

**W24.** During the intro on classic-scrollbar desktops, a cream 15 px gutter shows beside the black letterbox (`scrollbar-gutter: stable`). Paint the gutter black while `data-intro=cam`: `html[data-intro=cam]{background:#000}`.

**W25.** /methodology says "the one a hair ahead at the third decimal". The deciding digit is not always the third. Say "a hair ahead once you look past the decimal we show".

---

## 5. Counts

Blocker 0 · Major 6 (W1–W6) · Minor 12 (W7–W18) · Nit 7 (W19–W25)

## 6. Verdict

**NOT SATISFIED.**

O1 (8), O2 (8), O4 (7) and O8 (7) are below 9. Copy, consistency and motion are also below 9, and six major items remain. The quickest path to 9s:
- **W1–W3:** copy truth.
- **W4, W7, W8:** the camera gets its bars, its jerks and a clean skip.
- **W5:** the /heroes duplicate CTAs.
- **W6:** the dark head's gold wash.

Then re-run this sheet.
