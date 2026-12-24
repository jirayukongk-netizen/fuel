# Fuel on Vercel

Food, water and money logger. Built from the Netlify version (`fuel-netlify`) with only the storage swapped.

- `public/` the app (served as static files)
- `api/log.js`, `api/today.js`, `api/item.js` Vercel Functions (web `fetch` handlers) that call `server/*.mjs`
- `lib/` shared code: Gemini, Notion, today's summary; `lib/store.mjs` uses Upstash Redis over REST
- Env: `SYNC_KEY`, `GEMINI_API_KEY`, `NOTION_TOKEN`, `NOTION_PAGE_ID`, `NOTION_SPEND_PAGE_ID`, plus
  `KV_REST_API_URL` and `KV_REST_API_TOKEN` (added by the Upstash integration). Optional: `CAL_GOAL`,
  `PROTEIN_GOAL`, `WATER_GOAL`, `DAILY_BUDGET`, `FOOD_DAILY_LIMIT`, `GEMINI_MODEL`.
- Setup steps in Thai: `SETUP-TH.md`.

## Wrapped

`/api/wrapped?period=2026-12` (or `2026`) reads the whole food and water log from Notion and works out the highlights (`lib/wrapped.mjs`).
`public/wrapped.js` shows them as full-screen stories. Days already read are kept in Redis under `fuel:wrap:<day>` and read again when that day's totals change.
