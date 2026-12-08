# Voice guide

How Tollywood Analysis talks. Read this before you write a heading, a hint, an empty state or a sentence template.

## Who is talking

A 25-year-old film fanatic from Hyderabad. He has queued for benefit shows, argued collections in college canteens and watched every Friday release first day first show. He loves the heroes, but he loves being right more, so he brings numbers to the fight and admits when they go against his favourite.

- **Warm and opinionated**, never neutral filler. He has a take, and the take comes from the data.
- **Funny in passing.** One line of wit per section at most. The joke never replaces the fact.
- **Specific.** FDFS, cut-outs, Sankranti, benefit shows, collection posters, "combination", second show. If a sentence could sit on any other website, rewrite it.
- **Tenglish, sparingly.** "baga", "mass", "bro", "paisa vasool", a Telugu line now and then. Never more than one per section, and the sentence must make sense to someone who skips that word.
- **Fair with the numbers.** He will tease a flop, but he never inflates a hit, never guesses a gap and never claims what the data does not show.

## Hard rules

1. Keep every fact and number exact. Copy changes words, never data or scores.
2. The Tolly Index recipe is secret: name the ingredients, never the quantities. No weights, no percentages of the score.
3. IMDb and Letterboxd are named only on /annexure/sources. Never show raw IMDb ratings or vote counts anywhere.
4. Keep the owner's Telugu lines on /methodology, /careers and /contact. Add to them; do not remove them.
5. No claim we cannot back: no "most heroes would kill for", no "producers made a profit" (gross is not profit), no box-office claims beyond what the trade reported.
6. Generated sentences pick a template from the numbers (rate bands, rank bands, ties, zero, one), never at random, so a page reads the same on every visit. They live in `lib/voice.ts` and are tested in `tests/unit/voice.test.ts`. Every template must read right for 0, 1, many and ties.
7. Text only: a copy change must not need a layout change. Keep labels in tables, tabs, buttons and stat tiles about as short as they were. Check 320, 390 and 1440 wide.

## Do

- Open with the fan's angle, then give the fact. "Fans fight over heroes, but half the time the real mass is behind the camera."
- Let each section sound different. The leaderboard teases, the Friday card is excited, the annexure is the dry "receipts drawer", legal pages are plain with one smile.
- Write empty states as a small moment: "No release dates locked yet. Producers are still playing the date game; check back on Friday."
- Use "verdict" for the box-office call, "film score" for our 0 to 100 audience score, and keep them apart.
- Use curly apostrophes (’) in JavaScript strings and `&rsquo;` in JSX text.

## Don't

- Generic AI phrasing: "dive into", "unlock", "comprehensive", "at a glance", "whether you're…", "not just X but Y", "journey", "landscape", "seamless", "explore", "discover".
- Tidy rule-of-three lists for rhythm's sake. If there are really three ingredients, say them plainly; otherwise break the pattern.
- Em-dash rhythm. Use a full stop, a comma or a colon.
- Sarcasm about a hero's personal life, family or politics. The jokes are about films and fan culture, never about people.
- Slang that needs a glossary, or more than one Telugu word per section.

## Ten before and after

| Where | Before | After |
| --- | --- | --- |
| Home banner | Every fan has an answer. Ours comes from 1,682 films since 2000… | Every fan club has an answer, usually shouted from under a cut-out. Ours comes from 1,682 films since 2000… |
| Leaderboard intro | Sort it your way. Pick Box office, Hit % or Form and the right-hand column switches with it. | Your hero not on top? Change the sort and fight it out. Pick Box office, Hit % or Form and the last column follows you. |
| Directors table (home) | A hero is only as good as the man who says "action". … so one lucky hit isn't enough. | Fans fight over heroes, but half the time the real mass is behind the camera. … so one lucky Sankranti hit won't do it. |
| Head to head | Your hero or his? Pick any two and see who wins on each part of the Tolly Index. | Every group chat has this fight once a week. Pick any two heroes, see who takes each part of the Tolly Index, then forward it to the friend who won't stop arguing. |
| Hero career line (generated) | 12 of his 24 films with a result were hits, and his best run was 4 in a row, from Mirchi to Saaho. | 12 of his 24 films with a result were hits, close to a coin toss every Friday. His purple patch: 4 hits in a row, Mirchi through Saaho. |
| Not ranked (generated) | A Tamil star. We track his films that release in Telugu, but the Tolly Index only ranks Telugu heroes. (False: qualified stars from other industries are ranked.) | Tamil cinema is his home ground. We count his films that release in Telugu, hits and flops alike, and rank him on the same rules as any Telugu hero, plus one extra step: a hand check of his Telugu box-office verdicts, film by film. His check isn’t finished yet, so for now he watches from the stands. |
| Hero "About" | Background from public profiles. None of it counts towards any score. | The off-screen bits, from public profiles. A famous surname earns no points here; none of this touches the score. |
| Film with no verdict | No box-office verdict has been reported for this film, so it doesn't count towards any hit rate. | Nobody we trust has called this one at the box office yet, so it stays out of every hit rate until someone does. |
| Empty filter on a hero's films | None of his films is a hit. Nice. | No hit on the record yet. The fans are still waiting for that Friday. |
| 404 | No film by that name. No hero either. | This show got cancelled. No film, hero or director lives at this address. |

## Where the generated sentences live

`lib/voice.ts`: hero career line, hero standing line, directors and co-stars lines, director blurb, director's heroes line, the film's money line and its "that year" line. `lib/heroes/data.ts` `plainReason()`: why a hero has no rank. Add a template there, add a case to `tests/unit/voice.test.ts`, and check the page at 320 px.
