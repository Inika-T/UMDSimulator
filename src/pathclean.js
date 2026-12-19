// Tidies the mapped footways round McKeldin Mall before anything is painted or built from them. The map data has
// wiggles, near-duplicate lines and junctions a metre or two apart, which paint as blobs. Here nearby junctions are
// merged, each run between junctions is straightened, and doubled-up lines are dropped.
const REGION = { x0: -305, x1: 195, z0: -135, z1: 135 };
const SNAP = 3.2;     // junctions closer than this become one
const STRAIGHT = 2.4; // a run may be moved this far to make it a straight line
const inside = (x, z) => x > REGION.x0 && x < REGION.x1 && z > REGION.z0 && z < REGION.z1;
const foot = (w) => !w.far && !w.guided && (w.c === 'f' || w.c === 't' || w.c === 'm');

const segD = (px, pz, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return { d: Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t), t, x: a[0] + dx * t, z: a[1] + dz * t };
};

// keep: nodes (decimetre keys) other code finds by their exact position
export function cleanFootways(ways, blocked, keep = () => false) {
  const out = [], nodes = [], byKey = new Map(), edges = new Map();
  const node = (xd, zd) => {
    const key = xd + ',' + zd; let i = byKey.get(key);
    if (i === undefined) { i = nodes.length; byKey.set(key, i); nodes.push({ x: xd / 10, z: zd / 10, fixed: keep(xd, zd) }); }
    return i;
  };
  const addEdge = (a, b, w) => {
    if (a === b) return;
    const k = a < b ? a + ':' + b : b + ':' + a, e = edges.get(k);
    if (!e) edges.set(k, { a, b, w: w.w || 20, s: w.s, c: w.c });
    else e.w = Math.max(e.w, w.w || 20);
  };
  for (const w of ways) {
    if (!foot(w)) { out.push(w); continue; }
    let run = [];
    const flush = () => { if (run.length >= 4) out.push({ ...w, p: run }); run = []; };
    for (let k = 0; k + 3 < w.p.length; k += 2) {
      const [ax, az, bx, bz] = w.p.slice(k, k + 4);
      if (inside(ax / 10, az / 10) && inside(bx / 10, bz / 10)) {
        flush();
        addEdge(node(ax, az), node(bx, bz), w);
      } else {
        if (!run.length) run.push(ax, az);
        run.push(bx, bz);
        // a node shared with a path that leaves the region must stay where it is
        for (const [x, z] of [[ax, az], [bx, bz]]) if (inside(x / 10, z / 10)) nodes[node(x, z)].fixed = true;
      }
    }
    flush();
  }

  const degree = () => { const d = new Array(nodes.length).fill(0); for (const e of edges.values()) { d[e.a]++; d[e.b]++; } return d; };
  const rebuild = (map) => {
    const old = [...edges.values()]; edges.clear();
    for (const e of old) addEdge(map(e.a), map(e.b), e);
  };
  // 1. merge junctions that nearly coincide
  {
    const deg = degree(), to = nodes.map((_, i) => i), find = (i) => (to[i] === i ? i : (to[i] = find(to[i])));
    const order = nodes.map((_, i) => i).filter((i) => deg[i]).sort((a, b) => (nodes[b].fixed - nodes[a].fixed) || (deg[b] - deg[a]));
    const taken = [];
    for (const i of order) {
      const n = nodes[i];
      const hit = !n.fixed && taken.find((j) => Math.hypot(nodes[j].x - n.x, nodes[j].z - n.z) < (deg[i] === 2 && deg[j] === 2 ? 1.2 : SNAP));
      if (hit === undefined || hit === false) taken.push(i); else to[i] = hit;
    }
    rebuild(find);
  }
  // 2. a junction lying just off another path is moved onto it, so the two don't run side by side
  for (let pass = 0; pass < 2; pass++) {
    const deg = degree();
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (!deg[i] || n.fixed) continue;
      for (const [k, e] of edges) {
        if (e.a === i || e.b === i) continue;
        const p = [nodes[e.a].x, nodes[e.a].z], q = [nodes[e.b].x, nodes[e.b].z], s = segD(n.x, n.z, p, q);
        if (s.d > 2.4 || s.t < 0.05 || s.t > 0.95) continue;
        n.x = s.x; n.z = s.z; edges.delete(k); addEdge(e.a, i, e); addEdge(i, e.b, e);
        break;
      }
    }
  }
  // 3. straighten each run between junctions
  const deg = degree(), adj = nodes.map(() => []);
  for (const e of edges.values()) { adj[e.a].push(e); adj[e.b].push(e); }
  const used = new Set(), chains = [];
  const walk = (start, first) => {
    const ids = [start]; let e = first, at = start, w = 0, s = first.s, c = first.c;
    while (e && !used.has(e)) {
      used.add(e); w = Math.max(w, e.w); at = e.a === at ? e.b : e.a; ids.push(at);
      if (deg[at] !== 2 || nodes[at].fixed) break;
      e = adj[at].find((f) => !used.has(f));
    }
    chains.push({ ids, w, s, c });
  };
  for (let i = 0; i < nodes.length; i++) if (deg[i] !== 2 || nodes[i].fixed) for (const e of adj[i]) if (!used.has(e)) walk(i, e);
  for (const e of edges.values()) if (!used.has(e)) walk(e.a, e); // closed loops

  const clear = (a, b) => { for (let t = 0.02; t < 1; t += Math.min(0.1, 1 / Math.max(1, Math.hypot(b[0] - a[0], b[1] - a[1])))) if (blocked(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) return false; return true; };
  const simplify = (pts) => {
    if (pts.length < 3) return pts;
    let far = 0, at = 0;
    for (let i = 1; i + 1 < pts.length; i++) { const d = segD(pts[i][0], pts[i][1], pts[0], pts[pts.length - 1]).d; if (d > far) { far = d; at = i; } }
    if (far <= STRAIGHT && clear(pts[0], pts[pts.length - 1])) return [pts[0], pts[pts.length - 1]];
    at ||= pts.length >> 1;
    return [...simplify(pts.slice(0, at + 1)), ...simplify(pts.slice(at)).slice(1)];
  };
  const len = (p) => p.reduce((s, q, i) => (i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0), 0);
  let lines = chains.map((c) => {
    const raw = c.ids.map((i) => [nodes[i].x, nodes[i].z]), a = c.ids[0], b = c.ids[c.ids.length - 1];
    return { ...c, pts: simplify(raw), stub: (deg[a] === 1 && !nodes[a].fixed) || (deg[b] === 1 && !nodes[b].fixed) };
  }).filter((c) => !(c.stub && len(c.pts) < 4.5));
  // 4. drop a line that only shadows longer ones
  lines.sort((a, b) => len(b.pts) - len(a.pts));
  const kept = [];
  const near = (x, z) => kept.some((l) => l.pts.some((p, i) => i && segD(x, z, l.pts[i - 1], p).d < 2.6));
  for (const l of lines) {
    let covered = true;
    for (let i = 1; i < l.pts.length && covered; i++) for (let t = 0; t <= 1; t += 0.1) {
      if (!near(l.pts[i - 1][0] + (l.pts[i][0] - l.pts[i - 1][0]) * t, l.pts[i - 1][1] + (l.pts[i][1] - l.pts[i - 1][1]) * t)) { covered = false; break; }
    }
    if (!covered) kept.push(l);
  }
  for (const l of kept) out.push({ c: l.c, s: l.s, w: l.w, p: l.pts.flatMap(([x, z]) => [Math.round(x * 10), Math.round(z * 10)]), clean: true });
  return out;
}
