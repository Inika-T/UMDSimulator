// Renders every sound in the game offline in a headless browser and checks it, then writes WAV files so you can listen:
//   node tools/soundcheck.mjs [outDir]      (default: tools/sounds-out/, which is git-ignored)
// For each one-shot effect (including each landing surface), each loop, and each music mood it checks that the sound is not
// silent, has no NaN, does not clip, and does not run on for ages. Nothing here needs the game or the dev servers:
// the audio modules (src/audio/) are bundled with esbuild into a blank page.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';

const outDir = path.resolve(process.argv.slice(2).find((a) => !a.startsWith('--')) || 'tools/sounds-out');
fs.mkdirSync(outDir, { recursive: true });

const entry = `
import { makeRig } from './src/audio/synth.js';
import { FX, SURFACES, playFx, levelKey } from './src/audio/fx.js';
import { LOOPS } from './src/audio/loops.js';
import { makeMusic } from './src/audio/music.js';
const SR = 44100;
function chain(ctx) { // the same master stage as the live engine: gain, then a soft limiter
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.2;
  const master = ctx.createGain(); master.gain.value = 0.45; master.connect(comp).connect(ctx.destination); return master;
}
function pack(buf) { // stats and 16-bit mono PCM (as base64)
  const d = buf.getChannelData(0), n = d.length, pcm = new Int16Array(n);
  let peak = 0, sum = 0, nan = 0, lastLoud = 0;
  for (let i = 0; i < n; i++) { const x = d[i]; if (!Number.isFinite(x)) { nan++; pcm[i] = 0; continue; } const a = Math.abs(x); if (a > peak) peak = a; sum += x * x; if (a > 0.002) lastLoud = i; pcm[i] = Math.max(-1, Math.min(1, x)) * 32767; }
  let bin = ''; const u8 = new Uint8Array(pcm.buffer); for (let i = 0; i < u8.length; i += 8192) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 8192));
  return { peak, rms: Math.sqrt(sum / n), nan, length: lastLoud / SR, b64: btoa(bin) };
}
window.listAll = () => ({ fx: Object.keys(FX), surfaces: SURFACES, loops: Object.keys(LOOPS) });
window.levelKey = levelKey;
window.renderFx = async (name, opts, secs, level = true) => {
  const ctx = new OfflineAudioContext(1, SR * secs, SR), rig = makeRig(ctx, chain(ctx));
  playFx(name, rig, 0.01, opts || {}, level);
  return pack(await ctx.startRendering());
};
window.renderLoop = async (kind, params, secs) => {
  const ctx = new OfflineAudioContext(1, SR * secs, SR), rig = makeRig(ctx, chain(ctx));
  const l = LOOPS[kind](rig); l.set(params);
  const out = pack(await ctx.startRendering());
  return out;
};
window.renderMusic = async (mood, secs) => {
  const ctx = new OfflineAudioContext(2, SR * secs, SR), master = chain(ctx), bus = ctx.createGain(); bus.gain.value = 0.55; bus.connect(master);
  const sound = { ctx, buses: { music: bus }, rig: makeRig(ctx, bus), running: true, musicOn: true };
  const m = makeMusic(sound); m.prime(secs, mood);
  return pack(await ctx.startRendering());
};
window.checkMusicResume = async () => {
  const ctx = new OfflineAudioContext(1, SR * 44, SR), master = chain(ctx), bus = ctx.createGain();
  bus.gain.value = 0.55; bus.connect(master);
  const sound = { ctx, buses: { music: bus }, rig: makeRig(ctx, bus), running: true, musicOn: true };
  const music = makeMusic(sound), frame = { hour: 23, indoors: false, title: true };
  // Drive the normal scheduler at fixed audio times so the mute test takes less than 42 seconds.
  const setInterval = window.setInterval;
  let tick;
  window.setInterval = (callback) => { tick = callback; return 0; };
  try { music.update(0, frame); } finally { window.setInterval = setInterval; }
  tick();
  const firstMood = music.mood;
  const muted = ctx.suspend(2), unmuted = ctx.suspend(42), rendered = ctx.startRendering();
  await muted;
  sound.musicOn = false;
  music.update(0, frame);
  tick();
  await ctx.resume();
  await unmuted;
  const now = ctx.currentTime, starts = [], createOscillator = ctx.createOscillator.bind(ctx);
  ctx.createOscillator = () => {
    const osc = createOscillator(), start = osc.start.bind(osc);
    osc.start = (when) => { starts.push(when); start(when); };
    return osc;
  };
  sound.musicOn = true;
  music.update(0, frame);
  tick();
  await ctx.resume();
  const data = (await rendered).getChannelData(0);
  const peak = (from, to) => data.subarray(from * SR, to * SR).reduce((max, x) => Math.max(max, Math.abs(x)), 0);
  return { firstMood, stale: starts.filter((t) => t < now).length, starts: starts.length, mutedPeak: peak(40, 41), resumedPeak: peak(42, 43.5) };
};
`;

const dir = path.join(os.homedir(), 'AppData/Local/ms-playwright');
const exe = fs.existsSync(dir) ? fs.readdirSync(dir).filter((x) => x.startsWith('chromium-')).sort().reverse().map((d) => path.join(dir, d, 'chrome-win64/chrome.exe')).find((p) => fs.existsSync(p)) : undefined;
const { chromium } = await import('playwright');

