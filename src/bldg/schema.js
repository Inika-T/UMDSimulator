// Spec schema (docs/buildings/SPEC.md) + a validator shared by the game (src/bldg/index.js) and tools/checkspecs.mjs.
// Pure JS: no three, no DOM. validate*() return a list of problems: { level: 'error' | 'warn', msg }.

export const ZONES = ['athletics', 'east-campus', 'east-mall-clarice', 'engineering-iribe', 'mckeldin-mall', 'north-campus-east',
  'north-campus-west', 'off-campus', 'south-campus', 'south-east', 'south-hill-west', 'stamp-hornbake', 'west-campus'];

export const WINDOW_TYPES = ['none', 'georgian', 'ribbon', 'curtain', 'storefront', 'house', 'garage', 'slit', 'arched'];
export const ROOF_SHAPES = ['flat', 'gable', 'hip', 'mansard', 'gambrel', 'shed', 'barrel', 'sawtooth', 'dome', 'cone'];
export const DIRS = ['N', 'S', 'E', 'W', 'NE', 'NW', 'SE', 'SW'];

// field -> kind. kinds: str, num, bool, hex, arr, obj, edge, edges, pt (game [x,z]), ll (lat/lon pair), ring (lat/lon ring),
// at ('center' | [x,z]), enum:<a|b>, any
const TOP = {
  name: 'str', sources: 'arr', wall: 'hex', trim: 'hex', roof: 'hex', roofColor: 'hex', base: 'hex', height: 'num', windows: 'obj', roofSpec: 'obj',
  features: 'arr', notes: 'str', parts: 'arr', footprint: 'ring', hide: 'bool', minHeight: 'num', baseLevel: 'any',
};
const WINDOWS = { type: 'enum:' + WINDOW_TYPES.join('|'), floors: 'num', floorHeight: 'num', width: 'num', spacing: 'num', groundFloor: 'enum:' + WINDOW_TYPES.join('|'), frame: 'hex', glass: 'hex', shutters: 'bool' };
const ROOF = { shape: 'enum:' + ROOF_SHAPES.join('|'), pitch: 'num', ridge: 'enum:long|short', overhang: 'num', parapet: 'num', color: 'hex', rooftopUnits: 'num', slateBands: 'bool', rise: 'num', high: 'edge', deck: 'num', period: 'num' };
const PART = { ring: 'ring', height: 'num', roof: 'obj', roofColor: 'hex', windows: 'obj', wall: 'hex', trim: 'hex', base: 'hex', minHeight: 'num', name: 'str', noBands: 'bool' };
const F = { type: 'str', edge: 'edge', at: 'any', part: 'num', name: 'str', color: 'hex', width: 'num', height: 'num', depth: 'num' };
export const FEATURES = {
  portico: { columns: 'num', order: 'enum:doric|ionic|corinthian|square', pediment: 'bool', steps: 'num', landing: 'num' },
  entrance: { canopy: 'bool', steps: 'num', ground: 'bool', floorY: 'num', interiorFloor: 'str' },
  stairs: { rise: 'num', run: 'num', landing: 'num', from: 'pt', to: 'pt' },
  cupola: { size: 'num', spire: 'bool', clock: 'bool' },
  dormers: { edges: 'edges', spacing: 'num', head: 'enum:gable|round' },
  chimneys: { count: 'num' },
  colonnade: { columns: 'num', order: 'enum:doric|ionic|corinthian|square' },
  arcade: { arches: 'num' },
  archway: { toEdge: 'edge', from: 'pt', to: 'pt', toAt: 'num', arched: 'bool' },
  tower: { roof: 'enum:flat|pyramid|spire|mansard|dome', wall: 'hex', windows: 'obj' },
  pediment: {},
  terrace: { ring: 'ring', steps: 'num', absolute: 'bool' },
  glassBox: {},
  canopy: {},
  band: { y: 'num', parts: 'arr' },
  quoins: {},
  balconies: { edges: 'edges', floors: 'any', spacing: 'num' },
  sign: { text: 'str', y: 'num', font: 'enum:serif|sans', panel: 'hex', offset: 'num' },
  custom: {},
};
const EXTRA = {
  pool: { name: 'str', kind: 'str', ring: 'ring', depth: 'num', deck: 'hex', deckWidth: 'num', coping: 'hex', notes: 'str', sources: 'arr' },
  volleyball: { name: 'str', kind: 'str', center: 'll', rotation: 'num', sand: 'hex', notes: 'str', sources: 'arr' },
  building: { name: 'str', kind: 'str', ring: 'ring', spec: 'obj', notes: 'str', sources: 'arr' },
  custom: { name: 'str', kind: 'str', ring: 'ring', center: 'll', notes: 'str', sources: 'arr', fn: 'str' },
};

