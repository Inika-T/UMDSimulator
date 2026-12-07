// Sound: every effect is generated with the Web Audio API (no audio files). play(name) is a no-op while sound is
// switched off or before the first click (browsers only allow audio after one).
//   good / bad / warn / tick: toast chimes   splash: water   huss: a short whoosh   boom: the jetpack blast
//   crash: a thud   step: one footstep
export function makeSound(isOn) {
  let ctx = null, master = null, noiseBuf = null;
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.45; master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); // one second of white noise
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  // a note: frequency f (gliding to f1), starting at t for dur seconds
  function tone(t, f, dur, { type = 'sine', vol = 0.2, f1 = f } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f1 !== f) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  // filtered noise: a band around freq (gliding to f1) for dur seconds
  function hiss(t, dur, { vol = 0.2, freq = 1200, f1 = freq, q = 0.8, kind = 'bandpass' } = {}) {
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true; fl.type = kind; fl.Q.value = q;
    fl.frequency.setValueAtTime(freq, t); if (f1 !== freq) fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl).connect(g).connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  const FX = {
    good: (t) => { tone(t, 660, 0.16, { type: 'triangle', vol: 0.16 }); tone(t + 0.11, 880, 0.28, { type: 'triangle', vol: 0.16 }); },
    bad: (t) => { tone(t, 300, 0.2, { type: 'sawtooth', vol: 0.09, f1: 240 }); tone(t + 0.16, 200, 0.34, { type: 'sawtooth', vol: 0.09, f1: 150 }); },
    warn: (t) => { tone(t, 520, 0.14, { type: 'triangle', vol: 0.12 }); },
    tick: (t) => { tone(t, 740, 0.07, { vol: 0.07 }); },
    splash: (t) => { hiss(t, 0.5, { vol: 0.3, freq: 2400, f1: 500, q: 0.6 }); hiss(t + 0.05, 0.9, { vol: 0.12, freq: 900, f1: 300, q: 0.4 }); },
    huss: (t) => { hiss(t, 0.16, { vol: 0.07, freq: 700, f1: 1800, q: 1.2 }); },
    boom: (t) => { tone(t, 120, 0.5, { vol: 0.4, f1: 38 }); hiss(t, 0.45, { vol: 0.22, freq: 900, f1: 120, q: 0.5, kind: 'lowpass' }); },
    crash: (t) => { tone(t, 90, 0.25, { vol: 0.35, f1: 45 }); hiss(t, 0.18, { vol: 0.2, freq: 500, q: 0.6, kind: 'lowpass' }); },
    punch: (t) => { tone(t, 170, 0.1, { vol: 0.3, f1: 70 }); hiss(t, 0.07, { vol: 0.14, freq: 1400, q: 0.8 }); },
    kiss: (t) => { tone(t, 900, 0.07, { type: 'sine', vol: 0.07, f1: 1500 }); tone(t + 0.09, 1300, 0.12, { type: 'sine', vol: 0.06, f1: 1900 }); },
    step: (t) => { hiss(t, 0.06, { vol: 0.05, freq: 260 + Math.random() * 120, q: 1.5, kind: 'lowpass' }); },
  };
  return {
    play(name) { if (!isOn() || !FX[name]) return; const c = ensure(); if (!c || c.state !== 'running') return; FX[name](c.currentTime); },
    unlock() { if (isOn()) ensure(); }, // call from a click or key press
    get ready() { return !!ctx && ctx.state === 'running'; },
  };
}
