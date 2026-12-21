// Where a player stood and where their camera pointed, as one short line of text. It is saved with a feedback report
// (server/feedback.js), and /?spot=<line> opens the game on the same spot with the same view (main.js).
const RIDES = ['walk', 'skate', 'scooter', 'bike', 'jetpack'];
const FIELDS = [ // name, decimals, lowest, highest
  ['x', 3, -20000, 20000], ['y', 3, -2000, 20000], ['z', 3, -20000, 20000], ['facing', 4, -Math.PI, Math.PI], // metres (+x east, +z south), radians
  ['yaw', 4, -Math.PI, Math.PI], ['pitch', 4, -1.6, 1.6], ['fov', 2, 20, 120], ['hour', 3, 0, 48], // the camera, and the campus clock
];
const turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// s: { x, y, z, facing, yaw, pitch, fov, hour, ride, room }, room: the key of the room they are in, or ''
export const spotText = (s) => [...FIELDS.map(([k, n]) => +(k === 'facing' || k === 'yaw' ? turn(s[k]) : s[k]).toFixed(n)), s.ride, s.room || ''].join(',');

// the same object back, or null if the text isn't a spot
export function readSpot(text) {
  const parts = typeof text === 'string' && text.length <= 200 ? text.split(',') : [], [ride, room] = parts.slice(FIELDS.length), out = { ride, room };
  if (parts.length !== FIELDS.length + 2 || !RIDES.includes(ride) || !/^[\w:.-]{0,60}$/.test(room)) return null;
  for (let i = 0; i < FIELDS.length; i++) {
    const [k, , lo, hi] = FIELDS[i], v = Number(parts[i]); if (parts[i] === '' || !(v >= lo - 1e-3 && v <= hi + 1e-3)) return null;
    out[k] = v;
  }
  return out;
}
