# Fuel on Vercel

Food, water and money logger. Built from the Netlify version (`fuel-netlify`) with only the storage swapped.

- `public/` the app (served as static files)
- `api/log.js`, `api/today.js`, `api/item.js` Vercel Functions (web `fetch` handlers) that call `server/*.mjs`
- `lib/` shared code: Gemini, Notion, today's summary; `lib/store.mjs` uses Upstash Redis over REST
- Env: `SYNC_KEY`, `GEMINI_API_KEY`, `NOTION_TOKEN`, `NOTION_PAGE_ID`, `NOTION_SPEND_PAGE_ID`, plus
  `KV_REST_API_URL` and `KV_REST_API_TOKEN` (added by the Upstash integration). Optional: `CAL_GOAL`,
  `PROTEIN_GOAL`, `WATER_GOAL`, `DAILY_BUDGET`, `FOOD_DAILY_LIMIT`, `GEMINI_MODEL`.
- Setup steps in Thai: `SETUP-TH.md`.

## The tabs (from 7.0)

Today, Bite (food), Gulp (water) and Mint (money). In the code they are still `food`, `water` and `money`. Mint has three parts:
Spent (`money`), Kept (`kept`, saving with the pig) and Sprout (`sprout`, investing, locked until enough is kept).
Kept and Sprout are in `public/kept.js`, each in a shadow root with its own styles. Records are saved one by one through `/api/save` (`server/save.mjs`) in the Redis hash `fuel:save`.

## Photos and labels (from 5.3)

A photo opens its own page with the picture and a description box; both go to Gemini together. When there's a nutrition label, Gemini copies the
printed numbers for one serving and how many servings were had into the item's `label`, and `parseResult` does the multiplying.
The counting box picks its words by what is being logged (food, water, money): `kinds()` in `public/index.html`.

## Editing today's rows (from 5.5)

Press and hold a row to edit or delete it (`server/item.mjs`). An edit changes the row on Notion, recounts that day's totals and updates Fuel's own log.
Online and miscellaneous purchases ask "Crap or gem?" (gem is stored as `useful`). The answer is only kept in Redis (`worth` on the purchase, or `fuel:worth` for rows added from the chat).

## Exercise (from 7.12)

"I exercised today" takes the calories burned from the Apple Watch and adds half of them to that day's limit: `server/exercise.mjs`, kept in the
Redis hash `fuel:move`. `/api/today` sends the raised limit as `goals.kcal`, the normal one as `goals.kcalBase`, and past days with exercise carry their own `limit`.
The calendar, the charts, Wrapped, Gemini's advice and "Calories left" on Notion all use the day's own limit.

## Thai (from 8.0)

🌐 in the header switches between English and Thai, per device. The code and all data stay English: `public/i18n.js` swaps each text for its Thai from `public/th.js`
as it is drawn (`{n}` stands for a number, `{x}` for any text). New English text needs a line in `th.js`; `I18N.miss` in the browser console lists what has none.
In Thai mode requests carry `x-lang: th`: Gemini then answers in Thai and gives every name twice, English (kept, also on Notion) and Thai (Redis hash `fuel:th`, `lib/thai.mjs`).
Fonts: Sukhumvit Set where the phone has it, else IBM Plex Sans Thai; titles use Prompt. All headless, all open licence (OFL).

## Wrapped

`/api/wrapped?period=2026-12` (or `2026`) reads the whole food and water log from Notion and works out the highlights (`lib/wrapped.mjs`).
`public/wrapped.js` shows them as full-screen stories. Days already read are kept in Redis under `fuel:wrap:<day>` and read again when that day's totals change.

## How a log is saved (from 5.0)

1. The app sends the words, photo or voice note with `hold: true`. Gemini's answer streams back piece by piece while the first box asks "Is this what you want to log?". Nothing is saved yet. Plain water, zero sodas and words logged before skip Gemini.
2. After "Correct", the app shows the result and sends it back to be saved in Redis with `pending: true`. Until the server has it, it waits in the phone's outbox (`fuel-outbox`).
3. `lib/sync.mjs` then writes it to Notion. If that fails, the next visit finishes it.

## Seed (`/seed`)

A second app at the same address, in two parts. **Stream**: type, say or photograph an idea and it floats as a bubble. Typed words are saved as they are, without Gemini; voice notes and photos are read by it. **Seed**: a popped bubble becomes a project (or joins one), with its next step, the steps after it, questions that challenge the idea, tables and the ideas inside. Gemini suggests first steps and questions.

Code: `public/seed/`, `api/seed.js`, `server/seed.mjs`, `lib/seed.mjs`. `public/seed/garden.js` says what an idea looks like and what each change does; the page and the server both use it. `public/seed/glass.js` draws the bubbles as liquid glass with WebGL; where that's missing they are plain CSS bubbles. The phone button beside ⋯ lets the bubbles follow a tilt or a shake (`devicemotion`); an iPhone asks for that from a tap and may ask again when Seed starts afresh, and without it nothing else changes. It uses Fuel's key, Gemini and Redis (keys starting with `seed:`). `SEED_DAILY_LIMIT` caps the Gemini calls a day (80).

The version before 2027 (groups, points, levels, daily quests, watering) is commit `63bb0c9`. Ideas from it are read as they are: their group, emoji and watering days stay saved but aren't shown.

## Patch (`/version`)

A personal version tracker: your age is the main version (31) and every improvement raises the part after the dot. "Patch" is a working name; it stands in `NAME` in `public/version/index.html`, its `<title>` and `apple-mobile-web-app-title`, and `manifest.webmanifest`. The address doesn't hold the name, so renaming moves nothing.

- Small upgrade, or a new habit: +0.01. Big upgrade, or a habit that has been on for 30 days: +0.1 (once per habit).
- The part after the dot counts hundredths: 31.09 is followed by 31.1, and 31.99 by 31.100. Only a birthday changes the age, and it starts again at .0.
- A paused habit is a bug note and takes nothing away. Picking it up again is the fix, +0.01; on the same day it just cancels the pause. Pauses stop a habit's 30 days, they don't reset them.

Code: `public/version/` (page, `rules.js`, `th.js`, icons), `api/version.js`, `server/version.mjs`. `rules.js` holds all the counting; the page and the server both use it. The version itself is never stored, it is worked out from the log. It uses Fuel's key and Redis (`version:me`, `version:log`), and no Gemini. Thai follows the same per-device switch as Fuel.
