// Background music, generated as you play: a calm, layered campus score that follows the time of day.
//   day      bright, loose and a little jazzy (a lazy swing): drums, walking bass, electric-piano chords and melody
//   evening  slower and warmer: brushed drums, soft bass, a thinner melody, more room
//   night    a minor key, long pads, a heartbeat kick, a few high bells
// The score is built in 16-bar phrases of four 4-bar sections (A A B A'), each with its own chord progression, so it
// does not loop obviously. Chords are voice-led (each moves as little as it can from the last). Layers come in and
// out over the phrase: pad, bass, drums, chord stabs, an arpeggio, a melody built from a short motif that repeats and
// is varied, and a counter-melody of bells. Indoors the music is muffled and quieter; duck() lowers it for big moments.
// Notes are scheduled a little ahead on a timer, so it keeps going when the tab is in the background.
import { tone, hiss, fm, makeReverb, mtof, rand, pick } from './synth.js';

const CHORDS = {
  maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], '6': [0, 4, 7, 9], m9: [0, 3, 7, 10, 14], add9: [0, 4, 7, 14],
  sus: [0, 5, 7, 10], dom7: [0, 4, 7, 10],
};
const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10] };

// progressions as [semitones above the key, chord]; A2 is A with a different ending (a turnaround)
const MOODS = {
  day: {
    bpm: 86, key: 60, scale: 'major', swing: 0.16, pad: 0.045, wet: 0.26, bright: 1, bass: 'walk', drums: 'groove',
    prog: { A: [[0, 'maj7'], [9, 'm7'], [5, 'maj7'], [7, '6']], B: [[5, 'maj7'], [7, 'dom7'], [4, 'm7'], [9, 'm7']], A2: [[0, 'maj7'], [9, 'm7'], [2, 'm7'], [7, 'sus']] },
  },
  evening: {
    bpm: 70, key: 65, scale: 'major', swing: 0.1, pad: 0.055, wet: 0.38, bright: 0.8, bass: 'soft', drums: 'brush',
    prog: { A: [[0, 'add9'], [9, 'm7'], [2, 'm7'], [7, 'dom7']], B: [[5, 'maj7'], [4, 'm7'], [9, 'm7'], [2, 'm7']], A2: [[0, 'add9'], [9, 'm7'], [5, 'maj7'], [7, 'sus']] },
  },
  night: {
    bpm: 60, key: 57, scale: 'minor', swing: 0, pad: 0.065, wet: 0.5, bright: 0.6, bass: 'sub', drums: 'heart',
    prog: { A: [[0, 'm9'], [8, 'maj7'], [3, 'maj7'], [10, 'dom7']], B: [[5, 'm7'], [0, 'm9'], [8, 'maj7'], [7, 'm7']], A2: [[0, 'm9'], [8, 'maj7'], [5, 'm7'], [7, 'sus']] },
  },
};
const SECTIONS = ['A', 'A', 'B', 'A2'];
const moodFor = (hour) => (hour >= 7 && hour < 17.5 ? 'day' : hour >= 17.5 && hour < 21 ? 'evening' : 'night');

// drum patterns over 16 sixteenth-steps: k kick, s snare, h hat, o open hat (1 = hit, less = softer)
const DRUMS = {
  groove: { k: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.7, 0, 0, 0, 0, 0], s: [0, 0, 0, 0, 1, 0, 0, 0.3, 0, 0, 0, 0, 1, 0, 0, 0], h: [0.6, 0, 0.35, 0, 0.6, 0, 0.35, 0.25, 0.6, 0, 0.35, 0, 0.6, 0, 0.35, 0.25], o: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0] },
  brush: { k: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], s: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], h: [0.5, 0, 0, 0, 0.35, 0, 0, 0, 0.5, 0, 0, 0, 0.35, 0, 0, 0], o: [] },
  heart: { k: [0.8, 0, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0], s: [], h: [], o: [] },
};
// the steps (of 16) where the chord is struck on the off-beats, a different pattern each bar
const STAB = { day: [[2], [2, 10], [6], [3, 10]], evening: [[6], [10], [6, 14]], night: [[]] };

