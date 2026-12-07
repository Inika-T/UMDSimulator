// Continuous sounds: voices that run for as long as they are wanted and are steered every frame by the soundscape
// (src/soundscape.js): the wheels on the ground, the jetpack, wind rushing past, the bus engine, and the beds of
// ambience (trees, a crowd, traffic, the fountain, night insects, an indoor room tone).
// LOOPS[kind](r) builds the graph (silent to start) and returns { set(params), stop() }. set() eases every parameter
// toward its new value, so nothing steps or clicks. Parameters not passed keep their last value.

const ease = (param, v, ctx, tc = 0.08) => { if (Number.isFinite(v)) param.setTargetAtTime(v, ctx.currentTime, tc); };

function source(r, buf) {
  const s = r.ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * 1.5); return s;
}
function filter(r, type, f, q = 0.7) { const n = r.ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; }
function gain(r, v = 0) { const g = r.ctx.createGain(); g.gain.value = v; return g; }
function osc(r, type, f) { const o = r.ctx.createOscillator(); o.type = type; o.frequency.value = f; o.start(); return o; }

// an output stage every loop ends in: a master gain that fades in and out
function finish(r, nodes, master, extraStop = []) {
  const pan = r.ctx.createStereoPanner();
  master.connect(pan).connect(r.out);
  return { master, nodes, setPan(v) { ease(pan.pan, Math.max(-1, Math.min(1, v)), r.ctx, 0.1); }, stop() { ease(master.gain, 0, r.ctx, 0.15); setTimeout(() => { for (const n of [...nodes, ...extraStop]) { try { n.stop?.(); n.disconnect?.(); } catch { /* done */ } } master.disconnect(); pan.disconnect(); }, 600); } };
}

