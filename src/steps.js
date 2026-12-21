// Long jobs cut into short steps, so the page keeps answering while the campus is built behind the title menu.
// Such a job is a generator that yields wherever it can pause.
const LONGEST = 24; // milliseconds of work before the browser gets a turn

// the whole job at once
export const finish = (job) => { for (;;) { const { done, value } = job.next(); if (done) return value; } };

export function makePace() {
  // a message to ourselves comes back as soon as the browser has drawn and handled any input (timers wait longer)
  const door = new MessageChannel(), waiting = [];
  let since = performance.now();
  door.port1.onmessage = () => { since = performance.now(); waiting.shift()?.(); };
  const turn = () => new Promise((r) => { waiting.push(r); door.port2.postMessage(0); });
  return {
    turn,
    async run(job) {
      let reply;
      for (;;) {
        const { done, value } = job.next(reply);
        if (done) return value;
        reply = value instanceof Promise ? await value : undefined;
        if (performance.now() - since > LONGEST) await turn();
      }
    },
  };
}
