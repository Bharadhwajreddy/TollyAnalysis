# Weekly update: the Friday hub (/friday)

The Friday hub shows this Friday's and last Friday's Telugu releases, the Fridays before that are still running,
and the next four Fridays. For each film it shows reported running totals (worldwide gross), the budget, a
recovery bar, the verdict once someone has called it, and the OTT date or platform. Every number links to the
report it came from. If nobody has reported a value, the page says so. Nothing is guessed.

Data: `lib/data/friday/weeks.json` (versioned, `version: 1`). Editor entries: `lib/data/friday/manual.csv`.

## The routine (every Friday evening or Saturday morning, and again on Monday if you like)

1. **Refresh everything:**

   ```bash
   npm run friday:update
   ```

   This runs `scripts/releases.mts` (re-reads this year's "List of Telugu films" on Wikipedia and rebuilds
   `lib/data/releases/releases.json`), then `scripts/friday.mts`, which:
   - takes the releases from five Fridays back to four Fridays ahead (next year's list is read for the weeks
     across New Year);
   - reads each released film's English Wikipedia article: the infobox budget and gross, running totals in the
     "Box office" section (opening day, opening weekend, "in N days"), and the "Home media" streaming date or
     rights deal. Each figure keeps the trade report that article cites (Zoom TV, Cinema Express, T2BLive...);
   - merges it all into `weeks.json`. Editor rows always win; reports pile up week by week (one per report
     date), so the day-by-day table grows each week.

   It prints every film with what it found, then any editor rows it could not use.

2. **Add what Wikipedia hasn't caught yet** to `lib/data/friday/manual.csv`, one fact per row, then run
   `npx tsx scripts/friday.mts` again (step 1's release refresh is not needed for editor rows):

   | Column | What to write |
   |---|---|
   | `title` | Title as on the release list (e.g. `Alcohol`) |
   | `release_date` | Release date, `YYYY-MM-DD` (finds the film, with the title) |
   | `field` | One of the fields below |
   | `value` | The value (amounts in crore, e.g. `25` or `55-60`) |
   | `as_of` | For `gross`: the last day the total covers. For `ott`: the streaming date (blank if not announced) |
   | `source_url` | **Required.** A link to the report |
   | `source_name` | The outlet, e.g. `Cinema Express` (defaults to the link's site) |
   | `checked_on` | The day you checked it |
   | `notes` | Anything worth knowing. For `gross`, `day 4` sets the day number if it isn't as_of − release + 1 |

   Fields:
   - `gross`: a worldwide gross so far (a running total, not one day's takings), with `as_of`.
   - `budget`: the reported budget.
   - `break_even`: the trade's break-even figure (worldwide gross needed). With it, the bar measures against
     break-even instead of the budget.
   - `ott`: the platform in `value`, the date in `as_of`.
   - `verdict`: `blockbuster`, `super_hit`, `hit`, `above_average`, `average`, `below_average`, `flop` or
     `disaster`. The update never calls a verdict on its own; this is the only way a new film gets one.
   - `film`: adds a film no list carries yet (`value` = `theatrical`, `ott` or `dubbed`).
   - `kind`, `director`, `cast` (separated by `;`), `date`: fix a list entry.

   A row without a source link, or with a value that can't be read, is skipped and listed in the output.
   Delete a row and the next run goes back to the sourced Wikipedia value.

   Example:

   ```csv
   title,release_date,field,value,as_of,source_url,source_name,checked_on,notes
   Alcohol,2026-12-18,gross,6.5,2026-12-20,https://example.com/report,Cinema Express,2026-12-21,
   ```

3. **Check before publishing:**
   - Read the script's output: does every released film from last Friday have a total? If not, look for a
     report and add a `gross` row.
   - `npm run dev`, open `/friday`, and check this Friday's films, last Friday's numbers and the next four
     Fridays. Click a few source links.
   - `npx vitest run tests/unit/friday.test.ts` (the data file is checked: sources on every number, weeks in
     order, editor rules).
   - For bigger changes, the full checks: `npm run check` and `npm run test:e2e`.

4. **Publish:** commit `lib/data/friday/` and `lib/data/releases/` and push to the deploy branch (the branch Vercel deploys from; check the Vercel project settings — tollyanalysis.com still serves `main`). A push goes live within a few minutes.
   Vercel builds and the hub goes live. The page also rebuilds itself every six hours, so "this Friday" moves on
   by itself even without a push, but the numbers only change when you push new data.

## Rules the script keeps

- **Editor values win** and are never overwritten. They're listed in each film's `editor` field.
- **Idempotent:** running it twice changes nothing. A film's `updatedAt` only moves when its data changed, and
  articles are cached for the day in `.cache/friday/` (a second run the same day makes no requests;
  `--offline` uses the cache only).
- **Sources:** Wikipedia only (CC BY-SA), read as raw wikitext from `https://en.wikipedia.org/wiki/<Title>?action=raw`,
  one request every five seconds (Wikipedia's crawl delay), with a descriptive user agent. Set `TOLLY_CONTACT`
  to add a contact address. No other site is fetched; the trade reports are linked, not scraped.
- **Conservative reading:** a sentence counts only if it says worldwide/global (or names no region at all, then
  it's shown as "region not stated") and says which day it covers. India-only, net, share and overseas figures
  are skipped.
- A film that drops off every list (postponed, renamed) leaves the hub, unless it already has reported totals
  or editor rows. Weeks older than five Fridays are kept as they were.

## Running it unattended

`npm run friday:update` needs only `en.wikipedia.org` (plus npm for the install). It takes about a minute:
one list page, then about ten articles five seconds apart. It needs no keys, so it can run in a scheduled cloud
session that then commits and pushes the data.
