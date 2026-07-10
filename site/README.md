# Matchday · Kush & Ashni — live site

A football-themed baby countdown with **live World Cup scores** and a **shared family vote tally**.
Both live features run on tiny Netlify serverless functions (no separate accounts, no API keys).

If you ever open `index.html` on its own (or publish it as a Claude artifact), it still works — it just
falls back to the built-in schedule for scores and counts votes locally. The live + shared features
only switch on when it's hosted on Netlify with the functions below.

---

## What's in here
```
index.html                     the app (photos embedded — one portable file)
netlify.toml                   config + /api routing
package.json                   one dependency (@netlify/blobs) for the vote store
netlify/functions/worldcup.js  live England @ World Cup feed (ESPN, keyless)
netlify/functions/votes.js     shared vote tally (Netlify Blobs)
```

---

## Deploy (pick ONE) — about 5 minutes

### Option A — GitHub + Netlify (recommended, fully click-through)
1. Create a free GitHub repo and upload this whole folder (drag the files into the repo's "Add file → Upload files").
2. Go to **app.netlify.com → Add new site → Import an existing project → GitHub** and pick the repo.
3. Leave the build settings as detected (publish directory `.`), click **Deploy**.
4. Netlify installs the dependency, wires up the functions, and gives you a link like
   `https://your-name.netlify.app`. That's the WhatsApp link. Done.

### Option B — Netlify CLI (one terminal command)
```bash
npm i -g netlify-cli
cd this-folder
netlify deploy --prod
```
Follow the prompts (create/select a site). The CLI installs deps and bundles the functions for you.

> Plain drag-and-drop of the folder onto **netlify.com/drop** will show the page, but the **votes**
> function needs its dependency installed — so use Option A or B for the live + shared features.

---

## Check it works
- `https://your-site.netlify.app/api/worldcup` → returns live England JSON.
- `https://your-site.netlify.app/api/votes` → returns `{"utd":0,"ars":0,"neu":0}`.
- Open the site, tap a team → the number goes up and stays up for everyone. One pick per phone, switchable.

## When the baby arrives (memory mode)
Open `index.html`, find the `CONFIG` block near the bottom, set:
```js
birth: { born: true, name: "Arjun", date: "14 Jul 2026", time: "07:32", weight: "7lb 4oz" }
```
Re-deploy (or re-upload the file). The page turns into a keepsake: a **FULL TIME** panel with the
baby's stats, confetti on load, and the gallery becomes "The Story So Far". Same link — nobody loses it.

## Notes
- **Live scores** come from ESPN's public World Cup feed (`fifa.world`). No key. Cached ~60s.
  If ESPN ever changes, the card falls back to the built-in schedule.
- **Votes** are stored in Netlify Blobs, scoped to your site. To reset them, delete the
  `baby-votes` store in your Netlify dashboard (Blobs) or just redeploy after clearing it.
- No secrets in this repo, so it's safe to make the GitHub repo public if you like.
