// The soundscape: what you hear from what you are doing and where you are, decided every frame.
//   your body      footsteps for the surface under you (grass, pavement, asphalt, sand, gravel, brick, snow, fallen
//                  leaves, water, indoor wood or tile), jumps and landings, swimming, tumbling and getting back up
//   your ride      wheels on the ground (the sound changes with the surface and the speed), the skateboard's slab
//                  clicks, the e-scooter's motor, the bike's chain, the jetpack's engine, wind rushing past at speed
//   the world      wind in the trees, birds by day, crickets at night, a crowd where students gather, road traffic,
//                  the McKeldin fountain, the Shuttle-UM's engine and doors, the stadium on game days, an indoor room
//                  tone, the hour bell
//   the music      src/audio/music.js follows the time of day and whether you are indoors
// Everything here is read from the game (player, interiors, weather, traffic...) and nothing is written back.
import { makeMusic } from './audio/music.js';
import { floorOf, STEP_OF } from './audio/surface.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// how wheels sound on each surface: a noise band (f, q), a low rumble, and a rattle of joints (am, one every `joint` m)
const ROLL = {
  pave: { f: 1700, q: 0.7, low: 0.05, am: 0.38, joint: 1.6 },
  brick: { f: 1300, q: 0.8, low: 0.08, am: 0.5, joint: 0.8 },
  asphalt: { f: 900, q: 0.6, low: 0.09, am: 0.08, joint: 6 },
  grass: { f: 420, q: 0.5, low: 0.12, am: 0.05, joint: 3 },
  leaves: { f: 600, q: 0.5, low: 0.1, am: 0.3, joint: 0.5 },
  sand: { f: 330, q: 0.5, low: 0.1, am: 0, joint: 3 },
  snow: { f: 300, q: 0.5, low: 0.08, am: 0, joint: 3 },
  gravel: { f: 2800, q: 0.5, low: 0.06, am: 0.6, joint: 0.25 },
  wood: { f: 700, q: 1.2, low: 0.16, am: 0.5, joint: 1.8 },
  tile: { f: 2000, q: 0.8, low: 0.05, am: 0.4, joint: 1.2 },
  water: { f: 600, q: 0.4, low: 0.1, am: 0, joint: 3 },
};
const RIDE_GAIN = { skate: 0.2, scooter: 0.13, bike: 0.1 };

