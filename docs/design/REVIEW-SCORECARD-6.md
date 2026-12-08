# Tollywood Analysis: design review, round 6 (final)

**Build:** http://localhost:3100, production build of e95369a.

**Scope:** the same 34 routes as round 5 (`r5/routes.txt`). Overflow scan at 320, 390, 768 and 1440. Audits at 320 light, 390 light, 390 dark and 1440 dark. A targeted check of the three fixed pages in light and dark. A regression run of the interaction scripts.

**Artefacts:** everything is in `/tmp/claude-0/-home-user/cfdbb0be-0be4-55cb-9b15-6957269073b0/scratchpad/expert/r6/`.

## 1. Scores

| Area | R1 | R5 | R6 /10 |
|---|---|---|---|
| Visual design | 7.5 | 9.0 | 9.0 |
| Mobile UX | 6.5 | 9.5 | 9.5 |
| Interaction design | 7 | 8.5 | 9.0 |
| Motion | 6 | 9.0 | 9.0 |
| Copy | 7.5 | 9.0 | 9.0 |
| Consistency across pages | 6 | 9.0 | 9.0 |

## 2. REVIEW-5 status

| # | Item | Status | Evidence |
|---|---|---|---|
| R5-1 | Form submit labels unreadable | **Fixed** | Both buttons now use `.btn1`. Light: ink #1b1305 on #d8a86b. Dark: #1b1305 on #e8b84a. The audit reports no contrast failures on /annexure/corrections or /careers in either theme (`a390l.txt`, `a390d.txt`) |
| R5-2 | /admin/login unstyled, developer text | **Fixed** | Site display heading and "Editor sign-in is switched off on this site." No ADMIN_TOKEN or README text. `noindex, nofollow` (`pg/_admin_login_390_light_00.png`) |
| R5-3 | Raw URLs as photo authors | **Fixed** | "From a YouTube channel" (Rajendra Prasad), "From princemahesh.com" (Mahesh Babu). No raw URLs left in the page text |

## 3. Regression sweep

- **Overflow (`ovf.js`):** no clipped element on any of the 34 routes at 320, 390, 768 or 1440. Only the intentional scrollers accepted in round 4 remain: segmented rows, photo wall, annexure tab strip, the 768 pairing grid and the registry/coverage tables.
- **Audits:** 0 contrast failures and 0 console errors across all four runs. CLS is at most 0.006. The only text under 12 px is a `kbd` that is hidden on the 404 page.
- **Interactions:** no change from round 5.
  - Back restore 960 → 960.
  - Show fewer button 399.2 → 398.7.
  - Friday hover keeps `#duel` steady at 1140.
  - Hero filter and releases year controls stable to 0.01 px.
  - Reduced-motion navigation is instant, with 0 running animations.

## 4. New workables

None at blocker, major or minor level.

Optional polish:
- Surface the 404 "/" `kbd` hint at 12 px on desktop, or remove it.
- The CLS of 0.003–0.006 on /heroes and /directors at desktop width could be zeroed by reserving the image heights.

## 5. Verdict

**SATISFIED.**

Every category is at 9 or above, and no blocker, major or minor issue remains, across all 34 routes, 5 widths, both themes and reduced motion. The Scorecard design is signed off from the design and motion side.

One reminder before launch: clear the review test votes. That means the round-1 call on Pocket Rockkets, the round-1 2★ rating on Alias Rukmini, and the round-2 Blockbuster call on Reality.
