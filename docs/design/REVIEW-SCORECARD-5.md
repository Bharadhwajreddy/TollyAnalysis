# Tollywood Analysis: design review, round 5 (sign-off)

**Build:** http://localhost:3100, a production build of d103f9c (BUILD_ID 09:22, newer than HEAD at 09:21).

**Routes swept:** all 34 below, one per page route. Every `app/**/page.tsx` route is covered, with at least two real slugs for the dynamic ones. No sitemap.xml or robots.txt exists (both return 404), so the route list came from the app tree plus every footer and annexure link.

`/ /heroes /hero/{nani,prabhas,yash,rajinikanth} /directors /director/{s-s-rajamouli,yogie} /compare /compare?heroes=prabhas,nani,mahesh-babu,allu-arjun /films /film/{rrr-2022,cult-2026,naa-wife-missing-2026} /releases /releases?year=2005 /methodology /annexure /annexure/heroes /annexure/heroes/{prabhas,yash} /annexure/sources /annexure/registry /annexure/coverage /annexure/changelog /annexure/corrections /annexure/photo-credits /careers /contact /terms /privacy /admin/login /nope`

Redirects behave correctly:
- /tolly-index → /heroes
- /annexure/methodology → /methodology
- /admin/* → /admin/login

**Viewports:** 320, 360, 390, 768, 1440. Light and dark, plus reduced motion.

**Artefacts:** everything is under `/tmp/claude-0/-home-user/cfdbb0be-0be4-55cb-9b15-6957269073b0/scratchpad/expert/r5/`.
- `ovf{320,360,390,768,1440}.txt` (overflow scan)
- `a{320l,360d,390l,390d,768l,1440d,1440l}.txt` (audit)
- `pg/`, `dk/`, `desk/` (screenshots)
- `int/` (interaction captures)

The server was down when I resumed. All measurements were taken before that, on the d103f9c build.

---

## 1. Scores

| Area | R1 | R2 | R3 | R4 | R5 /10 |
|---|---|---|---|---|---|
| Visual design | 7.5 | 8.5 | 9.0 | 9.0 | 9.0 |
| Mobile UX | 6.5 | 8.0 | 8.5 | 9.0 | 9.5 |
| Interaction design | 7 | 8.5 | 9.0 | 9.0 | 8.5 |
| Motion | 6 | 8.5 | 9.0 | 9.0 | 9.0 |
| Copy | 7.5 | 8.0 | 9.0 | 8.5 | 9.0 |
| Consistency across pages | 6 | 7.5 | 9.0 | 8.5 | 9.0 |

**The annexure is now first-class.**
- The registry is a set of per-hero cards grouped by industry, with "N films left out · why?" toggles and plain reasons. It is 10,416 px at 390 (it was 81,724). Opening a toggle adds about 300 px.
- Coverage uses the same numbers as the rest of the site (1,682 / 1,467 / 120 / 1,156 / 56), and it explains the 1,678 vs 1,682 difference.
- "What changed" is a dated, human-written log.

**Layout is clean everywhere.**
- `ovf.js` finds no clipped element on any of the 34 routes at any of the 5 widths. The only scrollers left are the intentional ones accepted in round 4.
- No console errors.
- CLS is 0.000 everywhere except /heroes and /directors at 768–1440, where it is 0.001–0.006 (negligible).
- No sub-12 px text, apart from a `kbd` that is hidden on the 404 page.

**Interaction drops to 8.5 because of one major issue on the two pages the round-4 sweep never reached (new #1):** the main action button on both forms is unreadable.

---

## 2. REVIEW-4 status

| # | Item | Status | Evidence |
|---|---|---|---|
| R4-1 | Registry is 82,000 px raw export | **Fixed** | 10,416 px at 390. Cards with collapsible reasons (`pg/_annexure_registry_390_light_00.png`, `int/reg_open.png`). The 11 px badge is gone |
| R4-2 | Coverage and changelog contradict the site | **Fixed** | Coverage shows 1,682 films, 1,467 scored, 120 provisional and 1,156 ranked Telugu films, matching /methodology, home and the film pages, with the differences explained (`pg/_annexure_coverage_390_light_00.png`). The changelog has no "real-snapshot", "importer" or "pending review" (`int/misc5.png`, first column) |
| R4-3 | Director card labels truncate | **Fixed** | 0 clipped `em` labels at 320 (`int/film_em_320.png`) |
| R4-4 | Pairing grid rows look empty | **Fixed** | Off-screen counts ("3 →") on every row at 768 (`int/pairs_768.png`) |

**Measured regression checks, all unchanged:**
- Back restore: 960 → 960.
- Show fewer: button 399.2 → 398.7.
- Friday hover: `#duel` top steady at 1140 on all five hovers.
- Hero filter (398.94 → 398.94) and releases year (398.86 → 398.86) controls stay put.
- Reduced motion: navigation instant, 0 animations.
- Scatter tap picks the right hero, and Share copies `/?duel=allu-arjun,nani#duel`.

---

## 3. New workables

**1. The submit buttons on the corrections and careers forms have unreadable labels.** **Major** · /annexure/corrections ("Submit correction") and /careers ("Send job post") · every width, both themes.
- **Repro:** open either page and scroll to the button. The audit measures the label against its fill (`int/btns.png`):

  | Page | Light | Dark |
  |---|---|---|
  | /annexure/corrections | ink #231815 on wine #7a1f3d, 1.72:1 | #eef0f3 on gold #f3cf73, 1.32:1 |
  | /careers | #5b4b45 on wine, 1.21:1 | 1.12:1 |

  The button is enabled (`disabled=false`, opacity 1). A global `button`/form colour rule overrides Tailwind's `text-white`, and in dark mode `bg-wine` maps to gold, so white text can never pass there.
- **Why it matters:** these are the only two forms on the site, and the submit action is their whole purpose.
- **Fix:** use the site's primary button tokens: `background: var(--accent); color: var(--accent-ink)`, the same as "See the full ranking" and the footer theme pill. Or add `.btn-primary` with explicit `color` that beats the global rule. Check the hover and disabled states too.
- **Check:** the audit reports both labels at ≥ 4.5:1 in light and dark.

**2. /admin/login is unstyled and shows a developer message.** **Minor** · /admin/login (not linked; reachable by typing the URL).
- **Repro:** it uses the retired Playfair heading ("Editorial admin") and shows "ADMIN_TOKEN is not set. Add it to your environment (see README) to enable the admin area." to any visitor (`int/misc6.png`, second column).
- **Fix:** use the site's page-head and form styles. When the token is unset, return 404 or a neutral "This page is not available."

**3. Photo credits show raw URLs as author names.** **Polish** · /annexure/photo-credits.
- **Repro:** "https://www.youtube.com/channel/UCnq8_H00sbQH6NoGJ-8ftJQ" (Rajendra Prasad) and "http://www.princemahesh.com/ http://www.princemahesh.com/new/wp-content/…" (Mahesh Babu) appear as author lines (`int/misc6.png`, first column).
- **Fix:** when the author field is a URL, show "via youtube.com" or "via princemahesh.com" and link it.

---

## 4. Counts

- **New workables:** 0 blocker, 1 major (#1), 1 minor (#2), 1 polish (#3).
- **REVIEW-4:** 4 of 4 fixed. All items from rounds 1–4 are closed.

## 5. Verdict

**NOT SATISFIED.** The only thing left is the two form buttons (#1).

Every product, annexure and legal page now meets the bar at every width and in both themes, with no clipping, no regressions and consistent numbers. The single major is a contrast bug on the corrections and careers submit buttons, which keeps Interaction at 8.5.

Fix #1 (and preferably #2), re-run `s/audit.js` on /annexure/corrections and /careers in light and dark, and I will sign off: every category at 9 or above.
