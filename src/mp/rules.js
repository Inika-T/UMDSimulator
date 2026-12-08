// Multiplayer rules shared by the game (src/mp/*) and the room server (server/room.js): quest types, points,
// lobby settings, room codes and the semester deal. Pure data and functions, no DOM or three.js, so the
// Cloudflare Worker bundles it as is.
import { POOLS, TRIVIA_QUEST, dealOrder, dealTier } from '../quests.js';

export const MP_VERSION = 2; // bump when the wire protocol changes: older tabs are asked to reload (2: punch, kiss, carry)
export const MAX_PLAYERS = 8;
export const CODE_LEN = 5;
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I, O, 0 or 1 to misread
export const CODE_RE = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LEN}}$`);
export const makeCode = (rng = Math.random) => Array.from({ length: CODE_LEN }, () => CODE_ALPHABET[Math.floor(rng() * CODE_ALPHABET.length)]).join('');
export const normCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

// host settings: how long a semester lasts (real minutes) and how many semesters a game runs
export const SEM_MINUTES = [3, 6, 12];
export const SEM_COUNTS = [1, 2, 4, 8];
export const DEFAULT_SETTINGS = { semMin: 6, sems: 2 };
export const START_DELAY = 3500; // ms between the host pressing Start (or a new semester) and the clock running
export const BREAK = 5000; // ms of "finals passed" between semesters
export const MIN_CLAIM = 2000; // ms after a semester starts before any quest can be claimed

// Each board quest has a type:
//   race: the first player to finish claims it; everyone else's progress is cancelled
//   all:  everyone can finish it; the first finishers earn a bonus
//   team: the whole lobby shares progress (rub all 7 Testudos counts every player's rubs)
const RACE_KINDS = new Set(['tour', 'henson', 'waitlist', 'beach', 'thief', 'turtle', 'huey', 'turf', 'heist']);
const TEAM_KINDS = new Set(['rubbed7', 'statues']);
export const questType = (q) => q.mp || (RACE_KINDS.has(q.kind) ? 'race' : TEAM_KINDS.has(q.kind) ? 'team' : 'all');
export const TEAM_NEED = { rubbed7: 7, statues: 7 };
export const MAX_RACES = 2;

export const POINTS = {
  RACE: 300, // the one player who claims a race quest
  ALL: 100, ALL_FILLER: 50, // everyone who finishes an "everyone" quest...
  PLACE: [100, 50, 25], PLACE_FILLER: [50, 25, 10], // ...plus a bonus for the first three
  TEAM: 150, TEAM_ADD: 20, // every player when a team quest completes; whoever adds a new piece of it
  BONUS: 75, // a personal bonus quest (8 AM Survival, Pool Day, the Finals Shrine...) or the squirrel chase
  CURSE_CLEARED: 50, // a Circle of Failure quest, cleared
  CIRCLE_NEAR: -50, CIRCLE_MID: -150, // (near: no longer sent, only the black seal curses); stepping in its middle
  CLEAR_BOARD: 100, // every player online when the lobby clears a semester's board before the clock runs out
};
export const BONUS_RE = /^(c-[a-z]+-\d{1,2}-\d{1,3}|e-[a-z0-9]{2,12}|f-chase)$/;
export const MAX_BONUS = 12; // personal quests credited per player per semester

// what one finish is worth (place: 0-based finishing order for "all" quests)
export function questPoints(entry, place = 0) {
  if (entry.type === 'race') return POINTS.RACE;
  if (entry.type === 'team') return POINTS.TEAM;
  const bonus = (entry.filler ? POINTS.PLACE_FILLER : POINTS.PLACE)[place] || 0;
  return (entry.filler ? POINTS.ALL_FILLER : POINTS.ALL) + bonus;
}

const YEARS = ['Freshman', 'Sophomore', 'Junior', 'Senior'];
export const yearOf = (sem) => Math.min(3, Math.floor(sem / 2));
export const semName = (sem) => `${YEARS[yearOf(sem)]} ${sem % 2 ? 'Spring' : 'Fall'}`;

// The lobby's quests for one semester: 3 in Fall, 4 in Spring, like solo (no intro tutorial). Starred quests first,
// then other new ones, fillers last (quests.js dealOrder); one or two races (MAX_RACES), at least one while the
// pool has one; the trivia final takes a slot in the last semester of a 4+ semester game.
// used: quest ids dealt earlier this game (not dealt again while the pool lasts). Returns board entries.
export function dealBoard(sem, used, sems, rng = Math.random) {
  const y = yearOf(sem), fall = sem % 2 === 0, pool = POOLS[y];
  const n = fall ? 3 : 4;
  const fits = (q) => fall || !q.fallOnly;
  const order = dealOrder(pool.filter((q) => !used.includes(q.id) && fits(q)), rng);
  const isRace = (q) => questType(q) === 'race';
  const races = () => pick.filter(isRace).length;
  const pick = [];
  if (sems >= 4 && sem === sems - 1) pick.push(TRIVIA_QUEST);
  // at most MAX_RACES winner-takes-all quests a semester, so everyone has quests they can still finish
  for (const q of order) { if (pick.length >= n) break; if (!isRace(q) || races() < MAX_RACES) pick.push(q); }
  // at least one race: it replaces the pick that would have been dealt last
  const race = !races() && order.find((q) => isRace(q) && !pick.includes(q));
  if (race) {
    if (pick.length < n) pick.push(race);
    else {
      let worst = -1;
      pick.forEach((q, i) => { if (q !== TRIVIA_QUEST && (worst < 0 || dealTier(q) >= dealTier(pick[worst]))) worst = i; });
      if (worst >= 0) pick[worst] = race;
    }
  }
  for (const q of order) { if (pick.length >= n) break; if (!pick.includes(q)) pick.push(q); } // the race cap gives way to a full board
  while (pick.length < n) { // the pool ran dry (long games): deal one again
    const again = dealOrder(pool.filter((q) => fits(q) && !pick.includes(q)), rng);
    if (!again.length) break;
    pick.push(again[0]);
  }
  return pick.map((q) => {
    const type = questType(q);
    const e = { id: q.id, type, filler: !!q.filler };
    if (type === 'team') e.need = TEAM_NEED[q.kind] || 7;
    return e;
  });
}
// every quest the board can deal, by id (the game builds its own copy from this)
export const QUEST_BY_ID = new Map([...POOLS.flat(), TRIVIA_QUEST].map((q) => [q.id, q]));
// An active room can still have the previous Clark Hall meeting on its board.
QUEST_BY_ID.set('j-clark', { id: 'j-clark', filler: true, title: 'Group project meeting at Clark Hall', kind: 'interact', at: 'clark' });

// player state on the wire: ['s', t, x, y, z, facing, mode, speed, lean, push, heat, flags, (ragdoll: qx, qy, qz, qw, cy, phase)]
export const MODES = ['walk', 'scooter', 'bike', 'skate', 'jetpack'];
export const F = { GROUND: 1, THRUST: 2, BOOM: 4, BUS: 8, RAG: 16, WATER: 32, CARRIED: 64 };
export const STATE_LEN = 12, RAG_LEN = 18;
export const SEND_HZ = 15, IDLE_HZ = 3;

// names: guests type one; signed-in players use their username
export function cleanName(s) {
  const t = String(s ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
  return t;
}
export function cleanChat(s) {
  return String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140);
}
export const LOOK_KEYS = ['skin', 'hair', 'hairStyle', 'top', 'bottom'];
export function cleanLook(look) {
  if (!look || typeof look !== 'object') return null;
  const out = {};
  for (const k of LOOK_KEYS) { const v = look[k]; if (!Number.isInteger(v) || v < 0 || v > 31) return null; out[k] = v; }
  return out;
}
// Player interactions, just for fun (src/mp/acts.js, the room's act / carry / drop): R m to reach someone you're facing
// (within FACE rad of where you or your camera point; the room allows SERVER_R for lag), cooldowns in ms, KO_HITS
// punches inside KO_MS knock you down, a throw leaves at THROW m/s (UP up). DROPS: why a passenger comes off.
export const ACT = { R: 3.5, FACE: 1.3, SERVER_R: 6, PUNCH_COOL: 400, KISS_COOL: 800, KO_HITS: 3, KO_MS: 5000, THROW: 13, UP: 7, MAX_V: 40 };
export const DROPS = ['drop', 'throw', 'jump', 'door', 'bus', 'rag', 'left'];
export const VEH_RE = /^(bike|scooter):\d{1,4}$/;
export const ITEM_RE = /^[a-z]{2,16}$/;
