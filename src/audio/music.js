// Background music, generated as you play: lazy jazz / lo-fi, synthesized live in Web Audio (no audio files).
//   day      a bit brighter, ~84-90 bpm: electric-piano chords, a walking bass, swung brush drums, a sparse melody
//   evening  slower, ~74-80 bpm: rounder bass (two notes a bar), soft brushes, fewer melody notes
//   night    ~70-74 bpm, minor ii-V-i turns: long soft chords, a sleepy bass, a rim click, almost no hats
// Structure: the score is a run of 8-bar choruses. Each chorus picks one of several 4-bar jazz progressions (ii-V-I,
// I-vi-ii-V, iii-VI-ii-V, a tritone sub, minor ii-V-i...) and plays it twice, in a random key and at a tempo drawn from
// the mood's range, so it never loops obviously. Chords are rootless 7th/9th/13th voicings, voice-led (each moves as
// little as it can). Layers: Rhodes-like FM comping on swung off-beats, a bass that walks (day) or rounds (evening,
// night), swung drums (soft kick, brushed snare, muted hats), and an occasional short melody built from a pentatonic.
// Lo-fi warmth: everything passes through a slow "tape wobble" (a short delay whose time is modulated by two LFOs)
// and a gentle low-pass, and a looping buffer of quiet vinyl crackle sits under it. Indoors the music is muffled and
// quieter; duck() lowers it for big moments. A timer schedules notes ahead, and the score resumes at the next
// unscheduled step if the audio clock has passed it. CPU: a handful of short voices per beat, nothing built per frame.
import { tone, hiss, fm, makeReverb, mtof, rand, pick } from './synth.js';

const LEVEL = 1.3; // overall loudness of the score (tuned with tools/soundcheck.mjs to match the old generated score)

// chord qualities as semitones above the root
const CHORDS = {
  m7: [0, 3, 7, 10], m9: [0, 3, 7, 10, 14], m7b5: [0, 3, 6, 10], dom7: [0, 4, 7, 10], dom9: [0, 4, 7, 10, 14],
  dom13: [0, 4, 7, 10, 14, 21], maj7: [0, 4, 7, 11], maj9: [0, 4, 7, 11, 14], m6: [0, 3, 7, 9],
};
const PENT = { major: [0, 2, 4, 7, 9], minor: [0, 3, 5, 7, 10] };

// 4-bar progressions: [semitones above the key, chord quality]
const PROGS = {
  day: [
    { scale: 'major', bars: [[2, 'm9'], [7, 'dom13'], [0, 'maj9'], [9, 'dom7']] }, // ii V I VI7
    { scale: 'major', bars: [[0, 'maj9'], [9, 'm7'], [2, 'm9'], [7, 'dom13']] }, // I vi ii V
    { scale: 'major', bars: [[4, 'm7'], [9, 'dom7'], [2, 'm9'], [7, 'dom13']] }, // iii VI ii V
    { scale: 'major', bars: [[0, 'maj7'], [5, 'maj9'], [4, 'm7'], [9, 'dom9']] },
  ],
  evening: [
    { scale: 'major', bars: [[2, 'm9'], [1, 'dom9'], [0, 'maj9'], [0, 'maj9']] }, // ii, tritone sub, I
    { scale: 'major', bars: [[0, 'maj9'], [5, 'maj7'], [4, 'm7'], [9, 'dom7']] },
    { scale: 'major', bars: [[9, 'm9'], [2, 'm9'], [7, 'dom9'], [0, 'maj7']] }, // vi ii V I
    { scale: 'major', bars: [[2, 'm9'], [7, 'dom13'], [0, 'maj9'], [0, 'maj9']] },
  ],
  night: [
    { scale: 'minor', bars: [[2, 'm7b5'], [7, 'dom7'], [0, 'm9'], [0, 'm9']] }, // ii-V-i
    { scale: 'minor', bars: [[0, 'm9'], [5, 'm9'], [2, 'm7b5'], [7, 'dom7']] },
    { scale: 'minor', bars: [[0, 'm9'], [8, 'maj9'], [2, 'm7b5'], [7, 'dom7']] },
    { scale: 'minor', bars: [[5, 'm9'], [10, 'dom9'], [3, 'maj9'], [8, 'maj9']] },
  ],
};
const MOODS = {
  day: { bpm: [84, 90], keys: [0, 2, 5, 7, 10], swing: 0.3, wet: 0.2, bass: 'walk', drums: 'day', melody: 0.4, comp: 1 },
  evening: { bpm: [74, 80], keys: [0, 3, 5, 8, 10], swing: 0.28, wet: 0.28, bass: 'round', drums: 'eve', melody: 0.3, comp: 0.8 },
  night: { bpm: [70, 74], keys: [0, 2, 5, 7, 9], swing: 0.24, wet: 0.36, bass: 'round', drums: 'night', melody: 0.22, comp: 0.6 },
};
const moodFor = (hour) => (hour >= 7 && hour < 17.5 ? 'day' : hour >= 17.5 && hour < 21 ? 'evening' : 'night');
// the steps (of 16) where the piano comps each bar: a different pattern every bar of the 4-bar progression
const COMP = [[0, 6], [2, 10], [0, 7, 12], [6, 14]];

