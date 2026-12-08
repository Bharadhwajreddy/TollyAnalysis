# Owner brief, round 7 (8 Dec 2026)

This is the site owner's own list of changes. **It is the scoring sheet for every review from now on.** The design reviewer must score each item below (0–10, with evidence) before anything else, and the work is not done until every item scores 9 or more. Items from earlier reviews still apply, but this list comes first.

Quotes in italics are the owner's words.

## O1. Colours: Wine by day, Night show by dark
*"this is not the colours that were accepted by me"*
- The owner accepted **Wine** (light) and **Night show** (dark). The tokens match the prototype, but the home banner reads as **brown/chocolate** because a 38% gold radial glow is blended over the wine. The owner confirmed: keep Wine, but make it **truly wine**.
- Do: the banner and every `--head` surface must read clearly as wine/maroon (in the family of the old site's `#7a1f3d`, e.g. a deep wine gradient), with gold only as an accent (text, podium, buttons), never as a wash that browns the wine. Night show stays dark with gold.
- Check: side-by-side screenshot of the banner in light mode: a viewer would call it "wine/maroon", not "brown". Sample the banner's average colour: hue must be in the red-magenta range (330°–360°/0°–10°), not orange-brown (20°–40°).

## O2. Bring back the TollyAnalysis intro, with a camera move
*"you have removed the initial tollyanalysis intro animation - please bring it back"*
- The old opening (clapperboard claps, heroes' faces burst out, then the page is revealed) was deleted in commit c1bb6a3 (`components/home/intro.tsx`, `lib/intro.ts`, CSS in globals). It is still live on tollyanalysis.com. Restore it, restyled to the new design.
- Then add a **camera move**: after the clap, the "camera" pushes in to **No. 1 (Allu Arjun)** on the podium, then to **No. 2**, then **No. 3**, then pulls out to the full home page. *"make this camera movement real life like with real life jerks so that the audience get a really cool vibe"*: handheld feel, slight overshoot and settle on each stop, small shake on arrival, motion blur or a whip-pan feel between stops, not a smooth slideshow.
- Must: skippable by click/tap/any key, shown once per browser session, never for reduced motion, never blocks the page if JS fails, no layout shift after, total ≲ 5–6 s.
- Check: frame capture at 1440 and 390 showing each stop (1, 2, 3, out); skip works; second visit in the session shows no intro.

## O3. Banner: remove duplicate buttons; podium shows top 5
*"there are duplicates like compare heros and see the full ranking buttons … you can remove them, and make the comparison to top 5 (So add positions 4 and 5 as well)"*
- Remove "See the full ranking →" and "Compare heroes" from the banner (both are already in the nav and the leaderboard).
- The podium shows **positions 1–5** (4 and 5 added beside 2 and 3, lower steps), still clear on phones.
- Check: no duplicate CTA in the banner; podium shows 5 heroes with names, scores and ranks at 320, 390, 768, 1440.

## O4. Rewrite all the copy with a persona
*"all the descriptions sound extremely AI like … not unique"*
- Persona: **a 25-year-old film fanatic from Hyderabad** who has spent years worshipping Telugu heroes and watches every Friday release first day. Voice: warm, opinionated, funny, specific, a little Hyderabadi slang/Tenglish where natural (sparingly, readable to everyone), knows the fan culture (FDFS, cut-outs, collections fights), but still fair with the numbers.
- Every description, intro, empty state, tooltip and card sub-text on every page. No generic AI phrasing ("dive into", "unlock", "comprehensive", "at a glance", "whether you're…", tidy triplets, "not just X but Y"). Each section must sound different, not templated.
- Keep the facts exact; keep the Tolly Index weights secret; IMDb/Letterboxd only on /annexure/sources; keep the owner's Telugu humour on /methodology.
- Check: reviewer reads every page's copy aloud test: no sentence that could appear on any other site.

## O5. Less empty space at the sides on desktop
*"there is a alot of white space to the sides … reduce it to half or 60%"*
- At 1440 and 1920 the side gutters must be about **half (50–60%) of what they are now**. Content grows to use it (wider cards, more columns where it helps), not just stretched text: long-form text keeps a readable measure.
- Check: measure left gutter at 1440 and 1920 before/after; after ≤ 60% of before.

## O6. Head-to-head ("butterfly") colours
*"the cream colour is not clearly visible - also if allu arjun has maroon colour why is nani has maroon colour in career"*
- Each hero keeps **one colour** for the whole card: hero A always colour A, hero B always colour B, in every row (the winner of a row is shown by bold/weight or a small marker, **not** by switching colours).
- Both colours clearly visible on the card (≥ 3:1 against the surface), clearly different from each other, colour-blind safe, in light and dark.
- Check: in every row, A's bar colour = A's photo ring colour, and B's = B's; contrast measured.

## O7. Theme switch in the top-right corner
*"the dark mode light mode should be available to user on the top right corner - this is a simple UX principle"*
- On desktop the theme toggle is only inside the phone menu. Put a compact light/dark (and system) control at the **top right of the header** on every screen size.
- Check: visible in the header at 390, 768, 1440 without opening a menu; keyboard and screen-reader friendly.

## O8. Reviewer must catch basic UX misses
*"make sure the reviewer not miss such any or many UX/UI mistakes"*
- The reviewer runs a basic UX checklist on every page (theme switch reachable, no duplicate CTAs, consistent colour meaning, gutters, legibility, obvious navigation, search, back, empty states, feedback after actions) and lists anything missed in earlier rounds.
