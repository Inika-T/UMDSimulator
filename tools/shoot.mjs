// Headless screenshots of buildings: 2-4 oblique views + an aerial per target, saved as JPEGs.
// Usage: node tools/shoot.mjs <osmId|lat,lon|xz:x,z> [...more] [--out dir] [--views 3] [--size 800x450]
//        [--url http://localhost:5173/] [--test] (loads src/bldg/specs/_test.js) [--hour 10] [--bench]
//        [--eval 'js expression using sim'] (prints the JSON result) [--cam x,y,z,tx,ty,tz] (extra free camera shots, several separated by ';'; --camrel: the y values are above the ground there) [--dist 1] (camera distance factor)
// Needs Playwright + a Chromium. Set PLAYWRIGHT_DIR / CHROME to override the defaults below. Software WebGL is slow
// and dies after many frames, so the game's renderer is stubbed while stepping and only renders for each snapshot.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';

const SCRATCH = 'C:/Users/kerry/AppData/Local/Temp/claude/C--Users-kerry-UMDSimulator/d778e55e-9a66-4f25-9003-83e0445faa11/scratchpad';
const SHOTS = 'C:/Users/kerry/AppData/Local/Temp/claude/C--Users-kerry-UMDSimulator/687803a7-de2a-4dfe-8807-ac0429ebde3d/scratchpad/shots'; // default --out
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const flag = (k) => { const i = args.indexOf('--' + k); if (i < 0) return false; args.splice(i, 1); return true; };
const out = path.resolve(opt('out', SHOTS));
const views = +opt('views', 3);
const [W, H] = opt('size', '800x450').split('x').map(Number);
let url = opt('url', 'http://localhost:5173/');
const hour = +opt('hour', 10);
const cam = opt('cam', null), camrel = opt('camrel', null), evalJs = opt('eval', null);
const dist = +opt('dist', 1);
const test = flag('test'), bench = flag('bench');
if (test) url += (url.includes('?') ? '&' : '?') + 'bldgtest';
if (!args.length && !cam && !camrel && !bench && !evalJs) { console.log('usage: node tools/shoot.mjs <osmId|lat,lon|xz:x,z> [...] [--out dir] [--views 3] [--size 800x450] [--test] [--bench] [--cam x,y,z,tx,ty,tz]'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });

let chromium;
try { ({ chromium } = await import('playwright')); } catch {
  const req = createRequire(path.join(process.env.PLAYWRIGHT_DIR || SCRATCH, 'node_modules', 'x.js'));
  ({ chromium } = req('playwright'));
}
const pwDir = path.join(os.homedir(), 'AppData/Local/ms-playwright');
let exe = process.env.CHROME;
if (!exe && fs.existsSync(pwDir)) for (const d of fs.readdirSync(pwDir).filter((d) => d.startsWith('chromium-')).sort().reverse()) {
  for (const sub of ['chrome-win64', 'chrome-win']) { const p = path.join(pwDir, d, sub, 'chrome.exe'); if (!exe && fs.existsSync(p)) exe = p; }
}
const browser = await chromium.launch({ executablePath: exe, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
const errors = [];
page.on('console', (m) => { const t = m.text(); if (m.type() === 'error') errors.push(t); else if (/\[bldg\]/.test(t)) console.log(m.type() + ':', t); });
page.on('pageerror', (e) => errors.push(e.message));
const t0 = Date.now();
await page.goto(url);
await page.waitForFunction(() => (window.sim && !document.querySelector('#menu').hidden) || document.querySelector('#loaderr')?.style.display === 'block', null, { timeout: 240000, polling: 500 });
const loadErr = await page.evaluate(() => document.querySelector('#loaderr')?.style.display === 'block' ? document.querySelector('#loaderr').textContent : null);
if (loadErr) { console.error('boot failed:', loadErr, '\n' + errors.join('\n')); await browser.close(); process.exit(1); }
console.log(`booted in ${((Date.now() - t0) / 1000).toFixed(1)} s`);

await page.evaluate((hour) => {
  const s = window.sim, r = s.renderer.render.bind(s.renderer);
  s.setQuality('low'); s.player.ch.root.visible = false; s.hour(hour);
  s.renderer.render = () => {};
  window.__shot = async (cam, w, h, frames = 4) => { // place the camera, settle streaming (trees, props), render once
    s.camAt(...cam); s.step(frames);
    await s.settle?.();
    s.renderer.render = r; const url = s.snap(w, h); s.renderer.render = () => {};
    return url;
  };
  window.__bench = (n) => { s.renderer.render = r; const b = s.bench(n); s.renderer.render = () => {}; return b; };
  // what to frame: the collision solids of a building (spec'd shapes included), else its OSM ring, else a point
  window.__target = (t) => {
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, top = -Infinity, name = '';
    const grow = (x, z) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); };
    if (t.id != null) {
      for (const so of s.col.solids) if (so.id === t.id) { for (const [x, z] of so.ring) grow(x, z); top = Math.max(top, so.top); name = so.name || name; }
      const b = s.world.buildings.find((b) => b.id === t.id);
      if (b && x0 === Infinity) for (let k = 0; k < b.p.length; k += 2) grow(b.p[k] / 10, b.p[k + 1] / 10);
      if (b) { top = Math.max(top, b.b / 100 + b.h / 10); name = name || b.n || ''; }
      if (x0 === Infinity) return null;
    } else { grow(t.x - 15, t.z - 15); grow(t.x + 15, t.z + 15); }
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, g = s.height(cx, cz);
    if (top === -Infinity) top = g + 12;
    return { cx, cz, g, top, R: Math.max(12, Math.hypot(x1 - x0, z1 - z0) / 2), name };
  };
}, hour);

