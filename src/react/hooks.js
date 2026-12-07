// Hooks shared by the game's React components.
import { useEffect, useState, useSyncExternalStore } from 'react';

// read a store from store.js; the component re-renders when the game writes to it
export function useStore(store) {
  return useSyncExternalStore(store.subscribe, store.get);
}

// One field of a plain settings object the game owns (settings, your student's look). Returns [value, set]: set
// writes the field, tells the game (onChange) and re-renders the component.
export function useField(target, key, onChange) {
  const [value, setValue] = useState(target[key]);
  const set = (v) => { target[key] = v; setValue(v); onChange?.(key, v); };
  return [value, set];
}

// run a handler for one key while the component is on screen
export function useKey(code, handler) {
  useEffect(() => {
    const on = (e) => { if (e.code === code) handler(e); };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, [code, handler]);
}
