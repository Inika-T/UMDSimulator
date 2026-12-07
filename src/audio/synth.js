// The sound toolkit: small Web Audio building blocks shared by the effects, the loops and the music.
// Everything takes a "rig" (r): { ctx, out, white, pink, brown }, where ctx is a live AudioContext or an
// OfflineAudioContext (tools/soundcheck.mjs renders every effect offline to check it), out is the bus a sound
// plays into, and the three noise buffers are one-second-or-longer loops made once per context.

export function makeRig(ctx, out) {
  const len = Math.floor(ctx.sampleRate * 2.5);
  const mk = () => ctx.createBuffer(1, len, ctx.sampleRate);
  const white = mk(), pink = mk(), brown = mk();
  const w = white.getChannelData(0), p = pink.getChannelData(0), b = brown.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
  for (let i = 0; i < len; i++) {
    const x = Math.random() * 2 - 1;
    w[i] = x;
    // Paul Kellet's pink filter
    b0 = 0.99886 * b0 + x * 0.0555179; b1 = 0.99332 * b1 + x * 0.0750759; b2 = 0.969 * b2 + x * 0.153852;
    b3 = 0.8665 * b3 + x * 0.3104856; b4 = 0.55 * b4 + x * 0.5329522; b5 = -0.7616 * b5 - x * 0.016898;
    p[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * 0.5362) * 0.11; b6 = x * 0.115926;
    last = (last + 0.02 * x) / 1.02; b[i] = last * 3.5; // brown: a leaky integral of white
  }
  // the ends meet smoothly so a looping source doesn't click
  for (const d of [p, b]) { const n = 400; for (let i = 0; i < n; i++) { const k = i / n; d[len - n + i] = d[len - n + i] * (1 - k) + d[i] * k; } }
  return { ctx, out, white, pink, brown, rate: ctx.sampleRate };
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

// gain envelope: quick rise to vol over a seconds, then an exponential fall to nothing at t + dur
function env(g, t, dur, vol, a = 0.012) {
  const at = Math.min(a, dur * 0.5);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + at);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}

// a note: frequency f (gliding to f1) from t for dur seconds
export function tone(r, t, f, dur, { type = 'sine', vol = 0.2, f1 = f, a = 0.012, out = r.out, detune = 0 } = {}) {
  const c = r.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f1 !== f) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  if (detune) o.detune.value = detune;
  env(g, t, dur, vol, a);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.03);
  return g;
}

// filtered noise: a band around freq (gliding to f1) for dur seconds. src: 'white' | 'pink' | 'brown'
export function hiss(r, t, dur, { vol = 0.2, freq = 1200, f1 = freq, q = 0.8, kind = 'bandpass', a = 0.015, src = 'white', out = r.out, hp = 0 } = {}) {
  const c = r.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  s.buffer = r[src]; s.loop = true; fl.type = kind; fl.Q.value = q;
  fl.frequency.setValueAtTime(freq, t); if (f1 !== freq) fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, dur, vol, a);
  let node = s.connect(fl);
  if (hp) { const h = c.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = hp; node = node.connect(h); }
  node.connect(g).connect(out); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.03);
  return g;
}

// a short burst: a hit of noise with a sharp attack (footfalls, clicks, taps)
export function tick(r, t, { dur = 0.03, vol = 0.1, freq = 2000, q = 1, kind = 'bandpass', src = 'white', out = r.out } = {}) {
  return hiss(r, t, dur, { vol, freq, q, kind, src, a: 0.002, out });
}

// a body that rings: sine partials with their own decays (stone, wood, bells)
export function ring(r, t, f, dur, { vol = 0.15, partials = [1, 2.76, 5.4], decays = [1, 0.5, 0.25], out = r.out, type = 'sine' } = {}) {
  partials.forEach((p, i) => tone(r, t, f * p, dur * (decays[i] ?? 0.2), { vol: vol / (1 + i * 0.9), type, a: 0.004, out }));
}

// FM pluck / bell: carrier f modulated at f*ratio with a decaying index. A warm electric-piano / bell voice.
export function fm(r, t, f, dur, { ratio = 2, index = 1.6, vol = 0.12, out = r.out, a = 0.006, bright = 1 } = {}) {
  const c = r.ctx, car = c.createOscillator(), mod = c.createOscillator(), mg = c.createGain(), g = c.createGain();
  car.frequency.value = f; mod.frequency.value = f * ratio;
  mg.gain.setValueAtTime(f * index * bright, t); mg.gain.exponentialRampToValueAtTime(Math.max(1, f * 0.02), t + dur * 0.7);
  mod.connect(mg).connect(car.frequency);
  env(g, t, dur, vol, a);
  car.connect(g).connect(out);
  car.start(t); mod.start(t); car.stop(t + dur + 0.03); mod.stop(t + dur + 0.03);
  return g;
}

// a swell: noise that rises and falls (crowds, whooshes) between t and t + dur; peak at `peak` (0..1) of the way
export function swell(r, t, dur, { vol = 0.15, freq = 800, f1 = freq, q = 0.7, kind = 'bandpass', peak = 0.4, src = 'pink', out = r.out } = {}) {
  const c = r.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  s.buffer = r[src]; s.loop = true; fl.type = kind; fl.Q.value = q;
  fl.frequency.setValueAtTime(freq, t); fl.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(vol, 0.0002), t + dur * peak);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl).connect(g).connect(out); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.03);
  return g;
}

// a small stereo reverb (a decaying noise impulse), for the music and a few big spaces
export function makeReverb(ctx, { seconds = 2.4, decay = 2.6 } = {}) {
  const n = Math.floor(ctx.sampleRate * seconds), ir = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
  }
  const cv = ctx.createConvolver(); cv.buffer = ir;
  return cv;
}

export { clamp, env };
