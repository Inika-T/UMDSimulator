# React

The 3D campus is three.js. The popups and the quest list are React 18 components in `src/react/`:

| File | What it is |
| --- | --- |
| `Controls.jsx`, `Settings.jsx`, `Customize.jsx`, `Quiz.jsx` | The Controls, Settings, "Your student" and trivia-final popups |
| `QuestList.jsx` | The quest list in the HUD, with a `QuestItem` per quest |
| `parts.jsx` | Shared controls: `Segmented`, `Slider`, `Swatches`, `Row` (props in, events out) |
| `hooks.js` | Custom hooks: `useStore` (`useSyncExternalStore`), `useField` (`useState`), `useKey` (`useEffect`) |
| `store.js` | A small observable store: the game loop writes the quest list to it, `QuestList` reads it |
| `mount.jsx` | The only place the rest of the game touches React (`createRoot`) |

The dev server turns `.jsx` into JavaScript as each file is requested, and `npm run build` bundles React from
`node_modules` with esbuild, so there is still no separate dev build step.
