// Sound: every effect, loop and the music are generated with the Web Audio API (no audio files).
//   src/audio/synth.js  the building blocks (tones, filtered noise, FM bells, reverb)
//   src/audio/fx.js     the one-shot effects: landings for each surface, jetpack, doors, quests, critters...
//   src/audio/loops.js  continuous voices: wheels, jetpack, wind, bus, ambience beds
//   src/audio/music.js  the generative background music
//   src/soundscape.js   the per-frame driver that decides what you hear from what you are doing and where you are
// play(name, opts) is a no-op while sound is switched off or before the first click (browsers only allow audio after
// one). playAt(name, x, z, opts) places a sound in the world: quieter and panned by where it is from the listener.
import { makeRig } from './audio/synth.js';
import { FX, playFx } from './audio/fx.js';
import { LOOPS } from './audio/loops.js';

const MIN_GAP = { chitter: 0.25, chirp: 0.15, tweet: 0.15, punch: 0.08, hit: 0.06 }; // seconds between repeats of one effect
const DEFAULT_GAP = 0.03;

export function makeSound(isOn, isMusicOn = () => true) {
  const vol = { sfx: 1, music: 1 }; // the Settings sliders (0..1)
  let ctx = null, master = null, buses = null, rig = null, comp = null;
  const listener = { x: 0, z: 0, yaw: 0 };
  const lastAt = new Map();
  let recent = []; // start times of the last second's effects: a cap so a flood of events can't pile up voices

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC();
      comp = ctx.createDynamicsCompressor(); // a soft limiter on everything
      comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.2;
      master = ctx.createGain(); master.gain.value = 0.45; master.connect(comp).connect(ctx.destination);
      buses = { sfx: ctx.createGain(), amb: ctx.createGain(), music: ctx.createGain() };
      buses.sfx.gain.value = vol.sfx; buses.amb.gain.value = 0.8 * vol.sfx; buses.music.gain.value = 0.55 * vol.music;
      for (const b of Object.values(buses)) b.connect(master);
      rig = makeRig(ctx, buses.sfx);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  // Before the first click a new context would only start suspended, and opening the audio device
  // takes a few hundred milliseconds during loading. unlock() creates it from that click instead.
  const live = () => {
    if (!isOn() || (!ctx && navigator.userActivation && !navigator.userActivation.hasBeenActive)) return null;
    const c = ensure(); return c && c.state === 'running' ? c : null;
  };

  // where a world sound lands in your ears: gain falls with distance, pan by which side it is on
  function placed(x, z, ref = 10, range = 140) {
    const dx = x - listener.x, dz = z - listener.z, d = Math.hypot(dx, dz);
    if (d > range) return null;
    const g = ctx.createGain(); g.gain.value = 1 / (1 + (d / ref) * (d / ref) * 0.6);
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.max(-0.9, Math.min(0.9, (dx * -Math.cos(listener.yaw) + dz * Math.sin(listener.yaw)) / (d + 1.5)));
    g.connect(pan).connect(buses.sfx);
    return g;
  }
  function fire(name, opts, out) {
    const f = FX[name]; if (!f) return;
    const now = ctx.currentTime, gap = MIN_GAP[name] ?? DEFAULT_GAP;
    if (now - (lastAt.get(name) ?? -1) < gap) return;
    recent = recent.filter((t) => now - t < 1); if (recent.length > 70) return;
    lastAt.set(name, now); recent.push(now);
    playFx(name, { ...rig, out }, now + 0.005, opts);
  }

  const api = {
    play(name, opts = {}) { if (!live()) return; fire(name, opts, buses.sfx); },
    playAt(name, x, z, opts = {}) {
      if (!live()) return;
      const out = placed(x, z, opts.ref, opts.range); if (!out) return;
      fire(name, { ...opts, v: (opts.v ?? 1) }, out);
    },
    // a continuous voice on the sfx or ambience bus; null until audio is running
    loop(kind, bus = 'sfx') {
      const c = live(); if (!c || !LOOPS[kind]) return null;
      return LOOPS[kind]({ ...rig, out: buses[bus] });
    },
    // the volume sliders: effects (and ambience) and music, each 0..1
    setVolume(sfx = 1, music = 1) {
      vol.sfx = sfx; vol.music = music;
      if (buses) { buses.sfx.gain.setTargetAtTime(sfx, ctx.currentTime, 0.05); buses.amb.gain.setTargetAtTime(0.8 * sfx, ctx.currentTime, 0.05); }
    },
    get vol() { return vol; },
    listen(x, z, yaw) { listener.x = x; listener.z = z; listener.yaw = yaw; },
    unlock() { if (isOn() || isMusicOn()) ensure(); }, // call from a click or key press
    get ready() { return !!ctx && ctx.state === 'running'; },
    get on() { return isOn(); },
    get musicOn() { return isMusicOn(); },
    get ctx() { return ctx; },
    get buses() { return buses; },
    get rig() { return rig; },
    get running() { return !!ctx && ctx.state === 'running'; },
    has: (name) => !!FX[name],
  };
  return api;
}
