// Saved looks use indices. Keep the original colours and the first four hairstyles in order.
const fabric = ['#e21833', '#ffd200', '#111111', '#f4f1ea', '#2d5a8a', '#3f6a3c', '#7a4a8a', '#d4702a',
  '#7fb0d8', '#f0a0a8', '#9ac08a', '#1f3b5c', '#5a2a2a', '#8a8f98', '#228783', '#c2abdf'];
export const LOOKS = {
  skin: ['#f1c9a5', '#e0ac85', '#c68863', '#9a6345', '#6e452e', '#4a2e1f', '#ffdcc7', '#f4ba9c', '#58362d', '#ab7055', '#844932'],
  hair: ['#1d1611', '#3b2a1e', '#6b4a2e', '#a8783e', '#d9b46a', '#b8452a', '#e8e1d3', '#3a3f8f', '#12141e', '#552327', '#d984ab', '#267970'],
  top: [...fabric,
    '#c4c8ce', '#c9a57b', '#8fd5cc', '#5c7fc4', '#6e4b32', '#a8481f', '#b8901f', '#c2477a'],
  bottom: ['#2b3442', '#4a5568', '#1c1c1c', '#7a6a55', '#3a4f6a', '#2f4f7a', '#bba98a', '#749bc0', '#677249', '#f4f1ea', '#792840',
    '#b9bcc2', '#b52b3a', '#cc7a3d', '#d8bd5a', '#9aa67a', '#5aa39c', '#9883b5', '#d98c9a', '#8f4a2b', '#9a7b2f', '#2a5f5c', '#4f3a63', '#8f4663'],
  hairStyle: ['Side sweep', 'Long layers', 'Top knot', 'Ball cap', 'Curls', 'Bob', 'Afro', 'Ponytail', 'Buzz cut', 'Twists', 'Space buns', 'Beanie', 'Waves', 'Shaved'],
  eyes: ['#53311e', '#275576', '#456738', '#aa6e30', '#28303c', '#708699'],
  face: ['Smile', 'Freckles', 'Grin', 'Mustache', 'Beard'],
  glasses: ['None', 'Round', 'Square', 'Shades'],
  topStyle: ['Maryland', 'Tee', 'Hoodie', 'Varsity', 'Polo', 'Rugby', 'Track jacket', 'Henley', 'Jersey', 'Striped tee', 'Flannel', 'Puffer'],
  bottomStyle: ['Jeans', 'Joggers', 'Shorts', 'Cargo', 'Track pants', 'Gym shorts'],
  shoeStyle: ['Trainers', 'High tops', 'Boots', 'Slip-ons'],
  shoes: ['#f8f5ed', '#202128', '#a86e42', '#f0a0a8', ...fabric.slice(0, 2), ...fabric.slice(4, 9),
    '#ead9b5', '#9ac08a', '#5fc4b8', '#4a6fd0', '#b79ce0', '#c9a06a', '#5e3a24', '#8a1f2d', '#a8481f', '#b8901f', '#228783', '#1f3b5c', '#c2477a'],
  bag: ['Backpack', 'No backpack'],
  pack: ['#292932', '#1f3b5c', '#5a2a2a', '#3f4f3a', '#997456', '#e21833', '#8377b9', '#38948a', '#edb02b', '#ecd3bf', '#66b8ed',
    '#f4f1ea', '#b9bcc2', '#e8833a', '#8cb87a', '#4a6fd0', '#ee9ab0', '#5e3a24', '#a8481f', '#a8821f', '#1f5f5a', '#2d5a8a', '#5b3f7a', '#b8436f'],
  preset: ['Student', 'Alien', 'Hot dog', 'Banana', 'Testudo'],
};
// Display order is independent of saved palette indices.
export const SKIN_ORDER = [6,0,7,1,2,9,3,10,4,8,5];
// Clothing swatches as laid out: a column per colour family (neutrals, then brown
// and red round to pink), light shades in the first row and dark in the second.
const grids = {
  top: ['f4f1ea c4c8ce c9a57b e21833 d4702a ffd200 9ac08a 8fd5cc 7fb0d8 5c7fc4 c2abdf f0a0a8',
    '8a8f98 111111 6e4b32 5a2a2a a8481f b8901f 3f6a3c 228783 2d5a8a 1f3b5c 7a4a8a c2477a'],
  bottom: ['f4f1ea b9bcc2 bba98a b52b3a cc7a3d d8bd5a 9aa67a 5aa39c 749bc0 2f4f7a 9883b5 d98c9a',
    '4a5568 1c1c1c 7a6a55 792840 8f4a2b 9a7b2f 677249 2a5f5c 3a4f6a 2b3442 4f3a63 8f4663'],
  shoes: ['f8f5ed ead9b5 a86e42 e21833 d4702a ffd200 9ac08a 5fc4b8 7fb0d8 4a6fd0 b79ce0 f0a0a8',
    '202128 c9a06a 5e3a24 8a1f2d a8481f b8901f 3f6a3c 228783 2d5a8a 1f3b5c 7a4a8a c2477a'],
  pack: ['f4f1ea b9bcc2 997456 e21833 e8833a edb02b 8cb87a 38948a 66b8ed 4a6fd0 8377b9 ee9ab0',
    'ecd3bf 292932 5e3a24 5a2a2a a8481f a8821f 3f4f3a 1f5f5a 2d5a8a 1f3b5c 5b3f7a b8436f'],
};
export const SWATCH_ORDER = { skin: SKIN_ORDER, ...Object.fromEntries(Object.entries(grids).map(([k, rows]) =>
  [k, rows.join(' ').split(' ').map(c => LOOKS[k].indexOf('#' + c))])) };
