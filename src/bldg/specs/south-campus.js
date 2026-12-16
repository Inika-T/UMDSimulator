// Building specs for the south-campus zone. Format: docs/buildings/SPEC.md
// Research notes: docs/buildings/research/south-campus.md
// Zone = South Hill (the 1940s-50s neo-Georgian dorm village south of the Mall), South Campus Commons 1-4, Shoemaker,
// Annapolis Hall, and the off-campus blocks along Knox Road / Route 1 (Union on Knox, Hub, Terrapin Row, retail).
const FAC = (n) => `https://facilities.umd.edu/sites/default/files/UMDBuildings/${n}.jpg`;
const OSM = (id) => `https://www.openstreetmap.org/way/${id}`;
const AER = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (z18-20, 38.9794-38.9842 N, -76.9438 to -76.9378)';
const UMDIO = 'https://api.umd.io/v1/map/buildings';

// game metres (x east, z south) -> [lat, lon]; same origin as tools/config.mjs
const LAT0 = 38.98599, LON0 = -76.94186, KX = 111320 * Math.cos((LAT0 * Math.PI) / 180), KZ = 110574;
const R = (...xz) => xz.map(([x, z]) => [+(LAT0 - z / KZ).toFixed(7), +(LON0 + x / KX).toFixed(7)]);

// South Hill palette (from the Facilities photos)
const BRICK = '#a0503a', BASE = '#7d3a2a', TRIM = '#efe6d6', SLATE = '#5a6068';
const GEO = (floors, extra = {}) => ({ type: 'georgian', floors, floorHeight: 3.5, width: 1.2, spacing: 3.4, ...extra });

// A South Hill dorm: red brick, white trim, slate gable roof with dormers both sides and brick chimneys.
const hill = (name, num, id, o) => ({
  name,
  sources: [FAC(num), UMDIO, OSM(id), AER, ...(o.sources || [])],
  wall: BRICK, trim: TRIM, roofColor: SLATE, base: BASE,
  height: o.height,
  windows: o.windows || GEO(o.floors || 2),
  roof: o.roof || { shape: 'gable', pitch: 42, ridge: 'long', overhang: 0.35, color: SLATE },
  ...(o.footprint ? { footprint: o.footprint } : {}),
  ...(o.parts ? { parts: o.parts } : {}),
  features: [
    ...(o.dormers === false ? [] : [{ type: 'dormers', spacing: 4, width: 1.2 }]),
    { type: 'chimneys', count: o.chimneys ?? 2, color: '#8a3f2c' },
    ...(o.features || []),
    ...(o.porchDetail ? [{ type: 'custom', name: 'porchDetail', ...o.porchDetail }] : []),
  ],
  notes: o.notes,
});