const browser = await chromium.launch({ executablePath: exe, args: ['--autoplay-policy=no-user-gesture-required'] });
const errors = [];
async function load() { // bundle the audio modules (again after calibrating: it rewrites src/audio/levels.js) into a fresh blank page
  const bundle = await build({ stdin: { contents: entry, resolveDir: process.cwd(), sourcefile: 'soundcheck-entry.js' }, bundle: true, write: false, format: 'iife', platform: 'browser' });
  const p = await browser.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  await p.setContent('<html><body></body></html>');
  await p.addScriptTag({ content: bundle.outputFiles[0].text });
  return p;
}
let page = await load();
const all = await page.evaluate(() => window.listAll());

// --calibrate: measure every effect raw (no trim) and write the trims that bring quiet ones up to a target peak
if (process.argv.includes('--calibrate')) {
  const target = (key) => (key.startsWith('land:') ? 0.07 : /^(chirp|tweet|chitter|squeak|nibble)$/.test(key) ? 0.035 : key === 'oof' ? 0.12 : 0.045);
  const cases = [];
  for (const name of all.fx) if (name !== 'land') cases.push([name, name, { power: 0.8 }]);
  for (const s of all.surfaces) {
    cases.push(['land', 'land:' + s, { surf: s, power: 0.9 }]);
  }
  const levels = {};
  for (const [name, key, opts] of cases) {
    let sum = 0; const n = 5;
    for (let i = 0; i < n; i++) sum += (await page.evaluate(([nm, o]) => window.renderFx(nm, o, 3, false), [name, opts])).peak;
    const peak = sum / n, m = peak < target(key) && peak > 1e-5 ? Math.min(4, target(key) / peak) : 1;
    if (Math.abs(m - 1) > 0.03) levels[key] = +m.toFixed(2);
  }
  const body = Object.entries(levels).map(([k, v]) => `  '${k}': ${v},`).join('\n');
  fs.writeFileSync('src/audio/levels.js', [
    '// Per-effect loudness trims, so quiet sounds (landings, taps) are heard and nothing jumps out. Generated: run',
    '// `node tools/soundcheck.mjs --calibrate` after changing an effect; it measures each one offline and rewrites this.',
    'export const LEVEL = {', body, '};', ''].join('\n'));
  console.log(`calibrated ${Object.keys(levels).length} of ${cases.length} effects into src/audio/levels.js\n`);
  await page.close(); page = await load();
}

function wav(b64, rate = 44100) {
  const pcm = Buffer.from(b64, 'base64'), h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(1, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 2, 28); h.writeUInt16LE(2, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
}
let bad = 0, count = 0;
function report(label, file, r, { minPeak = 0.01, maxLen = 6 } = {}) {
  count++;
  const problems = [];
  if (r.nan) problems.push(`${r.nan} NaN samples`);
  if (r.peak < minPeak) problems.push(`silent (peak ${r.peak.toFixed(4)})`);
  if (r.peak > 0.98) problems.push(`clips (peak ${r.peak.toFixed(2)})`);
  if (r.length > maxLen) problems.push(`runs ${r.length.toFixed(1)} s`);
  fs.writeFileSync(path.join(outDir, file + '.wav'), wav(r.b64));
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${label.padEnd(24)} peak ${r.peak.toFixed(2)}  rms ${r.rms.toFixed(4)}  ${r.length.toFixed(2)} s${problems.length ? '  <- ' + problems.join(', ') : ''}`);
  if (problems.length) bad++;
}
const sub = (d) => { const p = path.join(outDir, d); fs.mkdirSync(p, { recursive: true }); return d + '/'; };

const fx = sub('fx'), steps = sub('steps'), loops = sub('loops'), music = sub('music');
for (const name of all.fx) {
  if (name === 'land') continue;
  report('fx ' + name, fx + name, await page.evaluate(([n]) => window.renderFx(n, { power: 0.8 }, 5), [name]), { minPeak: 0.015 });
}
for (const s of all.surfaces) {
  report('land ' + s, steps + 'land-' + s, await page.evaluate(([n]) => window.renderFx('land', { surf: n, power: 0.9 }, 2), [s]), { minPeak: 0.02, maxLen: 2 });
}
const LOOPCASES = {
  roll: { g: 0.2, f: 1700, q: 0.7, low: 0.05, am: 0.4, rate: 8 }, jet: { thrust: 1, lift: 0.6 }, wind: { g: 0.22, f: 1500 }, bus: { g: 0.2, rpm: 0.5 }, whine: { g: 0.04, f: 500 },
  trees: { g: 0.06 }, crowd: { g: 0.08, bright: 0.3 }, traffic: { g: 0.12 }, water: { g: 0.2 }, crickets: { g: 1 }, room: { g: 0.07 },
};
for (const k of all.loops) report('loop ' + k, loops + k, await page.evaluate(([n, p]) => window.renderLoop(n, p, 4), [k, LOOPCASES[k] || { g: 0.1 }]), { minPeak: 0.004, maxLen: 6 });
for (const mood of ['day', 'evening', 'night']) report('music ' + mood, music + mood, await page.evaluate(([m]) => window.renderMusic(m, 45), [mood]), { minPeak: 0.02, maxLen: 50 });

const resume = await page.evaluate(() => window.checkMusicResume());
const resumed = resume.firstMood === 'night' && resume.stale === 0 && resume.starts > 0 && resume.mutedPeak < 0.001 && resume.resumedPeak > 0.004;
console.log(`${resumed ? 'ok  ' : 'FAIL'} music title mute/resume`, resume);
if (!resumed) bad++;

await browser.close();
if (errors.length) { console.log('page errors:', errors.slice(0, 5)); bad++; }
console.log(`\n${count} sounds rendered to ${outDir}, ${bad} problem${bad === 1 ? '' : 's'}`);
process.exit(bad ? 1 : 0);
