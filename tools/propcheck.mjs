// Street-furniture audit: boots the game headlessly and checks racks, benches, parked bikes/scooters (and lamps, bins)
// against the walkways: footprints on a path, gap to the nearest path edge, alignment with it, benches facing it.
// Usage: node tools/propcheck.mjs [--url http://localhost:5173/] [--shots [rack@|bench@]x,z[,yaw[,dist]] ...] [--out dir] [--json]
//   --shots: one 640x360 image per target, camera `dist` m (default 9) from x,z looking along yaw (deg, 0 = north);
//   rack@ / bench@ frame the nearest placed rack / bench, looking across it at its path (yaw ignored).
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';

const SCRATCH = 'C:/Users/kerry/AppData/Local/Temp/claude/C--Users-kerry-UMDSimulator/d778e55e-9a66-4f25-9003-83e0445faa11/scratchpad';
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const url = opt('url', 'http://localhost:5173/');
const out = path.resolve(opt('out', path.join(SCRATCH, 'props')));
const json = args.includes('--json');
const si = args.indexOf('--shots'), shots = si < 0 ? [] : args.slice(si + 1).filter((a) => !a.startsWith('--')).map((a) => { const [k, v] = a.includes('@') ? a.split('@') : ['', a]; return [k, ...v.split(',').map(Number)]; });

let chromium;
try { ({ chromium } = await import('playwright')); } catch {
  const req = createRequire(path.join(process.env.PLAYWRIGHT_DIR || SCRATCH, 'node_modules', 'x.js'));
  ({ chromium } = req('playwright'));
}
const pwDir = path.join(os.homedir(), 'AppData/Local/ms-playwright');
let exe = process.env.CHROME;
if (!exe && fs.existsSync(pwDir)) for (const d of fs.readdirSync(pwDir).filter((d) => d.startsWith('chromium-')).sort().reverse())
  for (const sub of ['chrome-win64', 'chrome-win']) { const p = path.join(pwDir, d, sub, 'chrome.exe'); if (!exe && fs.existsSync(p)) exe = p; }