export default {
  // ───────────────────────── South Hill (neo-Georgian dorm village, c. 1949-1959) ─────────────────────────
  // All share the look: red brick, white wood trim and 6/6 windows, slate roof with gabled dormers, brick chimneys,
  // white-columned porticos (pedimented or flat entablature with the hall's name). Floors counted from FAC photos.

  23987828: hill('Allegany Hall', '024', 23987828, {
    porchDetail: { lettering: true },
    height: 11.5, floors: 3,
    // OSM north wall has a kink; straightened so 'N' is one edge
    footprint: R([-13, 485], [85, 483], [86, 494], [-13, 497]),
    chimneys: 3,
    features: [
      { type: 'portico', edge: 'N', at: 0.43, columns: 4, order: 'doric', pediment: false, width: 10, depth: 3.5, height: 11, steps: 7 },
    ],
    notes: 'Portico side from aerial (flat white roof on the north side at x~43); photo shows 4 tall columns, ALLEGANY on the entablature, wide steps.',
  }),

  23987770: hill('Washington Hall', '023', 23987770, {
    porchDetail: { lettering: true },
    height: 8.5, floors: 2,
    footprint: R([0, 454], [86, 454], [86, 467], [0, 467]),
    chimneys: 3,
    features: [
      { type: 'portico', edge: 'N', at: 0.51, columns: 4, order: 'doric', pediment: false, width: 9, depth: 3.2, height: 8.2, steps: 3 },
      { type: 'portico', edge: 'N', at: 0.88, columns: 4, order: 'square', pediment: false, width: 8, depth: 3, height: 3.8, steps: 2 },
      { type: 'portico', edge: 'N', at: 0.13, columns: 4, order: 'square', pediment: false, width: 8, depth: 3, height: 3.8, steps: 2 },
    ],
    notes: 'Three flat-roofed porches on the north side visible in aerial; centre one is the two-storey WASHINGTON HALL portico.',
  }),

  23987837: hill('Charles Hall', '025', 23987837, {
    porchDetail: { lettering: true },
    height: 8, floors: 2,
    parts: [
      // west wing, ridge N-S
      { ring: R([91, 474], [103, 473], [103, 494], [92, 494]), height: 8,
        roof: { shape: 'gable', pitch: 42, ridge: 'long', overhang: 0.35, color: SLATE } },
      // main east range, ridge E-W
      { ring: R([103, 481], [135, 481], [135, 494], [103, 494]), height: 8,
        roof: { shape: 'gable', pitch: 42, ridge: 'long', overhang: 0.35, color: SLATE } },
    ],
    features: [
      { type: 'portico', edge: 'N', part: 1, at: 0.34, columns: 6, order: 'doric', pediment: false, width: 12, depth: 3.5, height: 7.5, steps: 3 },
    ],
    notes: 'L-plan split into two gabled parts; six-column flat-roofed portico (CHARLES HALL) on the north side of the east range.',
  }),

  23987783: hill('Frederick Hall', '029', 23987783, {
    porchDetail: { window: 'lunette' },
    height: 8, floors: 2,
    features: [
      { type: 'portico', edge: 'W', at: 0.85, columns: 2, order: 'doric', pediment: true, width: 5, depth: 2.5, height: 5, steps: 2 },
    ],
    notes: 'Small pedimented entrance porch near the south end of the west front (FAC photo); exact position estimated.',
  }),

  23987773: hill('Howard Hall', '028', 23987773, {
    porchDetail: { window: 'lunette' },
    height: 7.5, floors: 2, chimneys: 1,
    features: [
      { type: 'portico', edge: 'facing:10,447', columns: 2, order: 'doric', pediment: true, width: 4.5, depth: 2.4, height: 4.5, steps: 2 },
    ],
    notes: 'Small hall; arched-pediment door porch. Which face carries it is a guess (east, towards the South Hill quad).',
  }),

  23987777: hill('Baltimore Hall', '016', 23987777, {
    porchDetail: { window: 'lunette', lettering: true },
    height: 8, floors: 2,
    footprint: R([-37, 391], [-25, 391], [-25, 438], [-37, 438]),
    features: [
      { type: 'portico', edge: 'E', at: 0.5, columns: 4, order: 'doric', pediment: true, width: 10, depth: 3.5, height: 8, steps: 3 },
    ],
    notes: 'Pedimented 4-column portico (lunette in the tympanum, BALTIMORE HALL) facing a brick plaza; east side assumed (faces the quad).',
  }),

  23987796: hill("Prince George's Hall", '021', 23987796, {
    porchDetail: { window: 'round' },
    height: 8, floors: 2,
    footprint: R([-18, 372], [23, 372], [23, 381], [-18, 381]),
    features: [
      { type: 'portico', edge: 'S', at: 0.5, columns: 4, order: 'doric', pediment: true, width: 9, depth: 3.5, height: 8, steps: 5 },
    ],
    notes: 'Pedimented portico with oculus; aerial shows the gable on the south side facing the quad.',
  }),

  23987802: hill('Kent Hall', '022', 23987802, {
    porchDetail: { window: 'round', lettering: true },
    height: 8, floors: 2,
    footprint: R([-18, 296], [23, 295], [23, 306], [-18, 307]),
    features: [
      { type: 'portico', edge: 'S', at: 0.5, columns: 4, order: 'doric', pediment: true, width: 10, depth: 3.5, height: 8.5, steps: 5 },
    ],
    notes: 'Pedimented portico with oculus and KENT HALL. South side assumed (Talbot cupola appears behind-left in the FAC photo).',
  }),

  23987896: hill('Talbot Hall', '030', 23987896, {
    porchDetail: { lettering: true },
    height: 8.5, floors: 2,
    roof: { shape: 'hip', pitch: 35, overhang: 0.35, color: SLATE },
    features: [
      { type: 'portico', edge: 'S', at: 0.5, columns: 6, order: 'doric', pediment: false, width: 18, depth: 3.5, height: 8.5, steps: 6 },
      { type: 'cupola', at: 'center', size: 2.2, height: 4, color: '#f2eee6', spire: true },
    ],
    notes: 'Six-column flat-entablature portico (TALBOT HALL) across nearly the whole front, wide steps, cupola with weather vane on the hipped roof.',
  }),

  23987891: hill('Garrett Hall', '031', 23987891, {
    porchDetail: { window: 'round' },
    height: 8, floors: 2,
    features: [
      { type: 'portico', edge: 'S', at: 0.25, columns: 4, order: 'doric', pediment: true, width: 10, depth: 3.5, height: 8.5, steps: 5 },
    ],
    notes: 'Pedimented portico with oculus near the west end of the long south front (FAC photo); position approximate.',
  }),

  23987798: hill('Cecil Hall', '017', 23987798, {
    height: 11, floors: 3,
    features: [
      { type: 'pediment', edge: 'facing:-10,335', at: 0.5, width: 8, height: 2.5 },
      { type: 'custom', name: 'cecilStoop', edge: 'facing:-10,335' },
    ],
    notes: 'Three storeys + dormers; centre pavilion with a hooded/arched doorway and twin stairs (FAC photo). West face from aerial gable.',
  }),

  23987826: hill('Calvert Hall', '015', 23987826, {
    height: 11.5, floors: 3, chimneys: 3,
    features: [
      { type: 'custom', name: 'calvertGable' },
      { type: 'entrance', edge: 'facing:0,340', at: 0.5, width: 3, height: 3.5, canopy: false, steps: 2 },
    ],
    notes: 'The projecting central bay has a shallow curved brick gable with a circular window, and a hooded door beneath the tall stair window.',
  }),

  23987795: hill('Harford Hall', '014', 23987795, {
    porchDetail: { lettering: true, window: 'round' },
    height: 11, floors: 3,
    features: [
      { type: 'portico', edge: 'facing:60,410', at: 0.5, columns: 6, order: 'ionic', pediment: true, width: 14, depth: 4, height: 11, steps: 10 },
    ],
    notes: 'Bent plan. Grand pedimented 6-column portico (HARFORD HALL) up a long flight of steps; which face carries it is uncertain (SW, quad side, assumed).',
  }),

  23579390: hill('Montgomery Hall', '032', 23579390, {
    porchDetail: { lettering: true },
    height: 8, floors: 2,
    footprint: R([190, 448], [250, 448], [250, 459], [190, 460]),
    chimneys: 2,
    features: [
      { type: 'portico', edge: 'N', at: 0.5, columns: 6, order: 'doric', pediment: false, width: 11, depth: 3.5, height: 8, steps: 2 },
      { type: 'portico', edge: 'N', at: 0.04, columns: 2, order: 'doric', pediment: true, width: 3.5, depth: 2, height: 4, steps: 1 },
      { type: 'portico', edge: 'N', at: 0.96, columns: 2, order: 'doric', pediment: true, width: 3.5, depth: 2, height: 4, steps: 1 },
    ],
    notes: 'Main bar of the U (wings are separate OSM ways). Six-column flat portico with MONTGOMERY HALL faces the north courtyard lawn.',
  }),
  1499355452: hill('Montgomery Hall (east wing)', '032', 1499355452, { height: 8, floors: 2, chimneys: 1 }),
  1499355453: hill('Montgomery Hall (west wing)', '032', 1499355453, { height: 8, floors: 2, chimneys: 1 }),

  // Satellite Central Utilities Building 1: one-storey brick plant house with a low hipped roof
  24306281: {
    name: 'Satellite Central Utilities Building (DTP-1)',
    sources: [FAC('019'), UMDIO, OSM(24306281)],
    wall: '#9c4c38', trim: TRIM, roofColor: '#a6a7a2',
    height: 4.6,
    windows: { type: 'none' },
    roof: { shape: 'hip', pitch: 25, overhang: 0.3, color: '#a6a7a2' },
    features: [{ type: 'entrance', edge: 'W', at: 0.5, width: 3, height: 3.2, color: '#7b7d7a' }],
    notes: 'Steel double doors, no windows on the street side (FAC photo).',
  },

  // Annapolis Hall: 1.5-storey brick (former dining/infirmary, now offices), T-plan with cross gables, column porch
  24306273: {
    name: 'Annapolis Hall',
    sources: [FAC('008'), UMDIO, OSM(24306273), AER],
    wall: BRICK, trim: TRIM, roofColor: '#55595d', base: BASE,
    height: 5.5,
    windows: { type: 'georgian', floors: 1, width: 1.4, spacing: 3.6 },
    parts: [
      { ring: R([137, 402], [172, 402], [172, 418], [137, 419]), height: 5.5,
        roof: { shape: 'gable', pitch: 45, ridge: 'long', overhang: 0.4, color: '#55595d' } },
      { ring: R([147, 418], [163, 418], [163, 431], [148, 432]), height: 5.5,
        roof: { shape: 'gable', pitch: 45, ridge: 'long', overhang: 0.4, color: '#55595d' } },
    ],
    features: [
      { type: 'dormers', spacing: 4, width: 1.3 },
      { type: 'chimneys', count: 1, color: '#8a3f2c' },
      { type: 'colonnade', edge: 'S', part: 0, at: 0.15, columns: 6, height: 3.6, depth: 3, width: 10, color: TRIM },
    ],
    notes: 'Porch with slender white columns in the angle west of the south cross wing (FAC photo); white-sided gable fronts not modelled.',
  },

  // Shoemaker Building (1930s, Counseling Center): cross plan, red brick, hipped slate roofs, Ionic portico facing south
  23579330: {
    name: 'Shoemaker Building',
    sources: [FAC('037'), UMDIO, OSM(23579330), AER, 'https://commons.wikimedia.org/wiki/File:UMD_Shoemaker.JPG'],
    wall: BRICK, trim: TRIM, roofColor: SLATE, base: '#c9c0b0',
    height: 12,
    windows: GEO(3, { floorHeight: 3.8, width: 1.4, spacing: 3.2 }),
    roof: { shape: 'hip', pitch: 30, overhang: 0.3, color: SLATE },
    parts: [
      { name: 'central spine', height: 12, ring: R([-81,207],[-68,207],[-67,246],[-80,247]) },
      { name: 'west arm', height: 11.4, ring: R([-95,219],[-81,219],[-80,235],[-95,235]) },
      { name: 'east arm', height: 11.4, ring: R([-68,219],[-65,219],[-64,234],[-67,234]) },
    ],
    features: [
      { type: 'portico', edge: 'S', part: 0, at: 0.5, columns: 6, order: 'ionic', pediment: true, width: 12.5, depth: 3, height: 12, steps: 5 },
      { type: 'band', parts: [0], y: 2.5, height: 4.8, color: '#d7ccb9' },
      { type: 'band', y: 11.3, height: 0.7, color: TRIM },
    ],
    notes: 'Separate hips cover the north-south spine and transverse arms. The south stair fronts a six-column portico on the pale stone lower walls.',
  },

  // ───────────────────────── South Campus Commons (2000s, apartments) ─────────────────────────
  // Five storeys of red brick (4 brick + cream/buff top) with cream precast bays, belts and window surrounds; dark slate mansards
  // with dormers (round-3 dossiers). Mansard inset checked with insetRing on every outline here: it does not fall back to flat.
  r9681950_1729: {
    name: 'South Campus Commons 1',
    sources: [FAC('996'), UMDIO, 'https://www.openstreetmap.org/relation/9681950', AER],
    wall: '#a65540', trim: '#ebe3cf', roofColor: '#4f5256', base: '#c9bfa8',
    height: 16,
    windows: { type: 'georgian', floors: 5, floorHeight: 3.2, width: 1.3, spacing: 3.2 },
    roof: { shape: 'mansard', rise: 3.0, color: '#4f5256' },
    parts: [ // the courtyard square as four mansard bars (a ring with a courtyard can only take a flat roof)
      { name: 'north bar', height: 16, ring: [[38.9824105,-76.9433115],[38.9824123,-76.9432029],[38.9823797,-76.9432017],[38.9823888,-76.9426932],[38.9824232,-76.9426944],[38.982425,-76.9425892],[38.9822528,-76.9425842],[38.9822477,-76.9427672],[38.9822378,-76.9431255],[38.9822327,-76.9433065]], roof: { shape: 'mansard', rise: 3.0, color: '#4f5256' } },
      { name: 'south bar', height: 16, ring: [[38.9819455,-76.9432971],[38.9819502,-76.9431128],[38.9819592,-76.9427545],[38.9819637,-76.9425758],[38.9819059,-76.9425742],[38.9819068,-76.9425303],[38.9818236,-76.942528],[38.9818091,-76.9433381],[38.9818869,-76.9433404],[38.9818878,-76.9432954]], roof: { shape: 'mansard', rise: 3.0, color: '#4f5256' } },
      { name: 'west bar', height: 16, ring: [[38.9822327,-76.9433065],[38.9822378,-76.9431255],[38.9819502,-76.9431128],[38.9819455,-76.9432971]], roof: { shape: 'mansard', rise: 3.0, color: '#4f5256' } },
      { name: 'east bar', height: 16, ring: [[38.9822477,-76.9427672],[38.9822528,-76.9425842],[38.9819637,-76.9425758],[38.9819592,-76.9427545]], roof: { shape: 'mansard', rise: 3.0, color: '#4f5256' } },
    ],
    features: [{ type: 'entrance', edge: 'S', part: 1, at: 0.5, width: 4.5, height: 6.0, steps: 3, color: '#e6dcc6' }, { type: 'entrance', edge: 'S', part: 1, at: 0.12, width: 4.5, height: 6.0, steps: 3, color: '#e6dcc6' },
      { type: 'custom', name: 'windowBays', edge: 'N', part: 0, bays: [0.25, 0.74], width: 3.1, bottom: 3.8, top: 13.1, floors: 3, paneHeight: 1.75, frame: '#ece7dc' },
      { type: 'band', y: 3.3, height: 0.4, color: '#ebe3cf' }, { type: 'band', y: 12.5, height: 0.4, color: '#e6dcc6' }, { type: 'band', y: 15.2, height: 0.8, color: '#e6dcc6' },
      { type: 'dormers', edges: ['N', 'S', 'E', 'W'], spacing: 9, width: 1.4 }],
    notes: 'Hollow square around a courtyard (OSM multipolygon), split into four mansard bars (eave 16 m + 3 m mansard = 19 m). Not yet modelled: cream corner towers, entrance portals.',
  },
  // Duplicate M-NCPPC outline of South Campus Commons 1 (same footprint, 4250 Lehigh Rd)
  r20447092_1744: {
    name: 'South Campus Commons 1 (duplicate outline)',
    sources: ['https://www.openstreetmap.org/relation/20447092'],
    hide: true,
  },
  23972962: {
    name: 'South Campus Commons 2',
    sources: [FAC('997'), UMDIO, OSM(23972962), AER],
    wall: '#a65540', trim: '#ebe3cf', roofColor: '#4f5256', base: '#c9bfa8',
    height: 16,
    windows: { type: 'georgian', floors: 5, floorHeight: 3.2, width: 1.3, spacing: 3.2 },
    roof: { shape: 'mansard', rise: 3.0, color: '#4f5256' },
    features: [{ type: 'entrance', edge: 'S', at: 0.3, width: 4.5, height: 6.0, steps: 3, color: '#e6dcc6' },
      { type: 'custom', name: 'windowBays', edge: 'W', bays: [0.25, 0.74], width: 3.1, bottom: 3.8, top: 13.1, floors: 3, paneHeight: 1.75, frame: '#ece7dc' },
      { type: 'band', y: 3.3, height: 0.4, color: '#ebe3cf' }, { type: 'band', y: 12.5, height: 0.4, color: '#e6dcc6' }, { type: 'band', y: 15.2, height: 0.8, color: '#e6dcc6' }, { type: 'dormers', spacing: 9, width: 1.4 }],
    notes: 'T plan: south bar 63 x 20 m + north arm 16 x 40 m, mansard (eave 16 + 3). Not yet modelled: canted west corner tower, cream top storey; windowBays still on the W end wall (should be the bar long faces).',
  },
  23987843: {
    name: 'South Campus Commons 3',
    sources: [FAC('998'), UMDIO, OSM(23987843), AER],
    wall: '#a65540', trim: '#ebe3cf', roofColor: '#4f5256', base: '#c9bfa8',
    height: 16,
    windows: { type: 'georgian', floors: 5, floorHeight: 3.2, width: 1.3, spacing: 3.2 },
    roof: { shape: 'mansard', rise: 3.0, color: '#4f5256' }, // 94-point outline: default 70 deg mansard (d about 1.1 m) insets fine; the old pitch 32 needed a 5 m inset and shrank
    parts: [ // west block, east block C, and the bridge connector (clear passage under it, round 3 render pass)
      { name: 'west block', height: 16, ring: [[38.9812997,-76.9402648],[38.9812685,-76.9402636],[38.9812506,-76.9402851],[38.9812488,-76.9403721],[38.9812313,-76.9403714],[38.9812284,-76.9405028],[38.9812474,-76.9405035],[38.9812468,-76.9405313],[38.9812293,-76.9405306],[38.9812264,-76.940664],[38.9812433,-76.9406646],[38.9812413,-76.9407567],[38.9812604,-76.9407573],[38.9812599,-76.9407798],[38.9813617,-76.9407834],[38.9813622,-76.9407593],[38.9813798,-76.9407599],[38.981383,-76.9406097],[38.9814022,-76.9406104],[38.981406,-76.9404342],[38.9813857,-76.9404335],[38.9813887,-76.9402922],[38.9813705,-76.9402916],[38.9813711,-76.9402678]], roof: { shape: 'mansard', rise: 3.0, color: '#4f5256' } },
      { name: 'east block', height: 16, ring: [[38.9813407,-76.9401657],[38.9813726,-76.9401668],[38.9813731,-76.9401438],[38.9813902,-76.9401444],[38.981393,-76.9400165],[38.9814102,-76.9400171],[38.9814131,-76.9398844],[38.9813944,-76.9398838],[38.9813949,-76.9398609],[38.9814087,-76.9398455],[38.9814256,-76.9398461],[38.9814251,-76.9398698],[38.9814729,-76.9398699],[38.9815297,-76.9398736],[38.9815303,-76.9398491],[38.9815469,-76.9398497],[38.9815587,-76.9398648],[38.9815582,-76.93989],[38.9815407,-76.9398894],[38.9815379,-76.9400199],[38.9815564,-76.9400206],[38.9815535,-76.9401571],[38.9815719,-76.9401577],[38.9815715,-76.9401802],[38.9816742,-76.9401839],[38.9816747,-76.9401598],[38.9816924,-76.9401604],[38.9816944,-76.9400676],[38.981711,-76.9400682],[38.9817138,-76.9399352],[38.9816991,-76.9399347],[38.9816996,-76.9399108],[38.9817139,-76.9399113],[38.9817169,-76.9397749],[38.9816984,-76.9397743],[38.981699,-76.9397499],[38.9817149,-76.9397505],[38.9817169,-76.9396588],[38.981614,-76.9396552],[38.9816135,-76.9396777],[38.9815941,-76.939677],[38.9815946,-76.9396556],[38.9814896,-76.9396519],[38.9814891,-76.9396709],[38.9814695,-76.9396702],[38.98147,-76.9396473],[38.9813668,-76.9396437],[38.9813662,-76.9396696],[38.9813267,-76.9396682],[38.9813276,-76.9396301],[38.9812599,-76.9396277],[38.9812548,-76.9396193],[38.9812291,-76.9396186],[38.9812192,-76.9396309],[38.9812174,-76.939664],[38.9812254,-76.9396744],[38.981224,-76.9397372],[38.9812594,-76.9397384],[38.9812588,-76.9397655],[38.9812414,-76.9397649],[38.9812386,-76.9398959],[38.9812564,-76.9398965],[38.9812558,-76.9399246],[38.9812389,-76.939924],[38.9812361,-76.9400553],[38.9812549,-76.9400559],[38.981253,-76.9401443],[38.9812705,-76.9401449],[38.9812701,-76.9401631],[38.9813019,-76.9401643]], roof: { shape: 'mansard', rise: 3.0, color: '#4f5256' } },
      { name: 'bridge connector', minHeight: 6.8, height: 16.5, wall: '#d9d2c0', noBands: true, ring: [[38.9813711,-76.9402678],[38.9813385,-76.9402667],[38.9813398,-76.9402251],[38.9813407,-76.9401657],[38.9813726,-76.9401668]], roof: { shape: 'flat' } },
    ],
    features: [{ type: 'entrance', edge: 'S', part: 0, at: 0.9, width: 4.5, height: 6.0, steps: 3, color: '#e6dcc6' }, { type: 'entrance', edge: 'S', part: 1, at: 0.1, width: 4.5, height: 6.0, steps: 3, color: '#e6dcc6' },
      { type: 'custom', name: 'windowBays', edge: 'E', bays: [0.25, 0.74], width: 3.1, bottom: 3.8, top: 13.1, floors: 3, paneHeight: 1.75, frame: '#ece7dc' },
      { type: 'band', y: 3.3, height: 0.4, color: '#ebe3cf' }, { type: 'band', y: 12.5, height: 0.4, color: '#e6dcc6' }, { type: 'band', y: 15.2, height: 0.8, color: '#e6dcc6' }, { type: 'dormers', spacing: 9, width: 1.4 }],
    notes: 'One OSM ring round a west block and a courtyard C joined by a connector. Not yet modelled: open passage under the bridge connector (needs parts), buff top storey, portals.',
  },
  23987842: {
    name: 'South Campus Commons 4',
    sources: [FAC('999'), UMDIO, OSM(23987842), AER],
    wall: '#a65540', trim: '#ebe3cf', roofColor: '#4f5256', base: '#c9bfa8',
    height: 16,
    windows: { type: 'georgian', floors: 5, floorHeight: 3.2, width: 1.3, spacing: 3.2 },
    roof: { shape: 'mansard', rise: 3.0, color: '#4f5256' },
    features: [{ type: 'entrance', edge: 'S', at: 0.2, width: 4.5, height: 6.0, steps: 3, color: '#e6dcc6' }, { type: 'entrance', edge: 'S', at: 0.8, width: 4.5, height: 6.0, steps: 3, color: '#e6dcc6' },
      { type: 'custom', name: 'windowBays', edge: 'S', bays: [0.25, 0.74], width: 3.1, bottom: 3.8, top: 13.1, floors: 3, paneHeight: 1.75, frame: '#ece7dc' },
      { type: 'band', y: 3.3, height: 0.4, color: '#ebe3cf' }, { type: 'band', y: 12.5, height: 0.4, color: '#e6dcc6' }, { type: 'band', y: 15.2, height: 0.8, color: '#e6dcc6' }, { type: 'dormers', edges: ['S'], spacing: 4.5, width: 1.4 }],
    notes: 'One 94 x 20 m bar along Knox Rd, 8 pavilions (13.3 m module). Not yet modelled: bay layout per pavilion, portals, rooftop penthouse.',
  },

  // South Gate: brick gate pier at Regents Drive and Route 1
  26764795: {
    name: 'South Gate',
    sources: [UMDIO, OSM(26764795)],
    wall: BRICK, trim: '#c9c0b0', roofColor: '#c9c0b0',
    height: 5,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.3, color: '#c9c0b0' },
    notes: 'Tiny footprint; modelled as a brick pier with a stone cap. No photo checked.',
  },

  // ───────────────────────── Off campus: Knox Road / Route 1 ─────────────────────────
  // Union on Knox (Greystar, opened 2024): 7-8 storeys over glass retail (Shake Shack, Chopt); light grey panel wings,
  // red-brick block with charcoal top floor at the Knox Road end.
  1378242506: {
    name: 'Union on Knox',
    sources: [
      'https://today.umd.edu/a-union-of-new-flavors-in-greater-college-park',
      'https://www.greystar.com/union-on-knox-college-park-md/p_20473', OSM(1378242506), AER,
    ],
    wall: '#d9d6cf', trim: '#3b3d40', roofColor: '#cfd0cc', base: '#3b3d40',
    height: 27,
    windows: { type: 'storefront', floors: 8, floorHeight: 3.3, width: 1.6, spacing: 3.4, frame: '#3b3d40' },
    roof: { shape: 'flat', parapet: 0.9, rooftopUnits: 6, color: '#cfd0cc' },
    features: [
      { type: 'band', y: 23.7, height: 3.3, color: '#4a4c50' },
      { type: 'canopy', edge: 'S', at: 0.5, width: 30, depth: 2.5, height: 4.2, color: '#3b3d40' },
    ],
    notes: 'E-shaped OSM outline. OSM height 30.65 m; rendering shows 7 storeys over a tall retail floor. Red-brick corner block not split out.',
  },
  // thin sliver ring hugging Union on Knox's east wing (24.9 m) - glitches against the main outline
  1499355436: {
    name: 'Union on Knox (sliver outline)',
    sources: [OSM(1499355436), AER],
    hide: true,
  },
  // Union on Knox courtyard podium (amenity deck over parking)
  1499355543: {
    name: 'Union on Knox courtyard podium',
    sources: [OSM(1499355543), AER],
    wall: '#bdbab3', trim: '#3b3d40', roofColor: '#7d8a6a',
    height: 6,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 1.1, color: '#7d8a6a' },
  },

  // Hub College Park (Core Spaces, 2023): 8 storeys, 475 beds, rooftop pool
  1184662013: {
    name: 'Hub College Park',
    sources: ['https://rebusinessonline.com/core-spaces-opens-new-475-bed-student-housing-community-near-university-of-maryland/',
      OSM(1184662013), AER],
    wall: '#8a4a3a', trim: '#4a4d52', roofColor: '#bdb4a2', base: '#3b3d40',
    height: 25.76,
    windows: { type: 'georgian', floors: 9, floorHeight: 2.86, width: 1.1, spacing: 2.7, frame: '#3b3f44', groundFloor: 'storefront' },
    roof: { shape: 'flat', parapet: 1, rooftopUnits: 3, color: '#bdb4a2' },
    features: [{ type: 'band', y: 22.9, height: 2.86, color: '#3b3f44' }],
    notes: 'Round 3: dark red-brown brick with charcoal metal top storey (9 storeys of 2.86 m = OSM 25.76 m; OSM levels 11 is wrong; press says 8 or 9). Not yet modelled: corner balcony cages, Knox Rd canopy, Maryland mural, SW wing step-out, rooftop pool.',
  },

  // Two large courtyard apartment blocks south of Knox Road (4209 / 4213 Knox Rd), white membrane roofs in aerial
  r20447088_1741: {
    name: '4209 Knox Road apartments',
    sources: ['https://www.openstreetmap.org/relation/20447088', AER],
    wall: '#c8b9a4', trim: '#eeeae2', roofColor: '#d6d6d2', base: '#8c4a38',
    height: 22,
    windows: { type: 'georgian', floors: 7, floorHeight: 3.1, width: 1.4, spacing: 3.2 },
    roof: { shape: 'flat', parapet: 1, rooftopUnits: 8, color: '#d6d6d2' },
    notes: 'Name not confirmed (possibly the Aspen Heights / Knox Box redevelopment). OSM height 24 m plausible for 7 storeys, not an elevation.',
  },
  r20447089_1742: {
    name: '4213 Knox Road apartments',
    sources: ['https://www.openstreetmap.org/relation/20447089', AER],
    wall: '#c8b9a4', trim: '#eeeae2', roofColor: '#d6d6d2', base: '#8c4a38',
    height: 21,
    windows: { type: 'georgian', floors: 7, floorHeight: 3.0, width: 1.4, spacing: 3.2 },
    roof: { shape: 'flat', parapet: 1, rooftopUnits: 6, color: '#d6d6d2' },
    notes: 'Name not confirmed; same development as 4209 Knox Rd.',
  },

  // College Park Towers (4313 Knox Rd / 4330 Hartwick Rd): 1960s six-storey condo slabs with balconies
  245394270: {
    name: 'College Park Towers',
    sources: ['https://www.compass.com/building/college-park-tow-college-park-md/817344007046107565/', OSM(245394270), AER],
    wall: '#b58f6a', trim: '#f0ede6', roofColor: '#8d8378',
    height: 18.5,
    windows: { type: 'georgian', floors: 6, floorHeight: 3.08, width: 1.1, spacing: 3.0 },
    roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 2, color: '#8d8378' },
    features: [{ type: 'portico', edge: 'facing:114,540', at: 0.5, columns: 4, order: 'square', pediment: true, width: 7, depth: 3.5, height: 4.8, steps: 3, color: '#efe9db' },
      { type: 'balconies', edges: ['N', 'S'], floors: [1, 2, 3, 4, 5], spacing: 6 }],
    notes: 'Round 3: Knox Rd slab (4313), tan-brown brick wings with buff centre, punched white-framed windows, white balcony slabs. Height 18.5 kept; OSM says 23.56 m for 6 levels (unresolved, 17.76 m for the sister slab). Not yet modelled: cream gabled portico (4 columns) at the north entrance, buff centre bays, grey top-floor bays.',
  },
  245394203: {
    name: 'College Park Towers',
    sources: ['https://www.compass.com/building/college-park-tow-college-park-md/817344007046107565/', OSM(245394203), AER],
    wall: '#b58f6a', trim: '#f0ede6', roofColor: '#8d8378',
    height: 17.76,
    windows: { type: 'georgian', floors: 6, floorHeight: 2.96, width: 1.1, spacing: 3.0 },
    roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 2, color: '#8d8378' },
    features: [{ type: 'balconies', edges: ['N', 'S'], floors: [1, 2, 3, 4, 5], spacing: 6 }],
    notes: 'Round 3: Hartwick Rd slab (4330), height from OSM (17.76 m, 6 levels). No ground photo; look copied from the sister slab 245394270.',
  },

  // Terrapin Row (2017), one of its blocks: five storeys, brick and light panels
  511269249: {
    name: 'Terrapin Row',
    sources: [OSM(511269249), AER],
    wall: '#9b4a3c', trim: '#8a8d91', roofColor: '#d9d9d6', base: '#5e5f61',
    height: 19.81,
    windows: { type: 'georgian', floors: 5, floorHeight: 3.9, width: 1.2, spacing: 3.0, frame: '#4b4f56' },
    roof: { shape: 'flat', parapet: 0.5, rooftopUnits: 3, color: '#d9d9d6' },
    notes: 'Round 3: the 5-storey red-brick L (height 19.81 m from OSM). WDG photos show grey projecting bay stacks and a TERRAPIN ROW roof sign on an end wall (not modelled). Other blocks: 511269725 and the extras below.',
  },
  // 4-storey red-brick townhouse-style block SE of the L (4300 Guilford Dr)
  511269725: {
    name: 'Terrapin Row (4-storey block)',
    sources: ['https://www.wdgarch.com/projects/terrapin-row', OSM(511269725), AER],
    wall: '#9b4a3c', trim: '#8a8d91', roofColor: '#d9d9d6', base: '#5e5f61',
    height: 14.83,
    windows: { type: 'georgian', floors: 4, floorHeight: 3.7, width: 1.2, spacing: 3.0, frame: '#4b4f56' },
    roof: { shape: 'flat', parapet: 0.5, color: '#d9d9d6' },
    notes: 'Round 3: OSM 14.83 m, 4 levels; red brick with grey bays and stoops per WDG photo 3. Not in the world bake before round 3 inventory fix.',
  },

  // Route 1 retail strip
  34068831: {
    name: 'College Park Shopping Center',
    sources: [OSM(34068831), AER],
    wall: '#a8644a', trim: '#e7e1d4', roofColor: '#8a8580',
    height: 5.6,
    windows: { type: 'storefront', floors: 1 },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 3, color: '#8a8580' },
  },
  1499355535: {
    name: 'Retail, 7298 Baltimore Ave',
    sources: [OSM(1499355535), AER],
    wall: '#b07a5e', trim: '#e7e1d4', roofColor: '#8a8580',
    height: 5,
    windows: { type: 'storefront', floors: 1 },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 3, color: '#8a8580' },
  },
  93686126: {
    name: 'Retail/office, 7360 Baltimore Ave',
    sources: [OSM(93686126), AER],
    wall: '#c9c2b5', trim: '#efece6', roofColor: '#dcdcd8',
    height: 11.5,
    windows: { type: 'storefront', floors: 3 },
    roof: { shape: 'flat', parapet: 0.7, rooftopUnits: 2, color: '#dcdcd8' },
  },
  93686051: {
    name: "Terrapin's Turf",
    sources: [OSM(93686051), 'https://terrapinsturf.weebly.com/', 'https://terrapinsturf.weebly.com/uploads/4/2/5/6/42560465/header_images/1417402105.jpg', AER],
    // From the bar's own header photo: white stucco, a projecting arched entry under a glass band with the red double-T logo,
    // low stucco walls either side with dark caps, dark glass above, a dark grey roof.
    wall: '#f1eee6', trim: '#ffffff', roofColor: '#4a4d51', base: '#d9d5cb',
    height: 8,
    windows: { type: 'ribbon', floors: 2 },
    roof: { shape: 'flat', parapet: 0.55, color: '#4a4d51' },
    features: [{ type: 'custom', name: 'turfFront', edge: 'S' }], // the entry faces Knox Road
  },
  93686056: {
    name: "Raising Cane's",
    sources: [OSM(93686056), AER],
    wall: '#c4b49a', trim: '#b2272d', roofColor: '#8a8580',
    height: 5.5,
    windows: { type: 'storefront', floors: 1 },
    roof: { shape: 'flat', parapet: 0.8, color: '#8a8580' },
    notes: 'OSM height 3.45 m too low for a restaurant; raised.',
  },
  34068754: {
    name: 'Bank of America',
    sources: [OSM(34068754), AER],
    wall: '#b9a58c', trim: '#e9e5dc', roofColor: '#8a8580',
    height: 6,
    windows: { type: 'storefront', floors: 1 },
    roof: { shape: 'flat', parapet: 0.8, color: '#8a8580' },
    features: [{ type: 'canopy', edge: 'W', at: 0.5, width: 10, depth: 5, height: 4.2, color: '#e9e5dc' }],
    notes: 'One-storey bank branch with drive-through; OSM height 13 m looks wrong (aerial shadow is short).',
  },

  // Knox Rd / Baltimore Ave west-side retail row, 7406-7422 (round 3, dossier r3/dossiers/93686054.md). Generic awnings, no logos.
  93686052: {
    name: '7406 Baltimore Ave (bank building)',
    sources: [OSM(93686052), 'https://commons.wikimedia.org/wiki/File:2010_02_12_-_6161_-_College_Park_-_US_1_at_Knox_Rd_(4359906911).jpg'],
    wall: '#e6e1d8', trim: '#f2efe8', roofColor: '#d9d9d6', base: '#3a3633',
    height: 10.8,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.5, width: 1.3, spacing: 3.2, groundFloor: 'storefront', frame: '#3a3633' },
    roof: { shape: 'flat', parapet: 0.4, color: '#d9d9d6' },
    notes: 'Three-storey white-painted brick building, dark storefront band (2010 photo). Side-wall mural not modelled.',
  },
  976500956: {
    name: 'Mural tower behind 7406',
    sources: [OSM(976500956), 'https://commons.wikimedia.org/wiki/File:Baltimore_Ave_Knox_Rd_College_Park_MD.jpg'],
    wall: '#d8d0c4', trim: '#efe6d6', roofColor: '#d9d9d6',
    height: 11,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.4, color: '#d9d9d6' },
    notes: 'OSM 11 m kept: the 3-4 storey mural walls stand above the 1-storey row in the 2023 photo. Wall colour and windows unseen; plain.',
  },
  93686053: {
    name: '7408-7412 Baltimore Ave shops',
    sources: [OSM(93686053), 'https://commons.wikimedia.org/wiki/File:2010_02_12_-_6166_(4360644400).jpg'],
    wall: '#8e2a22', trim: '#1f2f4a', roofColor: '#d9d9d6', base: '#5a3a32',
    height: 6.5,
    windows: { type: 'storefront', floors: 1 },
    roof: { shape: 'flat', parapet: 0.4, color: '#d9d9d6' },
    features: [
      { type: 'canopy', edge: 'E', at: 0.3, width: 4.5, depth: 1.2, height: 3.2, color: '#1f2f4a' },
      { type: 'canopy', edge: 'E', at: 0.75, width: 4.5, depth: 1.2, height: 3.2, color: '#1f2f4a' },
    ],
    notes: 'Red timber fronts over dark brick base, navy awnings. OSM 11 m contradicts the 1-storey photo front; 6.5 m used (7408 has a level-2 tenant, so some upper floor). Doubt kept.',
  },
  93686054: {
    name: '7416 Baltimore Ave (former Milkboy Arthouse)',
    sources: [OSM(93686054), 'https://commons.wikimedia.org/wiki/File:2010_02_12_-_6166_(4360644400).jpg'],
    wall: '#8e2a22', trim: '#1f2f4a', roofColor: '#d9d9d6', base: '#5a3a32',
    height: 7,
    windows: { type: 'storefront', floors: 1 },
    roof: { shape: 'flat', parapet: 0.4, rooftopUnits: 4, color: '#d9d9d6' },
    features: [{ type: 'canopy', edge: 'E', at: 0.5, width: 8, depth: 1.2, height: 3.2, color: '#1f2f4a' }],
    notes: '45.5 x 16.5 m, OSM 7.02 m kept; 1 or 2 storeys unconfirmed. Red/dark scheme assumed from neighbours.',
  },
  93686055: {
    name: '7418 Baltimore Ave',
    sources: [OSM(93686055), AER],
    wall: '#8a5a44', trim: '#222222', roofColor: '#d9d9d6',
    height: 4.5,
    windows: { type: 'storefront', floors: 1 },
    roof: { shape: 'flat', parapet: 0.4, color: '#d9d9d6' },
    features: [{ type: 'canopy', edge: 'E', at: 0.5, width: 7, depth: 1.2, height: 3.2, color: '#222222' }],
    notes: 'One-storey shop; facade unseen, brick and black awning assumed. OSM 4.14 m raised to 4.5 with the parapet.',
  },
  93685963: {
    name: '7422 Baltimore Ave',
    sources: [OSM(93685963), AER],
    wall: '#8a5a44', trim: '#222222', roofColor: '#d9d9d6',
    height: 6.9,
    windows: { type: 'storefront', floors: 1 },
    roof: { shape: 'flat', parapet: 0.4, color: '#d9d9d6' },
    features: [{ type: 'canopy', edge: 'E', at: 0.5, width: 6, depth: 1.2, height: 3.2, color: '#222222' }],
    notes: 'Corner shop at 14 x 17 m, OSM 6.89 m kept (tall single storey with parapet). Facade unseen.',
  },
  93685970: {
    name: '4437 Lehigh Rd shops',
    sources: [OSM(93685970), AER],
    wall: '#8a5a44', trim: '#222222', roofColor: '#d9d9d6',
    height: 4.5,
    windows: { type: 'storefront', floors: 1 },
    roof: { shape: 'flat', parapet: 0.4, color: '#d9d9d6' },
    notes: 'OSM 2.9 m is too low for shops (aerial shows a stepped roof); 4.5 m used. Lehigh Rd facade unseen.',
  },
  1499355434: {
    name: 'Retail annex (west of 7418)',
    sources: [OSM(1499355434), AER],
    wall: '#8a5a44', trim: '#222222', roofColor: '#d9d9d6',
    height: 5.1,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.4, color: '#d9d9d6' },
    notes: 'Untagged rear annex; OSM height kept, brick assumed.',
  },
  1499355435: {
    name: 'Retail annex (west of 7410)',
    sources: [OSM(1499355435), AER],
    wall: '#8a5a44', trim: '#222222', roofColor: '#d9d9d6',
    height: 7.3,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.4, color: '#d9d9d6' },
    notes: 'Untagged rear annex; OSM height kept, brick assumed.',
  },

  // Terrapin Row: OSM ways missing from the bake (round 3). Heights are estimates: 6 storeys (WDG), no plan or OSM height.
  extra: [
    { name: 'Terrapin Row west block (OSM 1184661584)', kind: 'building', ring: [[38.9791627,-76.9398359], [38.9791966,-76.9397922], [38.9797314,-76.9396862], [38.9799188,-76.9409519], [38.9794099,-76.9410683], [38.9793016,-76.9402723], [38.9792742,-76.9402723], [38.9792451,-76.9400873], [38.979195,-76.9400769]], spec: {
      sources: ['https://www.wdgarch.com/projects/terrapin-row', 'https://www.openstreetmap.org/way/1184661584'],
      wall: '#b8ab9a', trim: '#4b4f56', roofColor: '#d9d9d6', base: '#4a4543',
      height: 22,
      windows: { type: 'georgian', floors: 6, floorHeight: 3.6, width: 1.2, spacing: 3.0, frame: '#4b4f56', groundFloor: 'storefront' },
      roof: { shape: 'flat', parapet: 0.5, rooftopUnits: 4, color: '#d9d9d6' },
      notes: 'Six-storey block facing Hartwick Rd with three light-wells (OSM way 1184661584, tagged construction). Taupe/cream fibre-cement, charcoal bays, dark brick base, white membrane roof. Height 22 m is an estimate (tall base + 5 storeys); light-wells not modelled.',
    } },
    { name: 'Terrapin Row garage block (OSM 964801939)', kind: 'building', ring: [[38.9797106,-76.9395581], [38.9796055,-76.9387922], [38.9795066,-76.9388145], [38.9795104,-76.9388424], [38.9789486,-76.9389689], [38.9789504,-76.9389823], [38.9789266,-76.9389877], [38.9789214,-76.93895], [38.9789311,-76.9389478], [38.9788199,-76.9381372], [38.978721,-76.9381595], [38.9786221,-76.9381818], [38.9786446,-76.938357], [38.9786666,-76.938506], [38.9787138,-76.9387545], [38.9787271,-76.938814], [38.9787541,-76.9388273], [38.9787359,-76.938902], [38.9787314,-76.9389002], [38.9787645,-76.939044], [38.9788305,-76.9392841], [38.9789257,-76.9395706], [38.9789878,-76.9397364], [38.9790951,-76.9396795], [38.9790963,-76.9396888], [38.9796137,-76.9395722], [38.9796123,-76.9395617], [38.9796411,-76.9395552], [38.9796435,-76.9395732]], spec: {
      sources: ['https://www.wdgarch.com/projects/terrapin-row', 'https://www.openstreetmap.org/way/964801939'],
      wall: '#b8ab9a', trim: '#4b4f56', roofColor: '#d9d9d6', base: '#4a4543',
      height: 22,
      windows: { type: 'georgian', floors: 6, floorHeight: 3.6, width: 1.2, spacing: 3.0, frame: '#4b4f56', groundFloor: 'storefront' },
      roof: { shape: 'flat', parapet: 0.5, rooftopUnits: 4, color: '#d9d9d6' },
      notes: 'Six-storey wing block wrapped round the 7-level garage (OSM way 964801939, 30 vertices), same palette as the west block. Height 22 m estimate; garage deck and Village Green frontage not modelled.',
    } },
  ],
};
