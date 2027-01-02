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

Today, Bite (food), Gulp (water) and Mint (money). In the code they are still `food`, `water` and `money`. Mint has two parts:
Spent (`money`) and Kept (`kept`, saving with the pig). Kept is in `public/kept.js`, in a shadow root with its own styles. Records are saved one by one through `/api/save` (`server/save.mjs`) in the Redis hash `fuel:save`.
Sprout (investing) was taken out in 9.1: its tab and page are gone and nothing on Kept mentions it. Its code is still in `kept.js` and draws into a box that is never shown, so Kept's sums are unchanged; records of type `grow` stay in Redis untouched.
On Kept (from 9.1) the page is the pig under its speech bubble, the total, "Where you stand", the months, the history and the rules. "Add money" opens `#more`: the money-came-in form, the next steps, why keeping matters and the small-change table.

## Today as a deck (from 8.2)

There is no bar at the bottom any more. Today shows the Bite, Gulp and Mint boxes in `#deck`, one at a time (from 8.3), swiped left and right. The dots above them show the box in view as its picture (🍽️ 💧 💰) and the others as grey dots; a tap on one goes there. Inside a box (from 8.5) the words are on the left (`.ca`: title, nudge, the reasons in `.cb`, then "Go to") and the picture on the right (`.pic`), so a whole box fits above the buttons; under 520px wide (from 8.8) a box shows the verdict (title and nudge), the picture and its numbers, so it stays clear of the buttons below; the arrow under them opens the reasons (`.showmore`, kept per box in `moreOpen` until closed). Each box is titled "Bite overview", "Gulp overview" or "Mint overview", the chip at its top right is the way in ("Go to Bite ›"; there is no big "Go to" button), calories left and eaten share one line, and the protein bar is only on the Bite page. The boxes show no floating emojis, and the Bite box has no "I exercised today": both are still on the box's own page. Sideways the picture is smaller. "Open" at the top of a box, or its big "Go to" button, opens that box into its own page (`setTab(to, "zoom")`); ‹ in the top line, or a swipe to the right, comes back to the same box. The top line shows only the greeting, or the page's name inside one: no icon, app name, date or version. The version is at the bottom of the App key box (⚙️). From 8.4 Wrapped is a small round present in the top line (`.wrapbtn.mini`), only on Today, and whatever scrolls behind the buttons and the typing bar is frosted (`.dock::before`).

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

`/api/wrapped?period=2026-12` (or `2026`, or `last15` for the 15 days before today) reads the whole food and water log from Notion and works out the highlights (`lib/wrapped.mjs`).
`public/wrapped.js` shows them as full-screen stories. Days already read are kept in Redis under `fuel:wrap:<day>` and read again when that day's totals change.

From 8.9 a month can only be wrapped from its 15th day. Before that, Wrapped opens on the last 15 days (which reach back into the month before) and offers the finished months; "Last 15 days" stays as a choice all month.

## How a log is saved (from 5.0)

1. The app sends the words, photo or voice note with `hold: true`. Gemini's answer streams back piece by piece while the first box asks "Is this what you want to log?". Nothing is saved yet. Plain water, zero sodas and words logged before skip Gemini.
2. After "Correct", the app shows the result and sends it back to be saved in Redis with `pending: true`. Until the server has it, it waits in the phone's outbox (`fuel-outbox`).
3. `lib/sync.mjs` then writes it to Notion. If that fails, the next visit finishes it.

## Seed and Patch moved out (2 Jan 2027)

Seed (`/seed`) and Patch (`/version`) used to be extra pages of this project. They are now their own projects, `seed` (seed-ecru-two.vercel.app) and `patch` (patch-murex.vercel.app), each with its own key. `/seed` and `/version` here only redirect there (`vercel.json`), and `public/seed/sw.js` and `public/version/sw.js` clear the old offline copy from phones that had them installed. They still use this project's Redis database, under keys starting with `seed:` and `version:`. The last commit with their code here is `84d20ff`.
