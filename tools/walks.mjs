// Bakes the raised sidewalks, curbs, curb ramps, steps and sunk roads outside McKeldin Mall into data/walks.json.gz, from
// the mapped paths in data/world.json.gz, their tags (tools/walks/tags.json), the doors (tools/walks/doors.json) and the
// corrections made by hand against aerial photos (tools/walks/edits/*.json).
// Usage: node tools/walks.mjs [--debug file.json]   Run it after tools/bake.mjs or any change to the edits.
import fs from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { parseTerrain, makeHeight, decodeRing } from '../src/data.js';
import { applyGrades, ESJ_WEST, ESJ_NORTH, ESJ_LOT } from '../src/grades.js';
import { AREA, PIECES, WALKS, RAISE } from '../src/mall-plan.js';
import { SINK, KERB, STALL, TILE, CELL, VERSION, latticeOf } from '../src/walks.js';
import { TRACKS, unpack } from '../src/purpleline.js';
import { buildRoads } from './walks/roads.mjs';
import { buildNet } from './walks/net.mjs';
import { rampPieces, shape, square } from './walks/ramps.mjs';
import { stallRows } from './walks/stalls.mjs';
import { dist, dir, turn, lerp, length, pointAt, dirAt, slice, lineNear, segNear, pip, bbox, Grid, cross } from './walks/geom.mjs';
import { union, minus, both, grow, strip, close, open, tidy, clean, ring, tiles, rings, roadParts, area, islands, fromC, boundsC } from './walks/poly.mjs';

const dbg = process.argv.indexOf('--debug'), debug = dbg > 0;
const t0 = Date.now(), say = (...a) => console.log(`${((Date.now() - t0) / 1000).toFixed(1).padStart(5)}s`, ...a);
const read = (f) => fs.readFileSync(new URL(f, import.meta.url)), json = (f, d) => { try { return JSON.parse(read(f)); } catch (e) { if (e.code === 'ENOENT') return d; throw Error(f + ': ' + e.message); } };
const world = JSON.parse(gunzipSync(read('../data/world.json.gz')));
const tb = gunzipSync(read('../data/terrain.bin.gz')), terrain = parseTerrain(tb.buffer.slice(tb.byteOffset, tb.byteOffset + tb.length));
const tags = json('./walks/tags.json', { ways: {}, entrances: [] }), doors = json('./walks/doors.json', []);
const editDir = new URL('./walks/edits/', import.meta.url);
const edits = fs.existsSync(editDir) ? fs.readdirSync(editDir).filter((f) => f.endsWith('.json')).sort().flatMap((f) => { const l = JSON.parse(fs.readFileSync(new URL(f, editDir))); return l.map((e) => ({ ...e, file: f })); }) : [];
world.ways.forEach((w, i) => { w._t = tags.ways[i]; });

// the ground as the game has it, regraded spots included
const height = makeHeight(terrain), raw = { ...world, ways: world.ways.slice(), areas: world.areas.slice() };
applyGrades(height, terrain, raw);
const g = latticeOf(height, terrain.core);

// The map has some slip lanes and drives as footways, 6 m wide and more or exactly one lane (4.3 m): they are asphalt. And its trail is too wide.
const slips = world.ways.filter((w) => w.c === 'f' && !w.far && (w.w >= 60 || w.w === 43) && !w.n);
world.ways = world.ways.filter((w) => !slips.includes(w)).map((w) => (w.n === 'Paint Branch Trail' && w.w > 40 ? { ...w, w: 32 } : w));
const footprints = world.buildings.filter((b) => !b.far).map((b) => decodeRing(b.p)).filter((r) => r.length > 2);
const roads = buildRoads(world, edits);
const lots = world.areas.filter((a) => a.t === 'parking' && !a.far).map((a) => decodeRing(a.p)); lots.push(decodeRing(ESJ_LOT.p), ...edits.filter((e) => e.op === 'lot').map((e) => e.ring));
const net = buildNet({ world, roads, edits, blockedRings: footprints, doors, lots, served: (x, z) => x > ESJ_WEST.west - 8 && x < ESJ_WEST.east + 3 && z > ESJ_WEST.north - 3 && z < ESJ_WEST.courtEnd + 3 });
say(`${edits.length} edits; ${net.strokes.length} walks, ${(net.strokes.reduce((s, q) => s + q.len, 0) / 1000).toFixed(1)} km; on the curb ${(net.log.curbLen / 1000).toFixed(1)} km, verge ${(net.log.vergeLen / 1000).toFixed(1)} km; merged ${net.log.merged}, snapped ${net.log.snapped}, joined side by side ${net.log.joined}, dropped ${net.log.dropped.length}, loose ends ${net.log.loose.length}, door spurs ${net.log.spurs}, doors with no way to a walk ${net.log.nodoor.length}`);
if (net.missed.length) console.log('EDITS THAT MATCHED NOTHING:', net.missed.map((e) => e.file + ' ' + JSON.stringify(e).slice(0, 160)).join('\n  '));

