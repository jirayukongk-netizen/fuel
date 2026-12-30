// /api/exercise on Vercel: calories burned, which raise the day's limit by half.
import handler from "../server/exercise.mjs";

export default { fetch: (req) => handler(req) };