export function makeMusic(sound) {
  let r = null, input = null, muffle = null, duckG = null, send = null, started = false, timer = 0;
  let mood = 'day', want = 'day', bar = 0, step = 0, next = 0, quietUntil = 0;
  let voicing = null, motif = [], melodyIdx = 8, chord = null;

  function init() {
    const ctx = sound.ctx; if (!ctx || started) return !!r;
    started = true;
    duckG = ctx.createGain(); duckG.gain.value = 1; duckG.connect(sound.buses.music);
    muffle = ctx.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 18000; muffle.connect(duckG);
    input = ctx.createGain(); input.gain.value = 1; input.connect(muffle);
    const rev = makeReverb(ctx), wet = ctx.createGain(); wet.gain.value = 1; rev.connect(wet).connect(muffle);
    send = ctx.createGain(); send.gain.value = 0.3; send.connect(rev);
    r = { ...sound.rig, out: input };
    next = ctx.currentTime + 0.4;
    timer = setInterval(schedule, 200);
    return true;
  }

  // ---- harmony: the chord's notes (MIDI), voiced close to the previous voicing so it moves smoothly
  function voice(key, root, q) {
    const tones = CHORDS[q].map((i) => key + root + i);
    let best = null, bestScore = Infinity;
    for (let inv = 0; inv < tones.length; inv++) {
      const notes = tones.map((n, i) => (i < inv ? n + 12 : n)).map((n) => { while (n > 74) n -= 12; while (n < 55) n += 12; return n; }).sort((a, b) => a - b);
      const mean = notes.reduce((a, b) => a + b, 0) / notes.length;
      const score = voicing ? voicing.reduce((a, p, i) => a + Math.abs(p - (notes[i] ?? notes.at(-1))), 0) : Math.abs(mean - 64);
      if (score < bestScore) { bestScore = score; best = notes; }
    }
    return best;
  }

  // ---- the layers. t: start time, m: mood, c: the bar's chord, sl: a sixteenth's length
  function pad(t, m, c, barLen) {
    for (const [i, n] of c.notes.entries()) {
      const f = mtof(n - 12), d = barLen * 1.4;
      for (const det of [-7, 7]) tone(r, t, f, d, { type: 'triangle', vol: m.pad * (i === 0 ? 0.55 : 0.4), a: barLen * 0.3, detune: det }).connect(send);
    }
  }
  function bassLine(t, m, c, sl, st) {
    const root = mtof(m.key + c.root - 24), fifth = root * 1.5;
    if (m.bass === 'walk') { // a walking, slightly syncopated line: root, octave, fifth, then an approach note
      const walk = { 0: [root, 5], 6: [root * 2, 2.5], 8: [fifth, 3.2], 12: [root * Math.pow(2, pick([-1, 2, 3, 4]) / 12), 3] };
      const w = walk[st]; if (w) tone(r, t, w[0], sl * w[1], { vol: st === 0 ? 0.12 : 0.085, a: 0.02 });
    } else if (m.bass === 'soft') { if (st === 0 || st === 8) tone(r, t, st === 0 ? root : fifth, sl * 6, { vol: 0.09, a: 0.03 }); }
    else if (st === 0) tone(r, t, root, sl * 14, { vol: 0.12, a: 0.08 }); // sub: one long note
  }
  function drums(t, m, st, strength) {
    const P = DRUMS[m.drums];
    if (P.k[st]) tone(r, t, 120, 0.16, { vol: 0.16 * P.k[st] * strength, f1: 48, a: 0.003 });
    if (P.s[st]) { hiss(r, t, 0.13, { vol: 0.07 * P.s[st] * strength, freq: 2000, q: 0.7, a: 0.002, hp: 900 }); tone(r, t, 200, 0.09, { vol: 0.05 * P.s[st] * strength, f1: 140, type: 'triangle', a: 0.002 }); }
    if (P.h[st]) hiss(r, t, 0.035, { vol: 0.016 * P.h[st] * strength, freq: 8000, hp: 6000, q: 0.7, a: 0.002 });
    if (P.o[st]) hiss(r, t, 0.16, { vol: 0.014 * P.o[st] * strength, freq: 8500, hp: 6500, q: 0.7, a: 0.003 });
  }
  function stab(t, m, c, sl) { // the chord, short and soft, on an off-beat
    for (const n of c.notes) fm(r, t, mtof(n), sl * 2.5, { ratio: 1, index: 0.5 * m.bright, vol: 0.026, a: 0.004 }).connect(send);
  }
  function arpeggio(t, m, c, sl, k) { // up and down the chord, quietly
    const tones = c.notes, n = tones[[0, 1, 2, 3, 2, 1][((k % 6) + 6) % 6] % tones.length] + 12;
    fm(r, t, mtof(n), sl * 3, { ratio: 2, index: 0.7 * m.bright, vol: 0.034, bright: m.bright }).connect(send);
  }

  // ---- melody: a short motif for two bars, then the same motif varied
  function makeMotif(density) {
    const steps = [0, 3, 6, 8, 10, 12, 14].filter((s) => s === 0 || Math.random() < density);
    return steps.map((s) => [s, pick([-2, -1, -1, 1, 1, 2, 0]), rand(2.5, 6)]);
  }
  const varyMotif = (old) => old.map(([s, d, len]) => [s, Math.random() < 0.25 ? pick([-1, 1]) : d, len]).filter((x, i) => i === 0 || Math.random() < 0.85);
  function melodyNote(m, c, st, delta) {
    const sc = SCALES[m.scale];
    melodyIdx = Math.max(0, Math.min(sc.length * 2 - 1, melodyIdx + delta));
    let n = m.key + 12 + sc[melodyIdx % sc.length] + 12 * Math.floor(melodyIdx / sc.length);
    if (st === 0 || st === 8) { // strong beats land on a chord tone, the nearest one
      const tones = c.notes.flatMap((x) => [x, x + 12, x - 12]);
      n = tones.sort((a, b) => Math.abs(a - n) - Math.abs(b - n))[0];
    }
    return n;
  }

  function schedule(horizon = 1.4) {
    const ctx = sound.ctx;
    if (!ctx || !r) return;
    if (!sound.running || !sound.musicOn) return;
    while (next < ctx.currentTime + horizon) {
      let m = MOODS[mood];
      const section = SECTIONS[Math.floor(bar / 4) % 4], inSec = bar % 4, phrase = bar % 16;
      if (step === 0) {
        if (inSec === 0 && want !== mood && bar > 0) { mood = want; m = MOODS[mood]; } // change mood on a section line
        const [root, q] = m.prog[SECTIONS[Math.floor(bar / 4) % 4]][bar % 4];
        voicing = voice(m.key, root, q);
        chord = { notes: voicing, root };
        pad(next, m, chord, 60 / m.bpm * 4);
        send.gain.setTargetAtTime(m.wet, next, 0.5);
        const dens = section === 'B' ? 0.75 : section === 'A' ? 0.45 : 0.6; // a new motif every other bar, varied between
        motif = bar % 2 === 0 || !motif.length ? makeMotif(dens) : varyMotif(motif);
      }
      const sl = 60 / m.bpm / 4, quiet = quietUntil > next ? 0.25 : 1;
      const at = next + (step % 4 === 2 ? m.swing * sl * 2 : 0); // swing: the off eighths land a little late
      if (chord) {
        bassLine(at, m, chord, sl, step);
        if (phrase >= 2 || mood === 'night') drums(at, m, step, quiet);
        if (m.drums !== 'heart' && phrase >= 2 && quiet === 1 && STAB[mood][bar % STAB[mood].length].includes(step)) stab(at, m, chord, sl);
        if (mood !== 'night' && (section === 'B' || section === 'A2') && step % 2 === 0 && quiet === 1) arpeggio(at, m, chord, sl, step / 2 + bar);
        if (phrase >= 1) { // (the first bar of a phrase is pad and bass alone)
          const keep = (section === 'A' && phrase < 4 ? 0.7 : 1) * (mood === 'night' ? 0.5 : mood === 'evening' ? 0.8 : 1);
          for (const [s, d, len] of motif) if (s === step && Math.random() < keep) {
            fm(r, at, mtof(melodyNote(m, chord, step, d)), sl * len, { ratio: 2, index: 0.9 * m.bright, vol: 0.07 * quiet, bright: m.bright }).connect(send);
          }
        }
        // a bell on the way out of each section (a high counter-melody)
        if (inSec === 3 && step === 10 && mood !== 'day' && Math.random() < 0.8) fm(r, at, mtof(m.key + 24 + pick(SCALES[m.scale])), 2.4, { ratio: 3.01, index: 0.4, vol: 0.045 }).connect(send);
        if (inSec === 3 && step === 12 && mood === 'day' && Math.random() < 0.5) fm(r, at, mtof(m.key + 24 + pick([0, 4, 7])), 1.4, { ratio: 3.01, index: 0.35, vol: 0.035 }).connect(send);
      }
      next += sl; step++;
      if (step >= 16) { step = 0; bar++; }
    }
  }

  return {
    // called every frame: { hour, indoors, title }. Cheap: it only sets a few targets.
    update(dt, s) {
      if (!sound.running || !sound.musicOn) { if (r) sound.buses.music.gain.setTargetAtTime(0, sound.ctx.currentTime, 0.3); return; }
      if (!init()) return;
      const ctx = sound.ctx;
      want = moodFor(s.hour ?? 9);
      muffle.frequency.setTargetAtTime(s.indoors ? 1500 : 18000, ctx.currentTime, 0.3);
      sound.buses.music.gain.setTargetAtTime((s.indoors ? 0.38 : 0.55) * (s.title ? 1.1 : 1) * (sound.vol?.music ?? 1), ctx.currentTime, 0.4);
    },
    // lower the music for a moment (a fanfare, an alarm)
    duck(amount = 0.35, seconds = 2.5) {
      if (!r) return; const t = sound.ctx.currentTime; quietUntil = t + seconds;
      duckG.gain.cancelScheduledValues(t); duckG.gain.setTargetAtTime(amount, t, 0.1); duckG.gain.setTargetAtTime(1, t + seconds, 0.8);
    },
    // for the offline checker (tools/soundcheck.mjs): schedule `seconds` of music in one go, in the given mood
    prime(seconds, name) { if (!init()) return; mood = want = name; bar = 0; step = 0; voicing = null; schedule(seconds); },
    get mood() { return mood; },
    stop() { clearInterval(timer); },
  };
}
