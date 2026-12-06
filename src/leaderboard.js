// Leaderboard: the fastest time for each semester (Freshman Fall ... Senior Spring), saved in this browser every time
// you pass finals. A shared online board can be plugged in through LEADERBOARD_URL below: it receives a POST with
// the score JSON and should return nothing special.
// (Leave it empty until a backend exists, e.g. a Cloudflare Worker with KV or a Durable Object.)
export const LEADERBOARD_URL = '';

const KEY = 'umdsim.semboard';
const KEEP = 25; // rows kept per semester
export const SLOTS = ['Freshman Fall', 'Freshman Spring', 'Sophomore Fall', 'Sophomore Spring', 'Junior Fall', 'Junior Spring', 'Senior Fall', 'Senior Spring'];

function loadAll() {
  try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
}
// the rows for one semester (0 = Freshman Fall ... 7 = Senior Spring), fastest first
export function loadBoard(slot) {
  return loadAll().filter((r) => r.slot === slot).sort((a, b) => a.time - b.time);
}

// entry: { name, slot, time (s), date }. Returns the saved row and its place on that semester's board (1 = best).
export function addScore(entry) {
  const all = loadAll();
  const saved = { ...entry, id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) };
  all.push(saved);
  const board = all.filter((r) => r.slot === entry.slot).sort((a, b) => a.time - b.time);
  const keep = new Set(board.slice(0, KEEP).map((r) => r.id));
  const rest = all.filter((r) => r.slot !== entry.slot || keep.has(r.id));
  try { localStorage.setItem(KEY, JSON.stringify(rest)); } catch { /* storage full or blocked */ }
  const rank = board.findIndex((r) => r.id === saved.id) + 1;
  return { saved, rank: keep.has(saved.id) ? rank : 0 };
}

export async function submitRemote(entry) {
  if (!LEADERBOARD_URL) return null;
  try {
    const res = await fetch(LEADERBOARD_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: entry.name, semester: SLOTS[entry.slot], time: entry.time, date: entry.date }) });
    return res.ok;
  } catch { return false; }
}
