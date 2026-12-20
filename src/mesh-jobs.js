import { meshGrid } from './grid.js';
import { readModel } from './models.js';

// A module worker in both the source server and the hashed production build.
export function meshJobs() {
  const pending = new Map();
  let worker, serial = 0;
  function stop() {
    worker?.terminate(); worker = null;
    for (const job of pending.values()) job.fallback();
    pending.clear();
  }
  try {
    worker = new Worker(new URL('./mesh-worker.js', import.meta.url), { type: 'module' });
    worker.onerror = stop;
    worker.onmessageerror = stop;
    worker.onmessage = ({ data: { id, result, error } }) => {
      const job = pending.get(id);
      pending.delete(id);
      if (error) job.reject(new Error(error)); else job.resolve(result);
    };
  } catch { stop(); }
  function run(data, local) {
    if (!worker) return Promise.resolve().then(local);
    return new Promise((resolve, reject) => {
      const id = ++serial;
      // Keep the small height samples until the reply so a blocked worker can fall back.
      pending.set(id, { resolve, reject, fallback: () => resolve(Promise.resolve().then(local)) });
      try { worker.postMessage({ id, ...data }); } catch { stop(); }
    });
  }
  return {
    grid: grid => run({ grid }, () => meshGrid(grid)),
    model: model => run({ model }, () => readModel(model)),
    get threaded() { return !!worker; },
  };
}