const targets = args.map((a) => {
  if (/^\d+$/.test(a)) return { label: a, id: +a };
  if (/^r\d+_\d+$/.test(a)) return { label: a, id: a }; // multipolygon buildings (inventory string ids)
  if (a.startsWith('xz:')) { const [x, z] = a.slice(3).split(',').map(Number); return { label: `xz_${x}_${z}`, x, z }; }
  const [lat, lon] = a.split(',').map(Number);
  const KX = 111320 * Math.cos((38.98599 * Math.PI) / 180), KZ = 110574;
  return { label: `${lat}_${lon}`, x: (lon + 76.94186) * KX, z: -(lat - 38.98599) * KZ };
});
const save = (name, dataUrl) => { const f = path.join(out, name + '.jpg'); fs.writeFileSync(f, Buffer.from(dataUrl.split(',')[1], 'base64')); return f; };

for (const t of targets) {
  const info = await page.evaluate((t) => window.__target(t), t);
  if (!info) { console.log(`${t.label}: not found (hidden or bad id)`); continue; }
  const { cx, cz, g, top, R } = info, ht = Math.max(6, top - g);
  const D = (R * 2.3 + ht * 0.6) * dist, fov = 50;
  const shots = [];
  for (let k = 0; k < views; k++) {
    const a = Math.PI / 4 + (k * 2 * Math.PI) / views, el = 0.32; // first view from the sunny south-east
    shots.push([cx + Math.cos(a) * D * Math.cos(el), g + ht * 0.4 + D * Math.sin(el), cz + Math.sin(a) * D * Math.cos(el), cx, g + ht * 0.4, cz, fov]);
  }
  const Da = D * 1.05; // aerial from the south, steep
  shots.push([cx, g + ht + Da * Math.sin(1.05), cz + Da * Math.cos(1.05), cx, g + ht * 0.3, cz, fov]);
  const files = [];
  for (let k = 0; k < shots.length; k++) {
    const u = await page.evaluate(([c, w, h]) => window.__shot(c, w, h), [shots[k], W, H]);
    files.push(save(`${t.label}-${k < views ? 'v' + (k + 1) : 'air'}`, u));
  }
  let b = '';
  if (bench) b = ' bench ' + JSON.stringify(await page.evaluate(() => window.__bench(5)));
  console.log(`${t.label} ${info.name ? '(' + info.name + ') ' : ''}-> ${files.map((f) => path.basename(f)).join(' ')}${b}`);
}
if (cam || camrel) for (const cs of (cam || camrel).split(';').filter(Boolean)) { // several cameras: separate with ';'
  const c = cs.split(',').map(Number);
  if (camrel) { const [g0, g1] = await page.evaluate(([a, b, x, z]) => [window.sim.height(a, b), window.sim.height(x, z)], [c[0], c[2], c[3], c[5]]); c[1] += g0; c[4] += g1; }
  const u = await page.evaluate(([c, w, h]) => window.__shot([...c, 50], w, h), [c, W, H]);
  console.log('cam ->', path.basename(save('cam-' + c.map((v) => Math.round(v)).join('_'), u)));
}
if (bench) {
  // fixed views for before/after comparisons: the Mall from above, and street level on the Mall
  const res = {};
  for (const [k, c] of Object.entries({ mallAir: [0, 260, 330, 0, 0, 0, 50], mallStreet: [60, 4, 40, -200, 8, -10, 55] })) {
    await page.evaluate(([c, w, h]) => window.__shot(c, w, h), [c, W, H]);
    res[k] = await page.evaluate(() => window.__bench(10));
  }
  console.log('bench', JSON.stringify(res), 'stats', JSON.stringify(await page.evaluate(() => window.sim.stats())));
}
if (evalJs) console.log('eval', JSON.stringify(await page.evaluate((js) => { const sim = window.sim; void sim; return eval(js); }, evalJs)));
console.log(`saved to ${out}`);
if (errors.length) console.log('console errors:\n  ' + errors.join('\n  '));
await browser.close();
process.exit(errors.length ? 2 : 0);
