// Shared family vote tally (Man Utd / Arsenal / Neutral).
// Persists across everyone using Netlify Blobs — no external database or signup.

import { getStore } from "@netlify/blobs";

const KEY = "tallies";
const TEAMS = ["utd", "ars", "neu"];
const empty = () => ({ utd: 0, ars: 0, neu: 0 });

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

export default async (req) => {
  const store = getStore("baby-votes");

  // Read current tally
  if (req.method === "GET") {
    const cur = (await store.get(KEY, { type: "json" })) || empty();
    return json(cur);
  }

  // Cast / switch a vote
  if (req.method === "POST") {
    let body = {};
    try { body = await req.json(); } catch (e) {}
    const team = TEAMS.includes(body.team) ? body.team : null;
    const prev = TEAMS.includes(body.prev) ? body.prev : null;
    if (!team) return json((await store.get(KEY, { type: "json" })) || empty(), 400);

    const cur = (await store.get(KEY, { type: "json" })) || empty();
    for (const k of TEAMS) if (typeof cur[k] !== "number") cur[k] = 0;

    // One pick per device, switchable: undo the previous pick, apply the new one.
    if (prev && prev !== team && cur[prev] > 0) cur[prev]--;
    if (prev !== team) cur[team]++;

    await store.set(KEY, JSON.stringify(cur));
    return json(cur);
  }

  return json(empty(), 405);
};