export function makeMusic(sound) {
  let r = null, input = null, muffle = null, duckG = null, send = null, started = false, timer = 0, crackle = null;
  let mood = 'day', want = 'day', bar = 0, step = 0, next = 0, quietUntil = 0;
  let voicing = null, chord = null, nextRoot = 0, bpm = 86, key = 48, prog = null, melodyIdx = 5, chorus = 0;
  let phrase = [];

  function init() {
    const ctx = sound.ctx; if (!ctx || started) return !!r;
    started = true;
    duckG = ctx.createGain(); duckG.gain.value = 1; duckG.connect(sound.buses.music);
    muffle = ctx.createBiquadFilter(); muffle.type = 'lowpass'; muffle.frequency.value = 18000; muffle.connect(duckG);
    // tape warmth: a gentle low-pass, then a wobbling short delay (slow wow plus a faster flutter)
    const warm = ctx.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 5200; warm.Q.value = 0.5; warm.connect(muffle);
    const wob = ctx.createDelay(0.05); wob.delayTime.value = 0.012; wob.connect(warm);
    for (const [f, depth] of [[0.37, 0.0007], [1.9, 0.00018]]) {
      const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = f; lg.gain.value = depth; l.connect(lg).connect(wob.delayTime); l.start();
    }
    input = ctx.createGain(); input.gain.value = LEVEL; input.connect(wob);
    const rev = makeReverb(ctx, { seconds: 1.8, decay: 3 }), wet = ctx.createGain(); wet.gain.value = 1; rev.connect(wet).connect(warm);
    send = ctx.createGain(); send.gain.value = 0.2; send.connect(rev);
    // vinyl crackle: a few seconds of sparse clicks and faint surface noise, looped, very quiet
    const n = Math.floor(ctx.sampleRate * 4), cb = ctx.createBuffer(1, n, ctx.sampleRate), d = cb.getChannelData(0);
    for (let i = 0; i < n; i++) {
      d[i] = (Math.random() * 2 - 1) * 0.03;
      if (Math.random() < 0.00018) { const a = rand(0.2, 1), len = Math.floor(rand(3, 14)); for (let k = 0; k < len && i + k < n; k++) d[i + k] += (k % 2 ? -1 : 1) * a * Math.pow(1 - k / len, 2); }
    }
    crackle = ctx.createBufferSource(); crackle.buffer = cb; crackle.loop = true;
    const chp = ctx.createBiquadFilter(); chp.type = 'highpass'; chp.frequency.value = 1200; const cg = ctx.createGain(); cg.gain.value = 0.05;
    crackle.connect(chp).connect(cg).connect(muffle); crackle.start();
    r = { ...sound.rig, out: input };
    next = ctx.currentTime + 0.4;
    timer = setInterval(schedule, 200);
    return true;
  }

  // ---- harmony: rootless voicing (MIDI), close to the previous one so the chords move smoothly
  function voice(root, q) {
    let iv = CHORDS[q].filter((i) => i !== 0);
    if (iv.length > 4) iv = iv.filter((i) => i !== 7); // leave out the fifth of the 9th/13th chords
    const tones = iv.map((i) => key + root + i);
    let best = null, bestScore = Infinity;
    for (let inv = 0; inv < tones.length; inv++) {
      const notes = tones.map((n, i) => (i < inv ? n + 12 : n)).map((n) => { while (n > 74) n -= 12; while (n < 56) n += 12; return n; }).sort((a, b) => a - b);
      const mean = notes.reduce((a, b) => a + b, 0) / notes.length;
      const score = voicing ? voicing.reduce((a, p, i) => a + Math.abs(p - (notes[i] ?? notes.at(-1))), 0) : Math.abs(mean - 65);
      if (score < bestScore) { bestScore = score; best = notes; }
    }
    return best;
  }
  const bassNote = (semi) => { let n = key + semi; while (n > 47) n -= 12; while (n < 34) n += 12; return n; }; // E1..B2

  // ---- the layers. t: start time, sl: a sixteenth's length
  function comp(t, m, c, sl, vel) { // the electric piano: soft FM tines, each a hair late like a lazy hand
    c.notes.forEach((n, i) => {
      const f = mtof(n), at = t + i * 0.012 + Math.random() * 0.008;
      fm(r, at, f, sl * 7 + 0.5, { ratio: 1, index: 0.55, vol: 0.036 * vel * rand(0.85, 1.1), a: 0.006, bright: 0.8 }).connect(send);
      fm(r, at, f * 2, 0.35, { ratio: 14, index: 0.08, vol: 0.005 * vel, a: 0.002 }); // the tine's bell on top
    });
  }
  function pad(t, c, barLen) { // night and evening: a very soft held chord underneath
    for (const n of c.notes.slice(0, 3)) tone(r, t, mtof(n - 12), barLen * 1.3, { type: 'triangle', vol: 0.012, a: barLen * 0.35 }).connect(send);
  }
  function bassLine(t, m, c, sl, st, bi) {
    const root = c.root, fifth = root + 7, third = root + (CHORDS[c.q][1] === 3 ? 3 : 4);
    if (m.bass === 'walk') { // quarter notes: root, a chord tone, the fifth, then a step to the next root
      if (st % 4 !== 0) return;
      const beat = st / 4, nr = nextRoot, approach = nr + (nr >= root ? -1 : 1);
      const semi = [root, bi % 2 ? fifth : third, bi % 3 ? fifth : root + 12, approach][beat];
      tone(r, t, mtof(bassNote(semi)), sl * 3.6, { type: 'triangle', vol: beat === 0 ? 0.14 : 0.1, a: 0.012 });
    } else if (st === 0 || (st === 8 && (m.bass === 'round'))) { // a round, lazy two-note bar
      tone(r, t, mtof(bassNote(st === 0 ? root : fifth)), sl * (st === 0 ? 7 : 6), { type: 'triangle', vol: st === 0 ? 0.13 : 0.085, a: 0.02 });
    }
  }
  function drums(t, m, st, k) { // k: 0..1 how present (ducked, intro)
    const kick = (v) => tone(r, t, 105, 0.2, { vol: 0.1 * v * k, f1: 44, a: 0.004 });
    const brush = (v) => hiss(r, t, 0.16, { vol: 0.03 * v * k, freq: 3800, q: 0.5, a: 0.012, hp: 1800 });
    const hat = (v) => hiss(r, t, 0.03, { vol: 0.007 * v * k, freq: 8500, hp: 7000, q: 0.7, a: 0.002 });
    if (m.drums === 'day') {
      if (st === 0) kick(1); else if (st === 10 && Math.random() < 0.5) kick(0.6);
      if (st === 4 || st === 12) brush(1); else if ((st === 7 || st === 15) && Math.random() < 0.3) brush(0.4);
      if (st % 2 === 0) hat(st % 4 === 0 ? 0.8 : 0.5);
    } else if (m.drums === 'eve') {
      if (st === 0) kick(0.8); else if (st === 8 && Math.random() < 0.3) kick(0.5);
      if (st === 12) brush(0.9); else if (st === 4) brush(0.5);
      if (st % 4 === 0) hat(0.5);
    } else { // night: a soft kick and a rim click
      if (st === 0) kick(0.6);
      if (st === 12) tone(r, t, 1500, 0.03, { vol: 0.018 * k, f1: 1100, type: 'triangle', a: 0.001 });
      if (st === 8 && Math.random() < 0.3) hat(0.4);
    }
  }
  function melodyPhrase(m, st, sl, at, k) { // a few soft notes of a short phrase, now and then
    for (const [s, d, len] of phrase) if (s === st) {
      const sc = PENT[prog.scale];
      melodyIdx = Math.max(0, Math.min(sc.length * 2 - 1, melodyIdx + d));
      const n = key + 12 + sc[melodyIdx % sc.length] + 12 * Math.floor(melodyIdx / sc.length);
      fm(r, at, mtof(n), sl * len, { ratio: 1, index: 0.35, vol: 0.05 * k, a: 0.01, bright: 0.7 }).connect(send);
      fm(r, at, mtof(n) * 4, 0.25, { ratio: 1, index: 0.1, vol: 0.006 * k, a: 0.002 }).connect(send);
    }
  }
  function newPhrase() { // 2-4 notes on swung eighths, mostly stepwise, with room at the end
    const first = pick([2, 4, 6, 8]), n = 2 + Math.floor(Math.random() * 3), out = []; let s = first;
    for (let i = 0; i < n && s < 15; i++) { out.push([s, pick([-1, -1, 0, 1, 1, 2, -2]), rand(2.5, 6)]); s += pick([2, 2, 3, 4]); }
    return out;
  }

  function startChorus(m) {
    chorus++;
    prog = pick(PROGS[mood]); key = 48 + pick(m.keys); bpm = rand(m.bpm[0], m.bpm[1]); voicing = null;
    send.gain.setTargetAtTime(m.wet, next, 0.5);
  }

  function schedule(horizon = 1.4) {
    const ctx = sound.ctx;
    if (!ctx || !r) return;
    if (!sound.running || !sound.musicOn) return;
    const now = ctx.currentTime;
    // Rebase the next step after a mute or a delayed timer rather than queueing expired notes.
    if (next < now) next = now + 0.03;
    while (next < now + horizon) {
      let m = MOODS[mood];
      const inChorus = bar % 8, bi = bar % 4;
      if (step === 0) {
        if (inChorus === 0) { mood = want; m = MOODS[mood]; startChorus(m); } // pick the mood at each chorus, including the first
        const [root, q] = prog.bars[bi], nr = prog.bars[(bi + 1) % 4][0];
        nextRoot = nr; voicing = voice(root, q); chord = { notes: voicing, root, q };
        if (mood !== 'day') pad(next, chord, 60 / bpm * 4);
        phrase = bar >= 2 && Math.random() < m.melody ? newPhrase() : [];
      }
      const sl = 60 / bpm / 4, quiet = quietUntil > next ? 0.25 : 1;
      const at = next + (step % 4 === 2 ? m.swing * sl * 2 : 0); // swing: the off eighths land late
      if (chord) {
        bassLine(at, m, chord, sl, step, bi);
        if (bar >= 2 || chorus > 1) drums(at, m, step, quiet);
        const pat = COMP[(bar + (bi === 3 ? 1 : 0)) % COMP.length];
        if (pat.includes(step) && (bar >= 1 || chorus > 1)) comp(at, m, chord, sl, m.comp * quiet * (step === 0 ? 1 : 0.8));
        if (phrase.length && quiet === 1) melodyPhrase(m, step, sl, at, 1);
      }
      next += sl; step++;
      if (step >= 16) { step = 0; bar++; }
    }
  }

  return {
    // called every frame: { hour, indoors, title }. Cheap: it only sets a few targets.
    update(dt, s) {
      want = moodFor(s.hour ?? 9);
      if (!sound.running || !sound.musicOn) { if (r) sound.buses.music.gain.setTargetAtTime(0, sound.ctx.currentTime, 0.3); return; }
      if (!init()) return;
      const ctx = sound.ctx;
      muffle.frequency.setTargetAtTime(s.indoors ? 1500 : 18000, ctx.currentTime, 0.3);
      sound.buses.music.gain.setTargetAtTime((s.indoors ? 0.38 : 0.55) * (s.title ? 1.1 : 1) * (sound.vol?.music ?? 1), ctx.currentTime, 0.4);
    },
    // lower the music for a moment (a fanfare, an alarm)
    duck(amount = 0.35, seconds = 2.5) {
      if (!r) return; const t = sound.ctx.currentTime; quietUntil = t + seconds;
      duckG.gain.cancelScheduledValues(t); duckG.gain.setTargetAtTime(amount, t, 0.1); duckG.gain.setTargetAtTime(1, t + seconds, 0.8);
    },
    // for the offline checker (tools/soundcheck.mjs): schedule `seconds` of music in one go, in the given mood
    prime(seconds, name) { if (!init()) return; mood = want = name; bar = 0; step = 0; chorus = 0; voicing = null; schedule(seconds); },
    get mood() { return mood; },
    stop() { clearInterval(timer); try { crackle?.stop(); } catch { /* already stopped */ } },
  };
}