const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));
page.on('requestfailed', (r) => errors.push('failed ' + r.url()));
page.on('response', (r) => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
await page.goto(url);
await page.waitForFunction(() => (window.sim && !document.querySelector('#menu').hidden) || document.querySelector('#loaderr')?.style.display === 'block', null, { timeout: 240000, polling: 500 }).catch((e) => { console.error('boot timed out', errors.join('\n')); process.exit(1); });
const loadErr = await page.evaluate(() => document.querySelector('#loaderr')?.style.display === 'block' ? document.querySelector('#loaderr').textContent : null);
if (loadErr) { console.error('boot failed:', loadErr, '\n' + errors.join('\n')); await browser.close(); process.exit(1); }

const report = await page.evaluate(async () => {
  const s = window.sim, { walkways } = await import('/src/paths.js');
  const segs = [], G = new Map(), RG = 10;
  for (const w of walkways(s.world)) {
    if (w.far || !'fmtrs'.includes(w.c)) continue;
    for (let i = 0; i + 3 < w.p.length; i += 2) {
      const sg = [w.p[i] / 10, w.p[i + 1] / 10, w.p[i + 2] / 10, w.p[i + 3] / 10, w.w / 20, w.c], r = sg[4] + 8;
      for (let cx = Math.floor((Math.min(sg[0], sg[2]) - r) / RG); cx <= Math.floor((Math.max(sg[0], sg[2]) + r) / RG); cx++)
        for (let cz = Math.floor((Math.min(sg[1], sg[3]) - r) / RG); cz <= Math.floor((Math.max(sg[1], sg[3]) + r) / RG); cz++) { const k = cx + ',' + cz; if (!G.has(k)) G.set(k, []); G.get(k).push(sg); }
    }
  }
  // nearest path by edge distance (negative = inside)
  const near = (x, z) => {
    let best = null;
    for (const sg of G.get(Math.floor(x / RG) + ',' + Math.floor(z / RG)) || []) {
      const [ax, az, bx, bz, hw, c] = sg, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      const px = ax + dx * t, pz = az + dz * t, e = Math.hypot(x - px, z - pz) - hw;
      if (!best || e < best.e) best = { e, c, px, pz, ux: dx / Math.sqrt(L2), uz: dz / Math.sqrt(L2) };
    }
    return best;
  };
  const plazas = s.world.areas.filter((a) => (a.t === 'plaza' || a.t === 'parking') && !a.far).map((a) => { const xs = [], zs = []; for (let i = 0; i < a.p.length; i += 2) xs.push(a.p[i] / 10), zs.push(a.p[i + 1] / 10); return { t: a.t, xs, zs }; });
  const inArea = (t, x, z) => plazas.some((L) => { if (L.t !== t) return false; let ins = false; for (let i = 0, j = L.xs.length - 1; i < L.xs.length; j = i++) if ((L.zs[i] > z) !== (L.zs[j] > z) && x < ((L.xs[j] - L.xs[i]) * (z - L.zs[i])) / (L.zs[j] - L.zs[i]) + L.xs[i]) ins = !ins; return ins; });
  // kinds: half-extents along local x / z, which local axis is long, and whether perpendicular-to-path also counts as aligned
  const K = { racks: [1.8, 0.85, 'x', 0], benches: [0.85, 0.3, 'x', 0], bins: [0.3, 0.3, 'x', -1], lamps: [0.2, 0.2, 'x', -1], bikes: [0.1, 0.86, 'z', 1], scooters: [0.1, 0.46, 'z', 1] };
  const { dropped = [], ...placed } = s.props.placed;
  const lists = { ...placed, bikes: s.props.bikes.map((b) => [b.x, b.y, b.z, b.ry]), scooters: s.props.scooters.map((b) => [b.x, b.y, b.z, b.ry]) };
  const res = {};
  for (const [kind, list] of Object.entries(lists)) {
    const [hx, hz, ax, perp] = K[kind];
    const r = { n: list.length, onRoad: 0, onFoot: 0, onMall: 0, centreOnPath: 0, noPathIn6m: 0, gapMean: 0, gapMax: 0, misaligned: 0, inBuilding: 0, inLot: 0, inPlaza: 0, overlap: 0, notFacing: 0, bad: [] };
    let gs = 0, gn = 0;
    list.forEach(([x, , z, ry], idx) => {
      const c = Math.cos(ry || 0), sn = Math.sin(ry || 0), lx = [c, -sn], lz = [sn, c];
      const pts = []; for (const a of [-1, -0.5, 0, 0.5, 1]) for (const b of [-1, 0, 1]) pts.push([x + lx[0] * hx * a + lz[0] * hz * b, z + lx[1] * hx * a + lz[1] * hz * b]);
      let road = false, foot = false, mall = false, gap = Infinity;
      for (const [px, pz] of pts) { const n = near(px, pz); if (!n) continue; gap = Math.min(gap, n.e); if (n.e < 0) { if ('rs'.includes(n.c)) road = true; else if (n.c === 'm') mall = true; else foot = true; } }
      r.onRoad += road; r.onFoot += foot; r.onMall += mall;
      const n = near(x, z);
      if (n && n.e < 0) r.centreOnPath++;
      if (s.col.solidAt(x, z)) r.inBuilding++;
      if (inArea('parking', x, z)) r.inLot++;
      if (inArea('plaza', x, z)) r.inPlaza++;
      if ((road || foot) && r.bad.length < 8) r.bad.push([+x.toFixed(1), +z.toFixed(1), road ? 'road' : 'foot']);
      if (!n || n.e > 6) { r.noPathIn6m++; return; }
      gs += Math.max(0, gap); gn++; r.gapMax = Math.max(r.gapMax, Math.max(0, gap));
      if (perp >= 0) {
        const L = ax === 'x' ? lx : lz; let ang = Math.acos(Math.min(1, Math.abs(L[0] * n.ux + L[1] * n.uz))) * 180 / Math.PI;
        if (perp) ang = Math.min(ang, 90 - ang);
        if (ang > 15) r.misaligned++;
      }
      if (kind === 'benches' && lz[0] * (n.px - x) + lz[1] * (n.pz - z) <= 0) r.notFacing++;
      if (kind === 'bikes' || kind === 'scooters') for (let j = 0; j < idx; j++) if (Math.hypot(list[j][0] - x, list[j][2] - z) < 0.55) { r.overlap++; break; }
    });
    r.gapMean = gn ? +(gs / gn).toFixed(2) : 0; r.gapMax = +r.gapMax.toFixed(2);
    if (kind !== 'benches') delete r.notFacing;
    if (kind !== 'bikes' && kind !== 'scooters') delete r.overlap;
    res[kind] = r;
  }
  res.dropped = dropped.map(([x, z, k]) => [+x.toFixed(1), +z.toFixed(1), k]);
  return res;
});

if (json) console.log(JSON.stringify(report, null, 1));
else {
  console.log('kind      n    onRoad onFoot onMall ctrOn  >6m  gapMean gapMax misal  bldg lot plaza facing/overlap');
  for (const [k, r] of Object.entries(report)) if (k !== 'dropped') console.log(`${k.padEnd(9)} ${String(r.n).padEnd(4)} ${[r.onRoad, r.onFoot, r.onMall, r.centreOnPath, r.noPathIn6m, r.gapMean, r.gapMax, r.misaligned, r.inBuilding, r.inLot, r.inPlaza, r.notFacing ?? r.overlap ?? ''].map((v) => String(v).padEnd(6)).join(' ')}`);
  console.log('dropped (nowhere to stand):', report.dropped.length, JSON.stringify(report.dropped));
  for (const [k, r] of Object.entries(report)) if (r.bad?.length) console.log(`  ${k} on paths e.g.`, JSON.stringify(r.bad));
}

if (shots.length) {
  fs.mkdirSync(out, { recursive: true });
  await page.evaluate(() => { const s = window.sim; s.setQuality('low'); s.player.ch.root.visible = false; s.hour(13); window.__r = s.renderer.render.bind(s.renderer); s.renderer.render = () => {}; });
  for (const [kind, x, z, yaw = 0, d = 9] of shots) {
    const [u, x2, z2] = await page.evaluate(async ([kind, x, z, yaw, d]) => {
      const s = window.sim; let a = (yaw * Math.PI) / 180;
      if (kind) { let b = null; for (const p of s.props.placed[kind === 'rack' ? 'racks' : 'benches']) if (!b || Math.hypot(p[0] - x, p[2] - z) < Math.hypot(b[0] - x, b[2] - z)) b = p; x = b[0]; z = b[2]; a = Math.PI - b[3] + 0.5; }
      const g = s.height(x, z);
      s.teleport(x, z); s.step(3); s.props.update(x, z, true);
      s.camAt(x - Math.sin(a) * d, g + d * 0.8, z + Math.cos(a) * d, x, g, z, 50); s.step(2);
      await s.settle?.();
      s.renderer.render = window.__r; const u = s.snap(640, 360); s.renderer.render = () => {}; return [u, x, z];
    }, [kind, x, z, yaw, d]);
    const f = path.join(out, `p_${kind}${Math.round(x2)}_${Math.round(z2)}.jpg`);
    fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); console.log('shot', f);
  }
}
if (errors.length) console.log('console errors:\n  ' + errors.join('\n  '));
await browser.close();
process.exit(errors.length ? 2 : 0);
