// Game rules: 4 years x 2 semesters, year-specific quests, Testudo, the fountain, game days,
// the Circle of Failure, and the run timer that feeds the leaderboard.
import * as THREE from 'three';
import { Kit } from './kit.js';
import { ITEMS, itemId, itemMesh, makePickups } from './items.js';

export const SEMESTER_SECONDS = 12 * 60; // real seconds per semester (14 game weeks, played as one long day)
export const ON_TIME = 8;

// one day per semester: the clock runs 8:00 AM -> 2:00 AM over the semester's real minutes
export const CLOCK = { START: 8, SPAN: 18 };
export const hourAt = (semTime) => (CLOCK.START + CLOCK.SPAN * Math.min(1, Math.max(0, semTime / SEMESTER_SECONDS))) % 24;
export const semTimeAt = (h) => { let x = h < CLOCK.START ? h + 24 : h; x = Math.min(CLOCK.START + CLOCK.SPAN - 0.01, x); return ((x - CLOCK.START) / CLOCK.SPAN) * SEMESTER_SECONDS; };

// luck and rolls. Each luck point is +3%, capped at 10 (+30%); only 1 point carries into the next semester.
// Each of Testudo's blessings (max 2) adds +5% more, and a failed roll spends one blessing on a reroll.
export const LUCK = { PER: 0.03, CAP: 10, CARRY: 1, BLESS: 0.05, MAX_BLESS: 2, MAX_CHANCE: 0.95, RUB_LUCK: 3, RUB_MAX: 10, SLOTS: 4 };
export const rollChance = (base, luck, blessing) => Math.min(LUCK.MAX_CHANCE, Math.max(0, base + Math.min(luck, LUCK.CAP) * LUCK.PER + Math.min(blessing, LUCK.MAX_BLESS) * LUCK.BLESS));
// what the n-th nose rub of the semester (1-based, shared by all seven statues) does
export const rubResult = (n) => (n <= LUCK.RUB_LUCK ? 'luck' : n <= LUCK.RUB_MAX ? 'plain' : 'over');
// a quest as it stands now: a multi-step quest looks like its current step (kind, at, ...), keeping its own id and title
export const questView = (q) => (q.steps ? { ...q, ...q.steps[Math.min(q.prog, q.steps.length - 1)], id: q.id, title: q.title, stepTitle: q.steps[Math.min(q.prog, q.steps.length - 1)].title } : q);

const YEARS = ['Freshman', 'Sophomore', 'Junior', 'Senior'];

