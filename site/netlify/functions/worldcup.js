// Live "England @ FIFA World Cup 2026" feed.
// Uses ESPN's public scoreboard JSON (no API key, no signup).
// Called server-side so the browser never hits CORS. Cached 60s at the edge.

const ESPN = "https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.world/scoreboard";

// Shown only if ESPN is unreachable. Update if you like; the live feed overrides it.
const FALLBACK = {
  stage: "Quarter-finals",
  englandIn: true,
  lastResult: "England 3 - 2 Mexico",
  next: "England vs Norway",
  nextWhen: "Sat 11 Jul",
  champion: null,
  source: "fallback",
};

const ymd = (d) => d.toISOString().slice(0, 10).replace(/-/g, "");
const fmtWhen = (iso) =>
  new Date(iso).toLocaleDateString("en-GB", {
    weekday: "short", day: "numeric", month: "short", timeZone: "Europe/London",
  });

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json", "cache-control": "public, max-age=60" },
  });
}

export default async () => {
  try {
    const now = new Date();
    const from = new Date(now); from.setDate(from.getDate() - 7);
    const to = new Date(now);   to.setDate(to.getDate() + 14);
    const url = `${ESPN}?dates=${ymd(from)}-${ymd(to)}&limit=300`;

    const res = await fetch(url, { headers: { accept: "application/json" } });
    if (!res.ok) throw new Error("espn " + res.status);
    const data = await res.json();

    // ESPN stage calendar -> round label for a given date
    const cal =
      (data.leagues && data.leagues[0] && data.leagues[0].calendar &&
        data.leagues[0].calendar[0] && data.leagues[0].calendar[0].entries) || [];
    const roundFor = (iso) => {
      const t = new Date(iso).getTime();
      for (const e of cal) {
        if (t >= new Date(e.startDate).getTime() && t < new Date(e.endDate).getTime()) return e.label;
      }
      return "World Cup";
    };
    const isFinal = (label) => /final/i.test(label) && !/3rd/i.test(label);

    // England's matches in the window
    const eng = (data.events || [])
      .map((ev) => {
        const c = ev.competitions[0];
        const comps = c.competitors || [];
        const us = comps.find((x) => x.team && (x.team.abbreviation === "ENG" || x.team.name === "England"));
        if (!us) return null;
        const opp = comps.find((x) => x !== us);
        const st = c.status.type;
        return {
          date: ev.date,
          state: st.state,                 // pre | in | post
          shortDetail: st.shortDetail,
          engScore: parseInt(us.score || "0", 10),
          oppScore: parseInt((opp && opp.score) || "0", 10),
          oppName: opp && opp.team ? opp.team.name || opp.team.displayName : "TBD",
          engWon: !!us.winner,
        };
      })
      .filter(Boolean)
      .sort((a, b) => new Date(a.date) - new Date(b.date));

    const past = eng.filter((e) => e.state === "post");
    const live = eng.find((e) => e.state === "in");
    const future = eng.filter((e) => e.state === "pre");
    const last = past[past.length - 1];
    const nextM = future[0];

    const out = { source: "live" };

    if (live) {
      out.stage = "Live now";
      out.lastResult = `England ${live.engScore} - ${live.oppScore} ${live.oppName} (${live.shortDetail})`;
      out.englandIn = true;
      out.next = nextM ? `England vs ${nextM.oppName}` : "";
      out.nextWhen = nextM ? fmtWhen(nextM.date) : "";
      out.champion = null;
    } else {
      out.stage = nextM ? roundFor(nextM.date) : last ? roundFor(last.date) : "World Cup";
      out.lastResult = last ? `England ${last.engScore} - ${last.oppScore} ${last.oppName}` : FALLBACK.lastResult;
      out.next = nextM ? `England vs ${nextM.oppName}` : "";
      out.nextWhen = nextM ? fmtWhen(nextM.date) : "";
      if (nextM) { out.englandIn = true; out.champion = null; }
      else if (last) {
        out.englandIn = last.engWon;                                   // no next fixture: still in only if they won their last KO
        out.champion = last.engWon && isFinal(roundFor(last.date)) ? "England" : null;
      } else { out.englandIn = true; out.champion = null; }
    }

    // Did anyone win the Final? (scan all teams, not just England)
    const finalsDone = (data.events || [])
      .map((ev) => {
        const c = ev.competitions[0];
        if (c.status.type.state !== "post" || !isFinal(roundFor(ev.date))) return null;
        const w = (c.competitors || []).find((x) => x.winner);
        return w && w.team ? w.team.name || w.team.displayName : null;
      })
      .filter(Boolean);
    if (finalsDone.length) {
      out.champion = finalsDone[finalsDone.length - 1];
      out.englandIn = /england/i.test(out.champion);
      out.stage = "Champions";
    }

    return json(out);
  } catch (e) {
    return json(FALLBACK);
  }
};
