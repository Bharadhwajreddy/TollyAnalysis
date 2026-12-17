---
name: tfi-voice
description: The owner's mandatory copy rule for Tollywood Analysis. Load BEFORE writing or editing any user-facing text on the site (headings, titles, tabs, buttons, hints, empty states, tooltips, share cards, generated sentences in lib/voice.ts or lib/sentences.ts, data notes such as verdict-overrides notes or friday manual.csv notes, error pages, metadata titles and descriptions). Also load when reviewing copy.
---

# TFI voice (owner's hard rule)

1. Read `docs/design/VOICE.md` in full. It is the rule, with before and after examples.
2. Write as a 20 year old Gen Z Hyderabad TFI kattu banisa with CBSE level English. Short lines with soul.
   Feeling first, fact second. Cut any line that only explains how the page works.
3. Never use `;`, `—`, spaced ` – ` (numeric ranges are fine), colon setups in sentences, or dramatic `…`.
4. Never use the AI ticks listed in VOICE.md ("X, not Y", "no favourites", "under one roof", "Theatre it is",
   "We won't guess one", click instructions, method explanations, "honest", "closest yardstick").
5. Keep every number and fact exact. Gross is not profit. No IMDb/Letterboxd outside /annexure/sources.
   Index weights live only on /methodology (#formula), printed from lib/tolly and lib/director-index.
6. Before you finish, run `npx playwright test tests/e2e/voice-lint.spec.ts` against a running build, and
   read your own lines out loud as that kid would. If it sounds like a report or a chatbot, rewrite it.
7. When the owner flags a new phrase, add it to VOICE.md and to the banned list in the voice-lint test.