// q: {id, title, kind, ...params}
const POOLS = [
  [ // freshman
    { id: 'f-stamp', title: 'Find your way to Stamp', kind: 'visit', at: 'stamp', r: 25 },
    { id: 'f-y', title: 'Grab a meal at The Y', kind: 'interact', at: 'y' },
    { id: 'f-south', title: 'Eat at South Campus Dining Hall', kind: 'interact', at: 'south' },
    { id: 'f-rub', title: 'Rub the McKeldin Testudo\'s nose for luck', kind: 'rub', statue: 'McKeldin' },
    { id: 'f-book', title: 'Check out a book at McKeldin Library', kind: 'interact', at: 'mckeldin' },
    { id: 'f-scoot', title: 'Ride an e-scooter 400 m', kind: 'ride', mode: 'scooter', dist: 400 },
    { id: 'f-football', title: 'Go to a football game at SECU Stadium', kind: 'game', at: 'secu', secs: 30, fallOnly: true },
    { id: 'f-t3', title: 'Find 3 Testudo statues', kind: 'statues', n: 3 },
  ],
  [ // sophomore
    { id: 's-night', title: 'Pull an all-nighter at McKeldin', kind: 'interact', at: 'mckeldin' },
    { id: 's-251', title: 'Late-night food at 251 North', kind: 'interact', at: 'y251' },
    { id: 's-bike', title: 'Bike 800 m across campus', kind: 'ride', mode: 'bike', dist: 800 },
    { id: 's-soccer', title: 'Cheer at a soccer game at Ludwig Field', kind: 'game', at: 'ludwig', secs: 30 },
    { id: 's-rush', title: 'Rush week: walk down Fraternity Row', kind: 'visit', at: 'fratrow', r: 35 },
    { id: 's-iribe', title: 'Debug a lab at the Iribe Center', kind: 'interact', at: 'iribe' },
    { id: 's-offer', title: 'Leave an offering for any Testudo', kind: 'offer' },
    { id: 's-football', title: 'Homecoming game at SECU Stadium', kind: 'game', at: 'secu', secs: 30, fallOnly: true },
  ],
  [ // junior
    { id: 'j-fair', title: 'Career fair at Xfinity Center', kind: 'interact', at: 'xfinity' },
    { id: 'j-clark', title: 'Group project meeting at Clark Hall', kind: 'interact', at: 'clark' },
    { id: 'j-vmh', title: 'Case competition at Van Munching Hall', kind: 'interact', at: 'vanmunching' },
    { id: 'j-skate', title: 'Skate 500 m', kind: 'ride', mode: 'skate', dist: 500 },
    { id: 'j-clarice', title: 'Rehearsal at The Clarice', kind: 'interact', at: 'clarice' },
    { id: 'j-t5', title: 'Find 5 Testudo statues', kind: 'statues', n: 5 },
    { id: 'j-football', title: 'Rivalry game at SECU Stadium', kind: 'game', at: 'secu', secs: 30, fallOnly: true },
    { id: 'j-soccer', title: 'Watch the Terps at Ludwig Field', kind: 'game', at: 'ludwig', secs: 30 },
  ],
  [ // senior
    { id: 'n-corner', title: 'Celebrate 21 at Cornerstone', kind: 'interact', at: 'cornerstone' },
    { id: 'n-turf', title: "Trivia night at Terrapin's Turf", kind: 'interact', at: 'turf' },
    { id: 'n-looneys', title: "Last call at Looney's", kind: 'interact', at: 'looneys' },
    { id: 'n-fly', title: 'Fly the jetpack over McKeldin Library', kind: 'fly', at: 'mckeldin' },
    { id: 'n-fountain', title: 'Jump in the McKeldin fountain', kind: 'fountain' },
    { id: 'n-t7', title: 'Find all 7 Testudo statues', kind: 'statues', n: 7 },
    { id: 'n-offer', title: 'Leave a finals offering at the McKeldin Testudo', kind: 'offer', statue: 'McKeldin' },
  ],
];
const CURSE_QUESTS = [
  { id: 'c-advising', title: 'Circle of Failure: see an advisor at Stamp', kind: 'interact', at: 'stamp' },
  { id: 'c-retake', title: 'Circle of Failure: retake the exam at Iribe', kind: 'interact', at: 'iribe' },
  { id: 'c-library', title: 'Circle of Failure: make up the reading at McKeldin', kind: 'interact', at: 'mckeldin' },
  { id: 'c-form', title: 'Circle of Failure: file a late form at Van Munching', kind: 'interact', at: 'vanmunching' },
];

// food spots send you off with a snack, which the campus squirrels want
const FOOD = new Set(['y', 'south', 'y251', 'stamp', 'cornerstone', 'turf', 'looneys']);
const SNACKS = ['a bagel', 'a slice of pizza', 'a bag of chips', 'a granola bar', 'half a sandwich', 'a cookie', 'a soft pretzel'];