export const DEFAULT_LOOK = { ...Object.fromEntries(Object.keys(LOOKS).map(k => [k, 0])), skin: 1 };

// The five original fields are required on the wire. Old saves omit all the newer choices.
export function cleanLook(look) {
  if (!look || typeof look !== 'object') return null;
  const out = {};
  for (const [k, options] of Object.entries(LOOKS)) {
    const v = look[k];
    if (v === undefined && !['skin', 'hair', 'hairStyle', 'top', 'bottom'].includes(k)) continue;
    if (!Number.isInteger(v) || v < 0 || v >= options.length) return null;
    out[k] = v;
  }
  return out;
}

// The first version of the editor stored four bags and twelve skin tones.
export function storedLook(look) {
  if (look && look.preset === undefined && look.bag !== undefined) {
    const { skin, bag, bottom, shoes } = look;
    return cleanLook({ ...look, skin: skin === 11 ? 8 : skin === 8 ? 2 : skin,
      bottom: bottom === 11 ? 7 : bottom === 7 ? 6 : bottom,
      shoes: shoes === 11 ? 3 : shoes === 3 ? 0 : shoes,
      bag: [0,0,0,1][bag] ?? bag, preset:0 });
  }
  return cleanLook(look);
}

export function randomLook(rnd = Math.random, season = {}) {
  const pick = a => Math.floor(rnd() * a.length);
  const look = {};
  // Costumes are a player choice; keep the campus crowd in everyday clothes.
  for (const [k, options] of Object.entries(LOOKS)) look[k] = k === 'preset' ? 0 : pick(options);
  // Weight everyday looks more heavily, while keeping the entire catalogue available.
  if (rnd() < 0.63) look.glasses = 0;
  if (rnd() < 0.62) look.face = 0;
  if (rnd() < 0.77) look.hair = pick(LOOKS.hair.slice(0, 6));
  for (const [k, colors] of [['top', season.shirt], ['bottom', season.pants]]) {
    if (!colors?.length || rnd() > 0.65) continue;
    const i = LOOKS[k].indexOf(colors[pick(colors)]);
    if (i >= 0) look[k] = i;
  }
  return look;
}
