// Activity is separate from login sessions and from the public, all-time /players counter.
const DAY = 86400000, TIMEOUT = 90000;
const validId = s => typeof s === 'string' && /^[a-f0-9]{32}$/.test(s);
const validSpan = s => s && validId(s.id) && ['menu', 'solo', 'multi'].includes(s.kind);

export async function recordActivity(db, u, { pid, visit, current, closing }, sha) {
  if (!validId(pid) || !validId(visit) || (!current && !closing) ||
      (current && !validSpan(current)) || (closing && !validSpan(closing)) ||
      (current && current.id === closing?.id)) return false;
  const at = Date.now();
  const [browser, visitHash] = await Promise.all([sha(pid), sha(visit)]);
  const statements = [];
  // Closing is terminal. Delayed heartbeats cannot resurrect a closed tab or inflate its play time.
  for (const span of [closing, current]) {
    if (!span) continue;
    statements.push(db.prepare(`INSERT INTO activity(id, visit, browser, user_id, kind, joined, seen, closed)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET seen = excluded.seen, closed = excluded.closed
      WHERE closed = 0 AND browser = excluded.browser AND visit = excluded.visit AND kind = excluded.kind
      AND excluded.seen BETWEEN seen AND seen + ?`)
      .bind(await sha(span.id), visitHash, browser, u?.id ?? null, span.kind, at, at, Number(span === closing), TIMEOUT));
  }
  if (current && !closing && current.kind === 'menu' && !current.beat) {
    // Bound cleanup work after a period without visitors.
    statements.push(db.prepare('DELETE FROM activity WHERE rowid IN (SELECT rowid FROM activity WHERE seen < ? LIMIT 500)')
      .bind(at - 30 * DAY));
  }
  const result = await db.batch(statements);
  // A tab returning after a long network outage needs a new interval, not credit for the entire gap.
  if (current && result[closing ? 1 : 0].meta?.changes === 0) return 'expired';
  return true;
}

// A browser that went through Google sign-in may have a guest landing and a signed-in return.
// Combine these only if there is a single account on that browser in the report window.
function identities(rows) {
  const accounts = new Map();
  for (const { browser, user_id } of rows) {
    if (!user_id) continue;
    if (!accounts.has(browser)) accounts.set(browser, user_id);
    else if (accounts.get(browser) !== user_id) accounts.set(browser, null);
  }
  return row => row.user_id || accounts.get(row.browser) || row.browser;
}

export function summarize(rows, at, days) {
  const since = at - days * DAY;
  const identify = identities(rows);
  const people = new Set(), players = new Set(), signed = new Set(), live = new Set(), online = new Set();
  const visits = new Map(), plays = [], events = [], previousEnd = new Map(), visitCounts = new Map();
  const buckets = Array.from({ length: days === 1 ? 24 : days }, () => ({ visitors: new Set(), players: new Set(), peak: 0 }));
  const width = days * DAY / buckets.length;
  const bucket = time => Math.min(buckets.length - 1, Math.floor((time - since) / width));
  let duration = 0, returningPlayers = 0;
  const playedVisits = new Map();
  // Process intervals in join order. Merge overlapping play on the same identity before
  // summing duration or computing concurrency, including two tabs on the same browser.
  for (const row of rows) {
    const who = identify(row);
    const active = !row.closed && row.seen > at - TIMEOUT;
    const start = Math.max(since, row.joined);
    const end = active ? at : Math.min(row.seen, at);
    const playing = row.kind !== 'menu';
    const state = active ? 'live' : row.closed ? 'left' : 'estimated';
    const label = row.username || (row.user_id ? 'Signed in' : 'Guest');
    people.add(who);
    if (active) online.add(who);
    for (let i = bucket(start); i <= bucket(end); i++) {
      buckets[i].visitors.add(who);
      if (playing) buckets[i].players.add(who);
    }
    const key = row.browser + row.visit;
    if (!visits.has(key)) {
      visits.set(key, { label, joined: row.joined, end, state, duration: 0, played: false });
      visitCounts.set(who, (visitCounts.get(who) || 0) + 1);
    }
    const visit = visits.get(key);
    if (end >= visit.end) Object.assign(visit, { end, state });
    if (!playing) continue;
    players.add(who);
    if (row.user_id) signed.add(row.user_id);
    if (active) live.add(who);
    if (!visit.played) {
      const count = (playedVisits.get(who) || 0) + 1;
      playedVisits.set(who, count);
      if (count === 2) returningPlayers++;
    }
    visit.played = true;
    visit.duration += end - start;
    plays.push({ label, joined: row.joined, end, state, duration: end - start, kind: row.kind });
    const from = Math.max(start, previousEnd.get(who) ?? start);
    if (end > from) {
      duration += end - from;
      events.push([from, 1], [end, -1]);
      previousEnd.set(who, end);
    }
  }
  // Process departures first on ties. A pause/resume at the same instant is never two players.
  let concurrent = 0;
  const last = buckets.at(-1);
  last.peak = live.size;
  let index = 0;
  for (const [time, delta] of events.sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
    while (index < bucket(time)) {
      index++;
      if (since + index * width < time) buckets[index].peak = Math.max(buckets[index].peak, concurrent);
    }
    concurrent += delta;
    buckets[index].peak = Math.max(buckets[index].peak, concurrent);
  }
  const trend = buckets.map((b, i) => ({
    start: since + i * width, visitors: b.visitors.size, players: b.players.size, peak: b.peak,
  }));
  return {
    at, days, visitors: people.size, players: players.size, signed: signed.size,
    returning: [...visitCounts.values()].filter(n => n > 1).length, returningPlayers,
    online: online.size, live: live.size, peak: Math.max(...trend.map(b => b.peak)),
    duration, trend, visits: visits.size,
    recent: [...visits.values()].reverse().slice(0, 100), plays: plays.reverse().slice(0, 100),
  };
}

export async function analytics(db, requested) {
  const days = [1, 7, 30].includes(Number(requested)) ? Number(requested) : 7;
  const at = Date.now();
  const { results } = await db.prepare(`SELECT a.visit, a.browser, a.user_id, u.username, a.kind, a.joined, a.seen, a.closed
    FROM activity a LEFT JOIN users u ON a.user_id = u.id
    WHERE a.seen >= ? AND a.joined <= ? ORDER BY a.joined, a.rowid`).bind(at - days * DAY, at).all();
  const totals = await db.prepare(`SELECT (SELECT COUNT(*) FROM users WHERE id LIKE 'g:%') AS accounts,
    (SELECT COUNT(*) FROM players) AS lifetimeBrowsers,
    historical + loads AS lifetimeOpens, historical AS estimatedOpens, started AS opensSince FROM page_opens WHERE id = 1`).first();
  return { ...totals, ...summarize(results, at, days) };
}
