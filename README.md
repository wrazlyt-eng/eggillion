# EGGILLION — The Daily Weight Game

**Guess the weight. Balance the egg. Crack the shell.**

Six objects a day, 25 seconds each. Drag the egg along the wooden seesaw between a lighter and a heavier reference object, lock it in, and score up to 100 points per round (600 max). Your score cracks — and maybe hatches — the giant daily egg.

Live: https://eggillion.netlify.app

## How it's built

Static site, no build step (Netlify publishes the repo root).

| File | What it does |
| --- | --- |
| `index.html` | Markup, shared egg artwork, Supabase config |
| `css/eggillion.css` | All styling (mobile-first, safe areas, reduced motion) |
| `js/content.js` | Content bank: verified rounds, reference objects, draft ideas |
| `js/core.js` | Pure logic: ET dates, daily schedule, units/precision, scoring, ranks, share text |
| `js/art.js` | Inline-SVG cartoon illustrations for every object (no external images) |
| `js/game.js` | UI: home, seesaw gameplay, reveal, results, sound, persistence, Supabase sync |
| `supabase/migrations/` | Database changes for the weight game |
| `supabase/trivia-setup.sql` | Original trivia schema (kept for history; trivia data is untouched) |
| `tests/run.mjs` | Content + logic tests |

## Rules of the game (as implemented)

- **Scale:** `selectedWeight = min + position × (max − min)`, snapped to the round's display precision. Weights are stored in grams; each round shows one unit (g, oz, lb or short tons).
- **Score:** `round(100 × max(0, 1 − 2 × |guess − actual| / (max − min)))`.
- **Longer seesaw (from Day #1 evening, 2026-12-01):** each end moves out to the next lighter/heavier reference object, but the score still divides by the original (shorter) gap between the round's own two references — so the plank is longer and misses cost more. Parking the egg in the middle averages ~6 pts instead of ~68.
- **Daily reset:** midnight America/New_York for everyone, regardless of device timezone.
- **Schedule:** deterministic. Days are grouped into cycles that use every verified round once (no repeats within a cycle, and objects from the end of one cycle are kept out of the first week of the next). Each day mixes categories and units.
- **Timer:** deadline-based and saved, so refreshing, switching tabs or backgrounding never resets it. At 0:00 the egg's current position is submitted.
- **One attempt per day** per device (localStorage), and one row per round per player in the database (unique constraint).

## Adding content

1. Add a round to `ROUNDS` in `js/content.js` with a real, citable `src`. Unsure? Put it in `DRAFT_ROUNDS` instead — drafts are never scheduled.
2. Set `added` to the date you deploy (or later). New rounds join at the start of the next cycle, so days already played never change.
3. Draw it in `js/art.js` (or reuse an existing kind).
4. Run `node tests/run.mjs` — it checks the answer sits 12–88% of the way along the scale, that a perfect 100 is reachable, that names don't leak the answer, and simulates 400 days of schedules.

Current bank: **66 verified rounds (11 days per cycle)** + 14 drafts awaiting sources.

## Database (Supabase)

Run `supabase/migrations/20261201_weight_game.sql` once (SQL editor). It only **adds** `weigh_plays`, `weigh_names` and the `weigh_daily` view; the trivia `answers` table is untouched, so old trivia scores never mix with weight-game scores. If the tables are missing, the game still works — it just hides the player count/leaderboard and uploads scores once they exist.

## Honest limits

- Scoring happens in the browser and the answers ship with the page (the repo is public too). The leaderboard is for fun, **not cheat-proof**: anyone determined can read the answers or post made-up guesses. The database only enforces sane values and one row per round.
- "One play per day" is per device/browser; clearing storage or using another device allows another play.

## Tests

```
node tests/run.mjs
```
