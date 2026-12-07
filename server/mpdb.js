// The multiplayer tables in D1 (migrations/0002_multiplayer.sql): writing a finished game, and reading the board.
// Used by the room Durable Object (server/rooms-worker.js) and the API (server/api.js).

export const MP_TOP = 10;
const ORDER = {
  best: 's.best DESC, s.best_at ASC',
  wins: 's.wins DESC, s.best DESC, s.best_at ASC',
  points: 's.points DESC, s.best DESC',
};
// strictly ahead of a row on each board, for "your place"
const AHEAD = {
  best: (r) => ['(s.best > ? OR (s.best = ? AND s.best_at < ?))', [r.best, r.best, r.best_at]],
  wins: (r) => ['(s.wins > ? OR (s.wins = ? AND (s.best > ? OR (s.best = ? AND s.best_at < ?))))', [r.wins, r.wins, r.best, r.best, r.best_at]],
  points: (r) => ['(s.points > ? OR (s.points = ? AND s.best > ?))', [r.points, r.points, r.best]],
};
export const MP_BOARDS = Object.keys(ORDER);

// d: { gameId, code, endedAt (unix s), sems, players, winner, rows: [{ uid, pts, place, q }] }
// One transaction; a second write of the same game fails on mp_games' key and changes nothing.
export async function writeResults(db, d) {
  if (!db || !d.rows?.length) return false;
  const stmts = [
    db.prepare('INSERT INTO mp_games (id, code, ended_at, semesters, players, winner) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(d.gameId, d.code, d.endedAt, d.sems, d.players, d.winner ?? null),
  ];
  for (const r of d.rows) {
    const win = r.place === 1 && d.players >= 2 ? 1 : 0;
    stmts.push(db.prepare('INSERT INTO mp_results (game_id, user_id, points, place, quests) VALUES (?, ?, ?, ?, ?)').bind(d.gameId, r.uid, r.pts, r.place, r.q));
    stmts.push(db.prepare(`INSERT INTO mp_stats (user_id, games, wins, points, best, best_at, updated_at) VALUES (?, 1, ?, ?, ?, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET games = games + 1, wins = wins + excluded.wins, points = points + excluded.points,
        best_at = CASE WHEN excluded.best > best THEN excluded.best_at ELSE best_at END, best = MAX(best, excluded.best),
        updated_at = excluded.updated_at`).bind(r.uid, win, r.pts, Math.max(0, r.pts), d.endedAt, d.endedAt));
  }
  try { await db.batch(stmts); return true; }
  catch (e) { if (/UNIQUE|PRIMARY KEY|constraint/i.test(String(e?.message))) return false; throw e; }
}

// the top of one board, plus your own row if you're not in it
export async function mpBoard(db, by, me) {
  const order = ORDER[by] || ORDER.best;
  const { results } = await db.prepare(`SELECT u.username, s.user_id, s.games, s.wins, s.points, s.best, s.best_at FROM mp_stats s
    JOIN users u ON u.id = s.user_id WHERE u.username IS NOT NULL ORDER BY ${order} LIMIT ?`).bind(MP_TOP).all();
  const view = (r, rank) => ({ rank, username: r.username, games: r.games, wins: r.wins, points: r.points, best: r.best, at: r.best_at, me: !!me && r.user_id === me.id });
  const rows = results.map((r, i) => view(r, i + 1));
  let mine = null;
  if (me?.username && !rows.some((r) => r.me)) {
    const s = await db.prepare('SELECT user_id, games, wins, points, best, best_at FROM mp_stats WHERE user_id = ?').bind(me.id).first();
    if (s) {
      const [cond, args] = (AHEAD[by] || AHEAD.best)(s);
      const ahead = await db.prepare(`SELECT COUNT(*) AS n FROM mp_stats s JOIN users u ON u.id = s.user_id WHERE u.username IS NOT NULL AND ${cond}`).bind(...args).first();
      mine = view({ ...s, username: me.username }, (ahead?.n ?? 0) + 1);
    }
  }
  const total = (await db.prepare('SELECT COUNT(*) AS n FROM mp_stats').first())?.n ?? 0;
  return { by: ORDER[by] ? by : 'best', rows, me: mine, total };
}
