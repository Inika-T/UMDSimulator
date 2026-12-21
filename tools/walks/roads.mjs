// The campus roads for the sidewalk bake: the mapped centre lines with their kinks rounded into curves and their width
// changes tapered. Ways keep their names and stay joined at the same places, so cars and buses follow them unchanged.
import { dist, dir, turn, lerp, fillet, length, pointAt, segNear, Grid, bbox, dedupe } from './geom.mjs';

const key = (p) => Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10);
const TAPER = 8; // metres along the road for each metre of width change (per side)

export function buildRoads(world, edits = []) {
  const ways = world.ways.filter((w) => !w.far && (w.c === 'r' || w.c === 's')).map((w) => {
    const pts = []; for (let k = 0; k < w.p.length; k += 2) pts.push([w.p[k] / 10, w.p[k + 1] / 10]);
    return { c: w.c, n: w.n, t: w._t || {}, hw: w.w / 20, pts: dedupe(pts), src: w };
  }).filter((w) => w.pts.length > 1 && !edits.some((e) => e.op === 'noroad' && w.pts.length && Math.min(...w.pts.slice(1).map((b, i) => segNear(e.at, w.pts[i], b).d)) < 1.5));
  for (const e of edits) if (e.op === 'roadwidth') { for (const w of ways) if ((e.name ? w.n === e.name : true) && (!e.at || Math.min(...w.pts.slice(1).map((b, i) => segNear(e.at, w.pts[i], b).d)) < 2)) w.hw = e.w / 2; }

  // how many road ends and passes meet at each vertex
  const deg = new Map(), ends = new Map();
  for (const w of ways) w.pts.forEach((p, i) => { const k = key(p), e = i === 0 || i === w.pts.length - 1; deg.set(k, (deg.get(k) || 0) + (e ? 1 : 2)); if (e) { if (!ends.has(k)) ends.set(k, []); ends.get(k).push({ w, end: i ? 1 : 0 }); } });

  // ways of one class that simply carry on into each other become one chain, so the join is curved like the rest
  const used = new Set(), chains = [];
  const onward = (w, end) => { const k = key(end ? w.pts.at(-1) : w.pts[0]); if (deg.get(k) !== 2) return null; const o = ends.get(k)?.find((e) => e.w !== w); return o && o.w.c === w.c && !used.has(o.w) ? o : null; };
  for (const w of ways) {
    if (used.has(w)) continue; used.add(w);
    const parts = [{ w, rev: false }];
    for (const side of [1, 0]) for (let at = { w, end: side };;) {
      const o = onward(at.w, at.end); if (!o) break; used.add(o.w);
      if (side) parts.push({ w: o.w, rev: o.end === 1 }); else parts.unshift({ w: o.w, rev: o.end === 0 });
      at = { w: o.w, end: 1 - o.end };
    }
    const pts = [], hw = [], joins = [];
    for (const { w: q, rev } of parts) { const p = rev ? q.pts.slice().reverse() : q.pts; if (pts.length) joins.push({ p: pts.at(-1) }); p.forEach((v, i) => { if (pts.length && !i) return; pts.push(v); }); hw.push({ hw: q.hw, len: length(p) }); }
    chains.push({ c: w.c, n: w.n, parts, raw: pts, joins, hw });
  }

  for (const ch of chains) {
    const shared = ch.raw.map((p, i) => i > 0 && i < ch.raw.length - 1 && deg.get(key(p)) > 2);
    ch.pts = fillet(ch.raw, { dev: ch.c === 'r' ? 0.8 : 0.6, maxT: ch.c === 'r' ? 30 : 14, lo: 1, hold: (i) => shared[i], step: ch.c === 'r' ? 4 : 7 });
    ch.len = length(ch.pts);
    // half width along the chain, eased where the number of lanes changes
    const raw = length(ch.raw), steps = []; let s = 0;
    for (const h of ch.hw) { steps.push([s, h.hw]); s += h.len * ch.len / raw; }
    ch.half = (at) => {
      let i = 0; while (i + 1 < steps.length && at >= steps[i + 1][0]) i++;
      let h = steps[i][1];
      for (let j = 0; j < steps.length; j++) if (j !== i) { // a wider stretch nearby narrows into this one
        const gap = j > i ? steps[j][0] - at : at - (steps[j + 1]?.[0] ?? ch.len);
        h = Math.max(h, steps[j][1] - Math.max(0, gap) / TAPER);
      }
      return h;
    };
    ch.varies = new Set(ch.hw.map((h) => h.hw)).size > 1;
  }
  // back to ways, cut where the originals were joined (both sides share the point, to the centimetre)
  const cm = (v) => Math.round(v * 100) / 10;
  const out = [];
  for (const ch of chains) {
    let at = 0, s0 = 0;
    ch.parts.forEach(({ w, rev }, i) => {
      const last = i === ch.parts.length - 1, join = last ? null : ch.joins[i].p;
      let s1 = ch.len;
      if (join) { let best = Infinity, s = 0; for (let k = 0; k + 1 < ch.pts.length; k++) { const n = segNear(join, ch.pts[k], ch.pts[k + 1]), l = dist(ch.pts[k], ch.pts[k + 1]); if (s + l >= s0 && n.d < best) { best = n.d; s1 = s + l * n.t; } s += l; } }
      const p = []; let s = 0; p.push(pointAt(ch.pts, s0));
      for (let k = 1; k < ch.pts.length; k++) { s += dist(ch.pts[k - 1], ch.pts[k]); if (s > s0 + 0.05 && s < s1 - 0.05) p.push(ch.pts[k]); }
      p.push(pointAt(ch.pts, s1));
      const q = rev ? p.reverse() : p, src = { ...w.src, p: q.flatMap(([x, z]) => [cm(x), cm(z)]), w: Math.round(w.hw * 20) }; delete src._t;
      out.push(src); s0 = s1; at++;
    });
  }

  // index for "which road is this walk beside?"
  const grid = new Grid(20);
  chains.forEach((ch) => { let s = 0; for (let i = 0; i + 1 < ch.pts.length; i++) { const a = ch.pts[i], b = ch.pts[i + 1], l = dist(a, b); grid.add({ ch, a, b, s, l, d: dir(a, b) }, bbox([a, b])); s += l; } });
  // roads near (x, z), nearest edge first: { ch, d (to the centre line), q, half, gap (to the edge), dir }
  function near(x, z, reach = 14) {
    const best = new Map();
    for (const g of grid.near(x, z, reach)) {
      const n = segNear([x, z], g.a, g.b); if (n.d > reach) continue;
      const o = best.get(g.ch); if (!o || n.d < o.d) best.set(g.ch, { ch: g.ch, d: n.d, q: n.q, s: g.s + g.l * n.t, dir: g.d });
    }
    const list = [...best.values()]; for (const o of list) { o.half = o.ch.half(o.s); o.gap = o.d - o.half; }
    return list.sort((a, b) => a.gap - b.gap);
  }
  // the roads that meet at each junction, for the curved corners: [{ p, arms: [{ dir, half, c, len }] }]
  const nodes = new Map();
  for (const ch of chains) {
    let s = 0;
    const visit = (p, s) => { const k = key(p); if (!(deg.get(k) > 2)) return; if (!nodes.has(k)) nodes.set(k, { p, arms: [] });
      for (const sg of [1, -1]) { const room = sg > 0 ? ch.len - s : s; if (room < 0.5) continue; const at = pointAt(ch.pts, s + sg * Math.min(9, room)); nodes.get(k).arms.push({ dir: dir(p, at), half: ch.half(s + sg * Math.min(6, room)), c: ch.c, n: ch.n, len: room }); } };
    for (let i = 0; i < ch.pts.length; i++) { if (i) s += dist(ch.pts[i - 1], ch.pts[i]); visit(ch.pts[i], s); }
  }
  return { chains, ways: out, near, nodes: [...nodes.values()], deg, key };
}
