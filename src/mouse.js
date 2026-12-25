// Mouse look: pointer lock, and a guard against the giant jumps Chromium browsers (Chrome, Edge, Brave) sometimes
// report mid-turn.
//
// Where the browser has it, the lock asks for raw mouse input (unadjustedMovement). That skips the OS pointer
// acceleration and the cursor re-centring the jumps come from. A browser without it gets a plain lock.
let raw = true;
export function lockMouse(el = document.getElementById('view')) {
  if (!el?.requestPointerLock || document.pointerLockElement === el) return Promise.resolve();
  const plain = () => { try { return Promise.resolve(el.requestPointerLock()).catch(() => {}); } catch { return Promise.resolve(); } };
  if (!raw) return plain();
  let p;
  try { p = el.requestPointerLock({ unadjustedMovement: true }); } catch { raw = false; return plain(); }
  if (!p?.then) return Promise.resolve(); // an older browser: locked, the option ignored
  return p.catch((e) => { if (e?.name === 'NotSupportedError') { raw = false; return plain(); } });
}

// One mousemove far bigger than the ones before it is a glitch, not a flick: skip it. A real fast turn builds up over
// several events, so the running average rises with it and nothing of it is lost; a second big event in a row passes.
const JUMP = 200; // px in one event before it can count as a glitch
let avg = 0;
export function mouseDelta(e) {
  const m = Math.max(Math.abs(e.movementX), Math.abs(e.movementY));
  const glitch = m > JUMP && m > 8 * (avg + 4);
  avg += (m - avg) * 0.2;
  return glitch ? null : [e.movementX, e.movementY];
}
