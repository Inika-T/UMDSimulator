// The one-shot sound effects. FX[name](r, t, o): r is the rig (src/audio/synth.js), t the start time, and o the
// options of the call: { v: volume multiplier, rate: pitch multiplier, surf: ground surface, run: true for a hard
// footfall, power: 0..1 how hard (landings, hits) }. Every effect is built from oscillators and filtered noise: there
// are no audio files. Levels are written for the master bus at about 0.45; the engine's limiter catches pile-ups.
import { tone, hiss, tick, ring, fm, swell, rand, mtof } from './synth.js';
import { LEVEL } from './levels.js';

// ---- footsteps, by what you are walking on. Each is one foot: a thump from the heel and a texture on top.
const STEPS = {
  grass: (r, t, v) => { // a soft heel thump, then the swish of blades and a few dry stems crinkling underfoot
    hiss(r, t, 0.09, { vol: 0.05 * v, freq: 260, kind: 'lowpass', src: 'brown', q: 0.5, a: 0.006 });
    hiss(r, t + 0.012, 0.17, { vol: 0.05 * v, freq: 3200, f1: 1700, q: 0.7, src: 'pink', a: 0.03, hp: 1500 });
    hiss(r, t + 0.02, 0.13, { vol: 0.03 * v, freq: 6500, hp: 4500, q: 0.6, a: 0.02 });
    for (let i = 0; i < 3; i++) tick(r, t + 0.03 + i * rand(0.02, 0.05), { vol: 0.025 * v, freq: rand(3500, 7000), q: 3, dur: 0.02 });
  },
  pave: (r, t, v) => { tone(r, t, 190, 0.06, { vol: 0.07 * v, f1: 120, a: 0.003 }); tick(r, t, { vol: 0.06 * v, freq: 2200, q: 1.2, dur: 0.04 }); hiss(r, t + 0.015, 0.05, { vol: 0.02 * v, freq: 4500, hp: 3000, a: 0.004 }); },
  asphalt: (r, t, v) => { tone(r, t, 150, 0.07, { vol: 0.06 * v, f1: 95, a: 0.003 }); hiss(r, t, 0.08, { vol: 0.05 * v, freq: 1100, q: 0.7, kind: 'lowpass', src: 'pink', a: 0.004 }); },
  wood: (r, t, v) => { tone(r, t, 170, 0.09, { vol: 0.09 * v, f1: 105, type: 'triangle', a: 0.003 }); tick(r, t, { vol: 0.05 * v, freq: 600, q: 4, dur: 0.07 }); },
  tile: (r, t, v) => { tick(r, t, { vol: 0.09 * v, freq: 3200, q: 1.5, dur: 0.035 }); tone(r, t, 900, 0.04, { vol: 0.035 * v, f1: 600, a: 0.002 }); tone(r, t, 140, 0.05, { vol: 0.05 * v, f1: 90, a: 0.003 }); },
  carpet: (r, t, v) => { hiss(r, t, 0.09, { vol: 0.05 * v, freq: 400, kind: 'lowpass', src: 'brown', q: 0.5, a: 0.01 }); },
  sand: (r, t, v) => { hiss(r, t, 0.2, { vol: 0.07 * v, freq: 1400, f1: 500, q: 0.5, kind: 'lowpass', src: 'pink', a: 0.04 }); },
  snow: (r, t, v) => { for (let i = 0; i < 3; i++) hiss(r, t + i * 0.035, 0.09, { vol: 0.045 * v, freq: rand(2800, 4200), q: 2.5, a: 0.004 }); hiss(r, t, 0.12, { vol: 0.04 * v, freq: 500, kind: 'lowpass', src: 'pink', a: 0.01 }); },
  gravel: (r, t, v) => { for (let i = 0; i < 6; i++) tick(r, t + i * rand(0.01, 0.03), { vol: 0.05 * v, freq: rand(1800, 5000), q: 3, dur: 0.025 }); tone(r, t, 120, 0.05, { vol: 0.03 * v, f1: 80 }); },
  leaves: (r, t, v) => { for (let i = 0; i < 4; i++) tick(r, t + i * rand(0.015, 0.04), { vol: 0.035 * v, freq: rand(2400, 5500), q: 1.5, dur: 0.05 }); hiss(r, t, 0.1, { vol: 0.03 * v, freq: 700, kind: 'lowpass', src: 'pink' }); },
  track: (r, t, v) => { tone(r, t, 200, 0.05, { vol: 0.06 * v, f1: 140, a: 0.003 }); hiss(r, t, 0.05, { vol: 0.03 * v, freq: 700, kind: 'lowpass', src: 'pink' }); },
  court: (r, t, v) => { tick(r, t, { vol: 0.06 * v, freq: 1800, q: 1, dur: 0.04 }); tone(r, t, 220, 0.05, { vol: 0.05 * v, f1: 140, a: 0.003 }); },
  water: (r, t, v) => { hiss(r, t, 0.22, { vol: 0.09 * v, freq: 900, f1: 350, q: 0.9, src: 'pink', a: 0.02 }); tone(r, t + 0.02, rand(400, 700), 0.1, { vol: 0.03 * v, f1: rand(800, 1200), a: 0.01 }); },
  stairs: (r, t, v) => { tone(r, t, 210, 0.06, { vol: 0.08 * v, f1: 130, a: 0.003 }); tick(r, t, { vol: 0.06 * v, freq: 1800, q: 1.5, dur: 0.04 }); },
};
const SOFT = new Set(['grass', 'carpet', 'sand', 'snow', 'leaves', 'water']);

