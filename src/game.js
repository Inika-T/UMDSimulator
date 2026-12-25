// Game rules: 4 years x 2 semesters, year-specific quests, Testudo, the fountain, game days,
// the Circle of Failure, and the run timer that feeds the leaderboard.
import { paving } from './mall-plan.js';
import * as THREE from 'three';
import { Kit } from './kit.js';
import { decodeRing } from './data.js';
import { ITEMS, itemId, itemMesh, makePickups } from './items.js';
import { friendMesh } from './henson.js';
import { avatar } from './friends.js';
import { LOOKS, randomLook } from './looks.js';
import { makeCharacter, poseWalk } from './student.js';
import { students } from './npcs.js';
import { studentParts } from './student-model.js';
import { DARE_IN, DARE_OUT } from './circle-guide.js';
import { seasonFor } from './seasons.js';
import { BRAWL } from './squirrels.js';
import { addScore } from './leaderboard.js';
import { online } from './online.js';
import { QUEST_BY_ID, POINTS } from './mp/rules.js';
import { POOLS, dealOrder, CURSE_QUESTS, TRIVIA_QUEST, INTRO_QUEST, CHASE_QUEST, RIDDLES, ADVISOR_LINES, RETAKE, BEG_LINES, WAITLIST, WAITLIST_JUMPS, AM8, AM8_QUEST, bonusOn, CHIPOTLE, CHIPOTLE_QUEST, CHIPOTLE_LINES, AM8_LINES, SHRINE, SHRINE_QUEST, SNOW, SNOW_QUEST, SNOW_RUMORS, SNOW_EMAILS, SNOW_END, PANIC, PANIC_QUEST, GAUNTLET, FLYER_LINES, FAIR_LINES, HEIST, HEIST_CAUGHT, DORMS, FIRE, FIRE_QUEST, FIRE_LINES, LAUNDRY, BEACH, BEACH_LINES, VOLLEY, VOLLEY_LINES, POOL, POOL_QUEST, POOL_LINES, TRIVIA, TRIVIA_N, TRIVIA_PASS } from './quests.js';
import { DOOR_NEAR, HOME, doorBuilding } from './doors.js';

export const SEMESTER_SECONDS = 12 * 60; // real seconds per semester (14 game weeks, played as one long day)
export const ON_TIME = 8;

// one day per semester: the clock runs 8:00 AM -> 2:00 AM over the semester's real minutes
export const CLOCK = { START: 8, SPAN: 18 };
export const hourAt = (semTime) => (CLOCK.START + CLOCK.SPAN * Math.min(1, Math.max(0, semTime / SEMESTER_SECONDS))) % 24;
export const semTimeAt = (h) => { let x = h < CLOCK.START ? h + 24 : h; x = Math.min(CLOCK.START + CLOCK.SPAN - 0.01, x); return ((x - CLOCK.START) / CLOCK.SPAN) * SEMESTER_SECONDS; };

// luck and rolls. Each luck point is +3%, capped at 10 (+30%); only 1 point carries into the next semester.
// Each of Testudo's blessings (max 2) adds +5% more, and a failed roll spends one blessing on a reroll.
export const LUCK = { PER: 0.03, CAP: 10, CARRY: 1, BLESS: 0.05, MAX_BLESS: 2, MAX_CHANCE: 0.95, RUB_LUCK: 3, RUB_MAX: 10, SLOTS: 4 };
const CIRCLE_FEET = 0.6; // m above the Circle of Failure's seal that still counts as standing on it
const CIRCLE_SEAL = 0.85; // m from the middle: the black seal (0.7 m, landmarks.js) plus a foot. Only this curses you
// Testudo shields you from the middle of the Circle of Failure (once a semester) only after this many offerings in it
export const SHIELD_OFFERINGS = 3;
// a squirrel spoiling for a fight steps into your path at most this often (seconds; random in the range)
export const FIGHT_EVERY = [90, 150];
export const rollChance = (base, luck, blessing) => Math.min(LUCK.MAX_CHANCE, Math.max(0, base + Math.min(luck, LUCK.CAP) * LUCK.PER + Math.min(blessing, LUCK.MAX_BLESS) * LUCK.BLESS));
// what the n-th nose rub of the semester (1-based, shared by all seven statues) does
export const rubResult = (n) => (n <= LUCK.RUB_LUCK ? 'luck' : n <= LUCK.RUB_MAX ? 'plain' : 'over');
// a quest as it stands now: a multi-step quest looks like its current step (kind, at, ...), keeping its own id and title
export const questView = (q) => (q.steps ? { ...q, ...q.steps[Math.min(q.prog, q.steps.length - 1)], id: q.id, title: q.title, stepTitle: q.steps[Math.min(q.prog, q.steps.length - 1)].title } : q);

const YEARS = ['Freshman', 'Sophomore', 'Junior', 'Senior'];
// bump when the quest pools change shape: saved runs get their current semester re-dealt
const QUEST_VERSION = 6;


// food spots send you off with a snack, which the campus squirrels want
const FOOD = new Set(['y', 'south', 'y251', 'stamp', 'cornerstone', 'turf', 'looneys']);
const SNACKS = ['a bagel', 'a slice of pizza', 'a bag of chips', 'a granola bar', 'half a sandwich', 'a cookie', 'a soft pretzel'];


