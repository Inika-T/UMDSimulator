// The walk network for the sidewalk bake. Takes the mapped footways (everything outside McKeldin Mall's own plan) and
// returns tidy strokes: long walks run straight through junctions, sidewalks keep one distance from their road or sit
// on its curb, walks that meet share a point, and doubled-up lines and loose stubs are gone.
import { cleanFootways } from '../../src/pathclean.js';
import { planWays, WALKS, inArea } from '../../src/mall-plan.js';
import { dist, dir, turn, lerp, length, segNear, lineNear, pointAt, dirAt, slice, dedupe, cross, simplify, fillet, pip, bbox, Grid } from './geom.mjs';

const RULES = {
  MERGE: 2.4,       // junctions nearer than this become one
  SNAP: 1.7,        // a junction this close to another walk moves onto it
  THROUGH: 38,      // a walk carries on through a junction when it turns less than this, degrees
  STRAIGHT: 1.1,    // how far a run may move to become a straight line
  BESIDE: 22,       // a walk within this many degrees of a road runs along it
  REACH: 5.5,       // and within this far of its edge, metres
  CURB: 1.15,       // a verge narrower than this is closed up: the walk sits on the curb
  RUN: 9,           // shortest stretch treated as a roadside sidewalk
  STUB: 7,          // loose ends shorter than this that lead nowhere are dropped
};
const FOOT = new Set(['f', 'm', 't']);
const KIND = (w) => (w.c === 't' ? 't' : w._t?.k === 'x' ? 'x' : w._t?.k === 's' ? 's' : 'f');

