// Leaderboard: graduation times saved in this browser. A shared online board can be plugged in through
// LEADERBOARD_URL below: it receives a POST with the score JSON and should return nothing special.
// (Leave it empty until a backend exists, e.g. a Cloudflare Worker with KV or a Durable Object.)
export const LEADERBOARD_URL = '';

const KEY = 'umdsim.leaderboard';

export function loadBoard() {
  try { return (JSON.parse(localStorage.getItem(KEY)) || []).sort((a, b) => a.time - b.time); } catch { return []; }
}

// entry: { name, time (s), semesters, onTime, date }
export function addScore(entry) {
  const rows = loadBoard();
  const saved = { ...entry, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) };
  rows.push(saved);
  rows.sort((a, b) => a.time - b.time);
  try { localStorage.setItem(KEY, JSON.stringify(rows.slice(0, 100))); } catch { /* storage full or blocked */ }
  return saved;
}

export async function submitRemote(entry) {
  if (!LEADERBOARD_URL) return null;
  try {
    const res = await fetch(LEADERBOARD_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: entry.name, time: entry.time, semesters: entry.semesters, onTime: entry.onTime, date: entry.date }) });
    return res.ok;
  } catch { return false; }
}