function step(r, t, o) {
  const surf = STEPS[o.surf] ? o.surf : 'pave';
  const v = (o.v ?? 1) * (o.run ? 1.45 : 1) * rand(0.85, 1.1);
  STEPS[surf](r, t, v);
}

// a landing: a heavier footfall (louder with power) plus a body thump and a rustle of clothes
function land(r, t, o) {
  const p = Math.max(0.15, Math.min(1, o.power ?? 0.5)), surf = STEPS[o.surf] ? o.surf : 'pave';
  STEPS[surf](r, t, (o.v ?? 1) * (1.6 + p * 2.4));
  tone(r, t, SOFT.has(surf) ? 85 : 110, 0.16 + p * 0.1, { vol: 0.12 * p, f1: 45, a: 0.004 });
  hiss(r, t + 0.01, 0.12, { vol: 0.04 * p, freq: 1400, f1: 500, q: 0.5, src: 'pink' });
}

// ---- the toast chimes and interface sounds
const NOTE = (r, t, m, d, vol = 0.12, extra = {}) => fm(r, t, mtof(m), d, { ratio: 2, index: 1.1, vol, ...extra });

export const FX = {
  // --- interface
  click: (r, t, o) => { tone(r, t, 1500, 0.035, { vol: 0.06 * (o.v ?? 1), f1: 1100, a: 0.002 }); tick(r, t, { vol: 0.04, freq: 3500, dur: 0.02 }); },
  pop: (r, t) => { tone(r, t, 480, 0.1, { vol: 0.09, f1: 820, type: 'triangle', a: 0.006 }); },
  close: (r, t) => { tone(r, t, 760, 0.1, { vol: 0.07, f1: 440, type: 'triangle', a: 0.006 }); },
  map: (r, t) => { swell(r, t, 0.22, { vol: 0.09, freq: 2600, f1: 1400, q: 0.6, peak: 0.3 }); tone(r, t + 0.02, 300, 0.08, { vol: 0.04, f1: 200 }); },
  good: (r, t) => { tone(r, t, 660, 0.16, { type: 'triangle', vol: 0.16 }); tone(r, t + 0.11, 880, 0.28, { type: 'triangle', vol: 0.16 }); },
  bad: (r, t) => { tone(r, t, 300, 0.2, { type: 'sawtooth', vol: 0.09, f1: 240 }); tone(r, t + 0.16, 200, 0.34, { type: 'sawtooth', vol: 0.09, f1: 150 }); },
  warn: (r, t) => { tone(r, t, 520, 0.14, { type: 'triangle', vol: 0.12 }); tone(r, t + 0.12, 520, 0.12, { type: 'triangle', vol: 0.08 }); },
  tick: (r, t) => { tone(r, t, 740, 0.07, { vol: 0.07 }); },
  chime: (r, t) => { NOTE(r, t, 84, 0.9, 0.09); NOTE(r, t + 0.12, 88, 0.9, 0.08); },
  coin: (r, t) => { NOTE(r, t, 88, 0.22, 0.1, { ratio: 3, index: 0.6 }); NOTE(r, t + 0.07, 95, 0.5, 0.1, { ratio: 3, index: 0.6 }); },
  quest: (r, t) => { [72, 76, 79, 84].forEach((m, i) => NOTE(r, t + i * 0.09, m, 0.6 + i * 0.1, 0.12)); NOTE(r, t + 0.36, 91, 1.1, 0.07); },
  fail: (r, t) => { [67, 64, 60].forEach((m, i) => tone(r, t + i * 0.22, mtof(m), 0.5, { type: 'sawtooth', vol: 0.07, f1: mtof(m) * 0.97, a: 0.03 })); hiss(r, t, 0.7, { vol: 0.03, freq: 400, kind: 'lowpass', src: 'pink' }); },
  semester: (r, t) => { [72, 74, 76, 79, 84].forEach((m, i) => NOTE(r, t + i * 0.12, m, 0.8, 0.12)); [60, 67, 72].forEach((m) => NOTE(r, t + 0.62, m, 1.6, 0.06)); },
  grad: (r, t) => {
    [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => NOTE(r, t + i * 0.13, m, 1.1, 0.12));
    [48, 55, 60, 64, 67].forEach((m) => NOTE(r, t + 1.0, m, 2.6, 0.06));
    swell(r, t + 0.9, 2.4, { vol: 0.07, freq: 1500, f1: 900, q: 0.5, peak: 0.25 }); // applause
  },
  pick: (r, t) => { tone(r, t, 520, 0.09, { vol: 0.08, f1: 900, type: 'triangle', a: 0.004 }); hiss(r, t, 0.08, { vol: 0.04, freq: 3000, q: 0.8 }); },
  eat: (r, t) => { for (let i = 0; i < 3; i++) { const u = t + i * 0.11; tick(r, u, { vol: 0.14, freq: rand(1800, 3200), q: 2, dur: 0.05 }); tone(r, u, rand(120, 170), 0.05, { vol: 0.07, f1: 80 }); } hiss(r, t + 0.35, 0.18, { vol: 0.05, freq: 900, q: 0.8, kind: 'lowpass' }); },
  gift: (r, t) => { [88, 91, 95, 100].forEach((m, i) => NOTE(r, t + i * 0.06, m, 0.45, 0.07, { ratio: 3, index: 0.5 })); },
  offer: (r, t) => { ring(r, t, 196, 1.4, { vol: 0.11, partials: [1, 2.01, 3.0], decays: [1, 0.6, 0.35] }); NOTE(r, t + 0.15, 91, 0.9, 0.07); },
  rub: (r, t) => { swell(r, t, 0.9, { vol: 0.13, freq: 500, f1: 900, q: 1.4, kind: 'bandpass', peak: 0.5 }); swell(r, t + 0.1, 0.7, { vol: 0.06, freq: 2800, f1: 1800, q: 2, peak: 0.4 }); },
  sparkle: (r, t) => { for (let i = 0; i < 6; i++) fm(r, t + i * 0.05, mtof(93 + Math.floor(rand(0, 8))), 0.5, { ratio: 3.01, index: 0.5, vol: 0.05 }); },
  luck: (r, t) => { FX.sparkle(r, t); NOTE(r, t, 79, 1.2, 0.08); NOTE(r, t + 0.1, 84, 1.2, 0.08); },
  // --- timers, alarms, events
  beep: (r, t) => { tone(r, t, 880, 0.12, { type: 'square', vol: 0.05, a: 0.004 }); },
  go: (r, t) => { tone(r, t, 1320, 0.4, { type: 'square', vol: 0.05, a: 0.004 }); },
  alarm: (r, t) => { for (let i = 0; i < 4; i++) { tone(r, t + i * 0.22, 1480, 0.08, { type: 'square', vol: 0.05, a: 0.003 }); tone(r, t + i * 0.22 + 0.1, 1480, 0.08, { type: 'square', vol: 0.05, a: 0.003 }); } },
  siren: (r, t) => { tone(r, t, 620, 0.9, { type: 'sawtooth', vol: 0.06, f1: 940, a: 0.06 }); tone(r, t + 0.9, 940, 0.9, { type: 'sawtooth', vol: 0.06, f1: 620, a: 0.06 }); },
  bell: (r, t) => { ring(r, t, 220, 3.2, { vol: 0.16, partials: [1, 2.0, 2.4, 3.0, 4.2], decays: [1, 0.7, 0.6, 0.4, 0.25] }); },
  whistle: (r, t) => { tone(r, t, 2900, 0.35, { vol: 0.07, f1: 3100, a: 0.01 }); tone(r, t, 3050, 0.35, { vol: 0.05, f1: 3250, a: 0.01 }); hiss(r, t, 0.35, { vol: 0.03, freq: 3500, hp: 2500, q: 2 }); },
  cheer: (r, t) => { swell(r, t, 1.8, { vol: 0.14, freq: 1100, f1: 1400, q: 0.5, peak: 0.3 }); swell(r, t, 1.6, { vol: 0.08, freq: 2400, f1: 1800, q: 0.6, peak: 0.35 }); },
  groan: (r, t) => { swell(r, t, 1.4, { vol: 0.1, freq: 450, f1: 280, q: 0.8, peak: 0.25 }); },
  hit: (r, t, o) => { const p = o.power ?? 0.6; tone(r, t, 190, 0.1, { vol: 0.22 * p, f1: 80, a: 0.003 }); tick(r, t, { vol: 0.07, freq: 900, q: 1, dur: 0.05 }); },
  kick: (r, t) => { tone(r, t, 130, 0.14, { vol: 0.3, f1: 55, a: 0.003 }); tick(r, t, { vol: 0.09, freq: 1200, dur: 0.06 }); },
  page: (r, t) => { swell(r, t, 0.3, { vol: 0.1, freq: 3000, f1: 1600, q: 0.7, peak: 0.2 }); swell(r, t + 0.18, 0.2, { vol: 0.07, freq: 3500, f1: 2000, q: 0.7, peak: 0.3 }); },
  laundry: (r, t) => { swell(r, t, 0.35, { vol: 0.1, freq: 900, f1: 500, q: 0.5, peak: 0.3 }); tone(r, t, 160, 0.1, { vol: 0.04, f1: 100 }); },
  flyer: (r, t) => { swell(r, t, 0.16, { vol: 0.06, freq: 3500, f1: 2200, q: 0.8, peak: 0.25 }); },
  icecream: (r, t) => { [79, 84, 88, 84, 86, 81].forEach((m, i) => fm(r, t + i * 0.2, mtof(m), 0.32, { ratio: 1, index: 0.3, vol: 0.07 })); },
  honk: (r, t) => { tone(r, t, 410, 0.28, { type: 'square', vol: 0.045, a: 0.008 }); tone(r, t, 520, 0.28, { type: 'square', vol: 0.04, a: 0.008 }); },
  // --- doors, vehicles you hop on
  door: (r, t) => { tone(r, t, 120, 0.12, { vol: 0.16, f1: 70, a: 0.004 }); tick(r, t + 0.02, { vol: 0.07, freq: 700, q: 3, dur: 0.08 }); swell(r, t + 0.05, 0.35, { vol: 0.04, freq: 600, f1: 300, q: 0.6, peak: 0.3 }); tick(r, t + 0.38, { vol: 0.08, freq: 1500, q: 4, dur: 0.03 }); },
  doorClose: (r, t) => { swell(r, t, 0.25, { vol: 0.04, freq: 500, f1: 300, q: 0.6, peak: 0.4 }); tone(r, t + 0.22, 100, 0.14, { vol: 0.18, f1: 55, a: 0.003 }); tick(r, t + 0.24, { vol: 0.07, freq: 1200, q: 3, dur: 0.05 }); },
  mount: (r, t) => { tone(r, t, 150, 0.1, { vol: 0.1, f1: 90, a: 0.004 }); tick(r, t, { vol: 0.08, freq: 2400, q: 3, dur: 0.05 }); tick(r, t + 0.07, { vol: 0.05, freq: 3200, q: 4, dur: 0.03 }); },
  park: (r, t) => { tick(r, t, { vol: 0.09, freq: 2000, q: 3, dur: 0.04 }); tone(r, t + 0.04, 130, 0.1, { vol: 0.1, f1: 80, a: 0.004 }); },
  skateOn: (r, t) => { tick(r, t, { vol: 0.13, freq: 1600, q: 2, dur: 0.05 }); tone(r, t, 210, 0.08, { vol: 0.09, f1: 120, type: 'triangle' }); tick(r, t + 0.06, { vol: 0.07, freq: 2200, q: 2, dur: 0.03 }); },
  skateOff: (r, t) => { tick(r, t, { vol: 0.09, freq: 1800, q: 2, dur: 0.04 }); tone(r, t + 0.03, 260, 0.06, { vol: 0.05, f1: 180, type: 'triangle' }); },
  ollie: (r, t) => { tone(r, t, 280, 0.05, { vol: 0.13, f1: 130, type: 'triangle', a: 0.002 }); tick(r, t, { vol: 0.1, freq: 2600, q: 2, dur: 0.04 }); },
  skateLand: (r, t, o) => { const p = o.power ?? 0.6; tick(r, t, { vol: 0.16 * p, freq: 1500, q: 2, dur: 0.05 }); tone(r, t, 190, 0.09, { vol: 0.12 * p, f1: 100, type: 'triangle', a: 0.003 }); hiss(r, t, 0.12, { vol: 0.05 * p, freq: 600, kind: 'lowpass', src: 'pink' }); },
  // --- movement
  jump: (r, t, o) => { hiss(r, t, 0.14, { vol: 0.05, freq: 700, f1: 1500, q: 0.7, src: 'pink' }); tone(r, t, 120, 0.08, { vol: 0.05, f1: 160, a: 0.004 }); },
  step, land,
  getup: (r, t) => { swell(r, t, 0.3, { vol: 0.07, freq: 800, f1: 500, q: 0.5, peak: 0.4 }); tone(r, t + 0.12, 130, 0.08, { vol: 0.05, f1: 90 }); },
  bump: (r, t, o) => { const p = o.power ?? 0.5; tone(r, t, 130, 0.1, { vol: 0.2 * p, f1: 70, a: 0.003 }); hiss(r, t, 0.09, { vol: 0.07 * p, freq: 600, kind: 'lowpass', src: 'pink', a: 0.003 }); },
  splash: (r, t) => { swell(r, t, 0.55, { vol: 0.3, freq: 2600, f1: 500, q: 0.6, peak: 0.08, src: 'white' }); swell(r, t + 0.05, 0.9, { vol: 0.12, freq: 900, f1: 300, q: 0.4, peak: 0.15 }); tone(r, t + 0.02, 220, 0.2, { vol: 0.06, f1: 90 }); for (let i = 0; i < 4; i++) tone(r, t + 0.12 + i * 0.07, rand(500, 900), 0.08, { vol: 0.025, f1: rand(900, 1500), a: 0.004 }); },
  swim: (r, t) => { swell(r, t, 0.45, { vol: 0.09, freq: 1300, f1: 600, q: 0.6, peak: 0.3 }); tone(r, t + 0.08, rand(380, 520), 0.12, { vol: 0.025, f1: rand(700, 900) }); },
  // --- jetpack and speed
  jetOn: (r, t) => { tone(r, t, 70, 0.5, { vol: 0.22, f1: 160, type: 'sawtooth', a: 0.03 }); swell(r, t, 0.7, { vol: 0.22, freq: 500, f1: 1800, q: 0.5, peak: 0.25, src: 'white' }); tick(r, t, { vol: 0.12, freq: 900, q: 1, dur: 0.06 }); },
  jetOff: (r, t) => { swell(r, t, 0.5, { vol: 0.12, freq: 1600, f1: 300, q: 0.6, peak: 0.1, src: 'white' }); tone(r, t, 140, 0.35, { vol: 0.08, f1: 50, type: 'sawtooth' }); },
  huss: (r, t) => { hiss(r, t, 0.16, { vol: 0.07, freq: 700, f1: 1800, q: 1.2 }); tick(r, t, { vol: 0.03, freq: 900, dur: 0.03 }); },
  boom: (r, t) => {
    tone(r, t, 130, 0.65, { vol: 0.42, f1: 34, a: 0.004 });
    swell(r, t, 0.8, { vol: 0.3, freq: 2400, f1: 200, q: 0.4, peak: 0.06, src: 'white' });
    hiss(r, t, 0.55, { vol: 0.22, freq: 900, f1: 120, q: 0.5, kind: 'lowpass' });
    hiss(r, t + 0.04, 0.4, { vol: 0.08, freq: 5000, hp: 3000, q: 0.6 }); // the sonic crack
  },
  // a dismayed "oof": a voice-like buzz that falls in pitch, shaped by vowel formants, ending in a breath
  oof: (r, t, o) => {
    const c = r.ctx, k = o.rate ?? 1, dur = 0.36, src = c.createOscillator(), g = c.createGain();
    src.type = 'sawtooth';
    src.frequency.setValueAtTime(200 * k, t); src.frequency.linearRampToValueAtTime(285 * k, t + 0.07); src.frequency.exponentialRampToValueAtTime(135 * k, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6, t + 0.025); g.gain.setValueAtTime(0.6, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    for (const [f0, f1, vol, q] of [[500, 390, 1, 6], [1000, 760, 0.55, 8], [2500, 2200, 0.18, 10]]) {
      const bp = c.createBiquadFilter(), fg = c.createGain();
      bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
      fg.gain.value = vol; src.connect(bp).connect(fg).connect(g);
    }
    g.connect(r.out); src.start(t); src.stop(t + dur + 0.05);
    hiss(r, t + 0.2, 0.12, { vol: 0.05, freq: 4500, hp: 3000, q: 0.7, a: 0.02 });
  },
  crash: (r, t) => { tone(r, t, 95, 0.3, { vol: 0.38, f1: 42, a: 0.003 }); hiss(r, t, 0.2, { vol: 0.2, freq: 500, q: 0.6, kind: 'lowpass' }); swell(r, t + 0.02, 0.3, { vol: 0.08, freq: 1500, f1: 600, q: 0.5, peak: 0.2 }); tone(r, t + 0.22, 70, 0.2, { vol: 0.16, f1: 40 }); },
  // --- other players
  punch: (r, t) => { tone(r, t, 170, 0.1, { vol: 0.3, f1: 70, a: 0.003 }); hiss(r, t, 0.07, { vol: 0.14, freq: 1400, q: 0.8 }); swell(r, t, 0.06, { vol: 0.04, freq: 2000, f1: 900, q: 0.8, peak: 0.5 }); },
  kiss: (r, t) => { tone(r, t, 900, 0.07, { vol: 0.07, f1: 1500 }); tone(r, t + 0.09, 1300, 0.12, { vol: 0.06, f1: 1900 }); },
  lift: (r, t) => { swell(r, t, 0.3, { vol: 0.08, freq: 500, f1: 1200, q: 0.5, peak: 0.5 }); tone(r, t, 220, 0.25, { vol: 0.07, f1: 440, type: 'triangle' }); tone(r, t + 0.22, 130, 0.08, { vol: 0.07, f1: 90 }); },
  drop: (r, t) => { tone(r, t, 150, 0.12, { vol: 0.2, f1: 70, a: 0.003 }); swell(r, t, 0.2, { vol: 0.05, freq: 700, f1: 400, q: 0.5, peak: 0.15 }); },
  throw: (r, t) => { swell(r, t, 0.5, { vol: 0.2, freq: 500, f1: 2400, q: 0.6, peak: 0.45, src: 'white' }); tone(r, t, 300, 0.25, { vol: 0.07, f1: 700, type: 'triangle' }); },
  ko: (r, t) => { tone(r, t, 110, 0.2, { vol: 0.32, f1: 50 }); for (let i = 0; i < 4; i++) fm(r, t + 0.12 + i * 0.09, mtof(86 + i * 2), 0.5, { ratio: 3.01, index: 0.5, vol: 0.05 }); },
  join: (r, t) => { NOTE(r, t, 76, 0.3, 0.09); NOTE(r, t + 0.12, 83, 0.5, 0.09); },
  leave: (r, t) => { NOTE(r, t, 83, 0.3, 0.07); NOTE(r, t + 0.12, 74, 0.5, 0.07); },
  chat: (r, t) => { tone(r, t, 1100, 0.06, { vol: 0.05, f1: 1500, a: 0.003 }); tone(r, t + 0.07, 1500, 0.08, { vol: 0.04, a: 0.003 }); },
  // --- critters
  chitter: (r, t) => { for (let i = 0; i < 7; i++) tone(r, t + i * 0.045, rand(3200, 4600), 0.03, { vol: 0.03, f1: rand(2600, 3800), a: 0.003 }); },
  squeak: (r, t) => { tone(r, t, 2400, 0.12, { vol: 0.05, f1: 3600, a: 0.005 }); tone(r, t + 0.1, 3600, 0.1, { vol: 0.04, f1: 2200, a: 0.005 }); },
  nibble: (r, t) => { for (let i = 0; i < 4; i++) tick(r, t + i * 0.06, { vol: 0.05, freq: rand(2500, 4000), q: 2, dur: 0.02 }); },
  snatch: (r, t) => { swell(r, t, 0.2, { vol: 0.09, freq: 1500, f1: 3500, q: 0.7, peak: 0.4 }); FX.chitter(r, t + 0.1); },
  chirp: (r, t, o) => { // a bird: two or three quick rising whistles
    const f = (o.rate ?? 1) * rand(2600, 4200), n = Math.floor(rand(2, 5));
    for (let i = 0; i < n; i++) tone(r, t + i * 0.11, f * (1 + i * 0.04), 0.08, { vol: 0.045, f1: f * rand(1.15, 1.5), a: 0.006 });
  },
  tweet: (r, t) => { const f = rand(3000, 3800); for (let i = 0; i < 6; i++) tone(r, t + i * 0.06, f, 0.045, { vol: 0.035, f1: f * (i % 2 ? 0.85 : 1.2), a: 0.004 }); },
  // --- the shuttle
  busDoor: (r, t) => { swell(r, t, 0.5, { vol: 0.1, freq: 5000, f1: 3000, q: 0.5, peak: 0.1, src: 'white' }); tone(r, t + 0.45, 120, 0.1, { vol: 0.1, f1: 80 }); tone(r, t + 0.5, 1000, 0.12, { vol: 0.04, type: 'square' }); },
  busBrake: (r, t) => { swell(r, t, 0.7, { vol: 0.12, freq: 6000, f1: 2500, q: 0.5, peak: 0.08, src: 'white' }); },
  busChime: (r, t) => { NOTE(r, t, 79, 0.5, 0.09); NOTE(r, t + 0.22, 76, 0.7, 0.09); },
  // --- a long unnatural one: the ambient clock bell strokes
  hour: (r, t) => { FX.bell(r, t, {}); },
};

// ---- named effect groups the game maps events onto (for the offline checker, and to keep call sites short)
export const NAMES = Object.keys(FX);
export const SURFACES = Object.keys(STEPS);

// play an effect through its loudness trim (src/audio/levels.js). level=false plays it raw (the calibrator measures that).
export function levelKey(name, o = {}) { return name === 'step' || name === 'land' ? `${name}:${STEPS[o.surf] ? o.surf : 'pave'}${o.run ? ':run' : ''}` : name; }
export function playFx(name, r, t, o = {}, level = true) {
  const f = FX[name]; if (!f) return;
  const m = level ? (LEVEL[levelKey(name, o)] ?? 1) : 1;
  let out = r.out;
  if (m !== 1) { out = r.ctx.createGain(); out.gain.value = m; out.connect(r.out); }
  f({ ...r, out }, t, o);
}
