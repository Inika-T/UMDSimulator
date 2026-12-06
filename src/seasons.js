// Seasons: one config per season, picked from the semester calendar (or forced in Settings). Each config drives
// tree colours, bare branches, snow, the lawn, the sun's path, sky colour, what falls through the air, how many
// students are out and what they wear, and how much steam the heating vents give off.
import { U, SKY } from './gfx.js';

const FALL_LEAVES = [['#5f8a3a', 0.26], ['#6f8f3a', 0.14], ['#8a9a3a', 0.1], ['#d9a62e', 0.17], ['#e0b84a', 0.06], ['#d4702a', 0.13], ['#b8402e', 0.09], ['#8f4a2a', 0.05]];
const EVERGREEN = ['#3f6a3c', '#4a7442', '#36603a'];

export const SEASONS = {
  summer: {
    trees: { leaf: [['#4f7a34', 0.35], ['#5a8538', 0.3], ['#466e30', 0.2], ['#63903f', 0.15]], conifer: EVERGREEN, ornamental: '#557f36' },
    lawn: [0.95, 1.03, 0.88], dry: 0.35, snow: 0,
    sky: { decl: 12, overcast: 0, sun: [1.04, 1.0, 0.94] },
    fall: null, crowd: 0.45, steam: 0.2,
    wardrobe: { shirt: ['#f4f1ea', '#e21833', '#ffd200', '#2d5a8a', '#d4702a', '#7fb0d8', '#f0a0a8', '#9ac08a', '#111111'], pants: ['#7a6a55', '#2f4f7a', '#bba98a', '#4a5568', '#c8b89a'] },
  },
  fall: {
    trees: { leaf: FALL_LEAVES, conifer: EVERGREEN, ornamental: '#c8442e' },
    lawn: [1, 1, 1], dry: 0.6, snow: 0,
    sky: { decl: -9, overcast: 0, sun: [1, 1, 1] },
    fall: 'leaves', fallColors: ['#d9a62e', '#e0b84a', '#d4702a', '#b8402e', '#8f4a2a', '#c8442e'], crowd: 1, steam: 0.6,
    wardrobe: null,
  },
  winter: {
    // deciduous crowns are bare; far away a bare canopy reads as grey-brown twigs
    trees: { leaf: [['#6e6157', 0.5], ['#5f544c', 0.5]], conifer: ['#35583a', '#3c6040', '#304f35'], ornamental: null, bare: true },
    lawn: [0.95, 0.9, 0.7], dry: 0.9, snow: 0.85,
    sky: { decl: -20, overcast: 0.55, sun: [0.92, 0.95, 1.04] },
    fall: 'snow', snowfall: 0.55, crowd: 0.75, steam: 1,
    wardrobe: { shirt: ['#1c1c1c', '#2b3442', '#5a2a2a', '#e21833', '#3a4a5a', '#4a4a52', '#6b5a48', '#1f3b5c'], pants: ['#1c1c1c', '#2b3442', '#3a4f6a', '#4a5568'] },
  },
  spring: {
    trees: { leaf: [['#7fae4a', 0.35], ['#8fbc55', 0.25], ['#6f9f45', 0.25], ['#9cc260', 0.15]], conifer: EVERGREEN, ornamental: '#f0c8d4' },
    lawn: [1.02, 1.1, 0.92], dry: 0, snow: 0,
    sky: { decl: 8, overcast: 0.1, sun: [1, 1, 1] },
    fall: 'petals', fallColors: ['#f6dde4', '#f2c4d2', '#ffffff', '#eaa9bd'], crowd: 1, steam: 0.4,
    wardrobe: { shirt: ['#e21833', '#ffd200', '#f4f1ea', '#2d5a8a', '#3f6a3c', '#7a4a8a', '#7fb0d8', '#f0a0a8', '#111111'] },
    blossomMonths: ['Mar', 'Apr'],
  },
};

// Where UMD's ornamental cherries are (UMD Arboretum cherry blossom story map, Maryland Today): Yoshinos framing
// Reckord Armory, Okame cherries near the Iribe Center and at the edge of the Denton community. Trees within r of
// these buildings flower in spring.
export const CHERRY_SPOTS = [
  { building: /^Reckord Armory$/, r: 40, hex: '#f4e6ea', kind: 'Yoshino' },
  { building: /^Brendan Iribe Center/, r: 40, hex: '#eb9fb8', kind: 'Okame' },
  { building: /^Denton Hall$/, r: 45, hex: '#eb9fb8', kind: 'Okame' },
];
export function cherrySpots(world) {
  const out = [];
  for (const s of CHERRY_SPOTS) {
    const b = world.buildings.find((b) => s.building.test(b.n || '')); if (!b) continue;
    let x = 0, z = 0; const n = b.p.length / 2;
    for (let k = 0; k < b.p.length; k += 2) { x += b.p[k]; z += b.p[k + 1]; }
    out.push({ x: x / n / 10, z: z / n / 10, r: s.r, hex: s.hex, kind: s.kind });
  }
  return out;
}

// UMD's calendar: fall semester late August to mid December, spring semester late January to mid May.
// p is how far through the semester we are (0..1).
const FALL_MONTHS = ['Aug', 'Sep', 'Sep', 'Oct', 'Oct', 'Oct', 'Nov', 'Nov', 'Nov', 'Dec'];
const SPRING_MONTHS = ['Jan', 'Feb', 'Feb', 'Mar', 'Mar', 'Mar', 'Apr', 'Apr', 'May', 'May'];
export function seasonFor(spring, p) {
  p = Math.max(0, Math.min(0.999, p));
  const month = (spring ? SPRING_MONTHS : FALL_MONTHS)[Math.floor(p * 10)];
  const season = spring ? (p < 0.3 ? 'winter' : 'spring') : (p < 0.08 ? 'summer' : p < 0.88 ? 'fall' : 'winter');
  return { season, month };
}
export const MONTH_OF = { summer: 'Jul', fall: 'Oct', winter: 'Jan', spring: 'Apr' };

export function makeSeasons({ world, trees, npcs, weather, ui, steam }) {
  const spots = cherrySpots(world);
  let cur = null;
  function apply(name, month) {
    const key = name + (month || '');
    if (key === cur) return false;
    cur = key;
    const c = SEASONS[name];
    const bloom = !!c.blossomMonths && (!month || c.blossomMonths.includes(month));
    trees.setSeason({ ...c.trees, blossoms: bloom ? spots : [] });
    U.uSnow.value = c.snow; U.uDry.value = c.dry; U.uLawn.value.fromArray(c.lawn);
    Object.assign(SKY, c.sky);
    weather.setSeason({ ...c, fall: c.fall === 'petals' && !bloom ? null : c.fall });
    npcs.setSeason({ crowd: c.crowd, wardrobe: c.wardrobe || {} });
    steam?.setSeason(c);
    ui.month = month || MONTH_OF[name];
    return true;
  }
  // setting: 'auto' follows the semester; otherwise a fixed season
  function update(setting, game, semSeconds) {
    const S = game.S;
    if (setting && setting !== 'auto') { // a forced season changes the look only: the clock keeps the semester's month
      const changed = apply(setting, null);
      if (S.started) ui.month = seasonFor(S.sem % 2 === 1, S.semTime / semSeconds).month;
      return changed;
    }
    if (!S.started) return apply('fall', 'Oct'); // title screen: the October campus
    const { season, month } = seasonFor(S.sem % 2 === 1, S.semTime / semSeconds);
    return apply(season, month);
  }
  return { update, apply, spots, get current() { return cur; } };
}