const HEX = /^#[0-9a-f]{6}$/i;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isLL = (p) => Array.isArray(p) && p.length === 2 && isNum(p[0]) && isNum(p[1]) && p[0] > 38.9 && p[0] < 39.1 && p[1] > -77.1 && p[1] < -76.8;
export const isEdge = (e) => typeof e === 'string' && (DIRS.includes(e) || /^facing:\s*-?\d+(\.\d+)?\s*,\s*-?\d+(\.\d+)?$/.test(e));

function checkKind(kind, v, where, out) {
  const bad = (m) => out.push({ level: 'error', msg: `${where}: ${m}` });
  if (kind === 'any') return true;
  if (kind.startsWith('enum:')) { if (!kind.slice(5).split('|').includes(v)) return bad(`must be one of ${kind.slice(5).replace(/\|/g, ', ')} (got ${JSON.stringify(v)})`); return true; }
  switch (kind) {
    case 'str': if (typeof v !== 'string') return bad('must be a string'); break;
    case 'num': if (!isNum(v)) return bad('must be a number'); break;
    case 'bool': if (typeof v !== 'boolean') return bad('must be true/false'); break;
    case 'hex': if (typeof v !== 'string' || !HEX.test(v)) return bad(`must be a #rrggbb hex colour (got ${JSON.stringify(v)})`); break;
    case 'arr': if (!Array.isArray(v)) return bad('must be an array'); break;
    case 'obj': if (!v || typeof v !== 'object' || Array.isArray(v)) return bad('must be an object'); break;
    case 'edge': if (!isEdge(v)) return bad(`bad edge ${JSON.stringify(v)} (use N, S, E, W, NE, NW, SE, SW or 'facing:x,z')`); break;
    case 'edges': if (!Array.isArray(v) || !v.every(isEdge)) return bad('must be a list of edges'); break;
    case 'pt': if (!Array.isArray(v) || v.length !== 2 || !isNum(v[0]) || !isNum(v[1])) return bad('must be [x, z] in game metres'); break;
    case 'll': if (!isLL(v)) return bad('must be [lat, lon] near campus'); break;
    case 'ring': if (!Array.isArray(v) || v.length < 3 || !v.every(isLL)) return bad('must be a list of >= 3 [lat, lon] points near campus'); break;
  }
  return true;
}
// quiet: no 'unknown field' warnings (the object also feeds a custom builder, which may read any field)
function checkObj(obj, schema, where, out, quiet = false) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    const kind = schema[k];
    if (!kind) { if (!quiet) out.push({ level: 'warn', msg: `${where}: unknown field '${k}' (ignored)` }); continue; }
    checkKind(kind, v, `${where}.${k}`, out);
  }
}

export function validateSpec(id, s, where = String(id)) {
  const out = [];
  if (!s || typeof s !== 'object' || Array.isArray(s)) return [{ level: 'error', msg: `${where}: spec must be an object` }];
  if (typeof s.name !== 'string') out.push({ level: 'error', msg: `${where}: 'name' is required` });
  if (!Array.isArray(s.sources)) out.push({ level: 'warn', msg: `${where}: 'sources' is required (list of URLs)` });
  // 'roof' is a colour, but people will write roof: { shape } too: accept both
  const top = { ...s };
  if (top.roof && typeof top.roof === 'object') { top.roofSpec = top.roof; delete top.roof; }
  const hasCustom = Array.isArray(s.features) && s.features.some((f) => f && f.type === 'custom'); // builders read spec fields
  checkObj(top, TOP, where, out, hasCustom);
  if (s.windows && typeof s.windows === 'object') checkObj(s.windows, WINDOWS, where + '.windows', out);
  const rs = s.roofSpec || (typeof s.roof === 'object' ? s.roof : null);
  if (rs && typeof rs === 'object') checkObj(rs, ROOF, where + '.roof', out);
  if (Array.isArray(s.parts)) s.parts.forEach((p, i) => {
    const w = `${where}.parts[${i}]`;
    if (!p || typeof p !== 'object') return out.push({ level: 'error', msg: `${w}: must be an object` });
    if (!p.ring) out.push({ level: 'error', msg: `${w}: 'ring' is required` });
    if (!isNum(p.height)) out.push({ level: 'warn', msg: `${w}: no 'height', uses the building height` });
    checkObj(p, PART, w, out);
    if (p.roof && typeof p.roof === 'object') checkObj(p.roof, ROOF, w + '.roof', out);
    if (p.windows && typeof p.windows === 'object') checkObj(p.windows, WINDOWS, w + '.windows', out);
  });
  if (Array.isArray(s.features)) s.features.forEach((f, i) => {
    const w = `${where}.features[${i}]`;
    if (!f || typeof f !== 'object') return out.push({ level: 'error', msg: `${w}: must be an object` });
    const extra = FEATURES[f.type];
    if (!extra) return out.push({ level: 'error', msg: `${w}: unknown feature type ${JSON.stringify(f.type)} (one of ${Object.keys(FEATURES).join(', ')})` });
    if (f.type !== 'custom') checkObj(f, { ...F, ...extra }, `${w}(${f.type})`, out); // custom: any params for the builder
    if (f.at !== undefined && !(isNum(f.at) || f.at === 'center' || (Array.isArray(f.at) && f.at.length === 2 && f.at.every(isNum))))
      out.push({ level: 'error', msg: `${w}: 'at' must be 0..1 along the edge, 'center' or [x, z]` });
    if (isNum(f.at) && (f.at < 0 || f.at > 1)) out.push({ level: 'warn', msg: `${w}: 'at' ${f.at} outside 0..1` });
    const needsEdge = ['portico', 'entrance', 'colonnade', 'arcade', 'glassBox', 'canopy', 'sign', 'pediment'];
    if (f.type === 'terrace' && !f.edge && !f.ring) out.push({ level: 'error', msg: `${w}: terrace needs an 'edge' or a 'ring'` });
    if (needsEdge.includes(f.type) && !f.edge) out.push({ level: 'error', msg: `${w}: '${f.type}' needs an 'edge'` });
    if (f.type === 'stairs' && !f.edge && !(f.from && f.to)) out.push({ level: 'error', msg: `${w}: stairs need an 'edge' or 'from' + 'to'` });
    if (f.type === 'archway' && !((f.edge && f.toEdge) || (f.from && f.to))) out.push({ level: 'error', msg: `${w}: archway needs 'edge' + 'toEdge' or 'from' + 'to'` });
    if (f.type === 'sign' && !f.text) out.push({ level: 'error', msg: `${w}: sign needs 'text'` });
    if (f.type === 'custom' && !f.name) out.push({ level: 'error', msg: `${w}: custom needs 'name'` });
    if (f.type === 'tower' && f.windows) checkObj(f.windows, WINDOWS, w + '.windows', out);
  });
  return out;
}

