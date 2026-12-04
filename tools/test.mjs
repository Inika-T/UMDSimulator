// Unit checks for pure game logic (no browser). Usage: node tools/test.mjs
import assert from 'node:assert/strict';
import { paintedRect } from '../src/terrain.js';
import { hourAngle } from '../src/sundial.js';
import { rubPose } from '../src/noserub.js';

const set = (tiles) => { const s = new Set(tiles.map(([i, j]) => i + ',' + j)); return (i, j) => s.has(i + ',' + j); };
const all = (wx, wz, n) => { const t = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) t.push([wx + i, wz + j]); return t; };

// near-ground tile window: only fully painted rows and columns are shown
assert.deepEqual(paintedRect(set(all(-2, 3, 4)), -2, 3, 4), [-2, 3, 1, 6], 'complete window shows whole');
assert.equal(paintedRect(set([]), 0, 0, 4), null, 'nothing painted shows nothing');
assert.deepEqual(paintedRect(set(all(0, 0, 4).filter(([, j]) => j !== 0)), 0, 0, 4), [0, 1, 3, 3], 'missing top row is cut');
assert.deepEqual(paintedRect(set(all(0, 0, 4).filter(([i]) => i !== 3)), 0, 0, 4), [0, 0, 2, 3], 'missing right column is cut');
assert.deepEqual(paintedRect(set(all(1, 1, 2)), 0, 0, 4), [1, 1, 2, 2], 'painted centre only shows the centre');
{
  // whatever is missing, the shown rectangle never contains an unpainted tile
  let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let k = 0; k < 500; k++) {
    const tiles = all(-4, -4, 8).filter(() => rnd() < 0.85), has = set(tiles), r = paintedRect(has, -4, -4, 8);
    if (r) for (let j = r[1]; j <= r[3]; j++) for (let i = r[0]; i <= r[2]; i++) assert.ok(has(i, j), `hole at ${i},${j}`);
  }
}
// sundial hour lines: noon points north, 6 am and 6 pm lie east-west, afternoon is east
const deg = (r) => (r * 180) / Math.PI;
assert.equal(hourAngle(12), 0, 'noon line is the meridian');
assert.ok(Math.abs(deg(hourAngle(18)) - 90) < 1e-6 && Math.abs(deg(hourAngle(6)) + 90) < 1e-6, 'six o clock lines are east-west');
assert.ok(Math.abs(deg(hourAngle(15)) - 32.18) < 0.05, '3 pm line at 38.99 N is about 32.2 degrees');
for (let h = 7; h < 12; h++) assert.ok(Math.abs(hourAngle(h) + hourAngle(24 - h)) < 1e-9, 'morning mirrors afternoon');

// nose rub: starts and ends at rest, reaches out in the middle, and finishes
{
  const a = rubPose(0), m = rubPose(0.9), e = rubPose(1.7);
  assert.equal(a.move, 0); assert.equal(a.reach, 0);
  assert.equal(m.move, 1); assert.ok(m.reach > 0.99, 'arm out while rubbing');
  assert.equal(e.reach, 0); assert.ok(e.done && !m.done);
  for (let t = 0; t <= 1.7; t += 0.01) { const p = rubPose(t); assert.ok(Math.abs(p.wiggle) <= p.reach + 1e-9, 'only wiggles while reaching'); }
}
console.log('tools/test.mjs: all checks passed');