// ---- regions ------------------------------------------------------------------------------------------------------
// Worked out in squares with an overlap: polygon clipping slows down steeply with size.
const core = terrain.core, o = [core.x0, core.z0], box = [core.x0 + 4, core.z0 + 4, core.x0 + (core.nx - 2) * 4, core.z0 + (core.nz - 2) * 4];
const TN = [Math.ceil((core.nx - 1) * 4 / TILE), Math.ceil((core.nz - 1) * 4 / TILE)];
const SQ = 4, OVER = 14, HOLD = 5; // tiles to a square; metres of overlap worked on, and kept for the second round
const rect = (b) => ring([[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]);
// polygons with their bounds, to pick the ones near a square
const bag = (paths) => { const l = paths.map((p) => ({ p, b: boundsC(p) })); return (w) => l.filter(({ b }) => b[0] < w[2] && b[2] > w[0] && b[1] < w[3] && b[3] > w[1]).map((q) => q.p); };
const ringsOf = (l) => bag(l.flatMap((r) => ring(r)));
const ofKind = (kind, brick) => edits.filter((e) => e.op === kind && (brick === undefined || !!e.brick === brick)).map((e) => e.ring);
const footC = ringsOf(footprints), mallC = ringsOf(AREA), mallP = ringsOf(PIECES.map((p) => p.r)), mallS = ringsOf(PIECES.filter((p) => p.m !== 'x' && !p.plaza).map((p) => p.r)); // (mallS: the slabs cutRamps can open)
const lotC = ringsOf(lots);
const greyC = ringsOf([...ofKind('grey'), ...ofKind('paver')]), brickC = ringsOf(ofKind('area', true)), lawnC = ringsOf(ofKind('lawn')), plazaC = ringsOf([...world.areas.filter((a) => a.t === 'plaza' && !a.far).map((a) => decodeRing(a.p)), ...ofKind('area')]);
// ESJ's own paving and steps (src/bldg/custom/mckeldin-mall.js)
const esj = [[ESJ_WEST.west, ESJ_WEST.north], [ESJ_WEST.east, ESJ_WEST.north], [ESJ_WEST.east, ESJ_WEST.courtEnd], [ESJ_WEST.west, ESJ_WEST.courtEnd]];
const esjN = [[ESJ_NORTH.x - ESJ_NORTH.width / 2 - 0.3, ESJ_NORTH.edge], [ESJ_NORTH.x + ESJ_NORTH.width / 2 + 0.3, ESJ_NORTH.edge], [ESJ_NORTH.x + ESJ_NORTH.width / 2 + 0.3, ESJ_NORTH.foot + 4], [ESJ_NORTH.x - ESJ_NORTH.width / 2 - 0.3, ESJ_NORTH.foot + 4]]; // and the steps at its north door
const cutoutC = ringsOf((height.cutouts || []).map(([x0, z0, x1, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]));
const keepC = ringsOf([...AREA, esj, esjN, ...ofKind('keepout')]), esjC = ringsOf([esj, esjN]), tracks = TRACKS.map((t) => unpack(t)), trackC = bag(tracks.flatMap((t) => strip(t, 3.5, { join: 'round' }))), roadC = bag([...roadParts(roads), ...slips.flatMap((w) => { const p = []; for (let k = 0; k < w.p.length; k += 2) p.push([w.p[k] / 10, w.p[k + 1] / 10]); return strip(p, w.w === 43 ? 5 : 6, { join: 'round' }); })]);

// Steps: the 4 m terrain spreads a flight's drop into a slope, so the drop is gathered into groups of steps with level
// landings between them. A flight with next to no drop becomes a plain slab.
// They stop where a road begins.
const offRoad = (s, d) => { const p = pointAt(s.pts, d), u = dirAt(s.pts, d); return [-0.5, 0, 0.5].every((v) => roads.near(p[0] - u[1] * v * s.w, p[1] + u[0] * v * s.w, 4).every((r) => r.gap > 0.15)); };
for (const s of net.strokes) for (const m of s.marks) if (m.k === 't') {
  while (m.s1 > m.s0 && !offRoad(s, m.s0)) m.s0 += 0.1;
  while (m.s1 > m.s0 && !offRoad(s, m.s1)) m.s1 -= 0.1;
  if (m.s1 - m.s0 < 0.6) m.k = 'ramp';
}
const TREAD = 0.36, RISER = 0.155, DRIFT = 0.34; // DRIFT: how far a landing may stand off the ground
for (const s of net.strokes) for (const m of s.marks) if (m.k === 't') {
  const drop = (a, b) => Math.abs(g(...pointAt(s.pts, b)) - g(...pointAt(s.pts, a)));
  for (let k = 0; k < 4 && drop(m.s0, m.s1) < 0.3; k++) { const a = Math.max(0, m.s0 - 0.3), b = Math.min(s.len, m.s1 + 0.3); if (offRoad(s, a)) m.s0 = a; if (offRoad(s, b)) m.s1 = b; } // a short flight may reach a little further
  const dy = drop(m.s0, m.s1), n = Math.round(dy / RISER); if (dy < 0.4 || n < 3) { m.k = 'ramp'; continue; } // one or two steps read better as a sloping slab
  const need = n * 0.29 - (m.s1 - m.s0); if (need > 0) { const a = Math.max(0, m.s0 - need / 2 - 0.01), b = Math.min(s.len, m.s1 + need / 2 + 0.01); if (offRoad(s, a)) m.s0 = a; if (offRoad(s, b)) m.s1 = b; }
  const L = m.s1 - m.s0, slack = Math.max(0, L - n * TREAD); m.n = n; m.A = pointAt(s.pts, m.s0); m.B = pointAt(s.pts, m.s1);
  m.groups = Math.max(1, Math.min(n >> 1, Math.ceil((slack * dy / L) / (2 * DRIFT))));
}
// a flight on its own takes the width of the walk it belongs to
for (const s of net.strokes) if (s.marks.some((m) => m.k === 't') && s.ms?.every((m) => m.k === 't') && !s.wfix) { const w = net.strokes.filter((q) => q !== s && !q.ms?.every((m) => m.k === 't') && [s.pts[0], s.pts.at(-1)].some((p) => lineNear(p, q.pts).d < 0.6)).map((q) => q.w); if (w.length) s.w = Math.max(...w); }
const flights = net.strokes.flatMap((s) => s.marks.filter((m) => m.k === 't').map((m) => ({ s, m })));
const flightC = bag(flights.flatMap(({ s, m }) => strip([m.A, m.B], s.w + 0.5)));

// Nor does a walk lie on the asphalt of a parking lot: where it leaves the edge and heads out across, the slab stops and
// the lot runs on. Along the edge, or beside a wall, it stays.
{
  const boxes = lots.map((r) => bbox(r)), wallBox = footprints.map((r) => bbox(r)), has = (b, p, e) => p[0] > b[0] - e && p[0] < b[2] + e && p[1] > b[1] - e && p[1] < b[3] + e, loop = (r) => [...r, r[0]];
  const depth = (p) => Math.max(0, ...lots.filter((r, i) => has(boxes[i], p, 0) && pip(p[0], p[1], r)).map((r) => lineNear(p, loop(r)).d)), byWall = (p, e) => footprints.some((r, i) => has(wallBox[i], p, e) && (pip(p[0], p[1], r) || lineNear(p, loop(r)).d < e)), cut = [];
  for (const s of net.strokes) {
    const at = (k) => Math.min(s.len, k * 0.25), n = Math.ceil(s.len / 0.25), D = Array.from({ length: n + 1 }, (_, k) => depth(pointAt(s.pts, at(k)))), out = (k) => D[k] > Math.max(1.2, s.w / 2 + 0.3) && !byWall(pointAt(s.pts, at(k)), s.w / 2 + 2.5);
    for (let k = 0; k <= n; k++) {
      if (!out(k)) continue; let j = k, deep = 0; while (j <= n && out(j)) deep = Math.max(deep, D[j++]);
      if (deep > 4) { // (a walk that comes straight in is cut from the very edge)
        let a = k, b = j - 1; while (a > 0 && k - a < 10 && D[a - 1] > 0) a--; if (a > 0 && D[a - 1] > 0) a = k; while (b < n && b - j < 9 && D[b + 1] > 0) b++; if (b < n && D[b + 1] > 0) b = j - 1;
        s.marks.push({ k: 'l', s0: at(a), s1: at(b) }); cut.push([at(b) - at(a), pointAt(s.pts, at(a)), pointAt(s.pts, at(b)), s.hand]);
      }
      k = j;
    }
  }
  for (const e of edits) if (e.op === 'flat') { // and where a photo shows nothing but asphalt
    const s = net.strokes.map((s) => ({ s, a: lineNear(e.from, s.pts), b: lineNear(e.to, s.pts) })).sort((p, q) => Math.max(p.a.d, p.b.d) - Math.max(q.a.d, q.b.d))[0]; if (Math.max(s.a.d, s.b.d) > 3) { console.log('EDITS THAT MATCHED NOTHING:', JSON.stringify(e)); continue; }
    s.s.marks.push({ k: 'l', s0: Math.min(s.a.s, s.b.s), s1: Math.max(s.a.s, s.b.s) });
  }
  say(`cut where they ran out over parking lots: ${cut.length} walks, ${cut.reduce((t, c) => t + c[0], 0).toFixed(0)} m: ` + cut.sort((a, b) => b[0] - a[0]).map(([l, a, b, hand]) => `${l.toFixed(0)}m ${a.map(Math.round)}>${b.map(Math.round)}${hand ? '*' : ''}`).join(' | '));
}

const cutOut = (s, marks) => { let keep = [[0, s.len]]; for (const m of marks) keep = keep.flatMap(([a, b]) => [[a, Math.min(b, m.s0)], [Math.max(a, m.s1), b]]).filter(([a, b]) => b - a > 0.05); return keep; };
const strips = (pick) => bag(net.strokes.flatMap((s) => pick(s).flatMap(([a, b]) => (b - a > 0.05 ? strip(slice(s.pts, a, b), s.w) : []))));
const spans = (s, f) => s.marks.filter(f).map((m) => [m.s0, m.s1]);
const plainC = strips((s) => cutOut(s, s.marks.filter((m) => 'txl'.includes(m.k)))), crossC = strips((s) => spans(s, (m) => m.k === 'x'));
const brickS = strips((s) => spans(s, (m) => m.b && m.k !== 't')), greyS = strips((s) => cutOut(s, s.marks.filter((m) => m.b || m.k === 't')));

const squares = []; for (let j = 0; j < TN[1]; j += SQ) for (let i = 0; i < TN[0]; i += SQ) squares.push({ i, j, ni: Math.min(SQ, TN[0] - i), nj: Math.min(SQ, TN[1] - j) });
const around = (q, m) => [Math.max(box[0], o[0] + q.i * TILE - m), Math.max(box[1], o[1] + q.j * TILE - m), Math.min(box[2], o[0] + (q.i + q.ni) * TILE + m), Math.min(box[3], o[1] + (q.j + q.nj) * TILE + m)];
const within = (q, m) => { const w = around(q, m); return w[0] < w[2] && w[1] < w[3] ? w : null; };
const store = (region, q, into) => { for (const [k, p] of tiles(region, o, TILE, q.ni, q.nj, q.i, q.j)) into.set(k, p); };

// first round: the asphalt and the slabs
const asphaltT = new Map(), walkT = new Map(), pavedT = new Map();
for (const q of squares) {
  const w = within(q, OVER); if (!w) continue; const W = rect(w), clip = (l) => (l.length ? both(union(l), W) : []);
  const walls = clip(grow(union(footC(w)), -0.2, 'miter')), steps = clip(flightC(w)), mall = clip(mallP(w)), lawn = clip(lawnC(w)); // (slabs run a little way under the walls)
  const rails = clip(trackC(w)), carriage = minus(rails.length ? close(union(clip(roadC(w)), close(rails, 2.4)), 0.35) : clip(roadC(w)), union(walls)), lot = minus(clip(lotC(w)), union(walls, carriage));
  // where a marked crossing runs over a parking lot it stays asphalt
  let walks = union(clip([...plainC(w), ...plazaC(w)]), minus(clip(crossC(w)), lot));
  walks = tidy(close(walks, 0.85), 0, 4); // (also the strip of grass between two walks side by side)
  walks = both(minus(walks, union(carriage, walls, clip(keepC(w)), steps, lawn)), W);
  let asphalt = union(carriage, lot.length ? open(minus(lot, walks), 0.4, 'miter') : []);
  // no needles where two roads part or a drive meets a lot: the asphalt's outline bends gently both ways
  if (asphalt.length) asphalt = minus(union(carriage.length ? open(carriage, 0.9) : [], close(open(asphalt, 1.1), 0.5)), union(walls, steps, mall));
  // slivers between a walk and the curb belong to the walk (the Mall's walks too)
  const paving = union(walks, mall); let gaps = [];
  if (paving.length && asphalt.length) {
    gaps = islands(open(minus(both(close(union(paving, asphalt), 0.62, 'miter'), W), union(paving, asphalt, walls, steps, lawn)), 0.03, 'miter')).filter((i) => i.area > 0.05).map((i) => i.outer);
    if (gaps.length) { const nearWalk = grow(paving, 0.03), nearRoad = grow(asphalt, 0.03); gaps = gaps.filter((p) => both([p], nearWalk).length && both([p], nearRoad).length); }
  }
  asphalt = tidy(clean(asphalt), 6, 2, w);
  const taken = union(asphalt, walls, steps, mall); walks = minus(clean(open(union(walks, gaps), 0.3, 'miter', 1.5)), taken);
  walks = tidy(minus(open(walks, 0.22, 'miter', 1.5), taken), 2.5, 3, w); // (cutting the roads out leaves needles of its own)
  Object.assign(q, { walls, steps, mall });
  const h = rect(within(q, HOLD)); q.asphalt = both(asphalt, h); q.walks = both(walks, h); q.paving = union(q.walks, both(mall, h));
  store(q.asphalt, q, asphaltT); store(q.walks, q, walkT); store(q.paving, q, pavedT);
}
say('asphalt and slabs');

// ---- where walks cross the asphalt ---------------------------------------------------------------------------------
const tileOf = (x, z) => Math.floor((x - o[0]) / TILE) + ',' + Math.floor((z - o[1]) / TILE);
const lookup = (t) => { const r = new Map([...t].map(([k, p]) => { const [i, j] = k.split(',').map(Number); return [k, rings(p, [o[0] + i * TILE, o[1] + j * TILE], CELL)]; })); return (x, z) => (r.get(tileOf(x, z)) || []).some((q) => pip(x, z, q)); };
const onAsphalt = lookup(asphaltT), onWalk = lookup(pavedT);
const mallStrokes = WALKS.map((w) => ({ pts: w.pts, w: w.w, len: length(w.pts), marks: [], mall: true }));
const painted = edits.filter((e) => e.op === 'zebra').map((e) => ({ at: e.at })); // crossings seen in the photos
const crossings = [], ramps = [], across = [], oddCross = []; // across: ways over asphalt with no crossing painted. Nothing is paved there, the road just runs on; parked cars keep clear
for (const s of [...net.strokes, ...mallStrokes]) {
  const STEP = 0.25, n = Math.ceil(s.len / STEP); let was = false, from = 0; const spans = [];
  const at = (d) => pointAt(s.pts, d), edge = (a, b) => { const A = onAsphalt(...at(a)); for (let k = 0; k < 8; k++) { const m = (a + b) / 2; if (onAsphalt(...at(m)) === A) a = m; else b = m; } return (a + b) / 2; };
  for (let k = 0; k <= n; k++) { const d = Math.min(s.len, k * STEP), now = onAsphalt(...at(d)); if (now && !was) from = k ? edge(d - STEP, d) : 0; if (!now && was) spans.push([from, edge(d - STEP, d)]); was = now; }
  if (was) spans.push([from, s.len]);
  for (const [a, b] of spans) {
    const len = b - a; if (len < 0.8) continue;
    const d = dir(at(a), at(b)); let road = null, along = false;
    for (let k = 0; k <= 12 && road?.c !== 'r'; k++) { const p = at(a + (len * k) / 12); for (const r of roads.near(p[0], p[1], 3)) if (r.gap < 0 && r.d < Math.max(1, len / 10)) { const t = turn(d, r.dir); if (Math.min(t, 180 - t) < 28) { along = true; continue; } if (!road || (r.ch.c === 'r' && road.c !== 'r')) road = { c: r.ch.c, dir: r.dir, q: r.q }; } }
    // two walks may meet at a point just off the curb: the crossing then runs on to the slab ahead of it
    const ahead = (e, sg) => { const p = at(e), u = dir(at(e - sg * Math.min(1.5, len / 2)), p); for (let k = 0.25; k <= 3.5; k += 0.25) { const q = [p[0] + u[0] * k, p[1] + u[1] * k]; if (!onAsphalt(...q)) return onWalk(q[0] + u[0] * 0.5, q[1] + u[1] * 0.5) ? { q, u } : null; } return null; };
    const end0 = a < 0.3, end1 = b > s.len - 0.3, go0 = end0 && road && len > 2 ? ahead(a, -1) : null, go1 = end1 && road && len > 2 ? ahead(b, 1) : null, open0 = end0 && !go0, open1 = end1 && !go1, full = !open0 && !open1, P = go0 ? go0.q : at(a), Q = go1 ? go1.q : at(b), mid = go0 || go1 ? lerp(P, Q, 0.5) : at((a + b) / 2), span = len + (go0 ? dist(P, at(a)) : 0) + (go1 ? dist(Q, at(b)) : 0);
    if (full) for (const g of [go0, go1]) if (g) ramps.push({ o: g.q, d: g.u, w: s.w });
    const tag = s.marks.find((m) => m.k === 'x' && m.s0 < b && m.s1 > a)?.m?.t?.m;
    if (!dist(at(a), at(b))) continue; if (len > 46 && !s.marks.some((m) => m.k === 'l' && m.s0 < b && m.s1 > a)) { oddCross.push({ p: mid, len }); continue; }
    for (const [e, sg, skip] of [[a, -1, end0], [b, 1, end1]]) if (!skip) { const p = at(e), q = at(e + sg * 0.8); if (onWalk(...q) || onWalk(...at(e + sg * 0.3))) ramps.push({ o: p, d: dir(p, at(e + sg * 1.2)), w: s.w }); } // (or 0.3: a narrow island)
    if ((!full && !road) || (along && (!road || len > 16))) continue;
    const t = road ? turn(d, road.dir) : 90; if (Math.min(t, 180 - t) < 28) continue;
    if (!full) continue;
    const zebra = len < 46 && ((road?.c === 'r' ? tag !== 0 : tag === 1 && len < 22) || painted.some((p) => dist(p.at, mid) < 4.5 && (p.hit = true)));
    if (zebra) { const rd = road?.dir || [-d[1], d[0]]; crossings.push({ x: mid[0], z: mid[1], dirx: rd[0], dirz: rd[1], width: Math.max(2.6, s.w), length: span * Math.abs(d[0] * -rd[1] + d[1] * rd[0]), crx: d[0], crz: d[1], road: road?.c || 's' }); }
    else across.push(...strip(slice(s.pts, a - 0.05, b + 0.05), s.w));
  }
}
// two ways over the same spot are one crossing
for (let i = 0; i < crossings.length; i++) for (let j = crossings.length - 1; j > i; j--) { const A = crossings[i], B = crossings[j]; if (Math.hypot(A.x - B.x, A.z - B.z) < 2.2 && Math.abs(A.crx * B.crx + A.crz * B.crz) > 0.9) { if (B.width > A.width) A.width = B.width; crossings.splice(j, 1); } }
for (const c of crossings) if (c.crx * -c.dirz + c.crz * c.dirx < 0) { c.crx *= -1; c.crz *= -1; }
say('crossings', crossings.length, '; seen in a photo but not on any walk here:', painted.filter((p) => !p.hit).map((p) => p.at.join()).join(' ') || 'none');

// second round: curb ramps, brick, curb stones, and the openings in the lawn
const rampS = []; for (const r of ramps.map((r) => square(r, onAsphalt)).sort((a, b) => b.w - a.w)) if (!rampS.some(({ r: q }) => Math.hypot(q.o[0] - r.o[0], q.o[1] - r.o[1]) < 0.5 && q.d[0] * r.d[0] + q.d[1] * r.d[1] > 0.94)) rampS.push(shape(r));
const rampOut = [], rampAt = new Map(), noStallT = new Map(), acrossC = bag(across), T = {}, cm = (v) => Math.round(v * 100); let lawnArea = 0;
const zebraC = bag(crossings.flatMap((c) => { const h = [c.crx * c.length * 0.6, c.crz * c.length * 0.6]; return strip([[c.x - h[0], c.z - h[1]], [c.x + h[0], c.z + h[1]]], c.width + 0.4); }));
const put = (name, region, q, extra) => { let t = 0; for (const [k, p] of tiles(region, o, TILE, q.ni, q.nj, q.i, q.j)) { const [i, j] = k.split(',').map(Number), b = [o[0] + i * TILE, o[1] + j * TILE]; t += putTile(name, k, p, b, extra); } return t; };
function putTile(name, key, p, b, extra) {
  for (const r of rings(p, b, CELL)) {
    const q = []; for (const [x, z] of r) { const X = cm(x - b[0]), Z = cm(z - b[1]), n = q.length; if (n && q[n - 2] === X && q[n - 1] === Z) continue; q.push(X, Z); }
    while (q.length > 2 && q[0] === q[q.length - 2] && q[1] === q[q.length - 1]) q.length -= 2; if (q.length < 6) continue;
    let A = 0; for (let n = 0; n < q.length; n += 2) { const m = (n + 2) % q.length; A += q[n] * q[m + 1] - q[m] * q[n + 1]; } if (Math.abs(A) < 60) continue;
    ((T[key] ||= {})[name] ||= []).push(extra === undefined ? q : [extra, ...q]);
  }
  return area(p);
}
const clip2 = (l, W) => (l.length ? both(union(l), W) : []);
const sums = { c: 0, b: 0, k: 0, r: 0, p: 0 }, dbgOut = { c: [], b: [], k: [], r: [], p: [] };
for (const q of squares) {
  const w = q.asphalt && within(q, HOLD); if (!w) continue; const W = rect(w), { asphalt, walls, steps } = q; let { walks, paving } = q, ramped = [];
  const here = rampS.filter(({ b }) => b[0] < w[2] && b[2] > w[0] && b[1] < w[3] && b[3] > w[1]), solid = union(walls, steps, esjC(w));
  // a scrap of grass shut in between walks, ramps and the curb is paved too
  if (here.length) {
    const beside = minus(both(union(here.flatMap((s) => s.own)), W), union(solid, asphalt)), all = union(asphalt, paving, solid, beside), scraps = islands(all).flatMap((i) => i.holes).map((h) => [...h].reverse()).filter((h) => Math.abs(area([h])) < 5);
    if (scraps.length) { const near = grow(scraps, 0.05); walks = union(walks, minus(union(scraps, islands(beside).filter((i) => both([i.outer], near).length && area([i.outer]) < 6).map((i) => i.outer)), union(asphalt, solid, both(union(mallP(w)), W)))); paving = union(paving, walks); }
  }
  const slabs = union(walks, both(union(mallS(w)), W));
  for (const { shape: s, on, side, p } of rampPieces(here, { paving: slabs, asphalt, solid: union(solid, minus(paving, slabs)) })) {
    if (!rampAt.has(on)) { rampAt.set(on, rampOut.length); rampOut.push({ o: on.p, d: on.u, w: side ? 0 : s.r.w, l: on.l }); }
    const n = put('p', p, q, rampAt.get(on)); sums.p += n; if (n) dbgOut.p.push(...p); ramped.push(...p);
  }
  ramped = union(ramped); walks = tidy(minus(walks, ramped), 0.4, 0.4, w);
  store(both(grow(union(clip2(acrossC(w), W), clip2(zebraC(w), W), clip2(crossC(w), W), ramped), 0.35), W), q, noStallT);
  // brick: real brick walks and squares; a concrete walk that crosses one runs through it, so the two meet edge to edge
  let brick = minus(union(minus(union(brickS(w)), union(greyS(w))), brickC(w)), union(greyC(w))); if (brick.length) brick = tidy(open(both(brick, walks), 0.2, 'miter'), 1.2, 0.5, w);
  const concrete = tidy(minus(walks, brick), 0.25, 0.1, w);
  // the curb stone along every edge of the asphalt that no slab stands on
  const curb = asphalt.length ? tidy(minus(both(grow(asphalt, KERB, 'miter', 2), W), union(asphalt, walks, ramped, paving, steps, walls, esjC(w))), 0.12, 0.05, w) : [];
  for (const [n, reg] of [['c', concrete], ['b', brick], ['k', curb], ['r', asphalt]]) { sums[n] += put(n, reg, q); if (debug) dbgOut[n].push(...islands(both(reg, rect(within(q, 0) || w)))); }
  // the lawn mesh is opened up under everything that lies lower than it
  for (const [key, p] of tiles(union(asphalt, ramped, steps), o, TILE, q.ni, q.nj, q.i, q.j)) {
    const [i, j] = key.split(',').map(Number), b = [o[0] + i * TILE, o[1] + j * TILE], e = [...b, Math.min(b[0] + TILE, o[0] + (core.nx - 1) * 4), Math.min(b[1] + TILE, o[1] + (core.nz - 1) * 4)]; if (e[0] >= e[2] || e[1] >= e[3]) continue;
    lawnArea += putTile('g', key, minus(rect(e), union(p, cutoutC(e))), b); (T[key] ||= {}).x = 1;
  }
}
const noStall = lookup(noStallT), stalls = stallRows({ lots: lots.filter((r) => Math.abs(r[0][0] - ESJ_LOT.west) > 0.2 || Math.abs(r[0][1] - ESJ_LOT.north) > 0.2), roads: roads.ways.map((w) => { const pts = []; for (let k = 0; k < w.p.length; k += 2) pts.push([w.p[k] / 10, w.p[k + 1] / 10]); return { pts, hw: w.w / 20 }; }), asphalt: onAsphalt, blocked: noStall }); // (ESJ's lot has its own)
say(`parking: ${stalls.rows.reduce((s, r) => s + r[5], 0)} stalls in ${stalls.rows.length} rows; lots without one: ${stalls.bare.map((r) => r[0].map(Math.round).join(',')).join('  ') || 'none'}`);
say('curbs, ramps', rampOut.length, 'steps', flights.length, 'tiles', Object.keys(T).length);

// ---- doors: does a walk reach each one? (reported for review) ------------------------------------------------------
const doorGaps = doors.filter(([x, z, nx, nz]) => ![0.5, 1, 1.6].some((t) => onWalk(x + nx * t, z + nz * t) || onAsphalt(x + nx * t, z + nz * t) || flights.some(({ m, s }) => segNear([x + nx * t, z + nz * t], m.A, m.B).d < s.w / 2 + 0.3)));

// ---- the walking graph: strokes split wherever they meet ------------------------------------------------------------
const links = edits.filter((e) => e.op === 'link').map((e) => ({ pts: e.pts, w: 2, len: length(e.pts), marks: [], link: true }));
{ // a walk that ends in a square carries on, unseen, to the nearest walk across it, so people can get through
  const g = new Grid(20); net.strokes.forEach((s) => s.pts.slice(1).forEach((b, i) => g.add({ s, a: s.pts[i], b }, bbox([s.pts[i], b]))));
  for (const s of net.strokes) for (const p of [s.pts[0], s.pts.at(-1)]) {
    const all = [...g.near(p[0], p[1], 30)].filter((q) => q.s !== s).map((q) => segNear(p, q.a, q.b)).filter((h) => h.d < 30).sort((a, b) => a.d - b.d); if (!all.length || all[0].d < 0.9 || !onWalk(...p)) continue;
    const ok = (q, d) => { for (let t = 0.5; t < d; t += 0.5) if (!onWalk(p[0] + (q[0] - p[0]) * t / d, p[1] + (q[1] - p[1]) * t / d)) return false; return true; };
    const hit = all.find((h) => ok(h.q, h.d)); if (hit) links.push({ pts: [p, hit.q], w: 2.4, len: hit.d, marks: [], link: true });
  }
  say('links across squares', links.length);
}
const asLine = (w) => { const pts = []; for (let k = 0; k < w.p.length; k += 2) pts.push([w.p[k] / 10, w.p[k + 1] / 10]); return { pts, w: w.w / 10, len: length(pts), marks: [], guided: !!w.guided, mall: !!w.mall }; };
const fixed = (raw.pedestrianWays || []).filter((w) => w.guided || w.mall).map(asLine);
const lines = [...net.strokes, ...links, ...fixed], sg = new Grid(20), cuts = lines.map(() => []);
lines.forEach((s, si) => s.pts.slice(1).forEach((b, i) => sg.add({ si, i, a: s.pts[i], b }, bbox([s.pts[i], b]))));
lines.forEach((s, si) => { let d0 = 0; for (let i = 0; i + 1 < s.pts.length; i++) { const a = s.pts[i], b = s.pts[i + 1], l = dist(a, b);
  for (const q of sg.hits(bbox([a, b]), 1.8)) { if (q.si <= si) continue; const x = cross(a, b, q.a, q.b); let p = null; if (x && x.t * l > -0.01 && x.t * l < l + 0.01 && x.u >= -0.01 && x.u <= 1.01) p = x.p; else for (const [e, A, B] of [[a, q.a, q.b], [b, q.a, q.b], [q.a, a, b], [q.b, a, b]]) { const h = segNear(e, A, B); if (h.d < (s.guided || lines[q.si].guided || s.mall || lines[q.si].mall ? 1.6 : 0.9)) { p = h.q; break; } }
    if (!p) continue; const k = [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]; cuts[si].push([lineNear(p, s.pts).s, k]); cuts[q.si].push([lineNear(p, lines[q.si].pts).s, k]); }
  d0 += l; } });
const ways = [];
lines.forEach((s, si) => {
  const stops = cuts[si].sort((a, b) => a[0] - b[0]), put = (list, p) => { const X = Math.round(p[0] * 10), Z = Math.round(p[1] * 10); const n = list.length; if (n && Math.abs(list[n - 2] - X) + Math.abs(list[n - 1] - Z) < 3) { return; } list.push(X, Z); };
  const st = s.marks.filter((m) => m.k === 't'), all = [0, ...st.flatMap((m) => [m.s0, m.s1]), s.len].sort((a, b) => a - b);
  for (let i = 0; i + 1 < all.length; i++) { const [a, b] = [all[i], all[i + 1]]; if (b - a < 0.05) continue; const m = st.find((q) => q.s0 <= a + 0.01 && q.s1 >= b - 0.01), p = []; const verts = [[a, pointAt(s.pts, a)]]; let d = 0; for (let k = 1; k + 1 < s.pts.length; k++) { d += dist(s.pts[k - 1], s.pts[k]); if (d > a + 0.2 && d < b - 0.2) verts.push([d, s.pts[k], true]); } verts.push([b, pointAt(s.pts, b)]);
    const joins = stops.filter(([d]) => d > a - 0.5 && d < b + 0.5).map(([d, q]) => [d, q, 'j']); const list = [...verts.filter(([d]) => !joins.some(([e]) => Math.abs(e - d) < 0.45)), ...joins].sort((x, y) => x[0] - y[0]);
    for (const [, q, j] of list) { const X = Math.round(q[0] * 10), Z = Math.round(q[1] * 10), n = p.length; if (n && p[n - 2] === X && p[n - 1] === Z) continue; if (j === 'j' || !n || Math.hypot(p[n - 2] - X, p[n - 1] - Z) > 2) p.push(X, Z); } void put;
    if (p.length >= 4) ways.push({ c: m ? 't' : 'f', w: Math.round(s.w * 10), p, ...(s.brick || s.marks.some((q) => q.b && q.s0 <= a && q.s1 >= b) ? { s: 'b' } : {}), ...(s.link ? { link: 1 } : {}), ...(s.guided ? { guided: true } : {}), ...(s.mall ? { mall: true } : {}) }); }
});
// the steps ESJ's routes replace: no mapped path through its paving
{ const [x0, z0, x1, z1] = [ESJ_WEST.west - 0.5, ESJ_WEST.north - 0.5, ESJ_WEST.east + 0.5, ESJ_WEST.courtEnd + 0.5];
  for (let i = ways.length - 1; i >= 0; i--) { const w = ways[i]; if (w.guided || w.mall) continue; const parts = []; let run = null;
    for (let k = 0; k + 3 < w.p.length; k += 2) { const mx = (w.p[k] + w.p[k + 2]) / 20, mz = (w.p[k + 1] + w.p[k + 3]) / 20; if (mx > x0 && mx < x1 && mz > z0 && mz < z1) { run = null; continue; } if (!run) parts.push(run = [w.p[k], w.p[k + 1]]); run.push(w.p[k + 2], w.p[k + 3]); }
    if (parts.length !== 1 || parts[0].length !== w.p.length) ways.splice(i, 1, ...parts.map((p) => ({ ...w, p }))); } }
// is it all one network? islands too small to walk about on are only reported
const comps = (() => { const id = new Map(), up = [], len = []; const node = (x, z) => { const k = x + ',' + z; if (!id.has(k)) { id.set(k, up.length); up.push(up.length); len.push(0); } return id.get(k); }, find = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (const w of ways) for (let k = 0; k + 3 < w.p.length; k += 2) { const a = find(node(w.p[k], w.p[k + 1])), b = find(node(w.p[k + 2], w.p[k + 3])), l = Math.hypot(w.p[k + 2] - w.p[k], w.p[k + 3] - w.p[k + 1]) / 10; len[a] += l; if (a !== b) { up[b] = a; len[a] += len[b]; } }
  const at = new Map(); for (const [k, i] of id) { const r = find(i); if (!at.has(r)) at.set(r, k.split(',').map((v) => v / 10)); } return [...at].map(([r, p]) => ({ len: len[r], p })).sort((a, b) => b.len - a.len); })();
say(`walking graph: ${ways.length} ways in ${comps.length} pieces; largest ${comps.slice(0, 6).map((c) => Math.round(c.len)).join(', ')} m`);

// ---- write --------------------------------------------------------------------------------------------------------------
const r2 = (v) => Math.round(v * 100) / 100, r4 = (v) => Math.round(v * 1e4) / 1e4;
const out = {
  v: VERSION, walks: ways, roads: roads.ways,
  crossings: crossings.map((c) => ({ x: r2(c.x), z: r2(c.z), dirx: r4(c.dirx), dirz: r4(c.dirz), width: r2(c.width), length: r2(c.length), crx: r4(c.crx), crz: r4(c.crz), road: c.road })),
  ramps: rampOut.map((r) => [r2(r.o[0]), r2(r.o[1]), r4(r.d[0]), r4(r.d[1]), r2(r.w), ...(r.w ? [] : [r.l])]),
  flights: flights.map(({ s, m }) => ({ a: m.A.map(r2), b: m.B.map(r2), w: s.w, n: m.n, g: m.groups, ...(m.b ? { brick: 1 } : {}), ...(m.m?.t?.h || m.n >= 5 ? { rail: 1 } : {}) })),
  stalls: stalls.rows.map(([x, z, ax, az, side, n, deep, wide]) => [r2(x), r2(z), r4(ax), r4(az), side, n, deep, ...(wide === STALL ? [] : [wide])]),
  open: [...world.areas.filter((q) => q.t === 'plaza' && !q.far).map((q) => q.p), ...ofKind('area').map((r) => r.flatMap(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]))],
  tiles: T,
};
const buf = gzipSync(JSON.stringify(out), { level: 9 });
fs.writeFileSync(new URL('../data/walks.json.gz', import.meta.url), buf);
const manUrl = new URL('../data/manifest.json', import.meta.url), man = JSON.parse(fs.readFileSync(manUrl)); man.files['walks.json.gz'] = buf.length; fs.writeFileSync(manUrl, JSON.stringify(man, null, 1));
const count = (n) => Object.values(T).reduce((s, t) => s + (t[n]?.length || 0), 0), verts = (n) => Object.values(T).reduce((s, t) => s + (t[n] || []).reduce((q, r) => q + (r.length >> 1), 0), 0);
say(`wrote ${(buf.length / 1024).toFixed(0)} KB; rings/vertices ` + ['c', 'b', 'k', 'r', 'p', 'g'].map((n) => `${n} ${count(n)}/${verts(n)}`).join(', '));
say(`area m2: concrete ${sums.c.toFixed(0)}, brick ${sums.b.toFixed(0)}, asphalt ${sums.r.toFixed(0)}, curb ${sums.k.toFixed(0)}, ramps ${sums.p.toFixed(0)}; doors without a walk ${doorGaps.length}/${doors.length}; long stretches on asphalt ${oddCross.length}`);
if (debug) { const flat = (l) => l.map((i) => [fromC(i.outer), ...i.holes.map(fromC)].map((r) => r.map((p) => p.map(r2))));
  fs.writeFileSync(process.argv[dbg + 1], JSON.stringify({ strokes: net.strokes.map((s) => ({ pts: s.pts.map((p) => p.map(r2)), w: s.w, hand: s.hand, side: r2(s.side || 0), marks: s.marks.map((m) => [m.k, m.b ? 1 : 0, r2(m.s0), r2(m.s1)]) })), loose: net.log.loose, dropped: net.log.dropped, doorGaps, oddCross, missed: net.missed, comps, concrete: flat(dbgOut.c), brick: flat(dbgOut.b), curb: flat(dbgOut.k), asphalt: flat(dbgOut.r), across: across.map((p) => [fromC(p).map((v) => v.map(r2))]), ramps: dbgOut.p.map((p) => fromC(p).map((v) => v.map(r2))), flights: out.flights, crossings: out.crossings })); }