// visiting: only looking at a spot from a feedback report, so nothing is saved, timed or scored
export function makeGame({ world, lm, col, scene, height, ui, player, props, visiting = false }) {
  const L = world.landmarks;
  const spot = (key) => {
    const a = lm.interact.find((i) => i.key === key);
    if (a) return { x: a.x, z: a.z, r: a.r, y: a.door?.y };
    if (key === 'mckeldin' && lm.mckeldinDoor) return { ...lm.mckeldinDoor, r: 8 };
    if (key === 'secu' && lm.stands.secu) return { x: lm.stands.secu.cx, z: lm.stands.secu.cz, r: 60 };
    if (key === 'ludwig' && lm.stands.ludwig) return { x: lm.stands.ludwig.cx, z: lm.stands.ludwig.cz, r: 50 };
    const p = L[key]; return p ? { x: p.x / 10, z: p.z / 10, r: 15 } : null;
  };

  // ------------------------------------------------------------------ state (saved to localStorage)
  const fresh = () => ({
    v: 1, qv: QUEST_VERSION, sem: 0, required: ON_TIME, semTime: 0, runTime: 0, started: false, finished: false,
    quests: [], used: [], statues: [], rubsSem: 0, blessing: 0, offerings: [], cursed: 0, extra: 0,
    semTimes: [], circleNearSem: -1, failedSems: 0, rideDist: { scooter: 0, bike: 0, skate: 0 },
    luck: 0, inv: [], slots: LUCK.SLOTS,
    rubbed: [], tourHits: 0, impoundSem: -1, triviaDone: false, introDone: false,
    offersSem: 0, shieldSem: -1, // offerings this semester; the semester Testudo's shield was used
    ev: {}, evSem: -1, // bonus quests this semester: which were rolled / offered
    ticket: null, // { id, sem, user }: the server's ticket for this semester, spent when its time goes on the global board
  });
  let S = (!visiting && load()) || fresh();
  // the multiplayer session while you're in a lobby (src/mp/session.js): the lobby owns the semester, the clock and
  // the quest board; your bag, luck and progress inside a quest stay yours. null in solo play.
  let mp = null;
  let pjWas = null, evMeter = false; // bonus quests: your clothes under the pajamas; a bonus timer is in the meter
  let snowQ = null, kioskGroup = null; // the open Snow Day Rumor and its kiosks
  // Preserve progress on quests saved before advising moved from Stamp to Iribe.
  function updateSavedLocations(st) {
    for (const q of st.quests) {
      if ((q.kind === 'waitlist' || q.advising) && q.at === 'stamp') {
        q.at = 'iribe';
        if (q.advising) q.title = CURSE_QUESTS.find((def) => def.advising).title;
        else q.hint = QUEST_BY_ID.get(q.id)?.hint || 'For advising, go to the Iribe Center.';
      }
      if (q.id === CHASE_QUEST.id) Object.assign(q, CHASE_QUEST);
      if (q.kind === 'am8' && q.at === 'clarice') q.title = q.title.replace('get to The Clarice', 'get to Clarice');
      if (q.id === PANIC_QUEST.id) q.steps = PANIC_QUEST.steps.map((step) => ({ ...step }));
    }
  }
  // older saves lack the newer fields: fill them in from a fresh run. A save dealt from older quest pools keeps its
  // semester, luck, bag and statues but gets this semester's quests dealt again from the current pools.
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem('umdsim.run'));
      if (!s || s.v !== 1 || (s.finished && !s.graduatedOn)) return null; // a graduated run stays, for its results
      const st = Object.assign(fresh(), s);
      if (s.qv !== QUEST_VERSION) { st.quests = []; st.qv = QUEST_VERSION; st.obstacles = 0; }
      updateSavedLocations(st);
      const tour = st.quests.find((q) => q.id === 'f-tour');
      if (tour) tour.hint = POOLS[0].find((q) => q.id === tour.id).hint;
      return st;
    } catch { return null; }
  }
  function save() { if (visiting) return; if (mp) { mp.save(S); return; } try { localStorage.setItem('umdsim.run', JSON.stringify(S)); } catch { /* private mode */ } }

  const yearOf = (sem) => Math.min(3, Math.floor(sem / 2));
  const semName = (sem) => `${YEARS[yearOf(sem)]} ${sem % 2 ? 'Spring' : 'Fall'}${sem >= 8 ? ' (extra)' : ''}`;

  let attend = 0;
  function dealQuests() {
    attend = 0;
    ui.setAttend(null);
    const y = yearOf(S.sem), fall = S.sem % 2 === 0;
    // 3 quests in Fall, 4 in Spring: starred quests first, then other new ones, fillers last (quests.js dealOrder).
    // The final semester's trivia exam takes one of the slots, until you pass it.
    const n = fall ? 3 : 4, ok = (q) => !S.used.includes(q.id) && (fall || !q.fallOnly);
    const order = dealOrder(POOLS[y].filter(ok));
    const pick = [];
    // the very first semester opens with your first offering (a squirrel steals it; catching it becomes a quest)
    if (S.sem === 0 && !S.introDone) { pick.push(INTRO_QUEST); const fair = order.find((q) => q.kind === 'fair'); if (fair) pick.push(fair); /* your first fall: the First Look Fair */ }
    if (S.sem >= S.required - 1 && !S.triviaDone) pick.push(TRIVIA_QUEST);
    for (const q of order) { if (pick.length >= n) break; if (!pick.includes(q)) pick.push(q); }
    // reuse if the pool ran dry (extra semesters)
    while (pick.length < n) { const all = dealOrder(POOLS[y].filter((q) => !pick.includes(q) && (fall || !q.fallOnly))); if (!all.length) break; pick.push(all[0]); }
    endEvents(); // open bonus quests end with the semester
    S.quests = pick.map((q) => setupQuest(newQuest(q)));
    S.ev = {}; S.evSem = S.sem;
    S.used.push(...pick.map((q) => q.id));
    S.semTime = 0; S.rubsSem = 0; S.luck = Math.min(S.luck, LUCK.CARRY); S.rideDist = { scooter: 0, bike: 0, skate: 0 };
    S.tourHits = 0; // and an impounded scooter comes back (impoundSem is last semester's)
    S.offersSem = 0; // the Circle shield needs 3 new offerings every semester
    clearObstacles();
    ui.showQuests?.(); // a new semester opens the quest list so its quests are in view
    ui.toast(`${semName(S.sem)} begins`, `${S.quests.length} quests this semester. Finish them before finals.`);
    save();
    ensureTicket();
    progress((q) => q.kind === 'rubbed7' && S.rubbed.length >= 7); // already rubbed them all
    progress((v) => v.kind === 'pickfirst' && S.inv.length > 0); // already carrying something to offer
  }
  // quests that need more than their pool entry: the crossword becomes clue -> answer steps
  function setupQuest(q) {
    if (q.kind === 'shuttle') q.steps = [{ title: 'Board the Shuttle-UM at a stop (Stamp or Iribe): E while it waits', kind: 'board' }, { title: 'Ride it and get off at your stop', kind: 'alight' }];
    if (q.kind === 'dairy') q.steps = [{ title: 'Buy an ice cream at the Maryland Dairy, inside Stamp', kind: 'buy', at: 'stamp' }, { title: 'Deliver it to your friend before it melts', kind: 'deliver' }];
    if (q.kind === 'crawl') q.libs = [];
    if (q.kind === 'laundry' && homeDoor()) { const h = homeDoor(); q.dorm = { name: h.name, x: h.x, z: h.z, home: true }; q.steps[0].title = `Someone dumped your laundry out of the dryer. Get to the laundry room in ${h.name}, your dorm (go in, it is on the left)`; }
    else if (q.kind === 'laundry') { const d = dormList(); const pick = d[Math.floor(Math.random() * d.length)]; if (pick) { q.dorm = { name: pick.n, x: pick.door.x, z: pick.door.z }; q.steps[0].title = `Someone dumped your laundry out of the dryer. Get to the laundry room at ${pick.n}`; } }
    if (q.kind === 'crossword') q.steps = [{ title: 'Get today\'s Diamondback (the rack in McKeldin, or a copy lying outside it)', kind: 'clue', at: 'mckeldin' }, { title: 'Solve the clue', kind: 'answer' }];
    return q;
  }
  // you live in Centreville Hall: its door, when the hall has an interior (lobby, your room, the laundry room)
  const builtRoom = (room) => (room && ext.rooms?.ready ? ext.rooms.ready(room) : room); // (rooms are built when they are needed)
  const homeDoor = () => { const it = lm.interact.find((i) => i.key === HOME); return it && it.room ? it : null; };
  // residence halls: footprint edges, centroid and a door (the middle of the edge facing the nearest open ground)
  function dormList() {
    if (dormList.cache) return dormList.cache;
    const out = [];
    for (const b of world.buildings) {
      if (!b.n || !DORMS.test(b.n)) continue;
      const r = decodeRing(b.p); if (r.length < 3) continue;
      let cx = 0, cz = 0; for (const [x, z] of r) { cx += x / r.length; cz += z / r.length; }
      let door = null, best = -1;
      for (let i = 0; i < r.length; i++) {
        const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length], L = Math.hypot(bx - ax, bz - az); if (L < 6) continue;
        const mx = (ax + bx) / 2, mz = (az + bz) / 2; let nx = -(bz - az) / L, nz = (bx - ax) / L;
        if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; } // outward
        const x = mx + nx * 3, z = mz + nz * 3; if (col.solidAt(x, z) || col.solidAt(mx + nx * 12, mz + nz * 12)) continue;
        if (L > best) { best = L; door = { x, z, nx, nz }; }
      }
      if (door) out.push({ n: b.n, cx, cz, r, door });
    }
    return (dormList.cache = out);
  }
  // distance from (x,z) to a footprint's outline
  function ringDist(r, x, z) { let m = Infinity; for (let i = 0; i < r.length; i++) { const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t)); } return m; }
  // a riddle whose answer is somewhere you can press E
  function pickRiddle(tier) {
    const ok = RIDDLES[tier].filter((r) => lm.interact.some((i) => i.key === r.at));
    return ok[Math.floor(Math.random() * ok.length)] || null;
  }
  // The crossword's answer building: once you're within ANSWER_NEAR m of its outline (3D: flying high over it doesn't
  // count), the map star goes to the door where E solves it (the nearest entrance of a building you can walk into;
  // the main doorstep otherwise, where walking up or E both work).
  const ANSWER_NEAR = 40, answerRings = new Map();
  function answerTarget(key, p) {
    const it = lm.interact.find((i) => i.key === key); if (!it) return null;
    if (!answerRings.has(key)) {
      const re = doorBuilding(key);
      answerRings.set(key, re ? world.buildings.filter((b) => b.n && re.test(b.n)).map((b) => decodeRing(b.p)).filter((r) => r.length >= 3) : []);
    }
    const rings = answerRings.get(key);
    let d = rings.length ? Math.min(...rings.map((r) => (inRing(r, p.x, p.z) ? 0 : ringDist(r, p.x, p.z)))) : Math.max(0, Math.hypot(p.x - it.x, p.z - it.z) - 25);
    d = Math.hypot(d, Math.max(0, p.y - (it.door?.y ?? height(it.x, it.z)) - 12));
    if (d > ANSWER_NEAR) return null;
    const doors = it.room && it.entrances?.length ? it.entrances : [it];
    const door = doors.reduce((a, b) => (Math.hypot(b.x - p.x, b.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? b : a));
    return { x: door.x, y: door.door?.y, z: door.z, it };
  }
  function inRing(r, x, z) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, zi] = r[i], [xj, zj] = r[j]; if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c; } return c; }

  // ------------------------------------------------------------------ obstacles (Circle of Failure)
  const obstacleGroup = new THREE.Group(); obstacleGroup.name = 'obstacles'; scene.add(obstacleGroup);
  let obstacleCircles = [];
  const barrier = (() => { const k = new Kit(); k.box(2.2, 0.25, 0.08, '#f08a24', 0, 0.85, 0); k.box(2.2, 0.25, 0.08, '#f4f1ea', 0, 0.55, 0); k.box(2.2, 0.25, 0.08, '#f08a24', 0, 0.25, 0); for (const x of [-1, 1]) k.box(0.08, 1.0, 0.6, '#3a3a3a', x, 0.5, 0); k.cone(0.2, 0.6, 8, '#f08a24', 1.4, 0.3, 0.6); return k.mesh('barrier'); })();
  function clearObstacles() {
    for (const c of obstacleCircles) c.off = true;
    obstacleCircles = [];
    obstacleGroup.clear();
  }
  function spawnObstacles(count) {
    const targets = S.quests.filter((q) => !q.done).map((q) => { const v = questView(q); return v.at && spot(v.at); }).filter(Boolean);
    if (!targets.length) return;
    for (let i = 0; i < count; i++) {
      const t = targets[i % targets.length];
      const a = Math.random() * Math.PI * 2, d = 8 + Math.random() * 10;
      const cx = t.x + Math.cos(a) * d, cz = t.z + Math.sin(a) * d;
      for (let s = -2; s <= 2; s++) { // a short fence segment across the approach
        const x = cx + Math.cos(a + Math.PI / 2) * s * 2.2, z = cz + Math.sin(a + Math.PI / 2) * s * 2.2;
        if (col.solidAt(x, z)) continue;
        const m = barrier.clone(); m.position.set(x, height(x, z), z); m.rotation.y = -a; obstacleGroup.add(m);
        obstacleCircles.push(col.addCircle(x, z, 1.0, height(x, z) + 1.0));
      }
    }
    S.obstacles = (S.obstacles || 0) + count;
  }

  // ------------------------------------------------------------------ Testudo
  const offeringGroups = lm.testudos.map((t) => t.offerings);
  function placeOffering(ti, kind, quiet) {
    const t = lm.testudos[ti], g = offeringGroups[ti];
    kind = itemId(kind);
    const m = itemMesh(kind, 'offering');
    const n = g.children.length;
    const a = n * 0.9 + 0.4, r = 0.9 + (n % 3) * 0.18;
    const lx = Math.cos(a) * r, lz = 1.05 + Math.sin(a) * 0.15 + (n > 8 ? -2.1 : 0);
    m.position.set(lx * 0.8, 0.9, Math.max(-1.0, Math.min(1.0, lz - 0.1)) * 0.95);
    if (n > 14) m.position.set((Math.random() - 0.5) * 2.6, 0, 1.4 + Math.random() * 0.6); // spill onto the ground
    m.rotation.y = Math.random() * 6.28;
    g.add(m);
    if (!quiet) { S.offerings.push([ti, kind]); save(); mp?.offer(ti, kind); }
    void t;
    return m;
  }
  // an offering takes a few seconds to set down; until then a squirrel can snatch it (placed ones are safe)
  let settling = null;

  // ------------------------------------------------------------------ inventory and pickups
  const has = (id) => S.inv.includes(id);
  // put an item in the bag; with no room it stays where it is
  function give(id, quiet = false) {
    const it = ITEMS[id]; if (!it) return false;
    if (S.inv.length >= S.slots) { ui.toast('Your bag is full', `No room for ${it.a}. Offer something to a Testudo to free a slot (${S.inv.length}/${S.slots}).`, 'warn'); return false; }
    S.inv.push(id); save();
    if (!quiet) ui.toast(`${it.icon} Picked up ${it.name}`, `Bag ${S.inv.length}/${S.slots}.`);
    progress((v) => v.kind === 'pickfirst');
    return true;
  }
  // F: eat the snack in your hand, or else the first food in your bag (the squirrels lose interest)
  function eat() {
    let name = null;
    if (S.snack) { name = S.snack.name; S.snack = null; }
    else { const id = S.inv.find((x) => ITEMS[x]?.food); if (id) { takeItem(id); name = ITEMS[id].a; } }
    if (!name) { ui.toast('Nothing to eat', 'Grab food at a dining hall or a bar on Route 1, or find something on the way.', 'warn'); return false; }
    am8Stop('a snack');
    ui.toast('Snack break', `You eat ${name}. The squirrels lose interest.`, 'good');
    save(); return true;
  }
  function takeItem(id) { const i = id ? S.inv.indexOf(id) : 0; if (i < 0 || !S.inv.length) return null; const [x] = S.inv.splice(i, 1); save(); return x; }
  // pickups near quest spots: fairly obvious, so the bag fills up as you play
  const at = (key, dx = 0, dz = 0) => { const s = spot(key); return s ? { x: s.x + dx, z: s.z + dz } : null; };
  const placeList = [
    ['fries', at('y', 5, 3)], ['apple', at('south', -5, 4)], ['coffee', at('stamp', 5, -4)], ['pen', at('iribe', 4, 4)],
    ['note', at('clark', -4, 4)], ['candle', at('clarice', 5, 3)], ['oldbay', at('y251', -4, 3)],
    // a stack of papers: take as many as you like (one can go to a Testudo or a squirrel)
    ['diamondback', lm.mckeldinDoor ? { x: lm.mckeldinDoor.x + 6, z: lm.mckeldinDoor.z + 5, endless: true } : null],
  ].filter(([, p]) => p).map(([item, p]) => ({ item, ...p })).concat(mallFlowerBeds());
  const pickups = makePickups({ scene, col, height, places: placeList });
  // flower beds on the McKeldin Mall lawns, away from every path, the fountain and the Testudo (the first-offering
  // clue sends you here). Fixed spots: the best-clear lawn points, spread out along the Mall.
  function mallFlowerBeds() {
    const mall = world.places.find((p) => p.n === 'McKeldin Mall'); if (!mall) return [];
    const ring = decodeRing(mall.p);
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const [x, z] of ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    const inside = (x, z) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, zi] = ring[i], [xj, zj] = ring[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
    // paving() reports at most 9 m, so only path segments within 9 m of their edge can lower a clearance.
    // Bucket them on a grid and test just the segments near each candidate.
    const G = 12, near = new Map();
    for (const w of world.ways) {
      const p = w.p, hw = (w.w || 20) / 20, r = 9 + hw;
      for (let i = 0; i + 3 < p.length; i += 2) {
        const ax = p[i] / 10, az = p[i + 1] / 10, bx = p[i + 2] / 10, bz = p[i + 3] / 10;
        if (!(Math.max(ax, bx) > x0 - 20 && Math.min(ax, bx) < x1 + 20 && Math.max(az, bz) > z0 - 20 && Math.min(az, bz) < z1 + 20)) continue;
        const seg = [ax, az, bx, bz, hw];
        for (let cx = Math.floor((Math.min(ax, bx) - r) / G); cx <= Math.floor((Math.max(ax, bx) + r) / G); cx++)
          for (let cz = Math.floor((Math.min(az, bz) - r) / G); cz <= Math.floor((Math.max(az, bz) + r) / G); cz++) {
            const key = cx * 1e5 + cz; if (!near.has(key)) near.set(key, []); near.get(key).push(seg);
          }
      }
    }
    const avoid = [...lm.testudos.map((t) => [t.x, t.z, 6]), ...(lm.fountain ? [[lm.fountain.cx, lm.fountain.cz, lm.fountain.len / 2 + 6]] : [])];
    const clear = (x, z) => {
      let m = paving(x, z).d; // the Mall's built walks
      for (const [ax, az, bx, bz, hw] of near.get(Math.floor(x / G) * 1e5 + Math.floor(z / G)) || []) { if (m <= 5) return m; const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(x - ax - dx * t, z - az - dz * t) - hw); }
      for (const [ax, az, r] of avoid) m = Math.min(m, Math.hypot(x - ax, z - az) - r);
      return m;
    };
    const cands = [];
    for (let x = x0; x <= x1; x += 3) for (let z = z0; z <= z1; z += 3) {
      if (!inside(x, z) || col.solidAt(x, z)) continue;
      const c = clear(x, z); if (c > 5) cands.push([x, z, c]);
    }
    cands.sort((a, b) => b[2] - a[2]);
    const KINDS = [['susan'], ['tulip', 'goldtulip'], ['daisy', 'lavender'], ['susan', 'daisy'], ['tulip'], ['lavender', 'susan']];
    const out = [], ry = lm.fountain ? -Math.atan2(lm.fountain.lz, lm.fountain.lx) : 0; // long side along the Mall
    for (const [x, z, c] of cands) {
      if (out.length >= 6) break;
      if (out.some((b) => Math.hypot(b.x - x, b.z - z) < 40)) continue;
      const rx = Math.min(4, c - 1.2), rz = Math.min(2.2, rx * 0.6); // stays at least a metre off any path
      out.push({ item: 'flower', x, z, bed: { kinds: KINDS[out.length], rx, rz, ry } });
    }
    return out.filter((b) => !lm.testudos.some((t) => Math.hypot(b.x - t.x, b.z - t.z) < 25)); // none beside the Testudo
  }

  // ------------------------------------------------------------------ luck rolls
  let forced = null; // debug: the next roll's result
  // roll against a base chance (0..1); luck and blessings raise it. Every roll shows its odds and result.
  function roll(base, label = 'Roll') {
    const p = rollChance(base, S.luck, S.blessing), pct = Math.round(p * 100);
    let ok = forced ?? Math.random() < p, text = `${pct}% → ${ok ? 'success' : 'fail'}`;
    if (!ok && forced === null && S.blessing > 0) {
      S.blessing--; ok = Math.random() < p;
      text += `. Testudo's blessing rerolls → ${ok ? 'success' : 'fail'}`;
    }
    forced = null; save();
    ui.toast(`🎲 ${label}: ${pct}%`, text, ok ? 'good' : 'bad');
    return ok;
  }

  // ------------------------------------------------------------------ interaction targets
  function nearestInteract(px, pz) {
    const opts = [];
    // inside a room, only the room's own things are in reach (the campus is far below)
    const room = ext.rooms?.at(player.st.pos);
    if (room) {
      for (const sp of room.spots) { if (sp.when && !sp.when()) continue; const d = Math.hypot(px - sp.x, pz - sp.z); if (d < sp.r) opts.push({ d: d - (sp.first || 0), type: 'roomspot', sp, room, label: typeof sp.label === 'function' ? sp.label() : sp.label }); }
      roomOpts?.(opts, px, pz, room);
      opts.sort((a, b) => a.d - b.d);
      return opts[0] || null;
    }
    lm.testudos.forEach((t, i) => { const d = Math.hypot(px - t.x, pz - t.z); if (d < 3.4) opts.push({ d, type: 'testudo', i, label: `Rub Testudo's nose`, alt: 'Leave an offering' }); });
    for (const it of lm.interact) {
      if (it.room) {
        for (const entrance of it.entrances) {
          const d = Math.hypot(px - entrance.x, pz - entrance.z);
          if (d < it.r && Math.abs(player.st.pos.y - entrance.door.y) < 3)
            opts.push({ d: d - 2.5, type: 'place', it, entrance, label: interactLabel(it) });
        }
      } else {
        const d = Math.hypot(px - it.x, pz - it.z);
        if (d < it.r) opts.push({ d: it.door ? d - 2.5 : d, type: 'place', it, label: interactLabel(it) });
      }
    }
    // McKeldin's first floor is walkable: its desks, cafe, pods and shelves are the things to use inside
    if (lm.mck && lm.mck.inside(player.st.pos)) for (const sp of lm.mck.spots) { const d = Math.hypot(px - sp.x, pz - sp.z); if (d < sp.r) opts.push({ d, type: 'spot', sp, label: sp.label }); }
    // a parked bike or e-scooter within reach: E hops on (as on main)
    if (!riding) for (const s of [...props.scooters, ...props.bikes]) { if (s.taken) continue; const d = Math.hypot(px - s.x, pz - s.z); if (d < RIDE_R) opts.push({ d: d + 0.5, type: 'ride', s, label: s.kind === 'bike' ? 'Ride the bike' : 'Ride the e-scooter' }); }
    const pk = pickups.near(px, pz); if (pk) opts.push({ d: pk.d, type: 'pickup', p: pk.p, label: `Pick up ${ITEMS[pk.p.item].a}` });
    // quest things to do with E
    const open = (kind) => S.quests.some((q) => !q.done && questView(q).kind === kind);
    if (blocker && !brawl) { const d = Math.hypot(px - blocker.x, pz - blocker.z); if (d < 3.2) opts.push({ d: d - 5, type: 'fight', label: 'Fight the squirrel (🎲)' }); }
    if (tablers && open('fair')) for (const t of tablers.list) { if (t.joined) continue; const d = Math.hypot(px - t.x, pz - t.z); if (d < 2.8) opts.push({ d: d - 4, type: 'fair', t, label: 'Sign up at this table' }); }
    if (ext.huey) { const d = Math.hypot(px - ext.huey.door.x, pz - ext.huey.door.z); if (d < 3) opts.push({ d, type: 'huey', label: open('hueystart') ? 'Climb in and try to start it (🎲)' : 'Sit in the cockpit' }); }
    if (open('trivia') && lm.mckeldinDoor) { const d = Math.hypot(px - lm.mckeldinDoor.x, pz - lm.mckeldinDoor.z); if (d < 7) opts.push({ d: d - 5, type: 'trivia', label: 'Take the UMD trivia final' }); }
    if (ext.henson) { const d = Math.hypot(px - ext.henson.seat.x, pz - ext.henson.seat.z); if (d < 3) opts.push({ d, type: 'henson', label: 'Sit with Jim Henson and Kermit' }); }
    if (dairy && friend.visible) { const d = Math.hypot(px - friend.position.x, pz - friend.position.z); if (d < 3) opts.push({ d: d - 5, type: 'deliver', label: 'Hand over the ice cream' }); }
    const bus = ext.shuttle?.st;
    if (bus && bus.waiting && !onBus) { const d = Math.hypot(px - bus.x, pz - bus.z); if (d < 7) opts.push({ d: d - 2, type: 'board', label: `Board the Shuttle-UM (next stop: ${bus.next.name})` }); }
    if (heist && !heist.room && openQ('heist')) { const q = openQ('heist'), d = Math.hypot(px - heist.sx, pz - heist.sz); if (d < HEIST.GRAB_R && !(q.got?.cookie && q.got?.fruit)) opts.push({ d: d - 4, type: 'heist', label: q.got?.cookie ? 'Grab the fruit' : 'Grab the cookie' }); }
    if (laundry) for (const lp of laundry.q.pieces) { if (lp.got || lp.stolen || lp.in) continue; const d = Math.hypot(px - lp.x, pz - lp.z); if (d < 2.2) opts.push({ d: d - 4, type: 'laundry', lp, label: `Pick up your ${lp.kind}` }); }
    if (vb && !vb.playing && openQ('volley')) { const j = volleyJoin(vb.c), d = Math.hypot(px - j.x, pz - j.z); if (d < VOLLEY.NEAR) opts.push({ d: d - 4, type: 'volley', label: 'Join the pickup game' }); }
    if (snowQ) for (const k of snowQ.kiosks) { if (k.done) continue; const d = Math.hypot(px - k.x, pz - k.z); if (d < 3) opts.push({ d: d - 4, type: 'kiosk', k, label: 'Check your email at the kiosk' }); }
    if (ext.turfFriends) { const d = Math.hypot(px - ext.turfFriends.x, pz - ext.turfFriends.z); if (d < 4) { const label = open('turf') ? 'Share a fishbowl with James and Leeann (🎲)' : 'Say hi to James and Leeann'; opts.push({ d, type: 'turf', label, keys: [['E', label], ['X', 'Punch']] }); } }
    const sec = lm.stands.secu;
    if (sec && gameDay() && !rush && sec.inBowl(px, pz) && sec.inStudent(px, pz)) opts.push({ d: 9, type: 'leave-secu', label: 'Leave the stadium' });
    if (open('turtle') && atLudwig(px, pz)) opts.push({ d: 10, type: 'turtle', label: 'FEAR THE TURTLE! (right after a Terps goal)' });
    opts.sort((a, b) => a.d - b.d);
    return opts[0] || null;
  }
  const RIDE_R = 4.4; // how close a parked bike or scooter has to be to hop on with E
  function parkedNear(kind, px, pz, r = RIDE_R) {
    let best = null, bd = r;
    for (const s of kind === 'bike' ? props.bikes : props.scooters) { if (s.taken) continue; const d = Math.hypot(px - s.x, pz - s.z); if (d < bd) { bd = d; best = s; } }
    return best;
  }
  // The numbered shortcuts select a parked ride of the requested kind.
  function rideNearest(kind) {
    if (kind === 'scooter' && S.impoundSem === S.sem) { ui.toast('Scooter impounded', 'After three tour groups, the e-scooters are off-limits to you until next semester.', 'bad'); return false; }
    const p = player.st.pos, s = !ext.rooms?.at(p) && parkedNear(kind, p.x, p.z);
    const what = kind === 'bike' ? 'bike' : 'e-scooter';
    if (!s) { ui.toast(`No ${what} nearby`, `Find a parked ${what} (they're on the map) and stand next to it.`, 'warn'); return false; }
    takeRide(s); return true;
  }
  function interactLabel(it) {
    const verbs = { y: 'Grab food at The Y', south: 'Grab food at South Campus Dining', y251: 'Grab food at 251 North', stamp: 'Go into Stamp', iribe: 'Head into Iribe', clark: 'Head into Clark Hall', vanmunching: 'Head into Van Munching', clarice: 'Head into The Clarice', xfinity: 'Head into Xfinity Center', mitchell: 'Go into the Mitchell Building', eppley: 'Work out at Eppley', hornbake: 'Go into Hornbake Library', esj: 'Go into ESJ', centreville: 'Go into Centreville Hall', secu: 'Scan your ID at the student gate' };
    if (it.bar) return `Go into ${it.name.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase())}`;
    if (it.greek) return `Knock at ${it.name}`;
    if (it.room) return `Go into ${it.room.def.short || it.name}`;
    return verbs[it.key] || `Go into ${it.name}`;
  }
  const FLAVOR = {
    y: ['The Y is packed. You find a seat by the windows.', 'Stir-fry station line is long, but worth it.'],
    south: ['South Campus Dining: pancakes all day. Correct.', 'You grab a tray and a waffle.'],
    y251: ['251 North at midnight hits different.', 'Chicken tenders acquired.'],
    stamp: ['Stamp is buzzing. Someone is tabling for every club.', 'You grab a coffee in Stamp.'],
    mckeldin: ['Quiet floor. You open your notes and lock in.', 'The 7th floor view of the Mall never gets old.'],
    iribe: ['The Iribe labs smell like coffee and segfaults.', 'You find an open TA hours slot.'],
    clark: ['Clark Hall\'s atrium is full of posters.', 'Group meeting: one person did the slides.'],
    vanmunching: ['Van Munching: everyone is in business casual.', 'You practise your pitch in a breakout room.'],
    clarice: ['You hear a rehearsal through the walls of The Clarice.', 'The performing arts library is calm and bright.'],
    xfinity: ['Xfinity Center: rows of booths and free tote bags.', 'You hand out three résumés.'],
    cornerstone: ['Cornerstone is loud. Somebody is singing.', 'You find your friends upstairs at the Loft.'],
    turf: ['Fishbowl Friday at Turf: one bowl, three straws.', 'The patio at Turf is the place to be.'],
    looneys: ["Looney's is packed for the game.", 'Last call. Time to go home.'],
    mitchell: ['A new ID, photo and all. You look like you just woke up. You did.', 'You wait in line, get a new ID, and swear to never lose it again.'],
    eppley: ['Twenty minutes on the treadmill, ten on the machines, and a long look at the climbing wall.', 'You shoot around on the courts until someone asks if you want to run fives.', 'Leg day. You will feel this on the stairs tomorrow.'],
    hornbake: ['Hornbake: the quiet library. Somebody shushes you for breathing.', 'You find the Maryland Room and a wall of old yearbooks.'],
    esj: ['ESJ: every room is a lecture hall and every lecture hall is full.', 'You find an open study room in ESJ. A miracle.'],
    centreville: ['Centreville Hall. Home sweet home.', 'Someone left the lounge TV on a cooking show again.'],
    greek: ['Nobody answers. You hear music inside.', 'Someone waves from the porch.'],
  };

  // ------------------------------------------------------------------ actions from input
  let onRub = null; // set by the nose-rub animation
  let onOffer = null; // set by the squirrels
  function interact(alt) {
    const p = player.st.pos;
    const o = hint(p.x, p.z);
    if (!o || (alt && !o.alt)) return false;
    if (o.type === 'skate' || o.type === 'dismount') {
      park();
      const mode = o.type === 'skate' ? 'skate' : 'walk';
      player.setMode(mode);
      ui.setMode(mode);
      return true;
    }
    if (o.type === 'testudo') {
      const t = lm.testudos[o.i];
      if (alt) {
        // an offering uses up exactly one thing: the snack in your hand if you have one, else the oldest bag item
        let kind = null, snackName = null;
        if (S.snack) { kind = 'snack'; snackName = S.snack.name; S.snack = null; }
        else kind = takeItem();
        if (!kind) { ui.toast('Testudo is not impressed', 'You have nothing to offer, brokie. Testudo spits in your face.', 'bad'); return true; }
        // the run's first offering at McKeldin never makes it: a squirrel snatches it and the chase is on
        const iq = S.quests.find((q) => !q.done && q.intro && questView(q).kind === 'offer');
        if (iq && !S.introDone && t.name.includes('McKeldin')) {
          if (introSnatch) { S.inv.unshift(kind); return true; } // already happening
          // it goes down on the statue like any offering... and a moment later a squirrel comes for it
          introSnatch = { ti: o.i, kind, mesh: placeOffering(o.i, kind), t: 1.3, quest: iq.id, sent: false };
          ui.toast('Offering left', `You set ${ITEMS[kind].a} down for Testudo and step back to admire it.`);
          save(); return true;
        }
        settling = { ti: o.i, kind, mesh: placeOffering(o.i, kind), t: 10 };
        const was = S.blessing; S.blessing = Math.min(LUCK.MAX_BLESS, S.blessing + 1);
        S.offersSem++;
        onOffer?.(t.x, t.z);
        const shieldLine = S.offersSem === SHIELD_OFFERINGS ? ' Testudo will shield you from the Circle of Failure this semester.' : '';
        ui.toast('Offering left', `You left ${snackName || ITEMS[kind].a} for Testudo (${t.name}). ${S.blessing > was ? `Testudo's blessing: +${LUCK.BLESS * 100}% on your rolls.` : 'Testudo already blesses you as much as it can.'} Offerings this semester: ${Math.min(S.offersSem, SHIELD_OFFERINGS)}/${SHIELD_OFFERINGS}.${shieldLine}`, S.offersSem === SHIELD_OFFERINGS ? 'good' : undefined);
        progress((q) => q.kind === 'offer' && (!q.statue || t.name.includes(q.statue)));
        // finals week: the shrine wants food, a textbook or a candle
        const sq = openQ('shrine');
        if (sq && t.name.includes(sq.statue)) {
          if (kind === 'snack' || ITEMS[kind]?.food || SHRINE.ITEMS.includes(kind)) {
            S.luck = Math.min(LUCK.CAP, S.luck + SHRINE.LUCK);
            ui.toast('🕯️ The Finals Shrine', `Testudo accepts ${snackName || ITEMS[kind].a} for finals. +${SHRINE.LUCK} luck (luck ${S.luck}). Go ace it.`, 'good');
            progress((v) => v.id === sq.id);
          } else ui.toast('The Finals Shrine', `Testudo takes ${ITEMS[kind].a}, but the shrine wants a snack, a textbook or a candle.`, 'warn');
        }
      } else {
        // rubs are counted per semester across all seven statues: the first few bring luck, then Testudo has had enough
        const n = S.rubsSem + 1, r = rubResult(n);
        if (r === 'over') {
          // no animation and no luck, but it still counts for quests and for finding the statue
          ui.toast('Testudo is overstimulated', 'You need to stop. (No more luck from rubs until next semester.)', 'warn');
          if (!S.statues.includes(t.name)) S.statues.push(t.name);
          rubbed(t);
          progress((q) => q.kind === 'rub' && (!q.statue || t.name.includes(q.statue)));
          checkStatues(); save();
          return true;
        }
        S.rubsSem = n;
        onRub?.(o.i);
        if (!S.statues.includes(t.name)) S.statues.push(t.name);
        if (r === 'luck') S.luck = Math.min(LUCK.CAP, S.luck + 1);
        const luckLine = r === 'luck' ? (S.luck >= LUCK.CAP ? `Luck ${S.luck} (maxed out).` : `+1 luck (luck ${S.luck}).`) : `No more luck in it this semester (rub ${n}/${LUCK.RUB_MAX}).`;
        ui.toast('You rub Testudo\'s nose', `${t.name}. ${luckLine} Statues found: ${S.statues.length}/7.`);
        if (n === LUCK.RUB_MAX) ui.toast('Testudo is overstimulated', 'You need to stop.', 'warn');
        rubbed(t);
        progress((q) => q.kind === 'rub' && (!q.statue || t.name.includes(q.statue)));
        checkStatues();
      }
      save();
      return true;
    }
    if (o.type === 'ride') {
      if (o.s.kind === 'scooter' && S.impoundSem === S.sem) { ui.toast('Scooter impounded', 'After three tour groups, the e-scooters are off-limits to you until next semester.', 'bad'); return true; }
      takeRide(o.s); return true;
    }
    if (o.type === 'pickup') {
      // a full bag doesn't stop you reading today's crossword: you read it there and leave the paper
      if (o.p.item === 'diamondback' && openQ('clue') && S.inv.length >= S.slots) { ui.toast('📰 Bag full', 'You read the crossword standing up and leave the paper for the next person.'); readPaper(); return true; }
      if (give(o.p.item)) { pickups.take(o.p); if (o.p.item === 'diamondback') readPaper(); }
      return true;
    }
    if (o.type === 'fight') { fight(); return true; }
    if (o.type === 'fair') { const q = openQ('fair'); if (!q) return true; o.t.joined = true; q.n = (q.n || 0) + 1; const need = q.need || 3; ui.toast(`✍️ Signed up ${Math.min(q.n, need)}/${need}`, pickLine(FAIR_LINES), q.n >= need ? 'good' : undefined); if (q.n >= need) { ui.toast('First Look Fair', 'Three clubs, a tote bag, two pens and a frisbee. Welcome to Maryland.', 'good'); progress((v) => v.id === q.id); } else save(); return true; }
    if (o.type === 'huey') { tryHuey(); return true; }
    if (o.type === 'trivia') { trivia(); return true; }
    if (o.type === 'turtle') { cheer(); return true; }
    if (o.type === 'volley') { startVolley(openQ('volley')); return true; }
    if (o.type === 'henson') { ui.flash('rub'); ui.toast('📸 Photo with Jim Henson and Kermit', pickLine(['Kermit is right: it\'s not easy being green. It is easy being a Terp.', 'You sit, smile, and the photo comes out great. Henson was a Terp too.']), 'good'); progress((q) => q.kind === 'henson'); return true; }
    if (o.type === 'deliver') { deliver(); return true; }
    if (o.type === 'turf') { turfFishbowl(); return true; }
    if (o.type === 'kiosk') { checkKiosk(o.k); return true; }
    if (o.type === 'laundry') { pickLaundry(o.lp); return true; }
    if (o.type === 'heist') { const q = openQ('heist'); q.got = q.got || {}; const what = q.got.cookie ? 'fruit' : 'cookie'; q.got[what] = true; heist[what].visible = false; ui.toast(what === 'cookie' ? '🍪 Cookie acquired' : '🍎 Fruit acquired', q.got.cookie && q.got.fruit ? (heist.room ? 'Now walk out the door. Casually.' : `Now walk away. Casually. ${HEIST.ESCAPE} m from the door and you're clear.`) : 'One more. Don\'t look at the swipe checker.'); save(); return true; }
    if (o.type === 'leave-secu') { const g = lm.stands.secu.gate; player.teleport(g.x, g.z); ui.toast('SECU Stadium', 'You squeeze down the row and out the student gate.'); return true; }
    if (o.type === 'board') { board(); return true; }
    if (o.type === 'spot') {
      const r = o.sp.use();
      ui.toast(r.title, r.text);
      if (r.bless) S.blessing = Math.min(LUCK.MAX_BLESS, S.blessing + 1);
      if (r.boost) { am8Stop('coffee'); player.st.caffeine = 60; ui.toast('☕ Caffeinated', 'You walk faster for the next minute.', 'good'); }
      if (r.item) give(r.item);
      if (r.item === 'diamondback') readPaper();
      if (r.q) progress((q) => r.q.includes(q.id));
      save();
      return true;
    }
    if (o.type === 'place') { if (o.it.room && enterRoom(o.it.key, o.entrance)) return true; return visitPlace(o.it, false); } // (a room that won't open: the door still does its quest business)
    if (o.type === 'roomspot') {
      const sp = o.sp;
      if (sp.exit) { leaveRoom(); return true; }
      if (sp.toFloor) return ext.rooms.changeFloor(sp.toFloor, player);
      if (sp.role && visitPlace(o.room.door, false, sp.role)) { save(); return true; }
      const r = sp.use?.();
      if (r) { ui.toast(r.title, r.text); if (r.item) give(r.item); if (r.q) progress((q) => r.q.includes(q.id)); }
      save();
      return true;
    }
    return false;
  }
  // ---- interiors (src/interiors.js): E at a door with a room behind it walks you in; E at its exit walks you out
  const roomSeen = new Set();
  function enterRoom(key, entrance) {
    if (riding || player.st.mode !== 'walk') { park(); player.setMode('walk'); ui.setMode('walk'); }
    const room = ext.rooms?.enter(key, player, entrance); if (!room) return false;
    ui.sound?.('door');
    if (!roomSeen.has(key)) { roomSeen.add(key); ui.toast(room.def.short || room.name, room.def.welcome || `You walk into ${room.name}.`); }
    visitPlace(room.door, false, 'enter');
    return true;
  }
  function leaveRoom() { const room = ext.rooms?.leave(player); if (room) { ui.sound?.('doorClose'); roomLeft?.(room); } return !!room; }
  let roomLeft = null; // set by a quest that cares when you walk out (the heist)
  // what happens at a place's door. E does all of it; just walking up to the door (auto) does the quest business only,
  // so a quest that sends you somewhere is done when you get to its door.
  const DOOR_KINDS = ['retake', 'beg', 'buy', 'panic', 'waitlist', 'answer', 'interact'];
  function indoorRole(q, room) {
    if (q.spot) return q.spot;
    if (q.kind === 'retake' || q.kind === 'beg') return 'exam';
    if (q.kind === 'buy') return 'dairy';
    if (q.advising || q.kind === 'waitlist') return 'advisor';
    if (q.kind === 'panic' && q.at === 'vanmunching') return 'fair';
    return room?.def?.questRole;
  }
  // role: inside a building with an interior, the spot you pressed E at ('advisor', 'bookstore', 'dairy', 'food',
  // 'meeting', ...; 'enter' = you just walked in). Only the business that belongs at that spot happens there, and
  // false means "nothing for a quest here", so the spot's own line shows instead.
  function visitPlace(it, auto, role) {
    {
      const o = { it }, key = it.key, is = (r) => !role || role === r;
      if (auto && !S.quests.some((q) => { const v = questView(q); return !q.done && v.at === key && DOOR_KINDS.includes(v.kind); })) return false;
      const here = (kind) => S.quests.find((q) => { const v = questView(q); return !q.done && v.kind === kind && v.at === key; });
      // quest business at this door comes first
      if (key === 'secu') { studentGate(); return true; }
      if (is('exam') && here('retake')) { retake(here('retake')); return true; }
      if (is('exam') && here('beg')) { beg(here('beg')); return true; }
      if (is('dairy') && here('buy')) { buyIceCream(here('buy')); return true; }
      const panic = here('panic');
      if (panic && is(indoorRole(questView(panic), it.room))) { const q = panic, v = questView(q), last = q.prog >= q.steps.length - 1; ui.toast(o.it.name, v.line, last ? 'good' : undefined); if (last) { S.gradBonus = PANIC.BONUS; ui.toast('Senior panic: handled', `Job, gown, audit. ${PANIC.BONUS} seconds come off your graduation time.`, 'good'); } progress((x) => x.id === q.id); return true; }
      if (is('advisor') && here('waitlist')) { const q = here('waitlist'); hideWaitMeter(); ui.toast('Your advisor', `One phone call and a signature. You're in ${q.course}. "Next time, just come see me first."`, 'good'); progress((v) => v.id === q.id); return true; }
      if (is('library') && (key === 'clarice' || key === 'hornbake')) crawlVisit(key === 'clarice' ? 'Michelle Smith' : 'Hornbake');
      if (is('enter') && here('answer')) { ui.toast('Crossword solved', `${o.it.name}. That's the answer. You fill in the last squares.`, 'good'); progress((q) => q.kind === 'answer' && q.at === key); return true; }
      if (role === 'enter') return false;
      const advising = S.quests.some((q) => !q.done && q.advising && q.at === key);
      if (role === 'advisor') { if (!advising) return false; ui.toast('Your advisor', pickLine(ADVISOR_LINES)); progress((q) => q.kind === 'interact' && q.at === key && q.advising); return true; }
      if (role && role !== 'food') {
        if (role === it.room?.def?.questRole) progress((q) => q.kind === 'interact' && q.at === key && !q.advising);
        return false;
      }
      const lines = advising && !role ? ADVISOR_LINES : FLAVOR[key] || [`You visit ${o.it.name}.`];
      let line = lines[Math.floor(Math.random() * lines.length)];
      if (FOOD.has(key) || o.it.bar) { am8Stop('food'); S.snack = { name: SNACKS[Math.floor(Math.random() * SNACKS.length)], t: 150 }; line += ` You take ${S.snack.name} to go (F to eat it, or O leaves it for Testudo). Watch out for squirrels.`; }
      ui.toast(o.it.name, line);
      progress((q) => q.kind === 'interact' && q.at === key && (!role || !q.advising));
      return true;
    }
  }
  // walking up to a door counts, once per approach (step back a few metres and it can count again)
  function doorTick(p) {
    for (const it of lm.doors || []) {
      const d = Math.hypot(p.x - it.x, p.z - it.z), near = d < DOOR_NEAR && Math.abs(p.y - it.door.y) < 2.5;
      if (it.room) continue; // a building you can walk into: its quests happen inside
      if (near && !it.wasNear && !player.st.rag) { it.wasNear = true; visitPlace(it, true); }
      else if (d > DOOR_NEAR + 3) it.wasNear = false;
    }
  }
  // ------------------------------------------------------------------ quest actions
  // extra E options inside a room: quest props that live there
  const roomOpts = (opts, px, pz, room) => {
    if (laundry && laundry.room === room) for (const lp of laundry.q.pieces) { if (lp.got || !lp.in) continue; const d = Math.hypot(px - lp.x, pz - lp.z); if (d < 2.2) opts.push({ d: d - 4, type: 'laundry', lp, label: `Pick up your ${lp.kind}` }); }
    if (heist && heist.room === room && openQ('heist')) { const q = openQ('heist'), d = Math.hypot(px - heist.sx, pz - heist.sz); if (d < HEIST.GRAB_R && !(q.got?.cookie && q.got?.fruit)) opts.push({ d: d - 4, type: 'heist', label: q.got?.cookie ? 'Grab the fruit' : 'Grab the cookie' }); }
  };
  const ext = { squirrels: null, tour: null, huey: null, events: null }; // set by main once they're built
  let introSnatch = null; // the first offering, waiting for its squirrel
  let blocker = null, fightCool = 20, thiefCool = 0, actCool = 0, goalWindow = 0, dare = null;
  const openQ = (kind) => S.quests.find((q) => !q.done && questView(q).kind === kind);
  const atLudwig = (x, z) => { const s = lm.stands.ludwig; return s && Math.hypot(x - s.cx, z - s.cz) < 70; };
  const pickLine = (a) => a[Math.floor(Math.random() * a.length)];
  const fightWait = () => FIGHT_EVERY[0] + Math.random() * (FIGHT_EVERY[1] - FIGHT_EVERY[0]);

  // reading The Diamondback (the rack in McKeldin or a copy outside) hands out today's crossword clue
  function readPaper() {
    const q = openQ('clue'); if (!q) return;
    const r = pickRiddle(q.tier || 'easy'); if (!r) return;
    q.steps[1] = { title: `Crossword: "${r.clue}"`, kind: 'answer', at: r.at };
    ui.toast('📰 Diamondback crossword', `${r.clue} Go there and press E.`);
    progress((v) => v.id === q.id && v.kind === 'clue');
  }
  function retake(q) {
    if (actCool > 0) { ui.toast('Retake', 'The proctor is still setting up. Give it a few seconds.'); return; }
    actCool = 6;
    if (roll(RETAKE.base, 'Retake')) { ui.toast('Retake passed', 'You actually knew this stuff.', 'good'); q.prog = q.steps ? q.steps.length - 1 : 0; progress((v) => v.id === q.id); return; }
    ui.toast('Retake failed', 'There is one more option: go to office hours and ask for another chance.', 'bad');
    addStep(q, { title: 'Ask your professor for another chance at office hours (🎲)', kind: 'beg', at: 'iribe' });
    progress((v) => v.id === q.id && v.kind === 'retake');
  }
  function beg(q) {
    if (actCool > 0) { ui.toast('Your professor', 'Is pretending not to see you. Try again in a moment.'); return; }
    actCool = 10;
    if (roll(RETAKE.beg, 'Office hours')) { ui.toast('Your professor', pickLine(BEG_LINES.win), 'good'); progress((v) => v.id === q.id); }
    else ui.toast('Your professor', pickLine(BEG_LINES.lose), 'bad');
  }
  // the fight plays out for a few seconds (you're held in place) before the dice decide it
  let brawl = null;
  const BRAWL_T = BRAWL.SQUARE + BRAWL.SCUFFLE + BRAWL.PAUSE;
  function fight() {
    const q = openQ('fight'); if (!blocker || !q || brawl) return;
    const p = player.st.pos;
    brawl = { t: 0, q, thumps: 0 };
    player.st.frozen = true; player.st.speed = 0;
    player.st.facing = Math.atan2(blocker.x - p.x, blocker.z - p.z);
    ext.squirrels?.brawl(blocker, p.x, p.z);
    ui.toast('Squirrel fight!', pickLine(['It chatters a war cry. You raise your fists.', 'You square up. It squares up smaller, but meaner.', 'Neither of you blinks. Then everything happens at once.']), 'warn');
  }
  function brawlTick(dt) {
    brawl.t += dt;
    if (!blocker) { player.st.frozen = false; brawl = null; ui.setMeter(null); return; }
    ui.setMeter('Squirrel fight', brawl.t / BRAWL_T);
    // a thump of the camera with every few blows of the scuffle
    const u = brawl.t - BRAWL.SQUARE;
    if (u > 0 && u < BRAWL.SCUFFLE && Math.floor(u * 3.5) >= brawl.thumps) { brawl.thumps++; player.st.shake += 0.18; }
    if (brawl.t < BRAWL_T) return;
    const q = brawl.q; brawl = null; player.st.frozen = false; ui.setMeter(null);
    fightResult(q);
  }
  function fightResult(q) {
    if (roll(q.base ?? 0.5, 'Squirrel fight')) {
      ui.toast('You win', pickLine(['The squirrel blinks first and bolts up a tree. Respect earned.', 'One stern look and a fake lunge. The squirrel files a formal retreat.', 'You win on points. The squirrel demands a rematch from a branch.']), 'good');
      ext.squirrels?.release(blocker); blocker = null;
      progress((v) => v.id === q.id);
    } else {
      const lost = S.inv.length ? takeItem(S.inv[Math.floor(Math.random() * S.inv.length)]) : null;
      if (!lost) S.semTime = Math.min(SEMESTER_SECONDS - 5, S.semTime + 20);
      ui.toast('You lose', lost ? `The squirrel takes ${ITEMS[lost].a} as tribute and does a little victory hop.` : 'The squirrel chatters at you for twenty straight minutes. You lost time and dignity.', 'bad');
      ext.squirrels?.release(blocker); blocker = null; fightCool = fightWait();
    }
  }
  function tryHuey() {
    const q = openQ('hueystart');
    if (!q) { ui.toast('UH-1H Huey', pickLine(['You flip a few switches. Nothing happens: it has no engine.', 'The seat is cracked and the gauges are frozen at zero. Still cool.', 'You do helicopter noises. A grad student walking by nods approvingly.'])); return; }
    if (actCool > 0) { ui.toast('UH-1H Huey', 'Let the battery (you are pretty sure there is no battery) rest a moment.'); return; }
    actCool = 12;
    if (roll(0.5, 'Start the Huey')) { ext.huey?.start(true); ui.toast('It... spins?', 'Somehow the rotor turns over. Nobody will ever believe you.', 'good'); progress((v) => v.id === q.id); }
    else { ext.huey?.start(false); ui.toast('Sputter', 'A click, a wheeze, a twitch of the blades. Try again in a bit.', 'bad'); }
  }
  function trivia() {
    const qs = [...TRIVIA].sort(() => Math.random() - 0.5).slice(0, TRIVIA_N);
    document.exitPointerLock?.();
    ui.quiz(qs, (score) => {
      if (score >= TRIVIA_PASS) { S.triviaDone = true; ui.toast('Final passed', `${score}/${TRIVIA_N}. Fear the Turtle.`, 'good'); progress((v) => v.kind === 'trivia'); }
      else ui.toast('Final failed', `${score}/${TRIVIA_N}. You need ${TRIVIA_PASS}. Study up and try again.`, 'bad');
      save();
    });
  }
  function cheer() {
    if (goalWindow > 0) { goalWindow = 0; ui.flash('rub'); ui.toast('FEAR THE TURTLE!', 'The whole stand yells it with you. Perfect timing.', 'good'); progress((v) => v.kind === 'turtle'); }
    else ui.toast('...fear the turtle?', pickLine(['You yell it alone. A dad turns around. You look silly. Wait for a Terps goal.', 'Nobody scored. You look silly. Wait for the next Terps goal.']), 'warn');
  }
  // ---- Maryland Dairy: buy at Stamp, deliver to a friend across campus before it melts (crash and it's gone)
  const friend = friendMesh(); scene.add(friend);
  let dairy = null; // { q, t, max, at }
  const DAIRY_TO = ['iribe', 'clark', 'clarice', 'south', 'y', 'y251', 'xfinity', 'vanmunching', 'mitchell'];
  function buyIceCream(q) {
    const from = spot('stamp');
    const far = DAIRY_TO.map((k) => ({ k, s: spot(k) })).filter((o) => o.s && lm.interact.some((i) => i.key === o.k) && Math.hypot(o.s.x - from.x, o.s.z - from.z) > 250);
    const to = far[Math.floor(Math.random() * far.length)] || { k: 'mckeldin', s: spot('mckeldin') };
    const d = Math.hypot(to.s.x - from.x, to.s.z - from.z), name = lm.interact.find((i) => i.key === to.k)?.name || 'McKeldin Library';
    q.steps[1] = { title: `Deliver it to your friend at ${name} before it melts`, kind: 'deliver', at: to.k };
    const max = Math.round(d / 4.5 + 25);
    dairy = { q, t: max, max };
    const dn = lm.interact.find((i) => i.key === to.k)?.door, fx = to.s.x + (dn ? -dn.nz * 2 : 2), fz = to.s.z + (dn ? dn.nx * 2 : 0); // beside the door, not in it
    friend.position.set(fx, col.groundAt(fx, fz, (dn ? dn.y : height(fx, fz)) + 0.5), fz); friend.visible = true;
    ui.toast('🍦 The Maryland Dairy', `Made from the university's own cows. Your friend is at ${name}. You have about ${max} seconds before it melts.`);
    progress((v) => v.id === q.id && v.kind === 'buy');
  }
  function dropIceCream(why) {
    if (!dairy) return;
    ui.toast('Ice cream lost', why, 'bad'); ui.setMeter(null, 0, 'ice');
    dairy.q.prog = 0; friend.visible = false; dairy = null; save();
  }
  function deliver() {
    if (!dairy) return;
    ui.setMeter(null, 0, 'ice'); friend.visible = false;
    ui.toast('Delivered', pickLine(['Your friend takes one lick and says it changed their life.', 'Still cold. Your friend owes you one.']), 'good');
    const id = dairy.q.id; dairy = null; progress((v) => v.id === id);
  }
  // ---- library crawl: McKeldin, Hornbake and the Michelle Smith Performing Arts Library (in The Clarice)
  const hornbake = (() => { const b = world.buildings.find((x) => x.n === 'Hornbake Library'); if (!b) return null; let x = 0, z = 0; const n = b.p.length / 2; for (let i = 0; i < b.p.length; i += 2) { x += b.p[i] / 10 / n; z += b.p[i + 1] / 10 / n; } return { x, z }; })();
  const LIBS = ['McKeldin', 'Hornbake', 'Michelle Smith'];
  function crawlVisit(lib) {
    const q = openQ('crawl'); if (!q || q.libs.includes(lib)) return;
    q.libs.push(lib); ui.toast(`📚 ${lib === 'Michelle Smith' ? 'Michelle Smith Performing Arts Library' : lib + ' Library'}`, `Library ${q.libs.length}/3.`);
    if (q.libs.length >= 3) progress((v) => v.id === q.id);
    save();
  }
  // ---- Waitlist Warrior: mash T to refresh Testudo. The number wanders (mostly up); any refresh might be the one where
  // someone drops the class. Or walk to Iribe and have your advisor sign you in.
  let waitShown = 0, jumpCool = 0;
  function hideWaitMeter() { if (waitShown > 0) ui.setMeter(null); waitShown = 0; }
  function refresh() {
    const q = openQ('waitlist');
    if (!q) { ui.toast('Testudo', 'Registration is closed. Nothing to refresh.'); return false; }
    if (q.n == null) q.n = q.start;
    const d = WAITLIST.STEPS[Math.floor(Math.random() * WAITLIST.STEPS.length)];
    q.n = Math.max(0, q.n + d); q.refreshes = (q.refreshes || 0) + 1;
    const lucky = Math.random() < WAITLIST.LUCKY + Math.min(S.luck, LUCK.CAP) * WAITLIST.LUCK_PER;
    if (q.n <= 0 || lucky) {
      hideWaitMeter();
      ui.toast('ENROLLED', `${lucky ? 'Someone dropped the class right as you refreshed.' : 'Waitlist #0. The page finally says ENROLLED.'} ${q.course}, after ${q.refreshes} refreshes.`, 'good');
      progress((v) => v.id === q.id); return true;
    }
    ui.setMeter(`Testudo: ${q.course} waitlist #${q.n} ${d > 0 ? '▲' : d < 0 ? '▼' : '='}  (mash T)`, Math.max(0.03, 1 - q.n / (q.start * 1.6)));
    waitShown = 3;
    if (d >= 5 && jumpCool <= 0) { jumpCool = 6; ui.toast(`Waitlist #${q.n}`, pickLine(WAITLIST_JUMPS), 'warn'); }
    save(); return true;
  }

  // ------------------------------------------------------------------ bonus quests: only while their moment lasts
  function pajamas(on) {
    if (on && !pjWas) {
      pjWas = player.ch.look;
      player.ch.applyLook({ ...pjWas, topStyle: 5, bottomStyle: 1, bag: 1, preset: 0 }, { top: '#a9c8e8', bottom: '#6d86b8' });
    }
    if (!on && pjWas) { player.ch.applyLook(pjWas); pjWas = null; }
  }
  function meter(text, f) { evMeter = text != null; ui.setMeter(text, f); }
  function dropEvent(q) { const i = S.quests.indexOf(q); if (i >= 0) S.quests.splice(i, 1); save(); }
  function endEvents() { ext.squirrels?.clearOfferingRunner(); introSnatch = null; pajamas(false); if (evMeter) meter(null); if (snowQ) showKiosks(null); if (fireRing) fireRingMesh(null); }
  // ---- 8 AM Survival: your alarm didn't go off; get to class across campus, in pajamas, before the timer runs out
  function startAm8(p) {
    const opts = AM8.CLASSES.map((k) => lm.interact.find((i) => i.key === k)).filter(Boolean).map((it) => ({ it, d: Math.hypot(it.x - p.x, it.z - p.z) }));
    if (!opts.length) return null;
    const ok = opts.filter((o) => o.d >= AM8.MIN_D && o.d <= AM8.MAX_D);
    const o = ok.length ? ok[Math.floor(Math.random() * ok.length)] : opts.sort((a, b) => Math.abs(a.d - AM8.MIN_D) - Math.abs(b.d - AM8.MIN_D))[0];
    const max = Math.round(o.d / AM8.SPEED + AM8.SLACK);
    const destination = o.it.key === 'clarice' ? 'Clarice' : o.it.name;
    const q = newQuest(AM8_QUEST, { title: `Bonus · 8 AM Survival: get to ${destination} in your pajamas`, at: o.it.key, place: o.it.name, t: max, max });
    S.quests.push(q); pajamas(true);
    ui.toast('⏰ 8 AM Survival', `${pickLine(AM8_LINES.start)} Get to ${destination}: ${max} seconds. Coffee or a snack on the way costs ${AM8.STOP} s.`, 'warn');
    save(); return q;
  }
  function am8Stop(what) { const q = openQ('am8'); if (!q) return; q.t -= AM8.STOP; ui.toast(`⏰ −${AM8.STOP} s`, `You stop for ${what}. Worth it? ${Math.max(0, Math.ceil(q.t))} s left.`, 'warn'); }
  // ---- Snow Day Rumor: everyone swears class is canceled; check the email kiosks outside 3 buildings. It never comes.
  let rumorT = 0;
  const kioskMesh = (() => { const k = new Kit(); k.box(0.12, 1.1, 0.12, '#3a3a3a', 0, 0.55, 0); k.box(0.62, 0.46, 0.12, '#1c1c1c', 0, 1.3, 0, 0, -0.25); k.box(0.54, 0.38, 0.02, '#7fb0d8', 0, 1.31, 0.065, 0, -0.25); k.box(0.62, 0.08, 0.13, '#e21833', 0, 1.56, 0, 0, -0.25); return k.mesh('kiosk'); })();
  function startSnow(p) {
    const opts = SNOW.PLACES.map((k) => lm.interact.find((i) => i.key === k)).filter(Boolean).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).slice(0, 3);
    if (opts.length < 3) return null;
    // each kiosk stands a few metres beside its building's door, facing out
    const kiosks = opts.map((it) => { for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3], [3, 3], [-3, 3]]) { const x = it.x + dx, z = it.z + dz; if (!col.solidAt(x, z)) return { key: it.key, name: it.name, x, z, done: false }; } return { key: it.key, name: it.name, x: it.x, z: it.z, done: false }; });
    const q = newQuest(SNOW_QUEST, { kiosks });
    S.quests.push(q); save();
    ui.toast('❄️ SNOW DAY?!', `${pickLine(SNOW_RUMORS)} Check your email at the kiosks outside ${kiosks.map((k) => k.name).join(', ')}.`, 'warn');
    return q;
  }
  function showKiosks(q) {
    if (kioskGroup) { scene.remove(kioskGroup); kioskGroup = null; }
    snowQ = q;
    if (!q) return;
    kioskGroup = new THREE.Group(); kioskGroup.name = 'snow-kiosks';
    for (const k of q.kiosks) { const m = kioskMesh.clone(); const it = lm.interact.find((i) => i.key === k.key); m.position.set(k.x, col.groundAt(k.x, k.z, height(k.x, k.z) + 0.5), k.z); if (it) m.rotation.y = Math.atan2(it.x - k.x, it.z - k.z); /* screen toward the door, where you walk up */ kioskGroup.add(m); }
    scene.add(kioskGroup);
  }
  function checkKiosk(k) {
    const q = snowQ; if (!q || k.done) return;
    k.done = true;
    const n = q.kiosks.filter((x) => x.done).length;
    if (n < 3) { ui.toast(`📧 Kiosk ${n}/3: ${k.name}`, SNOW_EMAILS[n - 1] || SNOW_EMAILS[0]); save(); return; }
    S.luck = Math.min(LUCK.CAP, S.luck + 1);
    ui.toast('📧 Kiosk 3/3: the email', `${SNOW_END} +1 luck for believing (luck ${S.luck}).`, 'good');
    progress((v) => v.id === q.id);
  }
  // ---- 1 AM Fire Alarm: near a dorm between 12:30 and 1 AM. Get out to the assembly area and stay until the all-clear.
  let fireRing = null;
  function startFire(dorm, p) {
    // the assembly area: out from the side of the dorm you're nearest, on open ground
    let best = null;
    for (let i = 0; i < dorm.r.length; i++) {
      const [ax, az] = dorm.r[i], [bx, bz] = dorm.r[(i + 1) % dorm.r.length], L = Math.hypot(bx - ax, bz - az); if (L < 6) continue;
      const mx = (ax + bx) / 2, mz = (az + bz) / 2; let nx = -(bz - az) / L, nz = (bx - ax) / L;
      if ((mx - dorm.cx) * nx + (mz - dorm.cz) * nz < 0) { nx = -nx; nz = -nz; }
      for (const out of [FIRE.OUT, FIRE.OUT + 10, FIRE.OUT - 8]) {
        const x = mx + nx * out, z = mz + nz * out;
        if (col.solidAt(x, z) || dormList().some((d) => ringDist(d.r, x, z) < FIRE.R)) continue;
        const d = Math.hypot(x - p.x, z - p.z); if (!best || d < best.d) best = { x, z, d }; break;
      }
    }
    if (!best) return null;
    const q = newQuest(FIRE_QUEST, { title: `Bonus · 1 AM Fire Alarm at ${dorm.n}`, dorm: dorm.n, ax: best.x, az: best.z, phase: 'out', t: FIRE.GET_OUT });
    S.quests.push(q); save();
    ui.flash('curse');
    ui.toast('🚨 FIRE ALARM', `${pickLine(FIRE_LINES.start)} Get to the assembly area (★) within ${FIRE.GET_OUT} s and stay until the all-clear.`, 'bad');
    return q;
  }
  function fireRingMesh(q) {
    if (fireRing) { scene.remove(fireRing); fireRing = null; }
    if (!q) return;
    fireRing = new THREE.Mesh(new THREE.RingGeometry(FIRE.R - 0.4, FIRE.R, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd200, transparent: true, opacity: 0.6, depthWrite: false }));
    fireRing.position.set(q.ax, col.groundAt(q.ax, q.az, height(q.ax, q.az) + 0.5) + 0.06, q.az); fireRing.name = 'fire-assembly';
    scene.add(fireRing);
  }
  function endFire(q, ok, why) {
    fireRingMesh(null); meter(null);
    if (ok) { S.luck = Math.min(LUCK.CAP, S.luck + 1); ui.toast('All clear', `${pickLine(FIRE_LINES.win)} +1 luck (luck ${S.luck}).`, 'good'); progress((v) => v.id === q.id); }
    else { S.luck = Math.max(0, S.luck - 1); ui.toast('Fire alarm', `${why} −1 luck.`, 'bad'); dropEvent(q); }
  }
  function fireTick(q, p, t, winter) {
    if (!fireRing) fireRingMesh(q);
    q.t -= t;
    const dA = Math.hypot(p.x - q.ax, p.z - q.az), dorm = dormList().find((d) => d.n === q.dorm);
    if (q.phase === 'out') {
      if (dA < FIRE.R) { q.phase = 'wait'; q.t = FIRE.WAIT; ui.toast('Assembly area', `You made it out. Now wait for the all-clear (${FIRE.WAIT} s).${winter ? ' It is freezing.' : ''}`); }
      else if (q.t <= 0) return endFire(q, false, FIRE_LINES.late);
      else meter(`🚨 Get to the assembly area: ${Math.ceil(q.t)} s`, q.t / FIRE.GET_OUT);
      return;
    }
    if (dorm && ringDist(dorm.r, p.x, p.z) < FIRE.IN) return endFire(q, false, FIRE_LINES.inside);
    if (dA > FIRE.R + FIRE.LEAVE) return endFire(q, false, FIRE_LINES.away);
    if (q.t <= 0) return endFire(q, true);
    meter(`🚨 Wait for the all-clear${winter ? ' (it is freezing)' : ''}: ${Math.ceil(q.t)} s`, 1 - q.t / FIRE.WAIT);
  }

  // ---- Laundry Hostage: clothes scattered outside your dorm's laundry room; a squirrel goes for the last sock
  let laundry = null; // { q, group, meshes } while you're picking up
  const CLOTHES = {
    hoodie: (k) => { k.box(0.55, 0.06, 0.6, '#e21833', 0, 0.03, 0); k.box(0.7, 0.05, 0.14, '#e21833', 0, 0.03, -0.18); },
    jeans: (k) => { k.box(0.4, 0.05, 0.35, '#2f4f7a', 0, 0.025, -0.2); for (const x of [-0.11, 0.11]) k.box(0.17, 0.05, 0.6, '#2f4f7a', x, 0.025, 0.2); },
    'T-shirt': (k) => { k.box(0.45, 0.04, 0.55, '#ffd200', 0, 0.02, 0); k.box(0.7, 0.04, 0.16, '#ffd200', 0, 0.02, -0.18); },
    towel: (k) => { k.box(0.6, 0.06, 0.4, '#7fb0d8', 0, 0.03, 0); },
    sock: (k) => ITEMS.sock.build(k),
  };
  function scatterLaundry(q) {
    const c = q.dorm; q.pieces = [];
    // at home the clothes are on the laundry room floor (rooms.js marks the spots); the sock went out the front door
    const home = q.dorm.home && homeDoor(), room = home?.room;
    if (room) {
      const at = room.def.laundry.pieces;
      LAUNDRY.PIECES.forEach((kind, i) => {
        if (kind !== 'sock') { const [u, v] = at[i % at.length]; q.pieces.push({ kind, x: room.X(u), z: room.Z(v), in: true, got: false }); return; }
        const D = home.door; let x = home.x, z = home.z; // (the doorstep, if nowhere better turns up)
        for (let tries = 0; tries < 40; tries++) { const o = 3.5 + Math.random() * 4, sd = (Math.random() - 0.5) * 6; const tx = D.x + D.nx * o - D.nz * sd, tz = D.z + D.nz * o + D.nx * sd; if (standable(tx, tz, D.y)) { x = tx; z = tz; break; } }
        q.pieces.push({ kind, x, z, got: false });
      });
      return;
    }
    for (const kind of LAUNDRY.PIECES) {
      let at = null;
      for (let tries = 0; tries < 40 && !at; tries++) {
        const a = Math.random() * Math.PI * 2, d = LAUNDRY.SPREAD[0] + Math.random() * (LAUNDRY.SPREAD[1] - LAUNDRY.SPREAD[0]);
        const x = c.x + Math.cos(a) * d, z = c.z + Math.sin(a) * d;
        if (standable(x, z, height(c.x, c.z)) && !q.pieces.some((p) => Math.hypot(p.x - x, p.z - z) < 2.5)) at = { x, z };
      }
      q.pieces.push({ kind, ...(at || { x: c.x, z: c.z }), got: false }); // (always all five: at worst, at the door)
    }
  }
  // somewhere you can walk up to: open ground about level with y, with room to stand (not in a hedge, a railing or a wall)
  function standable(x, z, y) {
    const g = col.groundAt(x, z, y + 0.6);
    if (Math.abs(g - y) > 0.8 || col.solidAt(x, z, g + 0.5) || col.solidAt(x, z, g + 1.5)) return false;
    const pos = { x, y: g, z }; col.resolve(pos, 0.45);
    return Math.hypot(pos.x - x, pos.z - z) < 0.01;
  }
  function laundryMeshes(q) {
    if (laundry) { scene.remove(laundry.group); laundry.inside?.parent?.remove(laundry.inside); }
    laundry = null; if (!q) return;
    const group = new THREE.Group(); group.name = 'laundry'; const meshes = [];
    const room = q.dorm?.home ? builtRoom(homeDoor()?.room) : null, inside = new THREE.Group(); inside.name = 'laundry-inside';
    for (const p of q.pieces) { const k = new Kit(); CLOTHES[p.kind](k); const m = k.mesh(p.kind); m.position.set(p.x, (p.in && room ? room.y0 : col.groundAt(p.x, p.z, height(p.x, p.z) + 0.5)) + 0.01, p.z); m.rotation.y = Math.random() * 6.28; m.visible = !p.got && !p.stolen; (p.in && room ? inside : group).add(m); meshes.push(m); }
    scene.add(group); room?.group.add(inside); // the pieces indoors are drawn with the room
    laundry = { q, group, meshes, inside, room };
  }
  function pickLaundry(p) {
    const q = laundry?.q; if (!q) return;
    p.got = true; laundry.meshes[q.pieces.indexOf(p)].visible = false;
    const left = q.pieces.filter((x) => !x.got).length;
    const out = left && q.pieces.every((x) => x.got || !x.in) && p.in; // the last one indoors: say where the rest is
    ui.toast(`🧺 Your ${p.kind}`, !left ? 'Every piece. Folded? No. Rescued? Yes.' : out ? `${left} to go: your sock went out the front door. Follow the star outside.` : `${left} to go.`, left ? undefined : 'good');
    if (!left) { const id = q.id; laundryMeshes(null); progress((v) => v.id === id); } else save();
  }
  function laundryTick(p) {
    const q = S.quests.find((x) => !x.done && x.kind === 'laundry');
    if (!q || !q.dorm) { if (laundry) laundryMeshes(null); return; }
    const v = questView(q);
    const home = q.dorm.home && homeDoor(), now = ext.rooms?.at(p);
    if (v.kind === 'laundry' && home) {
      // at home: the quest moves on when you walk into the laundry room
      const Z = home.room.def.laundry.zone, u = p.x - home.room.X(0), w = p.z - home.room.Z(0);
      if (now === home.room && u > Z[0] && u < Z[2] && w > Z[1] && w < Z[3]) { scatterLaundry(q); ui.toast('🧺 Laundry room', 'Your clothes are all over the floor. Someone needed the dryer. Pick them up (E). One sock is missing: it went out the front door.', 'warn'); progress((x) => x.id === q.id && x.kind === 'laundry'); }
      return;
    }
    if (v.kind === 'laundry') { if (Math.hypot(p.x - q.dorm.x, p.z - q.dorm.z) < 15) { scatterLaundry(q); ui.toast('🧺 Laundry room', 'Your clothes are all over the lawn. Someone needed the dryer. Pick them up (E).', 'warn'); progress((x) => x.id === q.id && x.kind === 'laundry'); } return; }
    if (!laundry) { if (!sockThief()) for (const x of q.pieces) x.stolen = false; laundryMeshes(q); } // (a reload lost the thief: the sock is back)
    else if (q.pieces.some((x) => x.stolen) && !sockThief()) { for (const x of q.pieces) if (x.stolen) { x.stolen = false; x.dropped = true; } laundryMeshes(q); } // the thief is gone: the sock is where it was
    // the last piece is a sock, and a squirrel wants it
    const rest = q.pieces.filter((x) => !x.got);
    if (!now && rest.length === 1 && rest[0].kind === 'sock' && !rest[0].stolen && !rest[0].dropped && Math.hypot(p.x - rest[0].x, p.z - rest[0].z) < LAUNDRY.SNATCH) {
      const s = ext.squirrels?.spawnThief(rest[0].x, rest[0].z, 'sock', p.x, p.z);
      if (s) { rest[0].stolen = true; laundry.meshes[q.pieces.indexOf(rest[0])].visible = false; ui.toast('SQUIRREL!', 'A squirrel grabs your last sock and bolts. CATCH IT (R to huss).', 'bad'); save(); }
    }
  }
  // the sock thief: caught (ok) or got away (drops the sock where it gave up)
  const sockThief = () => ext.squirrels?.list.find((s) => s.mode === 'thief' && s.item === 'sock') || null;
  function laundrySock(ok) {
    const q = laundry?.q; if (!q) return;
    const sock = q.pieces.find((x) => x.kind === 'sock' && !x.got); if (!sock) return;
    if (ok) { sock.stolen = false; ui.toast('Got it', 'You tackle the squirrel (gently) and pry your sock from its tiny hands.', 'good'); pickLaundry(sock); return; }
    const th = sockThief();
    if (th && standable(th.x, th.z, th.gy ?? height(th.x, th.z))) { sock.x = th.x; sock.z = th.z; } // (else it's back where it was)
    sock.stolen = false; sock.dropped = true; laundryMeshes(q); // once dropped, it stays put
    ui.toast('It dropped it', 'The squirrel loses interest and drops your sock. Go get it before it changes its mind.', 'warn'); save();
  }

  // the pavement in front of Chipotle's door downtown (src/downtown.js)
  const chipotleDoor = () => { const s = ext.downtown?.shops.find((x) => x.name === CHIPOTLE.SHOP); return s ? { x: s.x + s.nx * 2, z: s.z + s.nz * 2 } : null; };
  function eventsTick(p, t) {
    if (S.evSem !== S.sem) { S.evSem = S.sem; S.ev = {}; }
    const ev = S.ev, h = hourAt(S.semTime), on = (k) => bonusOn(S.sem, k); // (the bonus quests take turns: quests.js BONUS_PLAN)
    // 8 AM Survival: rolled once, at the very start of the semester's day (not in your first semester)
    if (!('am8' in ev) && on('am8') && S.started && S.sem > 0 && h < AM8.UNTIL && !openQ('am8')) { ev.am8 = Math.random() < AM8.CHANCE; if (ev.am8) startAm8(p); save(); }
    // Finals Shrine: all of finals week
    const week = 1 + Math.floor((S.semTime / SEMESTER_SECONDS) * 14);
    if (!ev.shrine && on('shrine') && week >= SHRINE.FROM_WEEK) {
      ev.shrine = true; S.quests.push(newQuest(SHRINE_QUEST)); save();
      ui.toast('Finals week', 'The McKeldin Testudo is buried in offerings: snacks, textbooks, candles. Leave one for extra luck (O).', 'warn');
    }
    // Snow Day Rumor: Spring semester, while it's still winter
    const frac = S.semTime / SEMESTER_SECONDS, winter = S.sem % 2 === 1 && seasonFor(true, frac).season === 'winter';
    if (!('snow' in ev) && on('snow') && S.started && winter && frac >= SNOW.FROM) { ev.snow = Math.random() < SNOW.CHANCE; if (ev.snow) { startSnow(p); rumorT = SNOW.RUMOR_EVERY[0]; } save(); }
    const nq = openQ('snow');
    if (nq !== snowQ) showKiosks(nq || null);
    if (nq && !winter) { ui.toast('Spring is here', 'The snow melted. The email never came. It never does.'); dropEvent(nq); showKiosks(null); }
    else if (nq && (rumorT -= t) <= 0) { rumorT = SNOW.RUMOR_EVERY[0] + Math.random() * (SNOW.RUMOR_EVERY[1] - SNOW.RUMOR_EVERY[0]); ui.toast('❄️ Snow day rumor', pickLine(SNOW_RUMORS)); }
    // Senior Year Panic: the last semester before graduation (step in the Circle and it isn't anymore)
    const last = S.sem === S.required - 1;
    if (!ev.panic && S.started && last && !S.gradBonus) {
      ev.panic = true; S.quests.push(newQuest(PANIC_QUEST)); save();
      ui.toast('Senior Year Panic', 'Last semester. No job, no cap and gown, and nobody has checked your degree audit. Optional, but it pays.', 'warn');
    }
    const pq = S.quests.find((q) => q.kind === 'panic' && !q.done);
    if (pq && !last) { ui.toast('Panic postponed', 'This is not your last semester anymore. The panic can wait.', 'warn'); dropEvent(pq); ev.panic = false; }
    // Late-night Chipotle: from 10 PM, until it closes at midnight
    const chip = chipotleDoor(), cq = openQ('chipotle');
    if (!('chipotle' in ev) && on('chipotle') && S.started && chip && h >= CHIPOTLE.FROM) {
      ev.chipotle = true; S.quests.push(newQuest(CHIPOTLE_QUEST)); save();
      ui.toast('🌯 Late-night Chipotle', pickLine(CHIPOTLE_LINES.start), 'warn');
    } else if (cq && h < CHIPOTLE.FROM) { ui.toast('🌯 Closed', CHIPOTLE_LINES.closed); dropEvent(cq); }
    else if (cq && chip && Math.hypot(p.x - chip.x, p.z - chip.z) < CHIPOTLE.R) { ui.toast('🌯 Late-night Chipotle', pickLine(CHIPOTLE_LINES.win), 'good'); progress((v) => v.id === cq.id); }
    // 1 AM Fire Alarm: 12:30 to 1 AM, near a dorm
    const fq = openQ('fire');
    if (fq) fireTick(fq, p, t, seasonFor(S.sem % 2 === 1, frac).season === 'winter');
    else if (fireRing) fireRingMesh(null);
    if (!('fire' in ev) && on('fire') && S.started && h >= FIRE.FROM && h < FIRE.UNTIL) {
      const dorm = dormList().find((d) => Math.hypot(p.x - d.cx, p.z - d.cz) < 150 && ringDist(d.r, p.x, p.z) < FIRE.NEAR);
      if (dorm) { ev.fire = Math.random() < FIRE.CHANCE; if (ev.fire) startFire(dorm, p); save(); }
    }
    laundryTick(p);
    poolTick(p, ev);
    const aq = openQ('am8');
    if (aq) {
      if (!pjWas) pajamas(true); // reloaded mid-run
      aq.t -= t;
      const s = spot(aq.at);
      if (s && Math.hypot(p.x - s.x, p.z - s.z) < 12) {
        pajamas(false); meter(null); S.luck = Math.min(LUCK.CAP, S.luck + 1);
        ui.toast('Made it', `${pickLine(AM8_LINES.win)} +1 luck (luck ${S.luck}).`, 'good');
        progress((v) => v.id === aq.id);
      } else if (aq.t <= 0) {
        pajamas(false); meter(null); S.luck = Math.max(0, S.luck - 1);
        ui.toast('Late', `${pickLine(AM8_LINES.lose)} −1 luck.`, 'bad');
        dropEvent(aq);
      } else meter(`⏰ Class at ${aq.place}: ${Math.ceil(aq.t)} s`, aq.t / aq.max);
    } else if (pjWas) pajamas(false);
  }

  // ---- Flyer Gauntlet: club tablers line McKeldin Mall. Cross it from the library end without taking 3 flyers.
  // The Mall's frame: u along it (from the library end, which is mallU0), w across it, centred on the fountain.
  const mallFrame = (() => {
    const mall = world.places.find((p) => p.n === 'McKeldin Mall'), f = lm.fountain; if (!mall || !f) return null;
    let u0 = Infinity, u1 = -Infinity, w0 = Infinity, w1 = -Infinity;
    for (const [x, z] of decodeRing(mall.p)) { const dx = x - f.cx, dz = z - f.cz, u = dx * f.lx + dz * f.lz, w = -dx * f.lz + dz * f.lx; u0 = Math.min(u0, u); u1 = Math.max(u1, u); w0 = Math.min(w0, w); w1 = Math.max(w1, w); }
    // the library end is u0: flip the axis if McKeldin is at the other end
    const door = lm.mckeldinDoor, flip = door && ((door.x - f.cx) * f.lx + (door.z - f.cz) * f.lz) > 0 ? -1 : 1;
    const ax = f.lx * flip, az = f.lz * flip;
    if (flip < 0) [u0, u1] = [-u1, -u0];
    return { cx: f.cx, cz: f.cz, ax, az, u0, u1, w0: Math.min(w0, -w1), w1: Math.max(w1, -w0), fl: f.len / 2 + 6,
      uw: (x, z) => { const dx = x - f.cx, dz = z - f.cz; return [dx * ax + dz * az, -dx * az + dz * ax]; },
      xz: (u, w) => [f.cx + u * ax - w * az, f.cz + u * az + w * ax] };
  })();
  let tablers = null; // The fair and the gauntlet share a set of tables and a batched crowd.
  const TABLE_SHIRTS = ['#e21833', '#ffd200', '#2d5a8a', '#3f6a3c', '#7a4a8a', '#d4702a', '#f4f1ea', '#111111'];
  function buildTablers() {
    const M = mallFrame; if (!M) return null;
    const group = new THREE.Group(); group.name = 'tablers'; const list = [];
    // all the tables in one mesh; each is a red-skirted folding table with a poster, long side along the Mall
    const tk = new Kit(), r = Math.atan2(-M.az, M.ax), c = Math.cos(r), s = Math.sin(r);
    const part = (hx, hz, y, w, h, d, col, ox, oy, oz) => tk.box(w, h, d, col, hx + ox * c + oz * s, y + oy, hz - ox * s + oz * c, r);
    let n = 0;
    for (let i = 0, u = M.u0 + 30; u < M.u1 - 30; u += GAUNTLET.SLOT, i++) {
      for (const w of GAUNTLET.W[i % 2]) {
        if (Math.abs(u) < M.fl && Math.abs(w) < 12) continue; // not in the fountain
        const [hx, hz] = M.xz(u, w); if (col.solidAt(hx, hz)) continue;
        const y = col.groundAt(hx, hz, height(hx, hz) + 0.4); // on the walk where there is one
        part(hx, hz, y, 1.6, 0.06, 0.7, '#e21833', 0, 0.74, 0); part(hx, hz, y, 1.62, 0.5, 0.02, '#e21833', 0, 0.48, 0.35); part(hx, hz, y, 1.62, 0.5, 0.02, '#e21833', 0, 0.48, -0.35);
        part(hx, hz, y, 0.5, 0.36, 0.03, '#f4f1ea', 0, 1.1, 0);
        const sh = TABLE_SHIRTS[n++ % TABLE_SHIRTS.length];
        const look = randomLook(), [px, pz] = M.xz(u + 1.2, w);
        list.push({ hx: px, hz: pz, x: px, y: col.groundAt(px, pz, height(px, pz) + 0.4), z: pz,
          look, model: studentParts(look, { top: sh }), phase: n, yaw: 0, off: px, slow: 1, speed: 0, got: false });
      }
    }
    const crowd = students(list.length, true), tables = tk.mesh('tables');
    group.add(crowd.group, tables);
    scene.add(group);
    return { group, list, crowd, tables, speaker: null, speechTime: 0, nextLine: 0 };
  }
  function clearTablers() {
    if (!tablers) return;
    tablers.crowd.dispose();
    tablers.tables.geometry.dispose();
    scene.remove(tablers.group); tablers = null;
  }
  // every frame while the quest is open (cheap: a couple of dozen tablers)
  function gauntletTick(dt) {
    const q = S.quests.find((x) => !x.done && x.kind === 'gauntlet') || openQ('fair'); // the First Look Fair uses the same tables
    if (!q) { clearTablers(); return; }
    if (!tablers) tablers = buildTablers();
    if (!tablers) return;
    const M = mallFrame, p = player.st.pos, run = questView(q).kind === 'gauntrun';
    const [pu, pw] = M.uw(p.x, p.z);
    tablers.speechTime -= dt;
    if (!run || tablers.speechTime <= 0) tablers.speaker = null;
    for (const t of tablers.list) {
      const dh = Math.hypot(p.x - t.hx, p.z - t.hz), d = Math.hypot(p.x - t.x, p.z - t.z);
      let tx = t.hx, tz = t.hz, sp = 1.2;
      if (run && !t.got && dh < GAUNTLET.LUNGE + GAUNTLET.LEASH) { // step out toward you, but not too far from the table
        const k = Math.min(1, GAUNTLET.LEASH / Math.max(0.01, dh)); tx = t.hx + (p.x - t.hx) * k; tz = t.hz + (p.z - t.hz) * k; sp = GAUNTLET.SPEED;
        if (!t.called && !tablers.speaker && !ext.rooms?.at(p)) {
          t.called = true;
          tablers.speaker = t;
          tablers.line = GAUNTLET.CALLS[tablers.nextLine++ % GAUNTLET.CALLS.length];
          tablers.speechTime = 2.8;
        }
      } else t.called = false;
      const mx = tx - t.x, mz = tz - t.z, ml = Math.hypot(mx, mz);
      t.speed = ml > 0.05 ? sp : 0;
      if (t.speed) {
        const s = Math.min(ml, sp * dt);
        t.x += mx / ml * s; t.z += mz / ml * s; t.yaw = Math.atan2(mx, mz);
        t.phase += s * Math.PI / 0.85;
        t.y = col.groundAt(t.x, t.z, height(t.x, t.z) + 0.4);
      } else if (d < 12) t.yaw = Math.atan2(p.x - t.x, p.z - t.z);
      if (run && !t.got && d < GAUNTLET.TOUCH) {
        t.got = true; q.flyers = (q.flyers || 0) + 1;
        ui.toast(`📄 Flyer ${q.flyers}/${GAUNTLET.MAX}`, pickLine(FLYER_LINES), q.flyers >= GAUNTLET.MAX ? 'bad' : 'warn');
        if (q.flyers >= GAUNTLET.MAX) { gauntletReset(q, 'Three flyers. Your hands are full of paper. Walk back to the library end and try again.'); return; }
        save();
      }
    }
    tablers.crowd.begin();
    for (const t of tablers.list) {
      t.holdingFlyer = tablers.speaker === t;
      tablers.crowd.draw(t, S.semTime, 0, p.distanceToSquared(t) > 38 * 38);
    }
    tablers.crowd.end();
    if (q.kind === 'fair') return; // nobody chases you at the fair
    if (!run) { if (pu < M.u0 + GAUNTLET.END && Math.abs(pw) < M.w1 && player.st.mode === 'walk' && player.st.onGround) { /* the start counts on foot only */ q.flyers = 0; for (const t of tablers.list) t.got = false; ui.toast('Flyer Gauntlet', 'The Mall is lined with club tables. Cross to the far end on foot. Avoid eye contact.', 'warn'); progress((v) => v.id === q.id && v.kind === 'gauntlet'); } return; }
    if (player.st.mode !== 'walk') { gauntletReset(q, 'No wheels in the gauntlet. Back to the library end, on foot.'); return; }
    if (Math.abs(pw) > M.w1 + 4 || pu < M.u0 - 10) { gauntletReset(q, 'You left the Mall. That is cheating, and the tablers know it. Start over at the library end.'); return; }
    if (pu > M.u1 - GAUNTLET.END) { ui.toast('You made it', `${q.flyers || 0} flyer${q.flyers === 1 ? '' : 's'}. The tablers stare after you, flyers raised. Respect.`, 'good'); progress((v) => v.id === q.id); clearTablers(); }
  }
  function gauntletReset(q, why) { q.prog = 0; q.flyers = 0; for (const t of tablers?.list || []) t.got = false; ui.toast('Flyer Gauntlet: start over', why, 'bad'); save(); }

  // ---- Dining Hall Heist: a swipe checker at The Y's door, a to-go station beside it, and a sweeping gaze
  let heist = null; // { group, guard, cone, cookie, fruit, gx, gz, base, sx, sz, t, cool } while the quest is open
  function buildHeist() {
    const door = lm.interact.find((i) => i.key === 'y'), c = spot('y') && L.y; if (!door || !c) return null;
    let ox = door.x - c.x / 10, oz = door.z - c.z / 10; const ol = Math.hypot(ox, oz) || 1; ox /= ol; oz /= ol; // out of the building
    const group = new THREE.Group(); group.name = 'heist';
    // with an interior, the heist happens in the dining room: the swipe checker stands by the door looking in, the
    // to-go station is across the room (rooms.js places both), and you are clear once you are back outside
    const room = builtRoom(ext.rooms?.rooms.get('y')), RH = room?.def.heist;
    if (RH) { ox = 0; oz = 1; if (room.checker) room.checker.visible = false; } // the quest's checker takes the desk
    const gx = RH ? room.X(RH.guard[0]) : door.x + ox, gz = RH ? room.Z(RH.guard[1]) : door.z + oz, base = Math.atan2(ox, oz);
    const guard = avatar({ shirt: '#1c1c1c', trim: '#e21833', pants: '#2b3442', skin: '#9a6345', hair: '#1d1611' });
    guard.position.set(gx, RH ? room.y0 : col.groundAt(gx, gz, height(gx, gz) + 0.5), gz); group.add(guard);
    const coneGeo = new THREE.CircleGeometry(HEIST.RANGE, 18, -Math.PI / 2 - HEIST.HALF, HEIST.HALF * 2).rotateX(-Math.PI / 2);
    const cone = new THREE.Mesh(coneGeo, new THREE.MeshBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.22, depthWrite: false }));
    cone.position.set(gx, guard.position.y + 0.08, gz); cone.renderOrder = 5; group.add(cone);
    // the to-go station: one side of the door or the other, wherever there's room
    let sx = 0, sz = 0;
    if (RH) { sx = room.X(RH.station[0]); sz = room.Z(RH.station[1]); }
    else for (const s of [1, -1]) { sx = door.x - oz * s * HEIST.STATION + ox * 1.5; sz = door.z + ox * s * HEIST.STATION + oz * 1.5; if (!col.solidAt(sx, sz)) break; }
    const y = RH ? room.y0 : col.groundAt(sx, sz, height(sx, sz) + 0.5), k = new Kit();
    k.box(1.2, 0.05, 0.6, '#f4f1ea', 0, 0.9, 0); k.box(1.1, 0.88, 0.5, '#6b4a2e', 0, 0.44, 0); k.box(0.6, 0.3, 0.03, '#e21833', 0, 1.25, -0.25);
    const st = k.mesh('station'); st.position.set(sx, y, sz); st.rotation.y = base; group.add(st);
    const cookie = (() => { const m = new Kit(); m.cyl(0.08, 0.08, 0.02, 10, '#b5793a', 0, 0.01, 0); for (const [a, b] of [[0.03, 0.02], [-0.03, -0.01], [0.0, -0.04]]) m.box(0.015, 0.012, 0.015, '#3b2414', a, 0.022, b); return m.mesh('cookie'); })();
    cookie.position.set(sx - Math.cos(base) * 0.25, y + 0.93, sz + Math.sin(base) * 0.25); group.add(cookie);
    const fruit = itemMesh('apple', 'fruit'); fruit.position.set(sx + Math.cos(base) * 0.25, y + 0.93, sz - Math.sin(base) * 0.25); group.add(fruit);
    (RH ? room.group : scene).add(group); // in a room, it is drawn with the room
    return { group, guard, cone, cookie, fruit, gx, gz, base, sx, sz, door, t: 0, cool: 0, room: RH ? room : null };
  }
  function clearHeist() { if (heist) { if (heist.room?.checker) heist.room.checker.visible = true; heist.group.parent?.remove(heist.group); heist = null; } }
  // every frame while the quest is open and you're near The Y
  function heistTick(dt) {
    const q = openQ('heist');
    if (!q) { clearHeist(); return; }
    if (!heist) heist = buildHeist();
    if (!heist) return;
    const h = heist, p = player.st.pos, g = q.got || {};
    h.cookie.visible = !g.cookie; h.fruit.visible = !g.fruit;
    const out = () => {
      S.snack = { name: 'a cookie to go', t: 150 };
      const fruit = give('apple', true);
      ui.toast('To go', `The cookie is your snack now (F to eat it).${fruit ? ' The apple is in your bag.' : ' No room for the apple, so you eat it on the spot.'} The swipe checker never saw a thing.`, 'good');
      clearHeist(); progress((v) => v.id === q.id);
    };
    if (h.room) { if (ext.rooms.current !== h.room) { if (g.cookie && g.fruit) out(); return; } }
    else if (Math.hypot(p.x - h.gx, p.z - h.gz) > 80) return;
    h.t += dt; h.cool = Math.max(0, h.cool - dt);
    const yaw = h.base + HEIST.SWEEP * Math.sin((h.t / HEIST.PERIOD) * Math.PI * 2);
    h.guard.rotation.y = yaw; h.cone.rotation.y = yaw;
    // seen? (at the station, or carrying anything)
    const dx = p.x - h.gx, dz = p.z - h.gz, d = Math.hypot(dx, dz);
    let da = Math.atan2(dx, dz) - yaw; da = Math.atan2(Math.sin(da), Math.cos(da));
    const suspect = g.cookie || g.fruit || Math.hypot(p.x - h.sx, p.z - h.sz) < HEIST.GRAB_R;
    if (suspect && h.cool <= 0 && d < HEIST.RANGE && Math.abs(da) < HEIST.HALF) {
      h.cool = 3; q.got = {}; q.caught = (q.caught || 0) + 1;
      S.semTime = Math.min(SEMESTER_SECONDS - 5, S.semTime + HEIST.CAUGHT_T);
      ui.flash('curse');
      ui.toast('CAUGHT', `${pickLine(HEIST_CAUGHT)} (−${HEIST.CAUGHT_T} s)`, 'bad');
      save(); return;
    }
    if (!h.room && g.cookie && g.fruit && Math.hypot(p.x - h.door.x, p.z - h.door.z) > HEIST.ESCAPE) out();
  }

  // ---- La Plata Beach: the Pyon-Chen Hall archway (from its building spec), courtyard -> beach, on foot
  const arch = (() => {
    const e = ext.specs?.byId?.get(964453319), f = (e?.spec || e)?.features?.find((x) => x.type === 'archway' && x.from && x.to);
    if (!f) return null;
    const [ax, az] = f.from, [bx, bz] = f.to, len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len;
    return { ax, az, len, dx, dz, uw: (x, z) => [(x - ax) * dx + (z - az) * dz, -(x - ax) * dz + (z - az) * dx], xz: (u) => [ax + dx * u, az + dz * u] };
  });
  let archF; // built on first use (ext.specs arrives after makeGame)
  function beachTick(p) {
    const q = S.quests.find((x) => !x.done && x.kind === 'beach'); if (!q) return;
    archF ??= arch(); const A = archF; if (!A) return;
    const v = questView(q), [u, w] = A.uw(p.x, p.z);
    if (v.kind === 'archgo') { const [x, z] = A.xz(-4); if (Math.hypot(p.x - x, p.z - z) < BEACH.NEAR) { ui.toast('The Heritage courtyard', 'Through the archway in Pyon-Chen Hall is the beach, apparently. Walk it.'); progress((x) => x.id === q.id); } return; }
    if (v.kind !== 'archwalk') return;
    const foot = player.st.mode === 'walk' && player.st.onGround;
    if (u > -15 && u < 0.5 && Math.abs(w) < BEACH.W + 3) { if (foot) q.arch = 'yard'; return; } // at the courtyard mouth
    if (!q.arch) return;
    if (u >= 0.5 && u <= A.len + BEACH.OUT) {
      if (Math.abs(w) > BEACH.W + 3) { q.arch = null; return; } // went round instead of through
      if (!foot) { if (player.st.mode !== 'walk') ui.toast('La Plata Beach', BEACH_LINES.wheels, 'warn'); q.arch = null; return; }
      q.arch = 'in'; return;
    }
    if (q.arch === 'in' && u > A.len + BEACH.OUT && Math.abs(w) < BEACH.W + 6 && foot) { q.arch = null; ui.toast('🏖️ La Plata Beach', BEACH_LINES.win, 'good'); progress((x) => x.id === q.id); }
  }

  // ---- Pickup volleyball on La Plata Beach's west court (rotation 0: the net runs along x, you're on the south half)
  let vb = null; // { group, ball, ring, opp, mate, playing, us, them, phase, t, T, from, to, hitter } while near the court
  const court = () => ext.courts?.find((c) => /La Plata Beach.*west/.test(c.name)) || ext.courts?.find((c) => /La Plata/.test(c.name));
  const volleyJoin = (c) => ({ x: c.cx, z: c.cz + 10 });
  function buildVolley(c) {
    const group = new THREE.Group(); group.name = 'volleyball';
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), new THREE.MeshLambertMaterial({ color: 0xf6efd2 }));
    ball.visible = false; group.add(ball);
    const ring = new THREE.Mesh(new THREE.RingGeometry(VOLLEY.REACH - 0.2, VOLLEY.REACH, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd200, transparent: true, opacity: 0.55, depthWrite: false }));
    ring.visible = false; ring.renderOrder = 5; group.add(ring);
    const person = (top,hx,hz) => {
      const look = {...randomLook(),top,topStyle:LOOKS.topStyle.indexOf('Jersey'),bottomStyle:LOOKS.bottomStyle.indexOf('Gym shorts'),bag:1};
      const ch = makeCharacter(undefined,look), m = ch.root;
      m.position.set(hx,c.top,hz); group.add(m);
      return {m,ch,hx,hz,x:hx,z:hz,phase:0};
    };
    const opp = [person(0,c.cx-2,c.cz-4), person(0,c.cx+2,c.cz-4)];
    const mate = person(8,c.cx+2.5,c.cz+5);
    scene.add(group);
    return { group, ball, ring, opp, mate, c, playing: false, us: 0, them: 0, phase: 'pause', t: 0, T: 1, from: new THREE.Vector3(), to: new THREE.Vector3(), hitter: null };
  }
  function clearVolley() {
    if (!vb) return;
    for (const o of [...vb.opp,vb.mate]) o.ch.dispose();
    scene.remove(vb.group); if (vb.playing) meter(null); vb = null;
  }
  function startVolley(q) {
    if (!vb) return;
    if (player.st.mode !== 'walk') { ui.toast('Pickup volleyball', 'Not on wheels. In the sand, on foot.', 'warn'); return; }
    Object.assign(vb, { playing: true, us: 0, them: 0, phase: 'pause', t: 0 });
    ui.toast('🏐 Pickup volleyball', pickLine(q.club ? VOLLEY_LINES.club : VOLLEY_LINES.join));
    volleyMeter();
  }
  function volleyMeter() { const sq = openQ('volley'); if (sq) { sq.vb = [vb.us, vb.them]; save(); } meter( // (the score is saved: a reload picks the game back up)
   `🏐 You ${vb.us} – ${vb.them} Them (first to ${VOLLEY.TO})`, vb.us / VOLLEY.TO); }
  function volleyEnd(q, won) {
    const fill = (t) => t.replace('{us}', vb.us).replace('{them}', vb.them);
    vb.playing = false; vb.ball.visible = false; vb.ring.visible = false; meter(null); delete q.vb;
    if (won) { ui.toast('🏐 Game', fill(VOLLEY_LINES.win), 'good'); progress((v) => v.id === q.id); clearVolley(); }
    else ui.toast('🏐 Game', fill(VOLLEY_LINES.lose), 'bad');
  }
  function volleyServe(q, hitter, spike) {
    const c = vb.c, p = player.st.pos;
    let best = null, bd = -1; // they aim for the gap: the farthest of a few spots on your half
    for (let i = 0; i < VOLLEY.AIM; i++) { const x = c.cx + (Math.random() * 2 - 1) * 3.6, z = c.cz + 1.2 + Math.random() * 6.4, d = Math.hypot(x - p.x, z - p.z); if (d > bd) { bd = d; best = [x, z]; } }
    ui.soundAt?.('hit', hitter.x, hitter.z, { power: spike ? 1 : 0.6, ref: 12 });
    vb.hitter = hitter; vb.from.set(hitter.x, c.top + (spike ? 3.1 : 2.3), hitter.z); vb.to.set(best[0], c.top + 0.15, best[1]);
    vb.T = VOLLEY.REACT + Math.random() * VOLLEY.JITTER + bd / ((q.need || 4.4) * (spike ? VOLLEY.SPIKE : 1)); vb.t = 0; vb.phase = 'in'; vb.spike = !!spike;
    vb.ring.position.set(best[0], c.top + 0.03, best[1]); vb.ring.visible = true; vb.ball.visible = true;
  }
  function volleyTick(dt) {
    const q = openQ('volley'), c = court();
    if (!q || !c) { clearVolley(); return; }
    const p = player.st.pos, far = Math.hypot(p.x - c.cx, p.z - c.cz);
    if (!vb) { if (far > VOLLEY.BUILD) return; vb = buildVolley(c); }
    // back at the court after a reload: the game picks up at the saved score
    if (!vb.playing && q.vb && far < VOLLEY.LEAVE - 4 && player.st.mode === 'walk') { Object.assign(vb, { playing: true, us: q.vb[0], them: q.vb[1], phase: 'pause', t: 0 }); ui.toast('🏐 Back in the game', `You ${q.vb[0]} – ${q.vb[1]} Them.`); volleyMeter(); }
    if (far > VOLLEY.BUILD + 20) { clearVolley(); return; }
    const b = vb.ball.position;
    for (const o of [...vb.opp, vb.mate]) { // walk toward where they want to be, face the ball (or you)
      const mx = o.tx ?? o.hx, mz = o.tz ?? o.hz, ex = mx - o.x, ez = mz - o.z, el = Math.hypot(ex, ez);
      if (el > 0.05) { const st = Math.min(el, 4.5 * dt); o.x += ex / el * st; o.z += ez / el * st; }
      o.m.position.set(o.x, c.top, o.z);
      if (el > .05) o.phase += Math.min(el,4.5*dt)*Math.PI/1.45;
      poseWalk(o.ch,o.phase,el > .05 ? 4.5 : 0,S.semTime+o.hx);
      if (vb.playing && vb.hitter === o && vb.phase === 'in' && vb.t < .36) {
        const swing = 1-vb.t/.36;
        o.ch.armR.rotation.x = -2.92*swing;
        o.ch.elbowR.rotation.x = -.22;
        o.m.position.y += (vb.spike ? .94 : .29)*swing;
      }
      const lx = vb.ball.visible ? b.x : p.x, lz = vb.ball.visible ? b.z : p.z; o.m.rotation.y = Math.atan2(lx - o.x, lz - o.z);
    }
    if (!vb.playing) return;
    if (player.st.mode !== 'walk' || Math.abs(p.x - c.cx) > VOLLEY.LEAVE || Math.abs(p.z - c.cz) > VOLLEY.LEAVE + 4) {
      vb.playing = false; vb.ball.visible = false; vb.ring.visible = false; meter(null); delete q.vb; save(); ui.toast('🏐 Forfeit', VOLLEY_LINES.forfeit, 'bad'); return;
    }
    vb.t += dt;
    if (vb.phase === 'pause') { if (vb.t >= VOLLEY.PAUSE) volleyServe(q, vb.opp[Math.random() < 0.5 ? 0 : 1]); return; }
    const s = Math.min(1, vb.t / vb.T);
    b.lerpVectors(vb.from, vb.to, s); b.y += (vb.spike ? 0.3 : 1) * VOLLEY.ARC * 4 * s * (1 - s);
    if (s < 1) return;
    if (vb.phase === 'in') {
      vb.ring.visible = false;
      ui.soundAt?.('bump', vb.to.x, vb.to.z, { power: 0.7, ref: 12 });
      if (Math.hypot(p.x - vb.to.x, p.z - vb.to.z) < VOLLEY.REACH) { // dug it: back over to the nearer of them
        ui.sound?.('hit', { power: 0.7 });
        const tx = c.cx + (Math.random() * 2 - 1) * 3.4, tz = c.cz - 1.5 - Math.random() * 5.5;
        const o = vb.opp.reduce((a, x) => (Math.hypot(x.hx - tx, x.hz - tz) < Math.hypot(a.hx - tx, a.hz - tz) ? x : a));
        o.tx = tx; o.tz = tz; vb.hitter = o;
        vb.from.set(vb.to.x, c.top + 1, vb.to.z); vb.to.set(tx, c.top + 0.9, tz); vb.T = VOLLEY.BACK_T; vb.t = 0; vb.phase = 'back';
        ui.setMeter(`🏐 ${pickLine(VOLLEY_LINES.dig)} You ${vb.us} – ${vb.them} Them`, vb.us / VOLLEY.TO);
      } else { vb.them++; ui.toast('🏐 Their point', pickLine(vb.spike ? VOLLEY_LINES.spiked : VOLLEY_LINES.miss), 'warn'); vb.ball.visible = false; vb.phase = 'pause'; vb.t = 0; volleyMeter(); if (vb.them >= VOLLEY.TO) volleyEnd(q, false); }
    } else if (vb.phase === 'back') {
      const o = vb.hitter; o.x = vb.to.x; o.z = vb.to.z; // they got there
      for (const x of vb.opp) { x.tx = null; x.tz = null; }
      if (Math.random() < (q.ret ?? 0.5)) volleyServe(q, o, Math.random() < (q.spike ?? 0)); // they hit it back (or spike it): it's coming at you again
      else { vb.us++; ui.toast('🏐 Your point', pickLine(VOLLEY_LINES.point), 'good'); vb.ball.visible = false; vb.phase = 'pause'; vb.t = 0; volleyMeter(); if (vb.us >= VOLLEY.TO) volleyEnd(q, true); }
    }
  }

  // ---- Pool Day at Eppley: the outdoor pool's open (start of Fall, end of Spring); swim 50 m. Stars at the bathhouse.
  // the star sits 3 m outside the east end of the bathhouse's walk-through archway (from its building spec)
  let bathF;
  const bathhouse = () => {
    if (bathF === undefined) {
      const ar = ext.arches?.find((x) => x.id === 23545078);
      if (!ar) return null; // (the specs arrive after makeGame: try again next time)
      const [e, w] = ar.a[0] > ar.b[0] ? [ar.a, ar.b] : [ar.b, ar.a], L = Math.hypot(e[0] - w[0], e[1] - w[1]) || 1;
      bathF = { x: e[0] + (e[0] - w[0]) / L * 3, z: e[1] + (e[1] - w[1]) / L * 3 };
    }
    return bathF;
  };
  const poolOpen = () => { const f = S.semTime / SEMESTER_SECONDS; return S.sem % 2 === 0 ? f < POOL.FALL_UNTIL : f >= POOL.SPRING_FROM; };
  let swimAt = null, swimMeter = false;
  function startPool() { const q = newQuest(POOL_QUEST, { swum: 0 }); S.quests.push(q); ui.toast('☀️ Pool Day', POOL_LINES.open, 'warn'); save(); return q; }
  function poolTick(p, ev) {
    const open = poolOpen();
    if (!('pool' in ev) && bonusOn(S.sem, 'pool') && S.started && open && ext.pools?.length) { ev.pool = Math.random() < POOL.CHANCE; if (ev.pool) startPool(); save(); }
    const q = openQ('pool');
    if (!q) { if (swimMeter) { meter(null); swimMeter = false; } swimAt = null; return; }
    if (!open) { ui.toast('Pool closed', POOL_LINES.closed); dropEvent(q); if (swimMeter) { meter(null); swimMeter = false; } return; }
    if (!player.st.swim) { swimAt = null; if (swimMeter) { meter(null); swimMeter = false; } return; }
    if (swimAt) q.swum = (q.swum || 0) + Math.min(1.5, Math.hypot(p.x - swimAt.x, p.z - swimAt.z)); // (a teleport doesn't count)
    swimAt = { x: p.x, z: p.z };
    if (q.swum >= POOL.SWIM) {
      meter(null); swimMeter = false;
      ui.toast('🏊 Pool Day', POOL_LINES.win, 'good'); progress((v) => v.id === q.id); return;
    }
    meter(`🏊 Swum ${Math.floor(q.swum)}/${POOL.SWIM} m`, q.swum / POOL.SWIM); swimMeter = true;
  }

  // ---- Terrapin's Turf Fishbowl Friday with James and Leeann: a roll for the win, the quest counts either way
  const TURF_WIN = 0.55;
  // X: punch James or Leeann if one is within reach (true when one was)
  const PUNCH_LINES = ['"Ow! What was that for?"', '"Hey! We were in the middle of a conversation!"', '"Okay, okay, I deserved that. No I did not!"', '"Is this about the fishbowl thing?"'];
  function punchFriend() {
    const tf = ext.turfFriends, st = player.st; if (!tf || st.rag || st.frozen || st.mode !== 'walk' || riding) return false;
    let best = null, bd = 2.6;
    for (const m of tf.people) { const d = Math.hypot(m.x - st.pos.x, m.z - st.pos.z); if (d < bd && m.state === 'stand') { bd = d; best = m; } }
    if (!best) return false;
    st.facing = Math.atan2(best.x - st.pos.x, best.z - st.pos.z);
    const down = tf.punch(best, st.pos.x, st.pos.z);
    ui.soundAt?.('punch', best.x, best.z, { ref: 8 });
    ui.toast(down ? `${best.name} goes down` : best.name, down ? pickLine([`${best.name} hits the patio. A few people clap. You are not proud.`, `${best.name} sits down hard and stares at you. Maybe go say sorry.`]) : pickLine(PUNCH_LINES), down ? 'bad' : 'warn');
    return true;
  }
  function turfFishbowl() {
    const q = openQ('turf');
    if (!q) { ui.toast('James and Leeann', pickLine(['"Fishbowl is Friday. Be here. We need a third straw."', 'Leeann waves her cup at you. James is arguing about the Big Ten.'])); return; }
    if (actCool > 0) { ui.toast('Fishbowl Friday', 'The bartender is still filling the bowl. Hang on.'); return; }
    actCool = 4;
    if (roll(TURF_WIN, 'Turf fishbowl')) {
      S.luck = Math.min(LUCK.CAP, S.luck + 1);
      ui.toast('Fishbowl finished', `Your table drains the bowl before anyone else's. James does a victory lap of the patio. +1 luck (luck ${S.luck}).`, 'good');
    } else ui.toast('Second place', pickLine(['The table next to you finishes theirs first. Leeann still buys a round.', 'James knocks a straw into the bowl and spends a minute fishing it out. Still a great night.']), 'warn');
    progress((v) => v.id === q.id);
  }

  // ---- SECU Stadium: locked except on game days (a football quest is open). On game days you scan in at the
  // student gate and must stay in the student section; run onto the field and you join the game, briefly.
  const RUSH = { TACKLE: 2.8, ESCORT: 6.5 }; // seconds into a field rush: the tackle, then security walks you back
  let rush = null; // { t, tackled }
  const gameDay = () => !!ext.events?.events?.secu?.on;
  function toSeat(text) {
    const s = lm.stands.secu.seat;
    player.teleport(s.x, s.z, s.ry); player.st.pos.y = s.y; player.cam.yaw = s.ry;
    if (text) ui.toast('Student section', text);
  }
  function studentGate() {
    if (!gameDay()) { ui.toast('SECU Stadium: locked', 'No game today. The gates open on game days (when you have a football quest).', 'warn'); return; }
    if (riding || player.st.mode !== 'walk') { park(); player.setMode('walk'); ui.setMode('walk'); }
    toSeat('You scan your ID and squeeze into the student section. It is LOUD. Stay for the game.');
  }
  function stadiumTick(p) {
    const sec = lm.stands.secu; if (!sec) return;
    if (rush) return; // the field rush runs every frame in update()
    if (Math.hypot(p.x - sec.cx, p.z - sec.cz) > 220 || !sec.inBowl(p.x, p.z)) return;
    const st = player.st;
    if (st.mode === 'jetpack' && !st.onGround) return; // flying over is fine
    if (!gameDay()) {
      const g = sec.gate; player.teleport(g.x, g.z);
      ui.toast('SECU Stadium: locked', 'Security finds you inside on a day with no game and walks you out.', 'bad');
      return;
    }
    const seatY = sec.st.at(p.x, p.z);
    if (sec.onField(p.x, p.z) && p.y < sec.base + 1.5 && st.onGround) { startRush(); return; }
    if (seatY != null && p.y < seatY - 1.5) { toSeat('An usher finds you under the stands and sends you back to your seat.'); return; }
    if (!sec.inStudent(p.x, p.z) && st.onGround) toSeat(pickLine(['An usher checks your ticket. "Student section is that way, bud."', 'Those are season-ticket seats. An usher walks you back to the student section.']));
  }
  function startRush() {
    rush = { t: 0, tackled: false };
    ext.events?.rushAt?.('secu', player.st.pos);
    ui.flash('rub');
    ui.toast('YOU RUSH THE FIELD', 'Somebody hands you the ball. The crowd loses its mind. RUN!', 'good');
    // joining the game counts as going to it
    const g = S.quests.find((q) => !q.done && questView(q).kind === 'game' && questView(q).at === 'secu');
    if (g) { ui.toast('Honorary walk-on', 'That counts as going to the game. Technically.', 'good'); progress((v) => v.id === g.id); }
  }
  function rushTick(dt) {
    rush.t += dt;
    if (!rush.tackled && rush.t >= RUSH.TACKLE) {
      rush.tackled = true; ext.events?.rushAt?.('secu', null);
      const f = player.st.facing;
      player.crash(Math.sin(f) * 7, 4.5, Math.cos(f) * 7, 2.2); // the linebacker gets you
      ui.toast('TACKLED', pickLine(['A linebacker hits you like a freight train. The ref throws a flag on you, personally.', 'You make it eleven yards. Not bad. The defense disagrees.']), 'bad');
    }
    if (rush.tackled && rush.t >= RUSH.ESCORT && !player.st.rag) {
      rush = null;
      toSeat('Security walks you back to the student section to a standing ovation.');
    }
  }

  // ---- Shuttle-UM: ride between stops
  let onBus = false;
  const TUITION_LUCK = 3;
  function board() {
    const bus = ext.shuttle?.st; if (!bus || !bus.waiting) return;
    ext.shuttle.ride(true); // this bus is yours until you get off
    onBus = true; if (riding) park(); player.setMode('walk'); ui.setMode('walk'); player.ch.root.visible = false;
    const q = openQ('board');
    if (q) {
      const others = ext.shuttle.stops.filter((s) => s !== bus.stop);
      const dest = others[Math.floor(Math.random() * others.length)];
      q.steps[1] = { title: `Ride the Shuttle-UM and get off at ${dest.name}`, kind: 'alight', dest: dest.name };
      progress((v) => v.id === q.id && v.kind === 'board');
    }
    ui.toast('🚌 Shuttle-UM', `You tap your ID and grab a seat. Next stop: ${bus.next.name}. E to get off at a stop.`);
  }
  // Hit by the Shuttle-UM: it always brakes for you, so you have to get in front of one at speed too late for it to
  // stop. The campus legend pays out once a semester.
  function busHit(hit) {
    if (player.st.rag || onBus) return;
    player.crash(Math.sin(hit.yaw) * hit.v * 1.1, 5.5, Math.cos(hit.yaw) * hit.v * 1.1, 2.4);
    if (S.tuitionSem === S.sem) { ui.toast('🚌 Shuttle-UM', 'Hit again. The legend only pays out once a semester.', 'warn'); return; }
    S.tuitionSem = S.sem; S.luck = Math.min(LUCK.CAP, S.luck + TUITION_LUCK);
    ui.glow('The legend is true', 'FREE TUITION');
    ui.toast('🚌 Hit by the Shuttle-UM', `Everyone knows the rule: get hit by a campus bus, get free tuition. The bursar disagrees, but Testudo is impressed. +${TUITION_LUCK} luck (luck ${S.luck}).`, 'good');
    save();
  }
  function leaveBus() {
    const bus = ext.shuttle?.st; if (!bus) return;
    if (!bus.waiting) { ui.toast('Shuttle-UM', `Wait for the next stop: ${bus.next.name}.`); return; }
    onBus = false; player.ch.root.visible = true; player.teleport(bus.stop.x, bus.stop.z); ext.shuttle.ride(false);
    const q = openQ('alight');
    if (q && questView(q).dest === bus.stop.name) { ui.toast('You made it', `${bus.stop.name}. Shuttle-UM: never early, never late (today).`, 'good'); progress((v) => v.id === q.id); }
    else ui.toast('Shuttle-UM', `You get off at ${bus.stop.name}.`);
  }
  // the squirrel has reached the first offering: it's gone, and now it's a chase
  function onSnatch() {
    const f = introSnatch; if (!f) return null;
    introSnatch = null; S.introDone = true;
    offeringGroups[f.ti].remove(f.mesh);
    for (let i = S.offerings.length - 1; i >= 0; i--) if (S.offerings[i][0] === f.ti && S.offerings[i][1] === f.kind) { S.offerings.splice(i, 1); break; }
    S.quests.push(newQuest(CHASE_QUEST, { offeringItem: f.kind }));
    ui.toast('SQUIRREL!', `A squirrel just grabbed ${ITEMS[f.kind].a} off the statue! Catch it for a bonus.`, 'bad');
    progress((v) => v.id === f.quest);
    save();
    return f.kind;
  }
  function rubbed(t) {
    if (!S.rubbed.includes(t.name)) { S.rubbed.push(t.name); ui.toast('Testudos rubbed', `${S.rubbed.length}/7`); }
    mp?.teamAdd('rubbed7', t.name);
    progress((q) => q.kind === 'rubbed7' && S.rubbed.length >= 7);
  }

  // the parked scooter or bike you're on (bikes and scooters must be found; the skateboard and jetpack are yours)
  let riding = null;
  function takeRide(s) {
    park();
    if (mp && !mp.ride(s)) return; // someone in the lobby is on it
    props.setRide(s); player.setMode(s.kind); player.st.facing = s.ry; riding = s; ui.setMode(s.kind);
  }
  function park() {
    if (!riding) return;
    const p = player.st.pos;
    const x = p.x + Math.sin(player.st.facing + 1.6) * 0.8, z = p.z + Math.cos(player.st.facing + 1.6) * 0.8;
    props.setRide(riding, x, z, player.st.facing);
    mp?.park(riding, x, z, player.st.facing);
    riding = null;
  }

  function checkStatues() { progress((q) => q.kind === 'statues' && S.statues.length >= q.n); }

  // a quest dealt from a pool: its own copy (steps included), not started
  function newQuest(q, extra = {}) { return { ...q, steps: q.steps?.map((s) => ({ ...s })), done: false, prog: 0, ...extra }; }
  // match(view) sees each open quest as it stands now (a multi-step quest as its current step). A match finishes a
  // one-step quest, or moves a multi-step one to its next step and finishes it after the last.
  function progress(match) {
    let any = false;
    for (const q of S.quests) {
      if (q.done || !match(questView(q))) continue;
      any = true;
      if (q.steps && q.prog < q.steps.length - 1) {
        q.prog++;
        ui.toast(`Step ${q.prog}/${q.steps.length} done`, `${q.title}. Next: ${q.steps[q.prog].title}`, 'good');
        if (mp && q.board) mp.step(q);
        continue;
      }
      if (mp && q.board && q.mpType === 'team') continue; // the lobby completes team quests (src/mp/session.js)
      q.done = true;
      ui.toast('Quest complete', q.title, 'good');
      if (mp) mp.done(q); // a race is claimed (or lost) by the lobby; bonus and curse quests score for you
    }
    if (any) { save(); if (!mp && S.quests.every((q) => q.done || q.event)) finishSemester(); } // bonus quests are optional; a lobby moves on together
    return any;
  }
  // add a step to the end of an open quest (a one-step quest becomes step 1 of 2)
  function addStep(q, step) {
    if (!q.steps) q.steps = [{ title: q.title, kind: q.kind, at: q.at }];
    q.steps.push({ ...step }); save();
  }

  // Signed in with a username: ask the server for this semester's ticket (once; it's kept in the save, so a
  // semester resumed after a reload still posts). Signed out, offline or past Senior Spring: no ticket, local board only.
  let ticketAsk = null;
  function ensureTicket() {
    if (mp || visiting) return; // lobby games go on the multiplayer board, from the room
    const uid = online.userId, sem = S.sem;
    if (S.ticket && S.ticket.user !== uid) { S.ticket = null; save(); } // someone else signed in on this computer
    if (!uid || !online.username || S.finished || sem >= 8 || S.ticket?.sem === sem || ticketAsk === `${uid}:${sem}`) return;
    ticketAsk = `${uid}:${sem}`;
    online.startSemester(sem).then((t) => {
      ticketAsk = null;
      if (t && S.sem === t.sem && online.userId === t.user && !S.finished) { S.ticket = t; save(); }
    });
  }
  online.onChange(() => ensureTicket());
  if (online.ready) ensureTicket(); // signed in before the game was built

  function finishSemester() {
    if (visiting) return;
    S.semTimes.push(Math.round(S.semTime));
    const was = S.sem;
    // every passed semester goes on that semester's leaderboard (extra semesters past Senior Spring don't): this
    // computer's always, and the global one when the semester was started signed in
    let place = '';
    if (was < 8) {
      const entry = { name: online.username || (() => { try { return localStorage.getItem('umdsim.name') || ''; } catch { return ''; } })(), slot: was, time: Math.round(S.semTime), date: new Date().toISOString().slice(0, 10) };
      const { saved, rank } = addScore(entry); S.lastBoard = { slot: was, id: saved.id };
      if (rank && !S.ticket) place = ` #${rank} on this computer's ${semName(was)} board.`;
      const ticket = S.ticket?.sem === was && S.ticket.user === online.userId ? S.ticket : null;
      S.ticket = null;
      if (ticket) {
        online.finishSemester(ticket, S.semTime).then((r) => {
          if (r.ok) ui.toast(r.data.improved ? `#${r.data.rank} worldwide` : `Best stays ${fmt(r.data.best)}`, `${semName(was)} global leaderboard${r.data.improved ? ' — new personal best!' : ` (#${r.data.rank}).`}`, 'good');
          else ui.toast('Not posted', `Your ${semName(was)} time couldn't go on the global leaderboard: ${r.message}`, 'warn');
        });
      }
    }
    S.sem++;
    if (S.sem >= S.required) return graduate();
    ui.toast('Finals passed!', `${semName(was)} done in ${fmt(S.semTime)}.${place}`, 'good');
    dealQuests();
  }
  function failSemester() {
    S.failedSems++; S.required++;
    ui.toast('Semester over', `You ran out of time in ${semName(S.sem)}. You'll have to repeat it. Graduation slips a semester.`, 'bad');
    S.semTimes.push(Math.round(S.semTime));
    dealQuests();
  }
  function graduate() {
    ui.setAttend(null);
    S.graduatedOn = new Date().toISOString().slice(0, 10);
    S.finished = true; save();
    ui.onGraduate();
    ui.toast(S.sem <= ON_TIME ? 'You graduated on time!' : 'You graduated!', 'Your semester times are on the leaderboard.', 'good');
  }
  function showGraduation() {
    const entry = { name: '', time: Math.max(0, Math.round(S.runTime) - (S.gradBonus || 0)), bonus: S.gradBonus || 0, semesters: S.sem, onTime: S.sem <= ON_TIME, date: S.graduatedOn, extra: S.sem - ON_TIME };
    ui.graduation(entry, S);
  }

  // ------------------------------------------------------------------ per-frame checks
  let tick = 0, lastPos = null;
  function update(dt, running) {
    if (!running || S.finished) return;
    const p = player.st.pos;
    if (!S.started && !mp && !visiting) { if (lastPos && Math.hypot(p.x - lastPos.x, p.z - lastPos.z) > 0.05) S.started = true; lastPos = p.clone(); }
    if (S.started) { S.runTime += dt; if (!mp) S.semTime += dt; } // a lobby's clock is set from the room every frame
    if (S.snack && (S.snack.t -= dt) <= 0) S.snack = null; // you ate it on the way
    if (settling && (settling.t -= dt) <= 0) settling = null; // set down: safe now
    if (introSnatch && !introSnatch.sent && (introSnatch.t -= dt) <= 0) {
      introSnatch.sent = true;
      // Even if a runner cannot spawn yet, the required offering still counts.
      if (!ext.squirrels?.spawnOfferingRunner(lm.testudos[introSnatch.ti])) onSnatch();
    }
    if (rush) rushTick(dt);
    if (tablers || (S.quests.some((q) => !q.done && (q.kind === 'gauntlet' || q.kind === 'fair')))) gauntletTick(dt);
    if (heist || openQ('heist')) heistTick(dt);
    if (vb || openQ('volley')) volleyTick(dt);
    if (brawl) brawlTick(dt);
    if (!mp && S.semTime > SEMESTER_SECONDS) failSemester();
    lm.mck?.tick(p, dt, ui);
    ext.rooms?.tick(player);
    pickups.update(dt, S.runTime);

    // ride distances
    const m = player.st.mode;
    if (S.rideDist[m] !== undefined && player.st.onGround) {
      S.rideDist[m] += player.st.speed * dt;
      progress((q) => q.kind === 'ride' && q.mode === m && S.rideDist[m] >= q.dist);
    }
    tick += dt;
    if (tick < 0.25) return;
    const t4 = tick; tick = 0;

    // visits
    progress((q) => { if (q.kind !== 'visit') return false; const s = spot(q.at); return s && Math.hypot(p.x - s.x, p.z - s.z) < (q.r || s.r); });
    // found statues by walking up to them, too
    for (const t of lm.testudos) if (!S.statues.includes(t.name) && Math.hypot(p.x - t.x, p.z - t.z) < 6) { S.statues.push(t.name); ui.toast('Testudo found', `${t.name} (${S.statues.length}/7)`); checkStatues(); save(); }
    // fly over McKeldin
    progress((q) => { if (q.kind !== 'fly') return false; const s = col.solidAt(p.x, p.z); return !!s && s.id === L.mckeldin?.id && p.y > s.top + 4; });
    // the fountain
    const f = lm.fountain;
    if (f) {
      const dx = p.x - f.cx, dz = p.z - f.cz, u = dx * f.lx + dz * f.lz, v = -dx * f.lz + dz * f.lx;
      const t = Math.abs(u) < f.len / 2 && Math.abs(v) < f.wid / 2 ? f.tierAt(u) : null; // which basin you're over
      const inPool = !!t && p.y < t.waterY + 0.4;
      if (inPool && !player.st.inWater) { const m = (t.u0 + t.u1) / 2; ui.splash({ x: p.x, y: t.waterY, z: p.z, area: { x: f.cx + f.lx * m, z: f.cz + f.lz * m, ax: f.lx, az: f.lz, hu: (t.u1 - t.u0) / 2, hv: f.wid / 2 } }); ui.toast('SPLASH', 'You jumped in the McKeldin fountain.', '', { key: 'splash-fountain' }); progress((q) => q.kind === 'fountain'); }
      player.st.inWater = inPool;
    }
    // games: be in the stands or on the field while a game quest is active
    const g = S.quests.map(questView).find((q) => q.kind === 'game' && !q.done);
    if (g) {
      const s = lm.stands[g.at];
      const inside = s && (s.st.at(p.x, p.z) != null || Math.hypot(p.x - s.cx, p.z - s.cz) < 55);
      if (inside) { attend += t4; ui.setAttend(g, Math.min(1, attend / g.secs)); if (attend >= g.secs) { attend = 0; progress((q) => q.id === g.id); ui.setAttend(null); } }
      else if (attend > 0) { ui.setAttend(null); attend = 0; }
    }
    questTick(p, t4);
    eventsTick(p, t4);
    stadiumTick(p);
    // the Circle of Failure
    const c = lm.circle;
    if (c) {
      // only feet on the black seal curse you (flying or jumping over the middle doesn't); feet on the brick roundel
      // around it fail the dare
      const flat = Math.hypot(p.x - c.x, p.z - c.z), up = p.y - (c.y ?? 0), d = Math.hypot(flat, Math.max(0, up));
      const onIt = flat < CIRCLE_SEAL && up < CIRCLE_FEET, onBricks = flat < DARE_IN && up < CIRCLE_FEET;
      if (onIt && S.cursedSem !== S.sem && S.offersSem >= SHIELD_OFFERINGS && S.shieldSem !== S.sem) {
        // 3+ offerings this semester: Testudo takes the hit for you, once (and it costs a blessing if you have one)
        S.shieldSem = S.sem; S.cursedSem = S.sem; S.blessing = Math.max(0, S.blessing - 1);
        ui.flash('rub');
        ui.toast('Testudo shields you', `Your ${S.offersSem} offerings paid off: the Circle of Failure can't touch you this time. Don't push it.`, 'good');
        save();
      } else if (onIt && S.cursedSem !== S.sem) {
        // the curse (with fewer than 3 offerings this semester, or the shield already used)
        S.cursedSem = S.sem;
        if (mp) mp.curse('mid'); else { S.required++; S.cursed++; }
        ui.toast('You stepped in the Circle of Failure', mp ? `${POINTS.CIRCLE_MID} points, a curse quest and construction on campus.` : 'You will not graduate on time. One extra semester added.', 'bad');
        ui.flash('curse');
        addCurseQuest(); spawnObstacles(3);
        save();
      }
      if (onBricks && dare && dare.on) { dare.on = false; ui.toast('Dare failed', 'You stepped on the Circle. Start the lap again, off the bricks.', 'bad'); }
      ui.setCircleWarning(d < 12 ? 1 - d / 12 : 0);
    }
  }
  // checks for the new quests, a few times a second (t: seconds since the last check)
  function questTick(p, t) {
    if (waitShown > 0 && (waitShown -= t) <= 0) { waitShown = 0; ui.setMeter(null); }
    jumpCool = Math.max(0, jumpCool - t);
    actCool = Math.max(0, actCool - t); fightCool = Math.max(0, fightCool - t); thiefCool = Math.max(0, thiefCool - t); goalWindow = Math.max(0, goalWindow - t);
    const mode = player.st.mode;
    beachTick(p);
    doorTick(p);
    // midnight in the fountain (needs the running clock)
    const f = lm.fountain;
    if (f && player.st.inWater && !game.clockHeld) { const h = hourAt(S.semTime); if (h < 1 / 6) progress((q) => q.kind === 'midnight'); }
    // the Circle dare: laps around the middle, on foot, between DARE_IN and DARE_OUT metres (buildings crowd the Circle,
    // so a lap needs the wide band: see circle-guide.js, whose glowing student walks one)
    const dq = openQ('dare'), c = lm.circle;
    if (dq && c) {
      const d = Math.hypot(p.x - c.x, p.z - c.z), a = Math.atan2(p.z - c.z, p.x - c.x);
      if (d >= DARE_IN && d < DARE_OUT && mode === 'walk') {
        if (!dare || !dare.on) dare = { on: true, a, sum: 0 };
        else { let da = a - dare.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; dare.sum += da; dare.a = a; }
        if (Math.abs(dare.sum) >= Math.PI * 2 * (dq.laps || 1)) { dare = null; ui.toast('Dare complete', 'You circled the Circle of Failure and it never got you.', 'good'); progress((v) => v.id === dq.id); }
      } else if (dare && dare.on && (d >= DARE_OUT || mode !== 'walk')) { dare.on = false; if (mode !== 'walk') ui.toast('Dare reset', 'It has to be on foot.', 'warn'); }
    }
    // squirrel thief: the squirrels come for your bag while the quest is open
    const tq = openQ('thief');
    if (tq?.scripted) {
      // Older saves may have already finished every required quest.
      if (!mp && S.quests.every((q) => q.done || q.event)) { finishSemester(); return; }
      if (!ext.squirrels?.offeringRunner) {
        const statue = lm.testudos.find((t) => t.name.includes('McKeldin'));
        if (statue) ext.squirrels?.spawnOfferingRunner(statue, tq.offeringItem || 'flower');
      }
    }
    game.thiefWanted = !!tq && !tq.scripted && S.inv.length > 0 && thiefCool <= 0;
    game.thiefSpeed = tq?.speed || 4.4;
    // fight: a squirrel steps into your path now and then while you walk
    const fq = openQ('fight'), sq = ext.squirrels;
    if (blocker && !brawl && (!fq || Math.hypot(p.x - blocker.x, p.z - blocker.z) > 60)) { sq?.release(blocker); blocker = null; fightCool = fightWait(); } // walked off: it sulks for a while
    if (fq && !blocker && sq && fightCool <= 0 && mode === 'walk' && player.st.speed > 1 && player.st.onGround && !ext.rooms?.at(p) && !lm.mck?.inside(p)) {
      const bx = p.x + Math.sin(player.st.facing) * 6, bz = p.z + Math.cos(player.st.facing) * 6;
      if (!col.solidAt(bx, bz) && Math.abs(col.groundAt(bx, bz, p.y + 1) - p.y) < 1) {
        blocker = sq.spawnBlocker(bx, bz);
        if (blocker) { ui.toast('A squirrel blocks your way', 'It rears up and stares. It wants to fight. Press E.', 'warn'); fightCool = fightWait(); }
        else fightCool = 5;
      } else fightCool = 5; // no room right here: look again in a few seconds
    }
    // tour: scatter it on an e-scooter; a third hit in one semester gets your scooter impounded
    if (ext.tour && riding && riding.kind === 'scooter' && ext.tour.hit(p.x, p.z, player.st.speed)) {
      S.tourHits++;
      ui.toast('STRIKE', pickLine(['The tour scatters like bowling pins. The guide keeps walking backwards, unbothered.', 'Visitors everywhere. "And to your left... a student on a scooter."', 'Everyone bounces. Nobody is hurt. The guide adds you to the script.']), 'good');
      progress((q) => q.kind === 'tour');
      mp?.tourHit(p.x, p.z);
      if (S.tourHits >= 3) {
        S.impoundSem = S.sem; park(); player.setMode('walk'); ui.setMode('walk');
        ui.toast('Scooter impounded', 'Three tour groups in one semester. No e-scooters for you until next semester.', 'bad');
      } else if (S.tourHits === 2) ui.toast('Warning', 'One more tour group this semester and your scooter gets impounded.', 'warn');
      save();
    }
    // ice cream melting (and gone if you wipe out). Reloaded mid-delivery: that one melted while you were away.
    const dq2 = openQ('deliver');
    if (dq2 && !dairy) { dq2.prog = 0; ui.toast('Ice cream lost', 'It melted while you were away. Buy another one at Stamp.', 'bad'); save(); }
    if (dairy) {
      dairy.t -= t; ui.setMeter(`🍦 Ice cream melting: ${Math.max(0, Math.ceil(dairy.t))} s`, Math.max(0, dairy.t / dairy.max), 'ice'); // its own bar, above the quest meter
      if (player.st.rag) dropIceCream('You wiped out. The ice cream is on the sidewalk now. Buy another one at Stamp.');
      else if (dairy.t <= 0) dropIceCream('It melted all over your hand. Buy another one at Stamp.');
      else if (!openQ('deliver')) { dairy = null; friend.visible = false; ui.setMeter(null, 0, 'ice'); }
    }
    // the crossword: today's paper is stacked by McKeldin's doors (no bag space needed, so it can't get stuck), and
    // getting close to the answer says so once, with the star on the door
    if (openQ('clue') && (lm.mck?.inside(p) || (lm.mckeldinDoor && Math.hypot(p.x - lm.mckeldinDoor.x, p.z - lm.mckeldinDoor.z) < 6))) {
      ui.toast("📰 Today's Diamondback", 'A stack of papers sits by the McKeldin doors. You grab one and flip to the crossword.');
      readPaper();
    }
    const aq = openQ('answer');
    if (aq) {
      const v = questView(aq), t = v.at && answerTarget(v.at, p);
      if (t && aq.near !== v.at) { aq.near = v.at; ui.toast('📰 This is the place', `${t.it.name}. The star on your map marks the door: ${t.it.room ? 'press E there to solve the crossword and go in' : 'walk up to it (or press E) to solve the crossword'}.`, 'good'); save(); }
    }
    // library crawl: walk into each; after midnight the libraries are closed
    const cq = openQ('crawl');
    if (cq) {
      if (!ext.rooms?.at(p) && (lm.mck?.inside(p) || (lm.mckeldinDoor && Math.hypot(p.x - lm.mckeldinDoor.x, p.z - lm.mckeldinDoor.z) < 8))) crawlVisit('McKeldin');
      const hb = lm.interact.find((i) => i.key === 'hornbake') || hornbake, cl = lm.interact.find((i) => i.key === 'clarice') || spot('clarice');
      if (hb && !hb.room && Math.hypot(p.x - hb.x, p.z - hb.z) < (hb.r ? 6 : 35)) crawlVisit('Hornbake');
      if (cl && !cl.room && Math.hypot(p.x - cl.x, p.z - cl.z) < 12) crawlVisit('Michelle Smith');
      const h = hourAt(S.semTime);
      if (!cq.done && h < CLOCK.START && !game.clockHeld) {
        S.luck = Math.max(0, S.luck - 1);
        ui.toast('Libraries closed', `It's past midnight and you only made it to ${cq.libs.length}/3. Your advisor lets it slide, but it costs you 1 luck.`, 'bad');
        progress((v) => v.id === cq.id);
      }
    }
    // the Huey: find it from the clue, then (E) start it. Tailgaters show up on football days.
    if (ext.huey && Math.hypot(p.x - ext.huey.x, p.z - ext.huey.z) < 18 && openQ('hueyfind')) { ui.toast('Found it', 'A black UH-1H Huey, right where the rumor said. The windows are smashed but the switches are all there.', 'good'); progress((q) => q.kind === 'hueyfind'); }
  }
  // the events module tells us when someone scores
  function onScore(key, team) {
    const stand = lm.stands[key]; if (stand) { ui.soundAt?.('whistle', stand.cx, stand.cz, { ref: 40, range: 300 }); ui.soundAt?.('cheer', stand.cx, stand.cz, { ref: 40, range: 300 }); }
    if (key !== 'ludwig' || team !== 0) return;
    const p = player.st.pos;
    if (openQ('turtle') && atLudwig(p.x, p.z)) { goalWindow = 3.5; ui.toast('GOAL! TERPS SCORE!', 'NOW! Press E!', 'good'); }
  }
  function addCurseQuest() {
    const options = CURSE_QUESTS.filter((q) => !S.quests.some((x) => x.id === q.id));
    const q = options[Math.floor(Math.random() * options.length)] || CURSE_QUESTS[0];
    S.quests.push(newQuest(q, { id: q.id + '-' + S.sem + '-' + S.quests.length, curse: true }));
  }

  // what the prompt shows: the nearest thing to use with E (parked bikes and e-scooters included)
  function hint(px, pz) {
    const st = player.st;
    if (st.rag || st.frozen) return null;
    if (riding) return { type: 'dismount', label: riding.kind === 'bike' ? 'Get off the bike' : 'Park the e-scooter' };
    const nearby = nearestInteract(px, pz);
    if (nearby) return nearby;
    if (st.mode === 'skate') return { type: 'dismount', label: 'Pick up skateboard' };
    if (st.mode === 'walk' && st.onGround) return { type: 'skate', label: 'Ride skateboard' };
    return null;
  }
  function nearestTarget(options, eligible = () => true) {
    const p = player.st.pos;
    let best = null, bestD = Infinity;
    for (const s of options || []) {
      if (!eligible(s)) continue;
      const d = (s.x - p.x) ** 2 + (s.z - p.z) ** 2;
      if (d < bestD) { best = s; bestD = d; }
    }
    return best;
  }

  const mallEnd = (far, across = 0) => {
    if (!mallFrame) return lm.mckeldinDoor;
    const [x, z] = mallFrame.xz(far ? mallFrame.u1 - 10 : mallFrame.u0 + 10, across);
    return { x, z };
  };
  // Distance rides and walking encounters can progress anywhere. Give them a walkable
  // stretch along the Mall, switching ends only when the player reaches a waypoint.
  const routeEnds = new WeakMap();
  function mallRoute(q) {
    let far = routeEnds.get(q) ?? true;
    let end = mallEnd(far, 20);
    if (end && Math.hypot(player.st.pos.x - end.x, player.st.pos.z - end.z) < 6) {
      far = !far;
      routeEnds.set(q, far);
      end = mallEnd(far, 20);
    }
    return end;
  }

  function questDestination(q, room, original) {
    const p = player.st.pos;
    const mckSpot = (role) => lm.mck?.spots.find((s) => s.role === role);
    const inLibrary = () => !room && lm.mck?.inside(p);
    const pickup = () => inLibrary() ? mckSpot('shelf') : nearestTarget(pickups.list, (s) => s.away <= 0) || lm.mckeldinDoor;
    const indoor = (s) => s && { x: s.x, z: s.z, y: room.y0 };
    const statue = () => nearestTarget(lm.testudos, (t) => !q.statue || t.name.includes(q.statue));

    switch (q.kind) {
      case 'pickfirst': return pickup();
      case 'clue': return spot(q.at);
      case 'answer': return q.at && answerTarget(q.at, p);
      case 'henson': return ext.henson?.seat;
      case 'hueyfind': return ext.huey;
      case 'hueystart': return ext.huey?.door;
      case 'fair': return nearestTarget(tablers?.list, (t) => !t.joined) || mallEnd(false);
      case 'fight': return blocker || mallRoute(original);
      case 'thief': {
        const sq = ext.squirrels;
        if (q.scripted) return sq?.offeringRunner || lm.testudos.find((t) => t.name.includes('McKeldin'));
        const thief = sq?.list.find((s) => s.mode === 'grab' || (s.mode === 'thief' && s.item !== 'sock'));
        if (thief) return thief;
        if (!S.inv.length) return pickup();
        return nearestTarget(sq?.list, (s) => ['forage', 'roam', 'stare', 'creep'].includes(s.mode)) || mallRoute(original);
      }
      case 'board': return nearestTarget(ext.shuttle?.stops);
      case 'alight': return ext.shuttle?.stops.find((s) => s.name === q.dest);
      case 'deliver': return friend.visible ? friend.position : spot('stamp');
      case 'crawl': {
        const next = LIBS.find((l) => !q.libs.includes(l));
        if ((room?.key === 'hornbake' && !q.libs.includes('Hornbake')) || (room?.key === 'clarice' && !q.libs.includes('Michelle Smith'))) return indoor(room.spots.find((s) => s.role === 'library'));
        if (next === 'McKeldin') return lm.mckeldinDoor;
        return next === 'Hornbake' ? spot('hornbake') || hornbake : spot('clarice');
      }
      case 'fly': {
        const b = L.mckeldin;
        if (!b) return null;
        const x = b.x / 10, z = b.z / 10;
        return { x, z, y: (col.solidAt(x, z)?.top ?? height(x, z)) + 5 };
      }
      case 'game': {
        const sec = lm.stands.secu;
        if (q.at === 'secu' && sec) return sec.inBowl(p.x, p.z) ? sec.seat : sec.gate;
        return spot(q.at);
      }
      case 'fountain':
      case 'midnight': {
        const f = lm.fountain;
        return f && { x: f.cx, z: f.cz, y: f.tierAt(0).waterY };
      }
      case 'dare': {
        const c = lm.circle;
        if (!c) return null;
        return { x: c.x, z: c.z, y: c.y }; // the exclamation mark floats over the Circle itself
      }
      case 'turtle': return spot('ludwig');
      case 'tour': return ext.tour?.guide;
      case 'gauntlet': return mallEnd(false);
      case 'gauntrun': return mallEnd(true);
      case 'fire': return { x: q.ax, z: q.az };
      case 'archgo':
      case 'archwalk': {
        archF ??= arch();
        if (!archF) return null;
        const [x, z] = archF.xz(q.kind === 'archwalk' && q.arch ? archF.len + BEACH.OUT + 1 : -4);
        return { x, z };
      }
      case 'volley': {
        const c = court();
        if (vb?.playing) return vb.phase === 'in' ? vb.to : { x: c.cx, z: c.cz + 5, y: c.top };
        return c && volleyJoin(c);
      }
      case 'pool': {
        const entrance = bathhouse(), pool = ext.pools?.find((s) => s.inside) || ext.pools?.[0];
        if (!pool) return entrance;
        const [x0, z0, x1, z1] = pool.bb;
        const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
        return !entrance || Math.hypot(p.x - x, p.z - z) < 55 ? { x, z, y: pool.waterY } : entrance;
      }
      case 'laundry': {
        if (!room || room.key !== HOME || !q.dorm?.home) return q.dorm;
        const [u0, v0, u1, v1] = room.def.laundry.zone;
        return indoor({ x: room.X((u0 + u1) / 2), z: room.Z((v0 + v1) / 2) });
      }
      case 'laundrypick': {
        if (room?.key === HOME && q.dorm?.home) {
          return indoor(nearestTarget(q.pieces, (s) => s.in && !s.got) || room.exit);
        }
        if (q.pieces?.some((s) => s.in && !s.got)) return q.dorm;
        return sockThief() || nearestTarget(q.pieces, (s) => !s.got);
      }
      case 'heist': {
        if (!heist || (heist.room && heist.room !== room)) return spot('y');
        if (q.got?.cookie && q.got?.fruit) {
          if (room) return indoor(room.exit);
          const d = HEIST.ESCAPE + 2;
          return { x: heist.door.x + Math.sin(heist.base) * d, z: heist.door.z + Math.cos(heist.base) * d };
        }
        return { x: heist.sx, z: heist.sz, y: heist.cookie.position.y };
      }
      case 'snow': return nearestTarget(q.kiosks, (s) => !s.done);
      case 'turf': return ext.turfFriends;
      case 'chipotle': return chipotleDoor();
      case 'trivia': return lm.mckeldinDoor;
      case 'rubbed7': {
        const have = q.mpType === 'team' ? mp?.teamHave?.(q.id) || [] : S.rubbed;
        return nearestTarget(lm.testudos, (s) => !have.includes(s.name));
      }
      case 'statues': return nearestTarget(lm.testudos, (s) => !S.statues.includes(s.name));
      case 'offer': return S.inv.length || S.snack || introSnatch ? statue() : pickup();
      case 'rub':
      case 'shrine': return statue();
      case 'ride': {
        if (player.st.mode !== q.mode && q.mode !== 'skate') {
          const ride = nearestTarget(q.mode === 'bike' ? props.bikes : props.scooters, (s) => !s.taken);
          if (ride) return ride;
        }
        return mallRoute(original);
      }
      case 'interact':
      case 'retake':
      case 'beg':
      case 'buy':
      case 'waitlist':
      case 'panic': {
        if (room?.def?.building === q.at && q.at) return indoor(room.spots.find((s) => s.toFloor === q.at));
        if (!room || room.key !== q.at) return spot(q.at);
        const role = indoorRole(q, room);
        return indoor(nearestTarget(room.spots, (s) => s.role === role)) || spot(q.at);
      }
      default:
        return spot(q.at);
    }
  }

  function questTargets() {
    const targets = [], room = ext.rooms?.at(player.st.pos);
    for (const original of S.quests) {
      if (original.done) continue;
      const q = questView(original), s = questDestination(q, room, original);
      if (s && Number.isFinite(s.x) && Number.isFinite(s.z)) targets.push({ q, x: s.x, z: s.z, y: s.y ?? s.door?.y ?? height(s.x, s.z) });
    }
    return targets;
  }
  function reset() { localStorage.removeItem('umdsim.run'); S = fresh(); for (const g of offeringGroups) g.clear(); dealQuests(); }

  // ------------------------------------------------------------------ multiplayer (src/mp/session.js drives these)
  // everything a quest leaves lying around (meshes, meters, a squirrel blocking your way, the bus), put away
  function tidy() {
    if (ext.rooms?.current) ext.rooms.leave(player);
    if (riding) park();
    if (onBus) { onBus = false; player.ch.root.visible = true; ext.shuttle?.ride(false); }
    if (ext.rooms?.current) leaveRoom(); // back outside a building you'd walked into
    if (blocker) { ext.squirrels?.release(blocker); blocker = null; }
    introSnatch = null; brawl = null; rush = null; dare = null; settling = null; player.st.frozen = false;
    dairy = null; friend.visible = false; laundryMeshes(null); clearTablers(); clearHeist(); clearVolley(); endEvents();
    attend = 0; ui.setAttend(null); ui.setMeter(null); ui.setMeter(null, 0, 'ice'); waitShown = 0;
  }
  // the map's Return to McKeldin: off your ride and the bus, out of any building (main.js then puts you at the start)
  function leaveAll() {
    if (riding) park();
    if (onBus) { onBus = false; player.ch.root.visible = true; ext.shuttle?.ride(false); }
    if (ext.rooms?.current) leaveRoom();
  }
  // into a lobby: a separate run (your solo save stays as it was). saved: this lobby's run from before a reload
  function enterMP(session, saved) {
    tidy(); mp = session;
    for (const g of offeringGroups) g.clear();
    clearObstacles();
    S = Object.assign(fresh(), { introDone: true, required: 1 }, saved?.v === 1 ? saved : {});
    updateSavedLocations(S);
    S.started = false; S.finished = false;
    if (S.obstacles) spawnObstacles(Math.min(6, S.obstacles));
    return S;
  }
  // back to solo: your saved run, as you left it
  function leaveMP() {
    if (!mp) return;
    tidy(); mp = null;
    for (const g of offeringGroups) g.clear();
    clearObstacles();
    S = load() || fresh();
    for (const [ti, kind] of S.offerings) if (lm.testudos[ti]) placeOffering(ti, kind, true);
    if (!S.quests.length) dealQuests(); else if (S.obstacles) spawnObstacles(Math.min(6, S.obstacles));
  }
  // the lobby's semester and board (entries: { id, type, filler, need }); a reload mid-semester keeps your progress
  function mpSemester(sem, sems, board, running) {
    const known = board.filter((e) => QUEST_BY_ID.has(e.id)); // (a quest this version doesn't have: the session warns)
    const same = S.sem === sem && S.quests.filter((q) => q.board).map((q) => q.id).join() === known.map((e) => e.id).join();
    S.required = sems; S.started = running;
    if (same) return false;
    attend = 0; ui.setAttend(null); endEvents(); clearObstacles();
    S.sem = sem;
    S.quests = known.map((e) => Object.assign(setupQuest(newQuest(QUEST_BY_ID.get(e.id))), { board: true, mpType: e.type, filler: !!e.filler, need: e.need }));
    S.ev = {}; S.evSem = sem; S.semTime = 0; S.rubsSem = 0; S.luck = Math.min(S.luck, LUCK.CARRY);
    S.rideDist = { scooter: 0, bike: 0, skate: 0 }; S.tourHits = 0; S.offersSem = 0; S.obstacles = 0;
    ui.showQuests?.(); save();
    return true;
  }
  // the waiting room (a new lobby, or Play again after the results): no quests, the clock held at 8 AM
  function mpLobby(sems) {
    attend = 0; ui.setAttend(null); endEvents(); clearObstacles();
    Object.assign(S, { quests: [], started: false, semTime: 0, sem: 0, required: sems, obstacles: 0, ev: {}, evSem: -1 });
    save();
  }
  // the room says this quest is over for you (a rival claimed the race, or the team finished it)
  function mpClose(q, why) {
    if (!q) return;
    q.done = true; Object.assign(q, why);
    save();
  }
  // the room gave the bike you grabbed to someone else first
  function mpLoseRide(s) {
    if (riding !== s) return;
    riding = null; player.setMode('walk'); ui.setMode('walk');
  }

  // debug handles (agent / testing)
  const debug = {
    complete: () => { for (const q of S.quests) q.done = true; finishSemester(); }, punchFriend: () => punchFriend(), state: () => S, circle: () => { player.teleport(lm.circle.x, lm.circle.z); },
    hour: (h) => { S.semTime = semTimeAt(h); return hourAt(S.semTime); }, // jumps the semester clock: the day is the semester
    give: (id) => give(id), luck: (n) => { S.luck = n; save(); return S.luck; }, rubs: (n) => { S.rubsSem = n; save(); return n; },
    bless: (n) => { S.blessing = n; save(); return n; }, slots: (n) => { S.slots = n; save(); return n; },
    forceRoll: (ok) => { forced = ok === undefined || ok === null ? null : !!ok; return forced; }, roll: (base, label) => roll(base, label),
    step: (id) => progress((q) => !id || q.id === id), // complete one step of a quest (or of every open quest)
    dorms: () => dormList().map((d) => ({ n: d.n, door: d.door })),
    pickups: () => pickups.list.map((p) => ({ item: p.item, x: +p.x.toFixed(1), z: +p.z.toFixed(1), away: p.away })),
    // deal a quest by id (any pool, the curse list or the trivia final) into this semester
    quest: (id) => { const all = [...POOLS.flat(), ...CURSE_QUESTS, TRIVIA_QUEST]; const q = all.find((x) => x.id === id); if (!q) return null; const n = setupQuest(newQuest(q, { id: q.id + '-dbg' + S.quests.length })); S.quests.push(n); save(); return n; },
    goal: () => onScore('ludwig', 0), riddle: () => questView(openQ('answer') || {}).at, cool: () => { actCool = 0; fightCool = 0; thiefCool = 0; },
    blocker: () => blocker && { x: blocker.x, z: blocker.z }, dare: () => dare && { ...dare },
    volley: () => vb && { playing: vb.playing, us: vb.us, them: vb.them, phase: vb.phase, t: vb.t, T: vb.T, to: vb.to && { x: vb.to.x, z: vb.to.z } }, court: () => { const c = court(); return c && { cx: c.cx, cz: c.cz, top: c.top, join: volleyJoin(c) }; },
    arch: () => { archF ??= arch(); return archF && { ax: archF.ax, az: archF.az, len: archF.len }; }, bathhouse,
    // start a bonus quest now, whatever the clock or calendar says
    event: (k) => { S.evSem = S.sem; S.ev[k] = true; if (k === 'shrine') { const q = newQuest(SHRINE_QUEST); S.quests.push(q); return q; } if (k === 'snow') return startSnow(player.st.pos); if (k === 'pool') return startPool(); if (k === 'panic') { const q = newQuest(PANIC_QUEST); S.quests.push(q); return q; } if (k === 'fire') { const p = player.st.pos, d = dormList().sort((a, b) => ringDist(a.r, p.x, p.z) - ringDist(b.r, p.x, p.z))[0]; return d ? startFire(d, p) : null; } return k === 'am8' ? startAm8(player.st.pos) : null; },
  };
  const game = {
    get S() { return S; }, get dareOpen() { return !!openQ('dare'); }, update, interact, takeRide, rideNearest, park, hint, punchFriend, questTargets, semName, yearOf, reset, save, showGraduation, debug,
    get flyerCall() {
      return tablers?.speaker && { position: tablers.speaker, text: tablers.line };
    },
    roll, give, has, takeItem, eat, refresh, addStep, progress, pickups, onScore,
    attach(o) { Object.assign(ext, o); },
    get onBus() { return onBus; }, leaveBus, busHit, leaveAll,
    get busPrompt() { const b = ext.shuttle?.st; return b ? (b.waiting ? { label: `Get off at ${b.stop.name}` } : { label: `Next stop: ${b.next.name}`, key: '…' }) : null; },
    get turtleOpen() { return !!openQ('turtle'); },
    get hour() { return hourAt(S.semTime); },
    clockHeld: false, // true while "Hold morning" is on: quests marked timed need the running clock
    get riding() { return riding; },
    get mp() { return mp; },
    enterMP, leaveMP, mpLobby, mpSemester, mpClose, mpLoseRide, placeOffering,
    mpLine: null, // (quest) -> a line under a board quest in the list: who's ahead, who got it (set by the session)
    set onRub(f) { onRub = f; },
    get snack() { return S.snack || null; },
    set onOffer(f) { onOffer = f; },
    get freshOffering() { return settling; },
    takeOffering() {
      if (!settling) return null;
      const f = settling; settling = null;
      offeringGroups[f.ti].remove(f.mesh);
      for (let i = S.offerings.length - 1; i >= 0; i--) if (S.offerings[i][0] === f.ti && S.offerings[i][1] === f.kind) { S.offerings.splice(i, 1); break; }
      S.blessing = Math.max(0, S.blessing - 1); // Testudo never got it
      S.offersSem = Math.max(0, S.offersSem - 1); // and it doesn't count toward the shield
      S.squirrelThefts = (S.squirrelThefts || 0) + 1; save();
      return ITEMS[itemId(f.kind)].a;
    },
    // the squirrel thief: takes a random item, you can win it back by catching the squirrel
    thiefWanted: false, thiefSpeed: 4.4, onSnatch,
    stealItem() { if (!S.inv.length) return null; const id = takeItem(S.inv[Math.floor(Math.random() * S.inv.length)]); ui.toast('Squirrel thief!', `A squirrel grabbed ${ITEMS[id].a} and ran. Chase it down!`, 'bad'); return id; },
    recoverItem(id, offering = false) {
      if (!offering && id === 'sock' && laundry) return laundrySock(true);
      const fits = S.inv.length < S.slots;
      if (fits) S.inv.push(id);
      if (offering) {
        ui.showCatch(fits ? `You caught the squirrel and retrieved ${ITEMS[id].a}!` : 'You caught the squirrel! Your bag is full.');
      } else {
        ui.toast('Got it back', `You tackle-hug the air and come up with ${ITEMS[id].a}. The squirrel is furious.`, 'good');
      }
      progress((q) => q.kind === 'thief' && !!q.scripted === offering);
      save();
    },
    thiefEscaped(id) { if (id === 'sock' && laundry) return laundrySock(false); thiefCool = 45; const tq = openQ('thief'); if (tq) tq.escaped = true; ui.toast('It got away', `The squirrel is up a tree with ${ITEMS[id].a}. Another one will try soon.`, 'bad'); save(); },
    stealSnack() { const s = S.snack; if (!s) return null; S.snack = null; S.squirrelThefts = (S.squirrelThefts || 0) + 1; save(); return s.name; },
  };
  // Restore the semester after quest handlers and their event state are initialized.
  for (const [ti, kind] of S.offerings) if (lm.testudos[ti]) placeOffering(ti, kind, true);
  if (!S.quests.length) dealQuests();
  else if (S.obstacles) spawnObstacles(Math.min(6, S.obstacles));
  return game;
}

export const fmt = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