export function buildNet({ world, roads, edits = [], blockedRings, doors = [], lots = [], served = () => false }) {
  const bgrid = new Grid(20); for (const r of blockedRings) bgrid.add(r, r.bb ||= bbox(r));
  const blocked = (x, z) => { for (const r of bgrid.near(x, z)) if (x > r.bb[0] && x < r.bb[2] && z > r.bb[1] && z < r.bb[3] && pip(x, z, r)) return true; return false; };
  const through = (a, b) => { const l = dist(a, b), n = Math.ceil(l / 0.8); let hit = 0; for (let i = 1; i < n; i++) { const p = lerp(a, b, i / n); if (blocked(p[0], p[1])) hit++; } return hit * 0.8; };
  const log = { merged: 0, snapped: 0, dropped: [], loose: [], curb: 0, verge: 0, curbLen: 0, vergeLen: 0 };

  // ---- 1. the mapped footways, joined to the Mall's plan exactly as the game does
  const keep = (x, z) => x > -650 && x < -300 && z > -1720 && z < -700;
  const raw = planWays(cleanFootways(world.ways, blocked, keep), blocked).filter((w) => !w.far && FOOT.has(w.c));
  const nodes = [], byKey = new Map();
  const node = (x, z, fixed = false) => { const k = Math.round(x * 10) + ',' + Math.round(z * 10); let i = byKey.get(k); if (i === undefined) { i = nodes.length; byKey.set(k, i); nodes.push({ p: [x, z], fixed: false, e: new Set() }); } if (fixed) nodes[i].fixed = true; return i; };
  let edges = new Map(); let eid = 0;
  const addEdge = (a, b, m) => { if (a === b) return; for (const k of nodes[a].e) { const e = edges.get(k); if (e.a === b || e.b === b) { e.m = e.m.w >= m.w ? e.m : m; return; } } const id = eid++; edges.set(id, { id, a, b, m }); nodes[a].e.add(id); nodes[b].e.add(id); };
  const dropEdge = (id) => { const e = edges.get(id); nodes[e.a].e.delete(id); nodes[e.b].e.delete(id); edges.delete(id); };
  // the Mall's walks end here: these points can't move
  const mallEnds = WALKS.flatMap((w) => [[w.pts[0], w], [w.pts[w.pts.length - 1], w]]);
  for (const w of raw) {
    const m = { k: KIND(w), w: w.w / 10, b: w.s === 'b', t: w._t || {}, n: w.n };
    if (m.t.x && m.k !== 't') m.priv = true;
    let prev = null;
    for (let k = 0; k < w.p.length; k += 2) { const p = [w.p[k] / 10, w.p[k + 1] / 10], i = node(p[0], p[1]); if (prev !== null) addEdge(prev, i, m); prev = i; }
  }
  for (const [p, w] of mallEnds) for (const n of nodes) if (dist(n.p, p) < 0.16) { n.fixed = true; n.p = p.slice(); n.mall = w.w; }
  const onEdgeOfMall = (p) => inArea(p[0], p[1]);

  // ---- 2. corrections by hand that take walks away (tools/walks/edits): before any tidying, so nothing snaps to them
  const cutBetween = (a, b, tol = 3) => { // take out the walk between two spots on it
    const near = (p) => { let best = null; for (const e of edges.values()) { const n = segNear(p, nodes[e.a].p, nodes[e.b].p); if (n.d < tol && (!best || n.d < best.d)) best = { ...n, e }; } return best; };
    const split = (p) => { const h = near(p); if (!h) return -1; if (h.t < 0.02 || dist(h.q, nodes[h.e.a].p) < 0.4) return h.e.a; if (h.t > 0.98 || dist(h.q, nodes[h.e.b].p) < 0.4) return h.e.b; const i = node(h.q[0], h.q[1]), { a, b, m } = h.e; dropEdge(h.e.id); addEdge(a, i, m); addEdge(i, b, m); return i; };
    const A = split(a), B = split(b); if (A < 0 || B < 0) return false;
    const D = new Map([[A, 0]]), P = new Map(), open = [A];
    while (open.length) { open.sort((i, j) => D.get(i) - D.get(j)); const i = open.shift(); if (i === B) break; for (const id of nodes[i].e) { const e = edges.get(id), j = e.a === i ? e.b : e.a, d = D.get(i) + dist(nodes[i].p, nodes[j].p); if (d < (D.get(j) ?? Infinity)) { D.set(j, d); P.set(j, id); if (!open.includes(j)) open.push(j); } } }
    if (!P.has(B)) return false;
    for (let i = B; i !== A;) { const id = P.get(i), e = edges.get(id), j = e.a === i ? e.b : e.a; dropEdge(id); i = j; }
    for (const end of [A, B]) { // what is left hanging goes too, if it is short and leads to no door
      const run = []; let i = end, l = 0; while (nodes[i].e.size === (run.length ? 2 : 1) && !nodes[i].fixed) { const id = [...nodes[i].e].find((k) => !run.includes(k)), e = edges.get(id), j = e.a === i ? e.b : e.a; run.push(id); l += dist(nodes[i].p, nodes[j].p); i = j; if (l > 14) break; }
      if (l <= 14 && nodes[i].e.size > 1 && !doors.some((d) => dist(d, nodes[end].p) < 4)) for (const id of run) dropEdge(id);
    }
    return true;
  };
  const missed = [];
  for (const e of edits) {
    if (e.op === 'cut') { if (!cutBetween(e.from, e.to, e.tol) && !cutBetween(e.from, e.to, 6.5)) missed.push(e); } // (a finished walk can lie some metres off its mapped line)
    if (e.op === 'clear') { // every walk inside a ring goes; those that cross its edge stop there
      let n = 0;
      for (const g of [...edges.values()]) { const a = nodes[g.a].p, b = nodes[g.b].p, ts = [0, 1]; for (let i = 0; i < e.ring.length; i++) { const x = cross(a, b, e.ring[i], e.ring[(i + 1) % e.ring.length]); if (x && x.t > 0 && x.t < 1 && x.u >= 0 && x.u <= 1) ts.push(x.t); }
        ts.sort((p, q) => p - q); const parts = ts.slice(1).map((t, i) => [ts[i], t]).filter(([p, q]) => q - p > 1e-6), inside = parts.map(([p, q]) => { const c = lerp(a, b, (p + q) / 2); return pip(c[0], c[1], e.ring) && !(e.keep || []).includes(g.m.k); });
        if (!inside.some(Boolean)) continue; n++; dropEdge(g.id);
        parts.forEach(([p, q], i) => { if (inside[i]) return; const A = lerp(a, b, p), B = lerp(a, b, q); addEdge(p === 0 ? g.a : node(A[0], A[1]), q === 1 ? g.b : node(B[0], B[1]), g.m); }); }
      if (!n && !e.quiet) missed.push(e);
    }
    if (e.op === 'kind') { let hit = null; for (const g of edges.values()) { const n = segNear(e.at, nodes[g.a].p, nodes[g.b].p); if (n.d < 2.5 && (!hit || n.d < hit.d)) hit = { d: n.d, m: g.m }; } if (hit) { const m = { ...hit.m, k: e.k }; for (const g of edges.values()) if (g.m === hit.m) g.m = m; } else missed.push(e); }
  }

  const deg = (i) => nodes[i].e.size;
  const crossesRoad = (a, b) => { const c = lerp(a, b, 0.5); for (const r of roads.near(c[0], c[1], dist(a, b) + 2)) { const s = (p) => (p[0] - r.q[0]) * -r.dir[1] + (p[1] - r.q[1]) * r.dir[0]; if (s(a) * s(b) < 0) return true; } return false; };

  // ---- 3. junctions that nearly coincide become one
  {
    const order = nodes.map((_, i) => i).filter((i) => deg(i) && deg(i) !== 2).sort((a, b) => nodes[b].fixed - nodes[a].fixed || deg(b) - deg(a));
    const grid = new Grid(8), to = new Map();
    for (const i of order) {
      const n = nodes[i]; let hit = null;
      if (!n.fixed) for (const j of grid.near(n.p[0], n.p[1], RULES.MERGE)) {
        const d = dist(nodes[j].p, n.p); if (d > RULES.MERGE || (hit && d > hit.d) || crossesRoad(n.p, nodes[j].p)) continue;
        if ([...n.e].some((id) => { const e = edges.get(id); return (e.a === j || e.b === j) && e.m.k === 't'; })) continue; // a short flight of steps
        hit = { d, j };
      }
      if (hit) { to.set(i, hit.j); log.merged++; } else grid.add(i, [n.p[0], n.p[1], n.p[0], n.p[1]]);
    }
    for (const [i, j] of to) for (const id of [...nodes[i].e]) { const e = edges.get(id), a = e.a === i ? j : e.a, b = e.b === i ? j : e.b; dropEdge(id); addEdge(a, b, e.m); }
  }
  // ---- 4. a junction or loose end just off another walk moves onto it
  for (let pass = 0; pass < 2; pass++) {
    const grid = new Grid(12); for (const e of edges.values()) grid.add(e.id, bbox([nodes[e.a].p, nodes[e.b].p]));
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i], d = deg(i); if (!d || d === 2 || n.fixed) continue;
      const reach = d === 1 ? 2.6 : RULES.SNAP; let hit = null;
      for (const id of grid.near(n.p[0], n.p[1], reach)) {
        const e = edges.get(id); if (!e || e.a === i || e.b === i || e.m.k === 't') continue;
        const s = segNear(n.p, nodes[e.a].p, nodes[e.b].p); if (s.d > reach || s.t < 0.03 || s.t > 0.97 || (hit && s.d > hit.d)) continue;
        hit = { ...s, e };
      }
      if (!hit || crossesRoad(n.p, hit.q)) continue;
      if (d !== 1) n.p = hit.q;
      const { a, b, m } = hit.e; dropEdge(hit.e.id);
      const j = d === 1 ? node(hit.q[0], hit.q[1]) : i; addEdge(a, j, m); addEdge(j, b, m); if (d === 1) addEdge(i, j, edges.get([...n.e][0]).m);
      log.snapped++;
    }
  }

  // ---- 5. chains between junctions, then strokes: chains that carry on through a junction
  const chains = [], seen = new Set();
  const walkChain = (start, id) => {
    const ids = [start], ms = []; let at = start, e = edges.get(id);
    while (e && !seen.has(e.id)) { seen.add(e.id); at = e.a === at ? e.b : e.a; ids.push(at); ms.push(e.m); if (deg(at) !== 2 || nodes[at].fixed) break; const nx = [...nodes[at].e].find((k) => !seen.has(k)); e = nx === undefined ? null : edges.get(nx); }
    chains.push({ ids, ms });
  };
  for (let i = 0; i < nodes.length; i++) if (deg(i) && (deg(i) !== 2 || nodes[i].fixed)) for (const id of [...nodes[i].e]) if (!seen.has(id)) walkChain(i, id);
  for (const e of edges.values()) if (!seen.has(e.id)) walkChain(e.a, e.id);
  const ends = new Map(); // node -> chain ends there
  const PT = (c) => c.ids.map((i) => nodes[i].p);
  for (const c of chains) { c.pts = PT(c); c.len = length(c.pts); c.w = c.ms.reduce((m, x) => Math.max(m, x.w), 0); c.link = [null, null]; for (const end of [0, 1]) { const i = end ? c.ids.at(-1) : c.ids[0]; if (!ends.has(i)) ends.set(i, []); const s = Math.min(7, c.len), p = end ? pointAt(c.pts, c.len - s) : pointAt(c.pts, s); ends.get(i).push({ c, end, out: dir(nodes[i].p, p), m: end ? c.ms.at(-1) : c.ms[0] }); } }
  for (const [i, list] of ends) {
    if (nodes[i].fixed) continue;
    const pairs = [];
    for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
      const A = list[a], B = list[b]; if (A.c === B.c) continue;
      let t = 180 - turn(A.out, B.out); const lim = list.length === 2 ? 62 : RULES.THROUGH; if (t > lim) continue;
      if (A.m.k !== B.m.k && (A.m.k === 's' || B.m.k === 's')) t += 6; if (Math.abs(A.m.w - B.m.w) > 1.3) t += 15; if (A.m.b !== B.m.b) t += 12;
      pairs.push({ t, A, B });
    }
    pairs.sort((p, q) => p.t - q.t);
    for (const { A, B } of pairs) if (!A.c.link[A.end] && !B.c.link[B.end]) { A.c.link[A.end] = { c: B.c, end: B.end }; B.c.link[B.end] = { c: A.c, end: A.end }; }
  }
  const strokes = [], done = new Set();
  for (const c0 of chains) {
    if (done.has(c0)) continue;
    let c = c0, end = 0; const guard = new Set([c0]);
    while (c.link[end]) { const n = c.link[end]; if (guard.has(n.c)) break; guard.add(n.c); c = n.c; end = 1 - n.end; }
    const pts = [], ids = [], ms = []; end = 1 - end; // now walk the other way, collecting
    for (;;) { done.add(c); const fwd = end === 1, p = fwd ? c.pts : c.pts.slice().reverse(), q = fwd ? c.ids : c.ids.slice().reverse(), m = fwd ? c.ms : c.ms.slice().reverse(); if (pts.length) { pts.push(...p.slice(1)); ids.push(...q.slice(1)); } else { pts.push(...p); ids.push(...q); } ms.push(...m); const n = c.link[end]; if (!n || done.has(n.c)) break; c = n.c; end = 1 - n.end; }
    strokes.push({ raw: pts, ids, ms });
  }

  // ---- 6. each stroke's shape
  for (const s of strokes) shape(s);
  function shape(s) {
    const L = length(s.raw), cum = [0]; for (let i = 1; i < s.raw.length; i++) cum.push(cum[i - 1] + dist(s.raw[i - 1], s.raw[i]));
    // one width for the whole stroke: the one most of it has
    const tally = new Map(); s.ms.forEach((m, i) => { if (m.k !== 't' || s.ms.every((q) => q.k === 't')) tally.set(m.w, (tally.get(m.w) || 0) + cum[i + 1] - cum[i]); });
    s.w = [...tally].sort((a, b) => b[1] - a[1])[0][0];
    for (const i of [s.ids[0], s.ids.at(-1)]) if (nodes[i].mall && Math.abs(nodes[i].mall - s.w) < 1.1) s.w = nodes[i].mall;
    s.side = s.ms.reduce((t, m, i) => t + (m.k === 's' || m.k === 'x' ? cum[i + 1] - cum[i] : 0), 0) / L;
    if (s.ms.every((m) => m.k === 't')) { s.pts = [s.raw[0], s.raw.at(-1)]; if (dist(...s.pts) < L * 0.8) s.pts = simplify(s.raw, 0.4); s.marks = marks(s, cum); return; }
    // samples along it, and the road each runs beside
    const n = Math.max(2, Math.ceil(L / 1.5)), smp = [];
    for (let k = 0; k <= n; k++) {
      const at = (L * k) / n, p = pointAt(s.raw, at), a = pointAt(s.raw, Math.max(0, at - 3)), b = pointAt(s.raw, Math.min(L, at + 3)), d = dir(a, b); let best = null;
      for (const r of roads.near(p[0], p[1], 16)) {
        const t = turn(d, r.dir); if (Math.min(t, 180 - t) > RULES.BESIDE) continue;
        const g = r.gap - s.w / 2, main = r.ch.c === 'r'; if (g > (main ? RULES.REACH : 1.4) || g < (main ? -4.4 : -1.8)) continue;
        const score = Math.abs(g) + (main ? 0 : 2.5); if (best && score > best.score) continue;
        const sd = Math.sign((p[0] - r.q[0]) * -r.dir[1] + (p[1] - r.q[1]) * r.dir[0]) * (t > 90 ? -1 : 1);
        best = { score, r, g, sd, name: r.ch.n || r.ch };
      }
      smp.push({ at, p, road: best });
    }
    const over = (g) => Math.max(0, g); // a walk the road lies over (the map has some roads wider than they are) sits on its curb
    const runs = []; let cur = null;
    for (const q of smp) { if (q.road && cur && cur.sd === q.road.sd && cur.c === q.road.r.ch.c && Math.abs(over(q.road.g) - over(cur.last)) < 1.6) { cur.list.push(q); cur.last = q.road.g; } else if (q.road) runs.push(cur = { list: [q], sd: q.road.sd, c: q.road.r.ch.c, last: q.road.g }); else cur = null; }
    // small breaks (a side street, a bus bay) don't end a run
    for (let i = 0; i + 1 < runs.length;) { const a = runs[i], b = runs[i + 1]; if (a.sd === b.sd && a.c === b.c && b.list[0].at - a.list.at(-1).at < 22 && Math.abs(a.last - b.list[0].road.g) < 1.6) { a.list.push(...b.list); a.last = b.last; runs.splice(i + 1, 1); } else i++; }
    const good = runs.filter((r) => r.list.at(-1).at - r.list[0].at >= RULES.RUN);
    const out = []; let at = 0;
    const free = (s0, s1) => { // a stretch away from roads: straight lines, gentle bends rounded
      if (s1 - s0 < 0.3) return;
      const p = slice(s.raw, s0, s1), l = length(p); let q = simplify(p, l > 14 ? RULES.STRAIGHT : 0.7, (a, b) => through(a, b) <= through2(p, a, b) + 0.9);
      out.push(...q.map((v) => ({ v })));
    };
    const through2 = (p, a, b) => { let t = 0; const i = p.indexOf(a), j = p.indexOf(b); for (let k = i; k < j; k++) t += through(p[k], p[k + 1]); return t; };
    for (const r of good) {
      const s0 = r.list[0].at, s1 = r.list.at(-1).at, gs = r.list.map((q) => over(q.road.g)).sort((a, b) => a - b), med = gs[gs.length >> 1], spread = gs[Math.floor(gs.length * 0.9)] - gs[Math.floor(gs.length * 0.1)];
      const vary = spread > 3.4; if (vary && (spread > 6 || s1 - s0 < 60)) continue; // it drifts away: not a sidewalk here
      const curb = !vary && med < RULES.CURB, mean = (l, i, n) => { let t = 0, c = 0; for (let k = -n; k <= n; k++) if (l[i + k] !== undefined) { t += l[i + k]; c++; } return t / c; };
      const wide = r.list.map((q) => over(q.road.g)), gap = vary ? wide.map((_, i) => mean(wide, i, 10)).map((g) => (g < RULES.CURB ? 0 : g)) : wide.map(() => (curb ? 0 : med)); // (a long one may leave the curb and come back)
      const trim = 1.5; free(at, Math.max(at, s0 === 0 ? 0 : s0 - trim));
      const off = r.list.map((q, i) => q.road.r.half + s.w / 2 + gap[i]), sm = off.map((_, i) => mean(off, i, vary ? 7 : 4));
      const line = r.list.map((q, i) => { const { q: c } = q.road.r, d = dir(c, q.p); return [c[0] + d[0] * sm[i], c[1] + d[1] * sm[i]]; });
      const clean = []; for (const p of line) { const k = clean.length; if (k > 1 && turn(dir(clean[k - 2], clean[k - 1]), dir(clean[k - 1], p)) > 100) continue; clean.push(p); } // folds on the inside of a bend
      out.push(...simplify(dedupe(clean, 0.05), 0.07).map((v) => ({ v, road: true })));
      at = s1 === L ? L : s1 + trim; log[curb ? 'curb' : 'verge']++; log[curb ? 'curbLen' : 'vergeLen'] += s1 - s0;
      (s.runs ||= []).push({ curb, gap: med, c: r.c, len: s1 - s0 });
    }
    free(at, L);
    if (!out.length) out.push({ v: s.raw[0] }, { v: s.raw.at(-1) });
    const v = []; for (const o of out) if (!v.length || dist(v.at(-1).v, o.v) > 0.25) v.push(o);
    if (nodes[s.ids[0]].fixed) v[0] = { v: nodes[s.ids[0]].p }; if (nodes[s.ids.at(-1)].fixed) v[v.length - 1] = { v: nodes[s.ids.at(-1)].p };
    if (v.length === 1) v.push({ v: s.raw.at(-1) });
    s.pts = v.map((o) => o.v); s.road = v.map((o) => !!o.road);
    s.marks = marks(s, cum);
  }
  // where along a stroke its steps, crossings and brick are (as points, re-measured once the shape is final)
  function marks(s, cum) { const out = []; let i = 0; while (i < s.ms.length) { let j = i; const tag = (m) => m.k + (m.b ? 'b' : ''); while (j + 1 < s.ms.length && tag(s.ms[j + 1]) === tag(s.ms[i])) j++; const m = s.ms[i]; if (m.k === 't' || m.k === 'x' || m.b) out.push({ k: m.k, b: m.b, m, a: s.raw[i], z: s.raw[j + 1], len: cum[j + 1] - cum[i] }); i = j + 1; } return out; }

  const squares = [...lots, ...edits.filter((e) => e.op === 'area').map((e) => e.ring)]; // a walk may end in one of these
  // ---- 7. walks drawn by hand, as their own strokes
  const snapTo = new Set();
  for (const e of edits) if (e.op === 'add') {
    const s = { raw: e.pts.map((p) => p.slice()), ids: [], ms: [], w: e.w || 2.4, hand: true, brick: !!e.brick, marks: [], loose: e.loose, curve: e.curve, free: e.free, over: !!e.over, wfix: e.wfix };
    s.pts = e.curve ? fillet(e.pts, { dev: 3, maxT: 20, lo: 1 }) : s.raw; if (e.stairs) s.marks.push({ k: 't', b: !!e.brick, m: { k: 't', t: { n: e.steps, h: e.rail } }, a: e.pts[0], z: e.pts.at(-1), len: length(e.pts) });
    strokes.push(s); snapTo.add(s);
  }
  for (const e of edits) if (e.op === 'width') { let hit = null; for (const s of strokes) { const n = lineNear(e.at, s.pts); if (n && n.d < 3.5 && (!hit || n.d < hit.d)) hit = { d: n.d, s }; } if (hit) { hit.s.w = e.w; hit.s.wfix = true; } else missed.push(e); }

  // ---- 7b. two walks side by side, all but touching, are one: for that stretch the lesser takes the other's line
  {
    const ok = strokes.filter((s) => s.pts.length > 1 && !s.over && !(s.ms.length && s.ms.every((m) => m.k === 't'))), g = new Grid(20), rank = new Map();
    ok.slice().sort((a, b) => (Math.abs(a.w - b.w) > 1.5 ? b.w - a.w : 0) || !!b.hand - !!a.hand || length(b.pts) - length(a.pts)).forEach((s, i) => rank.set(s, i));
    const put = (s) => { for (let i = 0; i + 1 < s.pts.length; i++) g.add({ s, i, pts: s.pts }, bbox([s.pts[i], s.pts[i + 1]])); }; log.joined = 0; log.joinedAt = [];
    for (const s of [...rank.keys()]) { // the greater ones first, so that three in a row end up on one line
      for (let guard = 0; guard < 8 && !s.hand; guard++) {
        const L = length(s.pts), runs = []; if (L < 12) break;
        for (let at = 0; at <= L; at += 1) {
          const p = pointAt(s.pts, at), d = dirAt(s.pts, at); let best = null;
          for (const q of g.near(p[0], p[1], 8)) { if (q.pts !== q.s.pts) continue; const a = q.pts[q.i], b = q.pts[q.i + 1], n = segNear(p, a, b), t = turn(d, dir(a, b)); if (n.d > (s.w + q.s.w) / 2 + 1.6 || Math.min(t, 180 - t) > 16 || (best && n.d > best.d)) continue; best = { d: n.d, s: q.s }; }
          if (!best) continue; const r = runs.find((r) => r.s === best.s && at - r.z < 6); if (r) { r.z = at; r.far = Math.max(r.far, best.d); } else runs.push({ s: best.s, a: at, z: at, far: best.d });
        }
        const r = runs.filter((r) => r.z - r.a > 11 && r.far > 0.3).sort((a, b) => b.z - b.a - a.z + a.a)[0]; if (!r) break;
        if (s.marks.some((m) => m.k === 't' && [m.a, m.z].some((p) => { const at = lineNear(p, s.pts).s; return at > r.a - 1 && at < r.z + 1; }))) break;
        const s0 = r.a < 4 ? 0 : r.a + 2.5, s1 = r.z > L - 4 ? L : r.z - 2.5, A = lineNear(pointAt(s.pts, s0), r.s.pts).s, B = lineNear(pointAt(s.pts, s1), r.s.pts).s;
        const mid = A < B ? slice(r.s.pts, A, B) : slice(r.s.pts, B, A).reverse();
        s.pts = dedupe([...(s0 ? slice(s.pts, 0, r.a) : []), ...mid, ...(s1 < L ? slice(s.pts, r.z, L) : [])], 0.05); log.joined++; log.joinedAt.push({ p: mid[mid.length >> 1], len: r.z - r.a });
      }
      put(s);
    }
  }

  // ---- 8. meet: the end of one walk lands on the centre line of the walk it joins, along its own direction
  const owner = new Map(); // node -> { mid: strokes through it, ends: [[stroke, end]] }
  for (const s of strokes) s.ids.forEach((i, k) => { if (!owner.has(i)) owner.set(i, { mid: [], ends: [] }); const o = owner.get(i); if (k === 0 || k === s.ids.length - 1) o.ends.push([s, k ? 1 : 0]); else if (!o.mid.includes(s)) o.mid.push(s); });
  const endP = (s, e) => (e ? s.pts.at(-1) : s.pts[0]), prevP = (s, e) => (e ? s.pts.at(-2) : s.pts[1]);
  const setEnd = (s, e, p) => { if (e) s.pts[s.pts.length - 1] = p.slice(); else s.pts[0] = p.slice(); };
  function land(s, e, line, reach = 6) { // carry the end on (or cut it back) to the line
    const a = prevP(s, e), b = endP(s, e), l = dist(a, b); let best = null;
    if (l > 0.4) for (let i = 0; i + 1 < line.length; i++) { const x = cross(a, b, line[i], line[i + 1]); if (!x || x.u < -0.001 || x.u > 1.001 || x.t * l < 0.4) continue; const over = Math.abs(x.t - 1) * l; if (over > reach || turn(dir(a, b), dir(line[i], line[i + 1])) < 18 || turn(dir(a, b), dir(line[i], line[i + 1])) > 162) continue; if (!best || over < best.over) best = { over, p: x.p }; }
    const n = lineNear(b, line); const p = best ? best.p : n.d < reach ? n.q : null; if (!p) return false;
    setEnd(s, e, p); return true;
  }
  for (let pass = 0; pass < 3; pass++) for (const [i, o] of owner) {
    const n = nodes[i]; if (n.fixed || !o.ends.length) continue;
    if (o.mid.length) { const main = o.mid.slice().sort((a, b) => length(b.pts) - length(a.pts))[0]; for (const [s, e] of o.ends) if (s !== main) land(s, e, main.pts); continue; }
    if (o.ends.length < 2) continue;
    if (o.ends.length === 2 && o.ends[0][0] === o.ends[1][0]) { setEnd(o.ends[1][0], o.ends[1][1], endP(o.ends[0][0], o.ends[0][1])); continue; }
    // a corner: where their lines cross, if that is close by
    const pts = []; for (let a = 0; a < o.ends.length; a++) for (let b = a + 1; b < o.ends.length; b++) { const [A, ea] = o.ends[a], [B, eb] = o.ends[b]; const x = cross(prevP(A, ea), endP(A, ea), prevP(B, eb), endP(B, eb)), t = turn(dir(prevP(A, ea), endP(A, ea)), dir(prevP(B, eb), endP(B, eb))); if (x && t > 24 && t < 156 && dist(x.p, n.p) < 5) pts.push(x.p); }
    const all = pts.length ? pts : o.ends.map(([s, e]) => endP(s, e)), c = [all.reduce((t, p) => t + p[0], 0) / all.length, all.reduce((t, p) => t + p[1], 0) / all.length];
    for (const [s, e] of o.ends) setEnd(s, e, c);
  }

  // ---- 9. gentle bends become curves
  for (const s of strokes) if (!s.hand && s.pts.length > 2) { const len = length(s.pts); s.pts = fillet(s.pts, { dev: 0.7, maxT: Math.min(9, len / 4), lo: 2, hi: 48, step: 6 }); }

  // ---- 10. loose ends: reach the walk, curb or wall they point at, or go
  const index = () => { const g = new Grid(20); for (const s of strokes) if (!s.dead) for (let i = 0; i + 1 < s.pts.length; i++) g.add({ s, i }, bbox([s.pts[i], s.pts[i + 1]])); return g; };
  let grid = index();
  const nearest = (p, not, r) => { let best = null; for (const { s, i } of grid.near(p[0], p[1], r)) { if (s === not || s.dead) continue; const n = segNear(p, s.pts[i], s.pts[i + 1]); if (n.d < r && (!best || n.d < best.d)) best = { ...n, s, i }; } return best; };
  const wallAhead = (p, d, r) => { for (let t = 0; t <= r; t += 0.25) if (blocked(p[0] + d[0] * t, p[1] + d[1] * t)) return t; return null; };
  const degEnd = (s, e) => { if (s.hand) return 1; const i = e ? s.ids.at(-1) : s.ids[0], o = owner.get(i); return nodes[i].fixed ? 9 : o.mid.length ? 9 : o.ends.length; };
  for (let pass = 0; pass < 2; pass++) { for (const s of strokes) {
    if (s.dead) continue;
    for (const e of [0, 1]) {
      if (degEnd(s, e) > 1 || s.loose) continue;
      const p = endP(s, e), d = dir(prevP(s, e), p), on = nearest(p, s, s.hand ? 3.2 : 3.6);
      if (on && on.d < 0.02) continue;
      if (on) { land(s, e, on.s.pts, 4.5); continue; }
      const w = wallAhead(p, d, 5); if (w !== null) { if (w > 0.3 && pass === 0) setEnd(s, e, [p[0] + d[0] * (w + 0.2), p[1] + d[1] * (w + 0.2)]); continue; }
      const r = roads.near(p[0], p[1], 14)[0]; if (r && r.gap < 4) { if (r.gap > -0.5 && turn(d, dir(p, r.q)) < 60) setEnd(s, e, [p[0] + d[0] * (r.gap + 0.8), p[1] + d[1] * (r.gap + 0.8)]); continue; }
      if (doors.some((q) => dist(q, p) < 4) || squares.some((r) => pip(p[0], p[1], r))) continue;
      if (onEdgeOfMall(p)) continue;
      if (!s.hand && length(s.pts) < RULES.STUB && pass === 1) { s.dead = true; log.dropped.push({ why: 'stub', p, len: length(s.pts) }); break; }
      if (pass === 1) log.loose.push({ p, len: length(s.pts) });
    }
  } grid = index(); }

  // ---- 10b. every door gets a walk: straight out from its middle to the first walk in front of it, else to the nearest
  log.spurs = 0; log.nodoor = [];
  for (const [x, z, nx, nz, dw = 2] of doors) {
    if (onEdgeOfMall([x, z]) || served(x, z)) continue;
    const step = [x + nx * 0.6, z + nz * 0.6], at = nearest(step, null, 4); if (at && at.d < at.s.w / 2 + 0.4) continue; // a walk is at the step already
    let hit = null;
    for (const { s, i } of grid.near(x + nx * 18, z + nz * 18, 19)) { // straight ahead, the first walk across the way
      if (s.dead) continue; const c = cross([x, z], [x + nx, z + nz], s.pts[i], s.pts[i + 1]); if (!c || c.t < 0.8 || c.t > 34 || c.u < 0 || c.u > 1 || (hit && c.t > hit.t)) continue; hit = { t: c.t, p: c.p };
    }
    const n = nearest([x + nx * 3, z + nz * 3], null, 26); let pts = null;
    const clearWay = (a, b) => through([a[0] + nx * 0.5, a[1] + nz * 0.5], b) < 0.5 && !crossesRoad(a, b);
    if (hit && clearWay([x, z], hit.p) && (!n || hit.t < n.d * 1.9 + 4)) pts = [[x - nx * 0.4, z - nz * 0.4], hit.p];
    else if (n) { const k = [x + nx * Math.max(1.8, Math.min(4, (n.q[0] - x) * nx + (n.q[1] - z) * nz)), z + nz * Math.max(1.8, Math.min(4, (n.q[0] - x) * nx + (n.q[1] - z) * nz))], e = nearest(k, null, 18); if (e && clearWay([x, z], k) && clearWay(k, e.q)) pts = dist(k, e.q) < 0.6 ? [[x - nx * 0.4, z - nz * 0.4], e.q] : [[x - nx * 0.4, z - nz * 0.4], k, e.q]; }
    if (!pts || length(pts) > 12) { // a street or a parking lot right in front is as good as a walk
      for (let t = 1; t <= (pts ? length(pts) * 0.7 : 34); t += 0.25) { const p = [x + nx * t, z + nz * t]; if (blocked(x + nx * (t + 0.5), z + nz * (t + 0.5))) break; if (roads.near(p[0], p[1], 14).some((r) => r.gap < 0) || lots.some((r) => pip(p[0], p[1], r))) { pts = [[x - nx * 0.4, z - nz * 0.4], [x + nx * (t + 0.6), z + nz * (t + 0.6)]]; break; } }
    }
    if (!pts) { log.nodoor.push([x, z]); continue; }
    const s = { raw: pts, pts, ids: [], ms: [], w: Math.max(2, Math.min(4, dw + 0.6)), hand: true, marks: [], spur: true }; strokes.push(s); log.spurs++;
    for (let i = 0; i + 1 < pts.length; i++) grid.add({ s, i }, bbox([pts[i], pts[i + 1]]));
  }

  // ---- 11. a line that only shadows a longer one goes
  for (const s of strokes.slice().sort((a, b) => length(a.pts) - length(b.pts))) {
    if (s.dead || s.hand || s.ms.some((m) => m.k === 't')) continue;
    const L = length(s.pts), n = Math.max(3, Math.ceil(L / 1.5)); let in_ = 0;
    for (let k = 0; k <= n; k++) { const at = (L * k) / n, p = pointAt(s.pts, at), d = dirAt(s.pts, at); let hit = false; for (const g of grid.near(p[0], p[1], 3)) { if (g.s === s || g.s.dead) continue; const a = g.s.pts[g.i], b = g.s.pts[g.i + 1], q = segNear(p, a, b), t = turn(d, dir(a, b)); if (q.d < (g.s.w / 2 + 0.5) && Math.min(t, 180 - t) < 22) { hit = true; break; } } if (hit) in_++; }
    if (in_ / (n + 1) > 0.86) { s.dead = true; log.dropped.push({ why: 'double', p: pointAt(s.pts, L / 2), len: L }); }
  }
  const live = strokes.filter((s) => !s.dead && length(s.pts) > 0.4);
  // steps, crossings and brick, as distances along the finished line
  for (const s of live) { s.len = length(s.pts); s.marks = s.marks.map((m) => { const a = lineNear(m.a, s.pts).s, z = lineNear(m.z, s.pts).s; return { ...m, s0: Math.min(a, z), s1: Math.max(a, z) }; }).filter((m) => m.s1 - m.s0 > 0.3); if (s.brick) s.marks.push({ k: 'f', b: true, s0: 0, s1: s.len, m: {} }); }
  return { strokes: live, log, missed, blocked };
}
