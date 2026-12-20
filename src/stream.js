// Builds the ground's detail as the camera comes near it, a little each frame, and shows it only where it can be seen.
//
// A block is { x0, z0, x1, z1 (metres), reach, jobs, show }. Its jobs run one by one, nearest block first. Once they are
// all done, show(true) and show(false) are called as the camera comes within `reach` metres and leaves again.
const AHEAD = 60;  // start building this far outside a block's reach
const URGENT = 30; // a block this close is finished at once, however long it takes (after a jump across campus)
const MOVE = 8;    // metres the camera moves before the blocks are looked at again

export function makeStream() {
  const blocks = [];
  let queue = [], at = null, next = null;
  const add = (block) => { blocks.push(Object.assign(block, { step: 0, done: false, on: false })); at = null; };
  const gap = (b, p) => Math.hypot(Math.max(b.x0 - p[0], p[0] - b.x1, 0), Math.max(b.z0 - p[1], p[1] - b.z1, 0), p[2]);
  function look(p) {
    at = p; queue = [];
    for (const b of blocks) {
      const d = gap(b, p);
      if (b.done) { const on = d < b.reach + (b.on ? 20 : 0); if (on !== b.on) b.show(b.on = on); continue; }
      const soon = next ? gap(b, next) + URGENT : Infinity; // (what the camera sees now goes first)
      if (Math.min(d, soon) < b.reach + AHEAD) { b.d = Math.min(d, soon); queue.push(b); }
    }
    queue.sort((a, b) => b.d - a.d); // nearest last
  }
  function work(b) {
    b.jobs[b.step++]();
    if (b.step < b.jobs.length) return;
    b.done = true; b.jobs = null; queue.pop();
    if (gap(b, at) < b.reach) b.show(b.on = true);
  }
  return {
    blocks, add,
    get waiting() { return queue.length; },
    // x, z: the camera; up: its height over the ground; budget: milliseconds to spend
    update(x, z, up, budget = 4) {
      const p = [x, z, Math.max(0, up)];
      if (!at || Math.hypot(x - at[0], z - at[1], p[2] - at[2]) > MOVE) look(p);
      const t = performance.now();
      while (queue.length && (queue.at(-1).d < URGENT || performance.now() - t < budget)) work(queue.at(-1));
    },
    // the camera is about to jump here: build it in the time that is left over (nothing: it isn't after all)
    ahead(x, z, up) {
      if (x === next?.[0] && z === next?.[1] && up === next?.[2]) return;
      next = x === undefined ? null : [x, z, up];
      at = null;
    },
    all() { for (const b of blocks) while (!b.done) { b.jobs[b.step++](); if (b.step === b.jobs.length) { b.done = true; b.jobs = null; } } at = null; }, // (for checks)
  };
}
