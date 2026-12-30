// POST /api/exercise { id, kcal, day } -> calories burned in one workout, typed in from the Apple Watch. kcal 0 takes it off again.
// Half of what was burned is added to that day's calorie limit (kcalLimit in lib/common.mjs). Header x-sync-key.
// Answers { day, exercise: [{ id, kcal, at }] }: that day's workouts. Sending the same id again changes nothing.
import { syncKeyOk, dayOf, json } from "../lib/common.mjs";
import { moves, putMove, lock, storeOn } from "../lib/store.mjs";
import { notionOn, recountFood } from "../lib/notion.mjs";

const MAX = 5000;

export default async (req) => {
  if (!process.env.SYNC_KEY) return json(503, { error: "not configured" });
  if (!syncKeyOk(req)) return json(401, { error: "unauthorized" });
  if (req.method !== "POST") return json(405, { error: "method not allowed" }, { allow: "POST" });
  if (!storeOn()) return json(503, { error: "no storage" });
  let b; try { b = await req.json(); } catch { return json(400, { error: "bad json" }); }
  const day = dayOf();
  if (typeof b?.id !== "string" || !/^[a-zA-Z0-9-]{1,60}$/.test(b.id) || !Number.isInteger(b.kcal) || b.kcal < 0 || b.kcal > MAX) return json(400, { error: "bad record" });
  if (b.day !== day) return json(409, { error: "new day" }); // midnight passed in between
  try {
    await putMove(day, b.id, b.kcal);
    // "Calories left" on the Notion page follows. It takes turns with a log that is being written there.
    if (notionOn()) try {
      const release = await lock("sync", 58, 20000);
      if (release) try { await recountFood(day); } finally { await release(); }
    } catch (e) { console.error("exercise notion", e.message); }
    return json(200, { ok: true, day, exercise: (await moves())[day] || [] });
  } catch (e) {
    console.error("exercise error", e);
    return json(500, { error: "server error" });
  }
};
