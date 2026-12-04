// Unit checks for pure game logic (no browser). Usage: node tools/test.mjs
import assert from 'node:assert/strict';
import { paintedRect } from '../src/terrain.js';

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
console.log('tools/test.mjs: all checks passed');
