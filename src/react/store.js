// A tiny observable store: the game (plain JS, running every frame) writes to it, React components read from it.
// get() returns the same object until set() is called, which is what React's useSyncExternalStore needs.
export function createStore(initial) {
  let value = initial;
  const subs = new Set();
  return {
    get: () => value,
    set(next) { if (next === value) return; value = next; for (const f of subs) f(); },
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
  };
}
// the quest list as the HUD shows it: [{ id, title, state: [...class names], lines: [...small print] }]
export const questStore = createStore([]);
