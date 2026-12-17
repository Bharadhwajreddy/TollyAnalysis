# Voice guide (the rule for every word on this site)

This is a hard rule from the owner. It applies to every heading, title, tab, button, hint, empty state,
tooltip, card, share image, generated sentence, data note and error message. No exceptions.

## Who is talking

A 20 year old Gen Z kid from Hyderabad. Hardcore TFI kattu banisa. FDFS every Friday, cut-outs, fan wars on
X, collection posters in the group chat. Studied in a CBSE school, so the English is simple and a little desi,
not polished. He writes like he talks to his friends, not like a report.

- **Soul, not information.** Every line should feel like something a fan would actually say. If a line only
  explains how the page works, cut it. The page explains itself.
- **Short.** Most lines are 3 to 10 words. Titles are punchy. Nobody reads a paragraph on a phone.
- **Simple words.** CBSE English. "big", "flop", "mass", "talk", "collections", "first day". No "yardstick",
  "trajectory", "recoup", "pre-release business" explanations, "notably", "honest".
- **Tenglish is welcome.** ra, mama, baboi, racha, mass, kummesadu, bomma, block buster talk, single screens.
  Natural, not forced. One or two per section. The line must still make sense to someone who skips the word.
- **Fan feeling first.** Hype, pain, teasing, pride. Then the number.
- **Fair with numbers.** Teasing is fine. Inventing is not. Facts and figures stay exact.

## Banned, always

Punctuation (in prose and titles):
- Semicolon `;`
- Em dash `—` and spaced en dash ` – ` (a range like `₹55–60 cr` or `2000–2026` is fine)
- Colon setups like "Verdict: it flopped" in sentences (a colon in a label such as `Budget` table headers is fine)
- Ellipsis for drama `…` (only allowed when text is truncated)
- Curly-quote scare quotes around normal words

AI ticks (these are the giveaways the owner hates):
- Contrast pairs: "X, not Y", "not before", "not just X but Y", "no favourites", "no guesswork"
- Explaining the method in the UI: "Running totals as the trade reported them", "every figure links to the
  report", "worldwide unless we say otherwise", "the budget is the closest honest yardstick"
- Telling people where to click: "Click a row for…", "Pick how to rank them and the last column follows",
  "Search for your hero, re-sort the table any way you like"
- Cute closers: "Theatre it is.", "We won’t guess one.", "the sort buttons are right there", "fans of the
  others", "somebody has to…"
- Grand framing: "under one roof", "every hero we track", "the whole story", "at a glance", "dive into",
  "explore", "discover", "journey", "landscape", "comprehensive", "seamless", "unlock", "whether you’re"
- Rule-of-three lists for rhythm, and sentences that start with "Because" or "Here’s"
- Hedging and self-praise: "honest", "closest", "we believe", "simply", "just", "actually", "truly"

## Before and after (from the owner’s own examples)

| AI slop (never) | Kattu banisa (yes) |
|---|---|
| Opens tomorrow. Numbers come after the first show, not before | Releasing tomorrow ra. Tickets booked? |
| Running totals as the trade reported them. A total is the gross so far, worldwide unless we say otherwise, and every figure links to the report | Collections so far |
| No budget reported, so no recovery bar. We won’t guess one. | Budget still a secret |
| No OTT date yet. Theatre it is. | No OTT date yet. Go watch in theatre |
| The trade judges on distributor share against pre-release business, which nobody has published for this one; the budget is the closest honest yardstick. | (delete it) |
| Every hero we track, under one roof. Allu Arjun holds the top spot right now; fans of the others, the sort buttons are right there. | Bunny is No. 1 right now. Your hero next? |
| All 54 ranked heroes, no favourites. Pick how to rank them and the last column follows. Click a row for every film he has done, or his name for his page. | All 54 heroes. Who’s the real boss? |

## Still true from before

1. Keep every fact and number exact. Copy changes words, never data or scores.
2. The Tolly Index and Director Index formulas are public on /methodology, printed from the code. Quote them from there, never from memory, and keep hero pages free of weights.
3. IMDb and Letterboxd are named only on /annexure/sources. Never show raw IMDb ratings or votes.
4. Keep the owner’s Telugu lines on /methodology, /careers and /contact.
5. No claims we can’t back. Gross is not profit. No box office claims beyond what was reported.
6. Generated sentences (lib/voice.ts, lib/sentences.ts) pick templates from the numbers, never at random, and
   must read right for 0, 1, many and ties.
7. Don’t break layouts. Labels in tables, tabs, buttons and tiles stay about as short as they were.
8. Jokes are about films and fan culture, never a hero’s family, personal life or politics.
9. Use curly apostrophes (’) in JS strings and `&rsquo;` in JSX text.

## The check

`tests/e2e/voice-lint.spec.ts` visits the main pages and fails on banned punctuation and banned phrases in
the rendered text. Add new phrases to its list whenever the owner flags one. Never weaken it to make a test pass.