export function validateExtra(e, where) {
  const out = [];
  if (!e || typeof e !== 'object') return [{ level: 'error', msg: `${where}: must be an object` }];
  const sch = EXTRA[e.kind];
  if (!sch) return [{ level: 'error', msg: `${where}: unknown kind ${JSON.stringify(e.kind)} (pool, volleyball, building, custom)` }];
  if (e.kind !== 'custom') checkObj(e, sch, `${where}(${e.kind})`, out, !!e.fn); // an extra with a builder 'fn' may carry its own fields
  if ((e.kind === 'pool' || e.kind === 'building') && !e.ring) out.push({ level: 'error', msg: `${where}: needs 'ring'` });
  if (e.kind === 'volleyball' && !e.center) out.push({ level: 'error', msg: `${where}: needs 'center'` });
  if (e.kind === 'custom' && !e.name) out.push({ level: 'error', msg: `${where}: needs 'name'` });
  if (e.kind === 'building') {
    if (!e.spec) out.push({ level: 'error', msg: `${where}: needs 'spec'` });
    else out.push(...validateSpec('extra', { name: e.name, sources: e.sources || [], ...e.spec }, `${where}.spec`).filter((p) => !/sources/.test(p.msg)));
  }
  return out;
}

// a whole zone module's default export -> { specs: [[id, spec]], extras: [], problems: [] }
export function validateZone(zone, mod) {
  const problems = [], specs = [], extras = [];
  if (!mod || typeof mod !== 'object' || Array.isArray(mod)) return { specs, extras, problems: [{ level: 'error', msg: `${zone}: default export must be an object` }] };
  for (const [k, v] of Object.entries(mod)) {
    if (k === 'extra') {
      if (!Array.isArray(v)) { problems.push({ level: 'error', msg: `${zone}.extra must be an array` }); continue; }
      v.forEach((e, i) => { const p = validateExtra(e, `${zone}.extra[${i}]`); problems.push(...p); if (!p.some((q) => q.level === 'error')) extras.push(e); });
      continue;
    }
    if (!/^(\d+|r\d+_\d+)$/.test(k)) { problems.push({ level: 'error', msg: `${zone}: key '${k}' is not an OSM way id or inventory relation id (skipped)` }); continue; }
    const id = /^\d+$/.test(k) ? +k : k; // multipolygon buildings have ids like 'r2063641_1723' (see inventory.json)
    if (id === 23408799) { problems.push({ level: 'error', msg: `${zone}: McKeldin (23408799) is hand-built in mckeldin.js, do not spec it (skipped)` }); continue; }
    const p = validateSpec(id, v, `${zone}.${k}${v && v.name ? ' ' + v.name : ''}`);
    problems.push(...p);
    if (v && typeof v === 'object' && !Array.isArray(v)) specs.push([id, v]); // field-level errors only drop that field
  }
  return { specs, extras, problems };
}
