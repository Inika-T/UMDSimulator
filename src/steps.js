// Long jobs cut into short steps, so the page keeps answering while the campus is built behind the title menu.
// Such a job is a generator that yields wherever it can pause.
const LONGEST = 10; // leave part of a 60 Hz frame for input and painting

// The first title frame starts at 3%. Each stage gets a share of the bar based on
// startup timings. Move toward its end even between reports, slowing if it runs
// long. A fast stage lets the next few frames catch up instead of jumping ahead.
export function makeLoadProgress() {
  let shown = 3, reported = 3, end = 6;
  return {
    begin(next) {
      const start = end;
      reported = start;
      end = next;
      // Downloads can revise their total as the response headers arrive.
      return fraction => { reported = Math.max(reported, start + fraction * (next - start)); };
    },
    advance(ms) {
      const gap = end - shown;
      const pace = Math.min(14, gap * 1.5, gap * gap * 0.35);
      const catchUp = Math.max(0, reported - shown) * 4;
      shown = Math.min(99, end, shown + Math.min(4, (pace + catchUp) * Math.max(0, ms) / 1000));
      return Math.floor(shown);
    },
  };
}

// the whole job at once
export const finish = (job) => { for (;;) { const { done, value } = job.next(); if (done) return value; } };

export function makePace() {
  // Messages yield cheaply between jobs, but the browser can deliver one before
  // painting a click. In that case even an already queued job should wait.
  const door = new MessageChannel(), waiting = [];
  let since = performance.now(), pause = null;
  door.port1.onmessage = () => waiting.shift()?.();
  async function turn() {
    await new Promise(resolve => { waiting.push(resolve); door.port2.postMessage(0); });
    while (pause) {
      const pending = pause;
      await pending;
      if (pause === pending) pause = null;
    }
    since = performance.now();
  }
  return {
    turn,
    pauseUntil(promise) { pause = promise; },
    async run(job) {
      let reply;
      for (;;) {
        const { done, value } = job.next(reply);
        if (done) return value;
        reply = value instanceof Promise ? await value : undefined;
        if (pause || performance.now() - since > LONGEST) await turn();
      }
    },
  };
}
