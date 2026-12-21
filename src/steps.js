// Long jobs cut into short steps, so the page keeps answering while the campus is built behind the title menu.
// Such a job is a generator that yields wherever it can pause.
const LONGEST = 10; // leave part of a 60 Hz frame for input and painting
export const SPAWN_PERCENT = 95;

// Work can finish in bursts. Show each integer on its own frame and leave it
// up for at least 25 ms, even on a high refresh rate display. A missed frame
// never earns a double step on the next one.
function counter(initial) {
  let value = initial, elapsed = 0;
  return (target, ms) => {
    elapsed += Math.max(0, ms);
    if (target >= value + 1 && elapsed >= 25) {
      value++;
      elapsed = 0;
    }
    return value;
  };
}

// The first title frame starts at 3%. Each stage gets a share of the bar based on
// startup timings. Move toward its end even between reports, slowing if it runs
// long. A fast stage lets the next few frames catch up instead of jumping ahead.
export function makeLoadProgress() {
  const count = counter(3);
  let estimate = 3, reported = 3, end = 6;
  return {
    begin(next) {
      const start = end;
      reported = start;
      end = next;
      // Downloads can revise their total as the response headers arrive.
      return fraction => { reported = Math.max(reported, start + fraction * (next - start)); };
    },
    advance(ms, finished = false) {
      if (finished) return count(SPAWN_PERCENT, ms);
      const gap = end - estimate;
      const pace = Math.min(14, gap * 1.5, gap * gap * 0.35);
      const catchUp = Math.max(0, reported - estimate) * 4;
      estimate = Math.min(end, estimate + (pace + catchUp) * Math.max(0, ms) / 1000);
      return count(Math.min(SPAWN_PERCENT - 1, estimate), ms);
    },
  };
}

// The title flyover and the player's view need different meshes. Let the
// player's view settle behind the controls, with a limit for slow devices.
export function spawnProgress(start) {
  const count = counter(SPAWN_PERCENT);
  let last = start, steady = 0, completeAt = null;
  return (now, waiting) => {
    // Give 100% a moment on screen before the Space prompt replaces it.
    if (completeAt !== null) return now - completeAt >= 120 ? null : 100;
    const age = now - start, ms = now - last;
    steady = !waiting && ms <= 50 ? steady + 1 : 0;
    last = now;
    const settled = age >= 4000 || (age >= 350 && steady >= 6);
    const gained = Math.floor(age / 600) + Math.floor(steady / 2);
    const percent = count(settled ? 100 : Math.min(99, SPAWN_PERCENT + gained), ms);
    if (percent === 100) completeAt = now;
    return percent;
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