export function makeSoundscape({ sound, surface, player, game, interiors, weather, shuttle, traffic, npcs, lm, events, camera }) {
  const music = makeMusic(sound);
  const st = player.st;
  let loops = null; // created once audio is running
  let wasGround = true, prevVy = 0, prevMode = 'walk', wasRag = false, lastPush = st.pushN, lastBoom = st.boomN;
  let stride = 0, swimT = 0, acc = 0, birdT = 3, lastHourBell = null, busWaiting = null, nearBusI = -1;
  let crowdN = 0, crowdT = 0, trafficG = 0, trafficT = 0;
  const tmp = [];
  let yaw = 0;

  const bearing = (x, z) => { // -1 (left) .. 1 (right) of where you are looking
    const dx = x - camera.position.x, dz = z - camera.position.z, d = Math.hypot(dx, dz) || 1;
    return clamp((dx * -Math.cos(yaw) + dz * Math.sin(yaw)) / d, -1, 1) * Math.min(1, d / 6);
  };

  function make() {
    const L = (k, bus) => sound.loop(k, bus);
    loops = {
      roll: L('roll'), roll2: L('roll'), whine: L('whine'), jet: L('jet'), wind: L('wind'), bus: L('bus'),
      trees: L('trees', 'amb'), crowd: L('crowd', 'amb'), traffic: L('traffic', 'amb'), water: L('water', 'amb'),
      crickets: L('crickets', 'amb'), room: L('room', 'amb'), stadium: L('crowd', 'amb'),
    };
  }
  function silence() { if (loops) for (const l of Object.values(loops)) l?.set?.({ g: 0, thrust: 0 }); }
  function drop() { if (loops) { for (const l of Object.values(loops)) l?.stop?.(); loops = null; } }

  // what is under your feet (or wheels) right now
  function groundKind(x, z) {
    const room = interiors?.current;
    if (room) return floorOf(room.def?.floor);
    if (st.inWater || st.swim) return 'water';
    let s = STEP_OF[surface.at(x, z)] || 'pave';
    if (weather.snowfall > 0 && (s === 'grass' || s === 'pave' || s === 'gravel' || s === 'brick')) s = 'snow'; // winter: everything but the plowed roads
    else if (weather.fall === 'leaves' && s === 'grass' && Math.random() < 0.45) s = 'leaves';
    return s;
  }

  // ---- one-off sounds from changes in what you are doing
  function body(dt, surf, onBus) {
    const mode = st.mode, p = st.pos;
    // switching ride
    if (mode !== prevMode) {
      if (mode === 'skate') sound.play('skateOn');
      else if (prevMode === 'skate') sound.play('skateOff');
      else if (mode === 'scooter' || mode === 'bike') sound.play('mount');
      else if (prevMode === 'scooter' || prevMode === 'bike') sound.play('park');
      if (mode === 'jetpack') sound.play('jetOn');
      else if (prevMode === 'jetpack') sound.play('jetOff');
      prevMode = mode;
    }
    // tumbling and getting back up
    if (!!st.rag !== wasRag) { wasRag = !!st.rag; if (wasRag) { sound.play('crash'); sound.play('oof'); } else sound.play('getup'); }
    if (st.pushN !== lastPush) { lastPush = st.pushN; sound.play('huss', { v: mode === 'bike' ? 0.5 : 1 }); }
    if (st.boomN !== lastBoom) { lastBoom = st.boomN; sound.play('boom'); }
    if (onBus) { wasGround = true; prevVy = 0; return; }
    // leaving the ground and landing
    const g = st.onGround;
    if (wasGround && !g && st.vel.y > 3 && !st.rag) sound.play(mode === 'skate' ? 'ollie' : 'jump');
    if (!wasGround && g && !st.rag) {
      const power = clamp(-prevVy / 16, 0, 1);
      if (!(st.inWater || st.swim) && power > 0.1) sound.play(mode === 'skate' ? 'skateLand' : 'land', { surf, power });
    }
    wasGround = g; prevVy = st.vel.y;
    // footsteps: one every stride while you walk on the ground
    if (mode === 'walk' && g && !st.rag && st.speed > 0.8) {
      stride += st.speed * dt;
      if (stride > (st.speed > 4 ? 1.5 : 0.85)) { stride = 0; sound.play('step', { surf, run: st.speed > 4 }); }
    } else stride = Math.min(stride, 0.5);
    // swimming: a stroke every so often
    if ((st.swim || st.inWater) && st.speed > 0.6 && mode === 'walk') { swimT += dt; if (swimT > 0.85) { swimT = 0; sound.play('swim'); } } else swimT = 0;
  }

  // ---- the loops: updated about 20 times a second
  function loopsTick(run, mode, hour, thrust, surf, onBus) {
    const L = loops, indoors = !!interiors?.current, v = st.speed, vy = st.vel.y, ground = st.onGround;
    const riding = run && mode === 'play' && !onBus && !st.rag;
    // wheels
    const rg = ROLL[surf] || ROLL.pave;
    const kind = st.mode, wheel = riding && ground && RIDE_GAIN[kind];
    const speedK = clamp(v / (kind === 'bike' ? 14 : kind === 'scooter' ? 11 : 12));
    L.roll?.set({ g: wheel ? RIDE_GAIN[kind] * Math.pow(speedK, 0.8) : 0, f: rg.f * (0.8 + speedK * 0.5), q: rg.q, low: wheel ? rg.low * speedK : 0, am: rg.am * (kind === 'skate' ? 1 : 0.5), rate: clamp(v / rg.joint, 0.5, 30) });
    // the bike's chain and freewheel: a fine ticking
    L.roll2?.set({ g: riding && kind === 'bike' && ground ? 0.03 * clamp(v / 8) : 0, f: 5200, q: 4, am: 0.7, rate: 4 + v * 0.9, low: 0 });
    // the scooter's motor
    L.whine?.set({ g: riding && kind === 'scooter' ? 0.035 * clamp(v / 4) : 0, f: 260 + v * 38 });
    // the jetpack
    const jetting = riding && st.mode === 'jetpack';
    const thr = jetting ? (thrust ? 1 : st.boomT > 0 ? 0.9 : 0.12 * (ground ? 0 : 1)) : 0;
    L.jet?.set({ thrust: thr, lift: clamp((vy + 10) / 22) });
    // wind rushing past: the faster you go the louder and brighter (the bike's top speed is 17 m/s; a long jetpack fall too)
    const fast = Math.max(v, Math.abs(vy) * 0.8, kind === 'jetpack' ? Math.hypot(v, vy) : 0);
    const windAmt = run && mode === 'play' && !onBus && !indoors ? clamp((fast - 5.5) / 12) : 0;
    L.wind?.set({ g: 0.22 * Math.pow(windAmt, 1.4), f: 450 + 1700 * windAmt });
    // the ambience
    const p = camera.position, snowing = weather.snowfall > 0;
    const treesG = indoors ? 0 : (0.055 + (weather.fall === 'leaves' ? 0.02 : 0) + 0.04 * windAmt) * (snowing ? 0.5 : 1);
    L.trees?.set({ g: treesG });
    const night = hour >= 20 || hour < 5;
    L.crickets?.set({ g: !indoors && night && !snowing && weather.fall !== 'snow' ? 1 : 0 });
    L.room?.set({ g: indoors ? 0.07 : 0 });
    // the fountain: spatial
    const F = lm.fountain;
    if (F && L.water) { const d = Math.hypot(p.x - F.cx, p.z - F.cz); L.water.set({ g: indoors ? 0 : 0.2 * Math.pow(clamp(1 - d / 48), 1.6) }); L.water.setPan?.(bearing(F.cx, F.cz)); }
    // a crowd, from how many students are near; more in the daytime
    L.crowd?.set({ g: (indoors ? 0.02 : 0.075) * clamp(crowdN / 16), bright: 0.2 });
    // traffic: from the nearest cars
    L.traffic?.set({ g: indoors ? 0 : trafficG });
    // the stadium on a game day
    const ev = events?.events, e = ev && Object.values(ev).find((x) => x.on && x.kind === 'football');
    if (e && L.stadium && e.s) { const d = Math.hypot(p.x - e.s.cx, p.z - e.s.cz); L.stadium.set({ g: indoors ? 0 : 0.17 * Math.pow(clamp(1 - d / 150), 1.3), bright: 0.8 }); L.stadium.setPan?.(bearing(e.s.cx, e.s.cz)); }
    else L.stadium?.set({ g: 0 });
    // the shuttle: its engine, from the nearest bus (or steady while you ride)
    const buses = shuttle?.buses || [];
    if (L.bus) {
      if (onBus) { L.bus.set({ g: 0.1, rpm: clamp(shuttle.speed / 10) }); L.bus.setPan?.(0); }
      else {
        let best = 1e9, bi = -1;
        buses.forEach((b, i) => { const d = Math.hypot(b.st.x - p.x, b.st.z - p.z); if (d < best) { best = d; bi = i; } });
        if (bi >= 0 && !indoors) { const b = buses[bi]; L.bus.set({ g: 0.2 * Math.pow(clamp(1 - best / 70), 1.5) * (b.v > 0.3 ? 1 : 0.55), rpm: clamp(b.v / 10) }); L.bus.setPan?.(bearing(b.st.x, b.st.z)); }
        else L.bus.set({ g: 0 });
      }
    }
  }

  // ---- doors and brakes of the nearest bus, and what the bus does at a stop
  function busEvents(onBus) {
    const buses = shuttle?.buses || []; if (!buses.length) return;
    const p = st.pos;
    let best = 1e9, bi = -1;
    buses.forEach((b, i) => { const d = Math.hypot(b.st.x - p.x, b.st.z - p.z); if (d < best) { best = d; bi = i; } });
    const near = onBus ? 0 : best, b = buses[bi];
    if (bi !== nearBusI) { nearBusI = bi; busWaiting = b?.st.waiting ?? null; return; }
    if (!b || busWaiting == null) return;
    if (b.st.waiting !== busWaiting) {
      busWaiting = b.st.waiting;
      if (near < 60) {
        if (b.st.waiting) { sound.playAt('busBrake', b.st.x, b.st.z, { ref: 14 }); sound.playAt('busDoor', b.st.x, b.st.z, { ref: 14 }); }
        else { sound.playAt('busDoor', b.st.x, b.st.z, { ref: 14 }); }
      }
      if (onBus && b.st.waiting) sound.play('busChime');
    }
  }

  // ---- birds by day, spatial, at random spots around you
  function birds(dt, hour) {
    if (interiors?.current || weather.snowfall > 0) return;
    birdT -= dt; if (birdT > 0) return;
    const day = hour >= 6.2 && hour < 19.5;
    birdT = day ? 1.5 + Math.random() * 5 : 8 + Math.random() * 14;
    if (!day && Math.random() < 0.6) return;
    const a = Math.random() * Math.PI * 2, d = 12 + Math.random() * 38, p = camera.position;
    sound.playAt(Math.random() < 0.5 ? 'chirp' : 'tweet', p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, { ref: 14, rate: 0.85 + Math.random() * 0.4 });
  }

  function update(dt, { mode, run, hour, thrust }) {
    yaw = Math.atan2(-(camera.matrixWorld.elements[8]), -(camera.matrixWorld.elements[10]));
    sound.listen(camera.position.x, camera.position.z, yaw);
    const on = sound.on, onBus = !!game.onBus;
    music.update(dt, { hour, indoors: !!interiors?.current, title: mode === 'title' });
    if (!on || !sound.running) { if (loops) drop(); return; }
    if (!loops) make();
    if (mode === 'play' && run) {
      const surf = groundKind(st.pos.x, st.pos.z);
      body(dt, surf, onBus);
      acc += dt;
      crowdT -= dt; trafficT -= dt;
      if (crowdT <= 0) { crowdT = 0.5; crowdN = npcs ? npcs.near(st.pos.x, st.pos.z, 22, tmp).length : 0; }
      if (trafficT <= 0) {
        trafficT = 0.3; let best = 1e9, nearest = null;
        for (const c of traffic?.cars || []) { const d = Math.hypot(c.x - st.pos.x, c.z - st.pos.z); if (d < best) { best = d; nearest = c; } }
        trafficG = 0.12 * Math.pow(clamp(1 - best / 80), 1.5);
        // a car held up right in front of you now and then leans on the horn
        if (nearest && best < 14 && nearest.v < 0.4 && st.speed > 0.5 && Math.random() < 0.05) sound.playAt('honk', nearest.x, nearest.z, { ref: 10 });
      }
      if (acc >= 0.05) { acc = 0; loopsTick(run, mode, hour, thrust, surf, onBus); }
      busEvents(onBus);
    } else {
      acc += dt;
      if (acc >= 0.1) { acc = 0; loopsTick(false, mode, hour, false, 'pave', false); }
    }
    birds(dt, hour);
    // the hour bell, far off: 9, noon, 3 and 6
    const hh = Math.floor(hour);
    if (lastHourBell != null && hh !== lastHourBell && hh === (lastHourBell + 1) % 24 && [9, 12, 15, 18].includes(hh) && mode === 'play' && !interiors?.current) sound.play('hour', { v: 0.45 });
    lastHourBell = hh;
  }

  return { update, music, silence, groundKind };
}
