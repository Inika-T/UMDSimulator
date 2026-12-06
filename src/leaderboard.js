// This computer's leaderboard: the fastest time for each semester (Freshman Fall ... Senior Spring), saved in this
// browser every time you pass finals. The global board is online (src/online.js, server/api.js).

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