export const LOOPS = {
  // wheels or feet scuffing on the ground: a band of noise with an optional rattle (slab joints, chain ticks)
  // set({ g, f, q, am, rate, low })
  roll(r) {
    const s = source(r, r.pink), bp = filter(r, 'bandpass', 900, 0.8), am = gain(r, 1), depth = gain(r, 0), lfo = osc(r, 'square', 8), master = gain(r, 0);
    const lo = source(r, r.brown), lop = filter(r, 'lowpass', 160, 0.5), lg = gain(r, 0);
    lfo.connect(depth).connect(am.gain);
    s.connect(bp).connect(am).connect(master);
    lo.connect(lop).connect(lg).connect(master);
    const h = finish(r, [s, lo, lfo], master);
    return { ...h, set(p) {
      const c = r.ctx;
      ease(master.gain, p.g ?? 0, c, 0.1); ease(bp.frequency, p.f ?? 900, c, 0.1); ease(bp.Q, p.q ?? 0.8, c, 0.1);
      ease(depth.gain, (p.am ?? 0) * 0.5, c, 0.1); ease(am.gain, 1 - (p.am ?? 0) * 0.5, c, 0.1); ease(lfo.frequency, p.rate ?? 8, c, 0.1);
      ease(lg.gain, p.low ?? 0, c, 0.1);
    } };
  },
  // the jetpack: a deep rumble, a roar, a hiss and a thin whine. set({ thrust 0..1, lift 0..1 })
  jet(r) {
    const o1 = osc(r, 'sawtooth', 52), o2 = osc(r, 'sawtooth', 53.7), lp = filter(r, 'lowpass', 220, 0.6), rumble = gain(r, 0);
    const roarS = source(r, r.white), roar = filter(r, 'bandpass', 700, 0.5), roarG = gain(r, 0);
    const hissS = source(r, r.white), hs = filter(r, 'highpass', 3200, 0.6), hissG = gain(r, 0);
    const whine = osc(r, 'sine', 600), whineG = gain(r, 0), master = gain(r, 0);
    const flutter = osc(r, 'sine', 23), flutG = gain(r, 0); flutter.connect(flutG).connect(roarG.gain);
    o1.connect(lp); o2.connect(lp); lp.connect(rumble).connect(master);
    roarS.connect(roar).connect(roarG).connect(master);
    hissS.connect(hs).connect(hissG).connect(master);
    whine.connect(whineG).connect(master);
    const h = finish(r, [o1, o2, roarS, hissS, whine, flutter], master);
    return { ...h, set(p) {
      const c = r.ctx, th = p.thrust ?? 0, lift = p.lift ?? 0.5;
      ease(master.gain, th > 0.01 ? 1 : 0, c, th > 0.01 ? 0.08 : 0.25);
      ease(rumble.gain, 0.3 * th, c, 0.1);
      ease(o1.frequency, 48 + 22 * lift, c, 0.15); ease(o2.frequency, 49.8 + 22 * lift, c, 0.15);
      ease(roar.frequency, 450 + 700 * th + 300 * lift, c, 0.1); ease(roarG.gain, 0.13 * th, c, 0.08); ease(flutG.gain, 0.03 * th, c, 0.1);
      ease(hissG.gain, 0.05 * th, c, 0.1);
      ease(whine.frequency, 520 + 380 * lift, c, 0.15); ease(whineG.gain, 0.018 * th, c, 0.1);
    } };
  },
  // wind rushing past your ears. set({ g, f })
  wind(r) {
    const s = source(r, r.pink), bp = filter(r, 'bandpass', 700, 0.45), hp = filter(r, 'highpass', 200, 0.5), master = gain(r, 0);
    const lfo = osc(r, 'sine', 0.35), lg = gain(r, 150); lfo.connect(lg).connect(bp.frequency);
    s.connect(bp).connect(hp).connect(master);
    const h = finish(r, [s, lfo], master);
    return { ...h, set(p) { ease(master.gain, p.g ?? 0, r.ctx, 0.2); ease(bp.frequency, p.f ?? 700, r.ctx, 0.2); } };
  },
  // the Shuttle-UM's diesel idle. set({ g, rpm })
  bus(r) {
    const o = osc(r, 'sawtooth', 48), o2 = osc(r, 'square', 24), lp = filter(r, 'lowpass', 190, 0.7), master = gain(r, 0), og = gain(r, 0.5), o2g = gain(r, 0.4);
    const n = source(r, r.brown), nlp = filter(r, 'lowpass', 300, 0.5), ng = gain(r, 0.8);
    const lfo = osc(r, 'sine', 16), lg = gain(r, 0.2); lfo.connect(lg).connect(og.gain);
    o.connect(og).connect(lp); o2.connect(o2g).connect(lp); lp.connect(master); n.connect(nlp).connect(ng).connect(master);
    const h = finish(r, [o, o2, n, lfo], master);
    return { ...h, set(p) { const c = r.ctx, k = p.rpm ?? 0.3; ease(master.gain, p.g ?? 0, c, 0.2); ease(o.frequency, 44 + 40 * k, c, 0.2); ease(o2.frequency, 22 + 20 * k, c, 0.2); ease(lfo.frequency, 13 + 10 * k, c, 0.2); ease(lp.frequency, 170 + 220 * k, c, 0.2); } };
  },
  // an electric motor whine (the e-scooter). set({ g, f })
  whine(r) {
    const o = osc(r, 'sawtooth', 300), lp = filter(r, 'lowpass', 1400, 0.8), o2 = osc(r, 'sine', 600), master = gain(r, 0), g2 = gain(r, 0.5);
    o.connect(lp).connect(master); o2.connect(g2).connect(master);
    const h = finish(r, [o, o2], master);
    return { ...h, set(p) { const c = r.ctx; ease(master.gain, p.g ?? 0, c, 0.12); ease(o.frequency, p.f ?? 300, c, 0.1); ease(o2.frequency, (p.f ?? 300) * 2, c, 0.1); } };
  },
  // wind in the trees and leaves. set({ g })
  trees(r) {
    const s = source(r, r.pink), lp = filter(r, 'lowpass', 1100, 0.4), bp = filter(r, 'bandpass', 700, 0.3), master = gain(r, 0);
    const lfo = osc(r, 'sine', 0.13), lg = gain(r, 350), lfo2 = osc(r, 'sine', 0.31), lg2 = gain(r, 0.12), am = gain(r, 0.8);
    lfo.connect(lg).connect(bp.frequency); lfo2.connect(lg2).connect(am.gain);
    s.connect(lp).connect(bp).connect(am).connect(master);
    const h = finish(r, [s, lfo, lfo2], master);
    return { ...h, set(p) { ease(master.gain, p.g ?? 0, r.ctx, 0.6); } };
  },
  // a crowd, far or near: murmur in two bands that breathe. set({ g, bright })
  crowd(r) {
    const s = source(r, r.pink), s2 = source(r, r.pink), b1 = filter(r, 'bandpass', 420, 0.9), b2 = filter(r, 'bandpass', 1250, 1.2), master = gain(r, 0);
    const g1 = gain(r, 0.8), g2 = gain(r, 0.35), l1 = osc(r, 'sine', 0.4), lg1 = gain(r, 0.25), l2 = osc(r, 'sine', 0.9), lg2 = gain(r, 0.2);
    l1.connect(lg1).connect(g1.gain); l2.connect(lg2).connect(g2.gain);
    s.connect(b1).connect(g1).connect(master); s2.connect(b2).connect(g2).connect(master);
    const h = finish(r, [s, s2, l1, l2], master);
    return { ...h, set(p) { ease(master.gain, p.g ?? 0, r.ctx, 0.5); ease(b2.frequency, 1000 + 900 * (p.bright ?? 0), r.ctx, 0.4); } };
  },
  // road traffic hum. set({ g })
  traffic(r) {
    const s = source(r, r.brown), lp = filter(r, 'lowpass', 260, 0.5), s2 = source(r, r.pink), bp = filter(r, 'bandpass', 900, 0.5), g2 = gain(r, 0.25), master = gain(r, 0);
    s.connect(lp).connect(master); s2.connect(bp).connect(g2).connect(master);
    const h = finish(r, [s, s2], master);
    return { ...h, set(p) { ease(master.gain, p.g ?? 0, r.ctx, 0.5); } };
  },
  // falling water (the McKeldin fountain). set({ g })
  water(r) {
    const s = source(r, r.white), hp = filter(r, 'highpass', 800, 0.5), lp = filter(r, 'lowpass', 7000, 0.5), s2 = source(r, r.pink), bp = filter(r, 'bandpass', 2200, 0.6), g2 = gain(r, 0.5), master = gain(r, 0);
    const lfo = osc(r, 'sine', 0.7), lg = gain(r, 0.1), am = gain(r, 0.9); lfo.connect(lg).connect(am.gain);
    s.connect(hp).connect(lp).connect(am).connect(master); s2.connect(bp).connect(g2).connect(master);
    const h = finish(r, [s, s2, lfo], master);
    return { ...h, set(p) { ease(master.gain, p.g ?? 0, r.ctx, 0.4); } };
  },
  // night insects: a few crickets chirping in bursts. set({ g })
  crickets(r) {
    const master = gain(r, 0), nodes = [];
    for (const [f, rate, duty] of [[4300, 2.1, 0.45], [4650, 1.7, 0.4], [3900, 2.6, 0.5]]) {
      const o = osc(r, 'sine', f), g = gain(r, 0), chirp = osc(r, 'square', 26), cg = gain(r, 0.5), slow = osc(r, 'square', rate), sg = gain(r, 0.5), sum = gain(r, 0);
      // chirp (fast pulses) gated by a slow on-off pattern: both are 0..1 square waves scaled by 0.5 and offset by 0.5
      const cOff = r.ctx.createConstantSource(); cOff.offset.value = 0.5; cOff.start();
      chirp.connect(cg).connect(g.gain); cOff.connect(g.gain);
      o.connect(g).connect(sum); slow.connect(sg).connect(sum.gain); sum.gain.value = 0.5; sum.connect(master);
      nodes.push(o, chirp, slow, cOff);
    }
    const h = finish(r, nodes, master);
    return { ...h, set(p) { ease(master.gain, (p.g ?? 0) * 0.05, r.ctx, 1.5); } };
  },
  // indoors: a room tone: air handling and a faint electrical hum. set({ g })
  room(r) {
    const s = source(r, r.brown), lp = filter(r, 'lowpass', 220, 0.4), o = osc(r, 'sine', 120), og = gain(r, 0.03), master = gain(r, 0);
    s.connect(lp).connect(master); o.connect(og).connect(master);
    const h = finish(r, [s, o], master);
    return { ...h, set(p) { ease(master.gain, p.g ?? 0, r.ctx, 0.6); } };
  },
};