export function makeGame({ world, lm, col, scene, height, ui, player, props }) {
  const L = world.landmarks;
  const spot = (key) => {
    const a = lm.interact.find((i) => i.key === key);
    if (a) return { x: a.x, z: a.z, r: a.r };
    if (key === 'mckeldin' && lm.mckeldinDoor) return { ...lm.mckeldinDoor, r: 8 };
    if (key === 'secu' && lm.stands.secu) return { x: lm.stands.secu.cx, z: lm.stands.secu.cz, r: 60 };
    if (key === 'ludwig' && lm.stands.ludwig) return { x: lm.stands.ludwig.cx, z: lm.stands.ludwig.cz, r: 50 };
    const p = L[key]; return p ? { x: p.x / 10, z: p.z / 10, r: 15 } : null;
  };

  // ------------------------------------------------------------------ state (saved to localStorage)
  const fresh = () => ({
    v: 1, sem: 0, required: ON_TIME, semTime: 0, runTime: 0, started: false, finished: false,
    quests: [], used: [], statues: [], rubsSem: 0, blessing: 0, offerings: [], cursed: 0, extra: 0,
    semTimes: [], circleNearSem: -1, failedSems: 0, rideDist: { scooter: 0, bike: 0, skate: 0 },
    luck: 0, inv: [], slots: LUCK.SLOTS,
  });
  let S = load() || fresh();
  // older saves lack the newer fields: fill them in from a fresh run
  function load() { try { const s = JSON.parse(localStorage.getItem('umdsim.run')); return s && s.v === 1 && !s.finished ? Object.assign(fresh(), s) : null; } catch { return null; } }
  function save() { try { localStorage.setItem('umdsim.run', JSON.stringify(S)); } catch { /* private mode */ } }

  const yearOf = (sem) => Math.min(3, Math.floor(sem / 2));
  const semName = (sem) => `${YEARS[yearOf(sem)]} ${sem % 2 ? 'Spring' : 'Fall'}${sem >= 8 ? ' (extra)' : ''}`;

  function dealQuests() {
    const y = yearOf(S.sem), fall = S.sem % 2 === 0;
    const pool = POOLS[y].filter((q) => !S.used.includes(q.id) && (fall || !q.fallOnly));
    const n = fall ? 3 : 4;
    const pick = [];
    while (pick.length < n && pool.length) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    // reuse if the pool ran dry (extra semesters)
    while (pick.length < n) { const all = POOLS[y].filter((q) => !pick.includes(q) && (fall || !q.fallOnly)); pick.push(all[Math.floor(Math.random() * all.length)]); }
    S.quests = pick.map((q) => newQuest(q));
    S.used.push(...pick.map((q) => q.id));
    S.semTime = 0; S.rubsSem = 0; S.luck = Math.min(S.luck, LUCK.CARRY); S.rideDist = { scooter: 0, bike: 0, skate: 0 };
    clearObstacles();
    ui.toast(`${semName(S.sem)} begins`, `${S.quests.length} quests this semester. Finish them before finals.`);
    save();
  }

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
    if (!quiet) { S.offerings.push([ti, kind]); save(); }
    void t;
    return m;
  }
  // an offering takes a few seconds to set down; until then a squirrel can snatch it (placed ones are safe)
  let settling = null;
  for (const [ti, kind] of S.offerings) if (lm.testudos[ti]) placeOffering(ti, kind, true);
  if (!S.quests.length) dealQuests();
  else if (S.obstacles) spawnObstacles(Math.min(6, S.obstacles));

  // ------------------------------------------------------------------ inventory and pickups
  const has = (id) => S.inv.includes(id);
  // put an item in the bag; with no room it stays where it is
  function give(id, quiet = false) {
    const it = ITEMS[id]; if (!it) return false;
    if (S.inv.length >= S.slots) { ui.toast('Your bag is full', `No room for ${it.a}. Offer something to a Testudo to free a slot (${S.inv.length}/${S.slots}).`, 'warn'); return false; }
    S.inv.push(id); save();
    if (!quiet) ui.toast(`${it.icon} Picked up ${it.name}`, `Bag ${S.inv.length}/${S.slots}.`);
    return true;
  }
  function takeItem(id) { const i = id ? S.inv.indexOf(id) : 0; if (i < 0 || !S.inv.length) return null; const [x] = S.inv.splice(i, 1); save(); return x; }
  // pickups near quest spots: fairly obvious, so the bag fills up as you play
  const at = (key, dx = 0, dz = 0) => { const s = spot(key); return s ? { x: s.x + dx, z: s.z + dz } : null; };
  const placeList = [
    ['fries', at('y', 5, 3)], ['apple', at('south', -5, 4)], ['coffee', at('stamp', 5, -4)], ['pen', at('iribe', 4, 4)],
    ['note', at('clark', -4, 4)], ['candle', at('clarice', 5, 3)], ['oldbay', at('y251', -4, 3)],
    ['diamondback', lm.mckeldinDoor ? { x: lm.mckeldinDoor.x + 6, z: lm.mckeldinDoor.z + 5 } : null],
    ['flower', lm.fountain ? { x: lm.fountain.cx - lm.fountain.lz * 7, z: lm.fountain.cz + lm.fountain.lx * 7 } : null],
  ].filter(([, p]) => p).map(([item, p]) => ({ item, ...p }));
  const pickups = makePickups({ scene, col, height, places: placeList });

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
    lm.testudos.forEach((t, i) => { const d = Math.hypot(px - t.x, pz - t.z); if (d < 3.4) opts.push({ d, type: 'testudo', i, label: `Rub Testudo's nose`, alt: 'Leave an offering' }); });
    for (const it of lm.interact) { const d = Math.hypot(px - it.x, pz - it.z); if (d < it.r) opts.push({ d, type: 'place', it, label: interactLabel(it) }); }
    // McKeldin's first floor is walkable: its desks, cafe, pods and shelves are the things to use inside
    if (lm.mck && lm.mck.inside(player.st.pos)) for (const sp of lm.mck.spots) { const d = Math.hypot(px - sp.x, pz - sp.z); if (d < sp.r) opts.push({ d, type: 'spot', sp, label: sp.label }); }
    const pk = pickups.near(px, pz); if (pk) opts.push({ d: pk.d, type: 'pickup', p: pk.p, label: `Pick up ${ITEMS[pk.p.item].a}` });
    opts.sort((a, b) => a.d - b.d);
    return opts[0] || null;
  }
  const RIDE_R = 6; // how close a parked bike or scooter has to be to hop on with 3 / 4
  function parkedNear(kind, px, pz, r = RIDE_R) {
    let best = null, bd = r;
    for (const s of kind === 'bike' ? props.bikes : props.scooters) { if (s.taken) continue; const d = Math.hypot(px - s.x, pz - s.z); if (d < bd) { bd = d; best = s; } }
    return best;
  }
  // 3 / 4: hop on the nearest parked e-scooter or bike
  function rideNearest(kind) {
    const p = player.st.pos, s = parkedNear(kind, p.x, p.z);
    const what = kind === 'bike' ? 'bike' : 'e-scooter';
    if (!s) { ui.toast(`No ${what} nearby`, `Find a parked ${what} (they're on the map) and stand next to it.`, 'warn'); return false; }
    takeRide(s); return true;
  }
  function interactLabel(it) {
    const verbs = { y: 'Grab food at The Y', south: 'Grab food at South Campus Dining', y251: 'Grab food at 251 North', stamp: 'Go into Stamp', iribe: 'Head into Iribe', clark: 'Head into Clark Hall', vanmunching: 'Head into Van Munching', clarice: 'Head into The Clarice', xfinity: 'Head into Xfinity Center' };
    if (it.bar) return `Go into ${it.name.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase())}`;
    if (it.greek) return `Knock at ${it.name}`;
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
    turf: ["Turf trivia: your team name is 'Testudon't'.", 'The patio at Turf is the place to be.'],
    looneys: ["Looney's is packed for the game.", 'Last call. Time to go home.'],
    greek: ['Nobody answers. You hear music inside.', 'Someone waves from the porch.'],
  };

  // ------------------------------------------------------------------ actions from input
  let onRub = null; // set by the nose-rub animation
  let onOffer = null; // set by the squirrels
  function interact(alt) {
    const p = player.st.pos;
    const o = nearestInteract(p.x, p.z);
    if (!o) return false;
    if (o.type === 'testudo') {
      const t = lm.testudos[o.i];
      if (alt) {
        // an offering uses up exactly one item from the bag: the oldest one
        const kind = takeItem();
        if (!kind) { ui.toast('Testudo is not impressed', 'You have nothing to offer, brokie. Testudo spits in your face.', 'bad'); return true; }
        settling = { ti: o.i, kind, mesh: placeOffering(o.i, kind), t: 10 };
        const was = S.blessing; S.blessing = Math.min(LUCK.MAX_BLESS, S.blessing + 1);
        onOffer?.(t.x, t.z);
        ui.toast('Offering left', `You left ${ITEMS[kind].a} for Testudo (${t.name}). ${S.blessing > was ? `Testudo's blessing: +${LUCK.BLESS * 100}% on your rolls.` : 'Testudo already blesses you as much as it can.'}`);
        progress((q) => q.kind === 'offer' && (!q.statue || t.name.includes(q.statue)));
      } else {
        // rubs are counted per semester across all seven statues: the first few bring luck, then Testudo has had enough
        const n = S.rubsSem + 1, r = rubResult(n);
        if (r === 'over') {
          // no animation and no luck, but it still counts for quests and for finding the statue
          ui.toast('Testudo is overstimulated', 'You need to stop. (No more luck from rubs until next semester.)', 'warn');
          if (!S.statues.includes(t.name)) S.statues.push(t.name);
          progress((q) => q.kind === 'rub' && (!q.statue || t.name.includes(q.statue)));
          checkStatues(); save();
          return true;
        }
        S.rubsSem = n;
        ui.flash('rub');
        onRub?.(o.i);
        if (!S.statues.includes(t.name)) S.statues.push(t.name);
        if (r === 'luck') S.luck = Math.min(LUCK.CAP, S.luck + 1);
        const luckLine = r === 'luck' ? (S.luck >= LUCK.CAP ? `Luck ${S.luck} (maxed out).` : `+1 luck (luck ${S.luck}).`) : `No more luck in it this semester (rub ${n}/${LUCK.RUB_MAX}).`;
        ui.toast('You rub Testudo\'s nose', `${t.name}. ${luckLine} Statues found: ${S.statues.length}/7.`);
        if (n === LUCK.RUB_MAX) ui.toast('Testudo is overstimulated', 'You need to stop.', 'warn');
        progress((q) => q.kind === 'rub' && (!q.statue || t.name.includes(q.statue)));
        checkStatues();
      }
      save();
      return true;
    }
    if (o.type === 'ride') { takeRide(o.s); return true; }
    if (o.type === 'pickup') { if (give(o.p.item)) pickups.take(o.p); return true; }
    if (o.type === 'spot') {
      const r = o.sp.use();
      ui.toast(r.title, r.text);
      if (r.bless) S.blessing = Math.min(LUCK.MAX_BLESS, S.blessing + 1);
      if (r.boost) { player.st.caffeine = 60; ui.toast('☕ Caffeinated', 'You walk faster for the next minute.', 'good'); }
      if (r.item) give(r.item);
      if (r.q) progress((q) => r.q.includes(q.id));
      save();
      return true;
    }
    if (o.type === 'place') {
      const key = o.it.key;
      const lines = FLAVOR[key] || [`You visit ${o.it.name}.`];
      let line = lines[Math.floor(Math.random() * lines.length)];
      if (FOOD.has(key) || o.it.bar) { S.snack = { name: SNACKS[Math.floor(Math.random() * SNACKS.length)], t: 150 }; line += ` You take ${S.snack.name} to go. Watch out for squirrels.`; }
      ui.toast(o.it.name, line);
      progress((q) => q.kind === 'interact' && q.at === key);
      return true;
    }
    return false;
  }
  // the parked scooter or bike you're on (bikes and scooters must be found; the skateboard and jetpack are yours)
  let riding = null;
  function takeRide(s) {
    park();
    props.setRide(s); player.setMode(s.kind); player.st.facing = s.ry; riding = s; ui.setMode(s.kind);
  }
  function park() {
    if (!riding) return;
    const p = player.st.pos;
    props.setRide(riding, p.x + Math.sin(player.st.facing + 1.6) * 0.8, p.z + Math.cos(player.st.facing + 1.6) * 0.8, player.st.facing);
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
        continue;
      }
      q.done = true;
      ui.toast('Quest complete', q.title, 'good');
    }
    if (any) { save(); if (S.quests.every((q) => q.done)) finishSemester(); }
    return any;
  }
  // add a step to the end of an open quest (a one-step quest becomes step 1 of 2)
  function addStep(q, step) {
    if (!q.steps) q.steps = [{ title: q.title, kind: q.kind, at: q.at }];
    q.steps.push({ ...step }); save();
  }

  function finishSemester() {
    S.semTimes.push(Math.round(S.semTime));
    const was = S.sem;
    S.sem++;
    if (S.sem >= S.required) return graduate();
    ui.toast('Finals passed!', `${semName(was)} done in ${fmt(S.semTime)}.`, 'good');
    dealQuests();
  }
  function failSemester() {
    S.failedSems++; S.required++;
    ui.toast('Semester over', `You ran out of time in ${semName(S.sem)}. You'll have to repeat it. Graduation slips a semester.`, 'bad');
    S.semTimes.push(Math.round(S.semTime));
    dealQuests();
  }
  function graduate() {
    S.finished = true; save();
    const entry = { name: '', time: Math.round(S.runTime), semesters: S.sem, onTime: S.sem <= ON_TIME, date: new Date().toISOString().slice(0, 10), extra: S.sem - ON_TIME };
    ui.graduation(entry, S);
  }

  // ------------------------------------------------------------------ per-frame checks
  let tick = 0, attend = 0, lastPos = null;
  function update(dt, running) {
    if (!running || S.finished) return;
    const p = player.st.pos;
    if (!S.started) { if (lastPos && Math.hypot(p.x - lastPos.x, p.z - lastPos.z) > 0.05) S.started = true; lastPos = p.clone(); }
    if (S.started) { S.runTime += dt; S.semTime += dt; }
    if (S.snack && (S.snack.t -= dt) <= 0) S.snack = null; // eaten
    if (settling && (settling.t -= dt) <= 0) settling = null; // set down: safe now
    if (S.semTime > SEMESTER_SECONDS) failSemester();
    lm.mck?.tick(p, dt, ui);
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
      const inPool = Math.abs(u) < f.len / 2 && Math.abs(v) < f.wid / 2 && p.y < f.waterY + 0.4;
      if (inPool && !player.st.inWater) { ui.splash(); ui.toast('SPLASH', 'You jumped in the McKeldin fountain.'); progress((q) => q.kind === 'fountain'); }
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
    // the Circle of Failure
    const c = lm.circle;
    if (c) {
      const d = Math.hypot(p.x - c.x, p.z - c.z);
      if (d < 1.3 && S.cursedSem !== S.sem) {
        // Testudo's blessing no longer shields you here: it only helps your rolls
        S.cursedSem = S.sem;
        S.required++; S.cursed++;
        ui.toast('You stepped in the Circle of Failure', 'You will not graduate on time. One extra semester added.', 'bad');
        ui.flash('curse');
        addCurseQuest(); spawnObstacles(3);
        save();
      } else if (d < 14 && S.circleNearSem !== S.sem && d >= 1.3) {
        S.circleNearSem = S.sem;
        addCurseQuest(); spawnObstacles(2); ui.toast('A chill runs down your spine', "You're near the Circle of Failure. An extra quest was added and construction just popped up on campus.", 'bad');
        save();
      }
      ui.setCircleWarning(d < 22 ? 1 - d / 22 : 0);
    }
  }
  function addCurseQuest() {
    const options = CURSE_QUESTS.filter((q) => !S.quests.some((x) => x.id === q.id));
    const q = options[Math.floor(Math.random() * options.length)] || CURSE_QUESTS[0];
    S.quests.push(newQuest(q, { id: q.id + '-' + S.sem + '-' + S.quests.length, curse: true }));
  }

  // what the prompt shows: the nearest thing to use with E, or a parked ride you can take with 3 / 4
  function hint(px, pz) {
    const o = nearestInteract(px, pz); if (o || riding) return o;
    const sc = parkedNear('scooter', px, pz), bk = parkedNear('bike', px, pz);
    const s = sc && (!bk || Math.hypot(px - sc.x, pz - sc.z) < Math.hypot(px - bk.x, pz - bk.z)) ? sc : bk;
    return s ? { key: s.kind === 'bike' ? '4' : '3', label: s.kind === 'bike' ? 'Ride the bike' : 'Ride the e-scooter' } : null;
  }
  function questTargets() {
    return S.quests.filter((q) => !q.done).map(questView).map((q) => {
      if (q.at) return { q, ...spot(q.at) };
      if (q.kind === 'fountain' && lm.fountain) return { q, x: lm.fountain.cx, z: lm.fountain.cz };
      if ((q.kind === 'rub' || q.kind === 'offer') && q.statue) { const t = lm.testudos.find((t) => t.name.includes(q.statue)); return t ? { q, x: t.x, z: t.z } : { q }; }
      return { q };
    });
  }
  function reset() { localStorage.removeItem('umdsim.run'); S = fresh(); for (const g of offeringGroups) g.clear(); dealQuests(); }

  // debug handles (agent / testing)
  const debug = {
    complete: () => { for (const q of S.quests) q.done = true; finishSemester(); }, state: () => S, circle: () => { player.teleport(lm.circle.x, lm.circle.z); },
    hour: (h) => { S.semTime = semTimeAt(h); return hourAt(S.semTime); }, // jumps the semester clock: the day is the semester
    give: (id) => give(id), luck: (n) => { S.luck = n; save(); return S.luck; }, rubs: (n) => { S.rubsSem = n; save(); return n; },
    bless: (n) => { S.blessing = n; save(); return n; }, slots: (n) => { S.slots = n; save(); return n; },
    forceRoll: (ok) => { forced = ok === undefined || ok === null ? null : !!ok; return forced; }, roll: (base, label) => roll(base, label),
    step: (id) => progress((q) => !id || q.id === id), // complete one step of a quest (or of every open quest)
    pickups: () => pickups.list.map((p) => ({ item: p.item, x: +p.x.toFixed(1), z: +p.z.toFixed(1), away: p.away })),
  };
  return {
    get S() { return S; }, update, interact, takeRide, rideNearest, park, hint, questTargets, semName, yearOf, reset, save, debug,
    roll, give, has, takeItem, addStep, progress, pickups,
    get hour() { return hourAt(S.semTime); },
    clockHeld: false, // true while "Hold morning" is on: quests marked timed need the running clock
    get riding() { return riding; },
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
      S.squirrelThefts = (S.squirrelThefts || 0) + 1; save();
      return ITEMS[itemId(f.kind)].a;
    },
    stealSnack() { const s = S.snack; if (!s) return null; S.snack = null; S.squirrelThefts = (S.squirrelThefts || 0) + 1; save(); return s.name; },
  };
}

export const fmt = (s) => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
