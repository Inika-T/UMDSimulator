// Building specs for the south-east zone. Format: docs/buildings/SPEC.md
// Research notes: docs/buildings/research/south-east.md
// Area: east of Route 1 between Fraternity Row and Old Town College Park: the south row of Fraternity Row, UMPD
// (Pocomoke Building), Landmark apartments, College Park City Hall + downtown garage, the Route 1 storefronts
// between College Ave and Knox Rd, the Old Town sorority/fraternity houses on College Ave / Knox Rd / Princeton Ave,
// St Andrew's Episcopal Church, the west end of Leonardtown and Discovery House (UMD graduate housing, 2026).
// College Ave and Knox Rd run ESE (bearing ~106 deg), so Old Town houses are rotated ~16 deg off the grid.
const FAC = (n) => `https://facilities.umd.edu/sites/default/files/UMDBuildings/${n}.jpg`;
const OSM = (id) => `https://www.openstreetmap.org/way/${id}`;
const UMDIO = 'https://api.umd.io/v1/map/buildings';
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer';
const AER = (lat, lon) => `${ESRI} (z19 around ${lat},${lon})`;

const BRICK = '#a5523a', TRIM = '#efe6d6', SLATE = '#4e5560', BASE = '#7d3a2a';
const DKFRAME = '#2f353d';

// Fraternity Row (south row): the same 1950s Georgian Revival house type as the north row (east-mall-clarice.js):
// red brick, slate hip roof with a flat deck, pedimented dormers, central chimney, two-storey porch of 6 white
// columns with a flat entablature, central door up a short flight of steps. All face the central field.
const FIELD = 'facing:520,215';
const FRAT = (name, id, fac, { front = FIELD, ...extra } = {}) => ({
  name,
  sources: [FAC(fac), OSM(id), UMDIO, AER(38.98325, -76.936)],
  wall: '#9e4b36', trim: '#f2eee6', base: BASE,
  height: 8.6,
  windows: { type: 'georgian', floors: 2, floorHeight: 3.8, width: 1.2, spacing: 3.2 },
  roof: { shape: 'hip', pitch: 32, deck: 2.5, overhang: 0.35, color: '#565b63' },
  features: [
    { type: 'portico', edge: front, at: 0.5, columns: 6, width: 11.5, depth: 2.8, height: 7.8, order: 'doric', pediment: false, steps: 5 },
    { type: 'dormers', edges: [front], spacing: 4.2 },
    { type: 'chimneys', count: 1 },
  ],
  notes: 'Front assumed to face the Fraternity Row field (UMD photo shows the porch over a lawn and sidewalk). Two full storeys over a raised basement plus dormered attic. Chapter names on the houses have changed since the OSM names (e.g. the ZBT house is signed Sigma Chi, the Alpha Sigma Phi house Gamma Phi Beta).',
  ...extra,
});

// Old Town sorority houses on College Ave (UMD-owned, numbers 170-176): 1950s-60s Colonial Revival, red brick,
// black or green shutters, white trim, grey slate/asphalt hip roof with a row of gabled dormers, end chimneys,
// a raised first floor reached by long steps up from the sidewalk, each with its own entrance porch.
const SOR = (name, id, fac, edge, porch, extra = {}) => ({
  name,
  sources: [FAC(fac), OSM(id), UMDIO, AER(38.9811, -76.9358)],
  wall: '#a4533b', trim: '#f2eee6', base: BASE,
  height: 7.4,
  windows: { type: 'georgian', floors: 2, floorHeight: 3.5, width: 1.1, spacing: 2.9, shutters: true, frame: '#f2eee6' },
  roof: { shape: 'hip', pitch: 38, overhang: 0.3, color: '#545961' },
  features: [
    porch(edge),
    { type: 'dormers', edges: [edge], spacing: 3.0 },
    { type: 'chimneys', count: 2 },
  ],
  notes: 'Raised basement: OSM heights (~11.7 m) are to the ridge; eave set from the two-storey brick walls.',
  ...extra,
});
const PORCH2 = (edge) => ({ type: 'portico', edge, at: 0.5, columns: 4, width: 9, depth: 2.6, height: 6.6, order: 'doric', pediment: false, steps: 6 });
const STOOP = (edge) => ({ type: 'portico', edge, at: 0.5, columns: 2, width: 3.6, depth: 2.0, height: 3.6, order: 'doric', pediment: true, steps: 6 });

// Old Town houses and small apartment blocks without a researched identity: siding or brick, gable roofs.
const HOUSE_COLS = ['#e9e5dc', '#c9cfd2', '#a5523a', '#e3d9c3', '#9eaab0', '#a85b42', '#d6cfbd', '#b5bca3'];
const houseCol = (id) => HOUSE_COLS[Number(String(id).slice(-4)) % HOUSE_COLS.length];
const HOUSE = (id, extra = {}) => ({
  name: 'Old Town house',
  sources: [OSM(id), AER(38.9812, -76.9335), 'https://commons.wikimedia.org/wiki/File:House_in_Old_Town_College_Park_Historic_District_01.jpg'],
  wall: houseCol(id), trim: '#f4f1ea',
  windows: { type: 'house', floorHeight: 3.0, width: 1.0, spacing: 3.0 },
  roof: { shape: 'gable', pitch: 38, overhang: 0.4, color: '#4f5258' },
  notes: 'Unnamed Old Town College Park house (historic district, early 1900s frame and brick houses, many now student rentals). Wall colour is a plausible pick, not researched per house; height from OSM.',
  ...extra,
});
const SHED = (id) => ({
  name: 'Garage / shed',
  sources: [OSM(id), AER(38.9812, -76.9335)],
  wall: '#cfc8ba', trim: '#efebe3',
  windows: { type: 'none' },
  roof: { shape: 'gable', pitch: 25, overhang: 0.2, color: '#5b5e63' },
  notes: 'Backyard garage or shed in Old Town (aerial only).',
});

// Discovery House: 6 storeys (red-brick ground floor, five storeys of white and grey panels) around two courtyards.
// Parts were cut from the OSM outline in a local frame along the south facade (bearing 106 deg); courtyards from
// the 2025 construction aerial. Each wing = a brick podium part + a panel part on top (minHeight 4.4).
const DH = {
  // west wing (83 m, lawn side) split in three along its length: white tower ends and the charcoal lobby section between (dossier 1462831192).
  ...(() => {
    const A = [38.983224, -76.9326341], B = [38.9831776, -76.9324323], C = [38.9838733, -76.932171], D = [38.9839477, -76.9323623];
    const lerp = (P, Q, t) => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t];
    const seg = (t0, t1) => [lerp(A, D, t0), lerp(B, C, t0), lerp(B, C, t1), lerp(A, D, t1)];
    return { westS: seg(0, 0.28), westM: seg(0.28, 0.88), westN: seg(0.88, 1) };
  })(),
  south: [[38.9831776, -76.9324323], [38.9829024, -76.9312358], [38.9830797, -76.9311704], [38.9831403, -76.931397], [38.9833625, -76.9323629]],
  mid: [[38.9833063, -76.9321189], [38.9832502, -76.931875], [38.9836926, -76.9317088], [38.9837829, -76.9319399]],
  east: [[38.983189, -76.9316088], [38.9831403, -76.931397], [38.9835038, -76.9312352], [38.983594, -76.9314567]],
  nw: [[38.9836636, -76.9322498], [38.9836075, -76.9320058], [38.9837829, -76.9319399], [38.9838733, -76.932171]],
  ne: [[38.9834819, -76.9317879], [38.9834207, -76.9315218], [38.983594, -76.9314567], [38.9836926, -76.9317088]],
};
const DH_LOW = { height: 4.4, wall: '#8e3f30', trim: '#d9d4cb', base: '#6e3427', roof: { shape: 'flat', parapet: 0.2, color: '#8e8b85' }, windows: { type: 'georgian', floors: 1, floorHeight: 4.4, width: 1.6, spacing: 3.2, frame: DKFRAME } };
const DH_UP = { minHeight: 4.4, height: 20.6, wall: '#e3e4e1', trim: '#c9ccce', roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 2, color: '#a3a39e' }, windows: { type: 'georgian', floors: 5, floorHeight: 3.2, width: 1.3, spacing: 2.6, frame: DKFRAME } };

const DH_KEYS = ['westS', 'westM', 'westN', 'south', 'mid', 'east', 'nw', 'ne'];
const DH_CHAR = '#4d545d';
const DH_GLASS_BASE = { wall: DH_CHAR, windows: { type: 'curtain', frame: DKFRAME } };
const DH_CHAR_UP = { wall: DH_CHAR, trim: '#9aa1a8' };

const spec = {
  // ───────────────────────────── Fraternity Row (south row) ─────────────────────────────
  23987932: FRAT('Zeta Beta Tau Fraternity House', 23987932, '139', { front: 'facing:387.9,288.2', footprint: [[38.9831937,-76.9373401],[38.9832271,-76.937287],[38.9832823,-76.9372014],[38.9833158,-76.9371471],[38.9832308,-76.9370593],[38.9831096,-76.9372535]] }),
  23987991: FRAT('Zeta Psi Fraternity House', 23987991, '138', { front: 'facing:446.1,277.6', footprint: [[38.9833176,-76.9368328],[38.9833167,-76.9367692],[38.9833167,-76.9366409],[38.9833158,-76.9365808],[38.9832045,-76.936582],[38.9832054,-76.9368339]] }),
  23987992: FRAT('Zeta Tau Alpha Sorority House', 23987992, '137', { front: 'facing:489,277.9', footprint: [[38.9833185,-76.9363231],[38.9833176,-76.93627],[38.9833185,-76.9361475],[38.9833176,-76.936092],[38.9832127,-76.9360943],[38.9832154,-76.9363254]] }),
  23987994: FRAT('Alpha Epsilon Phi Sorority House', 23987994, '136', { front: 'facing:538.3,278.9', footprint: [[38.9833085,-76.9357557],[38.9833085,-76.9357025],[38.9833067,-76.9355766],[38.9833067,-76.9355269],[38.9832045,-76.9355269],[38.9832054,-76.9357557]] }),
  23987997: FRAT('Sigma Kappa Sorority House', 23987997, '135', { front: 'facing:580.3,278.5', footprint: [[38.9833122,-76.9352668],[38.9833113,-76.935216],[38.9833113,-76.9350923],[38.9833113,-76.9350392],[38.9832072,-76.9350403],[38.9832091,-76.935268]] }),
  23988364: FRAT('Alpha Sigma Phi Fraternity House', 23988364, '134', { front: 'facing:617.2,275.8', footprint: [[38.9833158,-76.9347687],[38.9833284,-76.934719],[38.9833592,-76.9346012],[38.9833727,-76.9345515],[38.9832733,-76.9345087],[38.9832163,-76.934726]] }),
  23988024: FRAT('Sigma Phi Epsilon Fraternity House', 23988024, '133', { front: 'facing:644,255', footprint: [[38.9835265,-76.9343053],[38.9835563,-76.9342799],[38.9836368,-76.9342117],[38.9836685,-76.9341851],[38.9836133,-76.9340776],[38.9834713,-76.9341978]] }),
  23988053: FRAT('Lambda Chi Alpha Fraternity House', 23988053, '132', { front: 'facing:652.3,226.8', footprint: [[38.9838475,-76.9341135],[38.9838919,-76.9341135],[38.983985,-76.9341158],[38.9840329,-76.9341158],[38.9840329,-76.9339817],[38.9838475,-76.9339817]] }),

  // ───────────────────────────── UMPD: Pocomoke Building (#007) ─────────────────────────────
  24844542: {
    name: 'Pocomoke Building (University of Maryland Police)',
    sources: [FAC('007'), OSM(24844542), UMDIO, AER(38.98298, -76.93698)],
    wall: '#9c4b37', trim: '#f2eee6', base: BASE,
    height: 9.4,
    windows: { type: 'georgian', floors: 2, floorHeight: 4.0, width: 1.2, spacing: 3.0 },
    roof: { shape: 'flat', parapet: 0.9, rooftopUnits: 3, color: '#a7a49c' },
    features: [
      { type: 'portico', edge: 'facing:428,300', at: 0.5, columns: 6, width: 14, depth: 3.2, height: 8.6, order: 'doric', pediment: true, steps: 2 },
      { type: 'sign', edge: 'facing:428,300', at: 0.5, text: 'POCOMOKE BUILDING', y: 8.0, width: 9, font: 'serif', color: '#5a5f66' },
      { type: 'band', y: 8.6, height: 0.6, color: '#f2eee6' },
    ],
    notes: 'Two-storey Colonial Revival brick, giant pedimented 6-column portico (round seal in the tympanum, name on the frieze) on the 19 m bump of the north wall, as read from the UMD photo (Landmark apartments visible behind it to the south). Flat roof per aerial.',
  },

  // ───────────────────────────── Landmark College Park (7501 Baltimore Ave) ─────────────────────────────
  'r20447087_1740': {
    name: 'Landmark College Park (apartments over Target)',
    sources: [
      'https://www.nilesbolton.com/landmark', 'https://www.openstreetmap.org/relation/20447087', FAC('007'),
      'https://patch.com/maryland/laurel/regions-first-targetexpress-caters-students-urban-dwellers-0', AER(38.9823, -76.9366),
    ],
    wall: '#9a4a36', trim: '#dcdcd8', base: '#5c2c22',
    height: 21.5,
    windows: { type: 'georgian', floors: 6, floorHeight: 3.3, width: 1.4, spacing: 3.0, frame: DKFRAME, groundFloor: 'storefront' },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 6, color: '#d7d6d0' },
    features: [
      { type: 'custom', name: 'bays', spacing: 8, width: 7.5, y0: 5.0, colors: ['#dadbd7', '#8e9aa6'], floors: 5, floorHeight: 3.2 },
      { type: 'tower', at: [364, 414], width: 9, height: 25, roof: 'flat', wall: '#e6e7e4', windows: { type: 'curtain', frame: DKFRAME } },
      { type: 'tower', at: [365, 374], width: 8, height: 24.5, roof: 'flat', wall: '#e6e7e4', windows: { type: 'curtain', frame: DKFRAME } },
      { type: 'canopy', edge: 'W', at: 0.5, width: 40, depth: 1.6, height: 4.0, color: '#b3262b' },
    ],
    notes: 'Niles Bolton (2015): 5 storeys of student apartments over retail (Target Express) and parking, ~843 beds. Facade alternates red-brick bays with white and blue-grey panel bays (custom `bays`), glass corner towers with projecting caps on Route 1. OSM height 27.2 includes the towers/overruns; eave set to 21.5. Courtyards are the relation holes.',
  },

  // ───────────────────────────── Discovery House (UMD graduate housing, 2026) ─────────────────────────────
  1462831192: {
    name: 'Discovery House',
    sources: [
      'https://today.umd.edu/a-discovery-for-graduate-students', 'https://streetcarsuburbs.news/grad-student-apartment-building-prepares-to-open/',
      OSM(1462831192), AER(38.98335, -76.9319),
    ],
    wall: '#e3e4e1', trim: '#c9ccce', base: '#6e3427',
    height: 20.6,
    windows: DH_UP.windows,
    roof: DH_UP.roof,
    parts: [
      ...DH_KEYS.map((k) => ({ name: k + ' podium', ring: DH[k], ...DH_LOW, ...(k === 'westM' ? DH_GLASS_BASE : {}) })),
      ...DH_KEYS.map((k) => ({ name: k, ring: DH[k], ...DH_UP, ...(['westM', 'mid', 'ne'].includes(k) ? DH_CHAR_UP : {}) })),
    ],
    features: [
      { type: 'entrance', part: 1, edge: 'W', at: 0.5, width: 7, height: 4.2, canopy: true, color: '#2f353d' },
    ],
    notes: '741-bed, 324,000 sf graduate apartments on Graduate Way, opened Aug 2026. OSM outline has no courtyards; parts recreate the two courtyards seen in the construction aerial (sizes approximate). Lobby/entrance on the mid WEST facade (charcoal section, glazed base, dossier 1462831192); west wing split in three, charcoal on westM/mid/ne. Tan courtyard siding (#b9a990) not modelled (no per-edge wall colour).',
  },

  // ───────────────────────────── Leonardtown (west end) ─────────────────────────────
  23988758: {
    name: 'Leonardtown Community Center',
    sources: [FAC('250'), OSM(23988758), UMDIO, AER(38.9836, -76.9338)],
    wall: '#b0654a', trim: '#7a4a3a', base: '#7d3a2a',
    height: 3.8,
    windows: { type: 'georgian', floors: 1, floorHeight: 3.8, width: 2.2, spacing: 4.5, frame: '#3e3a35' },
    roof: { shape: 'hip', pitch: 26, overhang: 0.6, color: '#8d8369' },
    features: [{ type: 'chimneys', count: 1, color: '#8a5a4b' }, { type: 'entrance', edge: 'facing:712,322', at: 0.5, width: 4.5, height: 3.0, canopy: true, color: '#4a3a32' }],
    notes: 'One-storey 1982 brick pavilion with a tan-bronze standing-seam hip/shed roof (dossier 23988742: photo 250) and a tall free brick chimney; 3.8 m is eave, hip pitch 26 puts the ridge near 7 m (check on render); OSM height 13.6 is wrong. The white flat-roofed wing in the aerial is not separated.',
  },
  23988747: {
    name: 'Leonardtown Housing 1',
    sources: [FAC('248'), OSM(23988747), UMDIO, AER(38.9836, -76.9338)],
    wall: '#a85f48', trim: '#6b5a4e', base: '#8a5536',
    height: 9.3,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.1, width: 1.0, spacing: 3.4, frame: '#3a302c' },
    roof: { shape: 'gable', pitch: 14, overhang: 0.5, color: '#6a5b47' },
    features: [{ type: 'balconies', edges: ['facing:745,244', 'facing:752,227', 'facing:713,210', 'facing:706,226'], floors: 3, spacing: 4 }],
    notes: '1960s garden apartments: red-brown brick (1982), three storeys, recessed open stair/balcony bays with white railings, stepped blocks under brown gable roofs (stepped outline -> renderer uses a hipped inset roof).',
  },
  23988749: {
    name: 'Leonardtown Housing 3',
    sources: [FAC('249'), OSM(23988749), UMDIO, AER(38.9836, -76.9338)],
    wall: '#a85f48', trim: '#6b5a4e', base: '#8a5536',
    height: 7.0,
    windows: { type: 'georgian', floors: 2, floorHeight: 3.1, width: 1.0, spacing: 3.4, frame: '#3a302c' },
    roof: { shape: 'gable', pitch: 16, overhang: 0.5, color: '#6a5b47' },
    features: [{ type: 'balconies', edges: ['facing:726,242', 'facing:741,232', 'facing:766,265', 'facing:751,278'], floors: 3, spacing: 4 }],
    notes: 'Two storeys (three where the ground falls away), red-brown brick, brown gable roofs with a glazed ridge monitor (not modelled).',
  },

  // ───────────────────────────── College Park City Hall (2023) ─────────────────────────────
  964455722: {
    name: 'College Park City Hall',
    sources: [
      'https://en.wikipedia.org/wiki/College_Park_City_Hall', 'https://commons.wikimedia.org/wiki/File:City_Hall_College_Park_MD.jpg',
      'https://commons.wikimedia.org/wiki/File:Friday_Night_Live_City_Hall_College_Park_MD.jpg', OSM(964455722), AER(38.9807, -76.93715),
    ],
    wall: '#ddd2bd', trim: '#c4bcae', base: '#6d6a66',
    height: 18.4,
    windows: { type: 'georgian', floors: 4, floorHeight: 4.2, width: 2.2, spacing: 3.2, frame: '#3a4450', groundFloor: 'curtain' },
    roof: { shape: 'flat', parapet: 0.9, rooftopUnits: 3, color: '#d5d3cc' },
    features: [
      { type: 'glassBox', edge: 'facing:380,600', at: 0.8, width: 10, depth: 3, height: 19.5, color: '#4f7488' },
    ],
    notes: 'Joint City of College Park / UMD building (opened 2023): four storeys of cream panels with dark-framed punched windows and a glass ground floor, glass stair tower; the council chamber pavilion is the separate OSM way 1499355433. Plaza to the south.',
  },
  1499355433: {
    name: 'College Park City Hall council chamber',
    sources: ['https://commons.wikimedia.org/wiki/File:City_Hall_College_Park_MD.jpg', OSM(1499355433), AER(38.9807, -76.93715)],
    wall: '#5f8196', trim: '#e5e1d8',
    height: 11.5,
    windows: { type: 'curtain', floors: 2, frame: '#2c3440' },
    roof: { shape: 'flat', overhang: 1.2, color: '#d9d6cf' },
    features: [{ type: 'band', y: 10.6, height: 0.9, color: '#ece8df' }],
    notes: 'Glass pavilion with a white cornice slab facing the plaza (photo); height from OSM 14.3 reduced to read as two tall storeys.',
  },
  245392958: {
    name: 'City of College Park Downtown Parking Garage',
    sources: [OSM(245392958), AER(38.9804, -76.9372)],
    wall: '#a7684f', trim: '#cfc7b9',
    height: 13.6,
    windows: { type: 'garage', floors: 5, floorHeight: 2.8 },
    roof: { shape: 'flat', parapet: 1.1, color: '#9b9993' },
    notes: '5-level public garage on Knox Road; brick-faced precast assumed (no photo found).',
  },

  // ───────────────────────────── Route 1 storefronts ─────────────────────────────
  34068961: {
    name: "R.J. Bentley's",
    sources: ['https://commons.wikimedia.org/wiki/File:Downtown_College_Park_Bentley%27s.jpg', OSM(34068961), AER(38.9805, -76.9375)],
    wall: '#b52a2a', trim: '#efe6d6', base: '#6e3427',
    height: 7.2,
    windows: { type: 'storefront', floors: 2, floorHeight: 3.6, width: 1.2, spacing: 2.6 },
    roof: { shape: 'flat', parapet: 0.6, color: '#7e7b75' },
    features: [
      { type: 'canopy', edge: 'W', at: 0.5, width: 16, depth: 1.4, height: 3.4, color: '#1f6b5a' },
      { type: 'sign', edge: 'W', at: 0.5, text: "R.J. BENTLEY'S", y: 5.6, width: 8, font: 'serif', color: '#f2e6c8', panel: '#1f5a4a' },
    ],
    notes: 'Red-painted wooden storefront bar (since 1980) with green awnings, brick base; OSM height 12.3 too tall for its two storeys.',
  },
  93686233: {
    name: 'Cornerstone Grill & Loft',
    sources: ['https://www.cpcornerstone.com/', OSM(93686233), AER(38.9807, -76.9375)],
    wall: '#9b5640', trim: '#ebe2d2',
    height: 8.4,
    windows: { type: 'storefront', floors: 2, floorHeight: 4.0, width: 1.4, spacing: 2.8 },
    roof: { shape: 'flat', parapet: 0.7, color: '#6f6c66' },
    features: [{ type: 'canopy', edge: 'W', at: 0.5, width: 12, depth: 1.5, height: 3.4, color: '#2b2b2b' }],
    notes: 'Two-storey brick bar on Route 1 with a loft level; kept as the old OVERRIDES look (shop, 9 m).',
  },
  613049744: {
    name: '7313 Baltimore Avenue (shops)',
    sources: ['https://commons.wikimedia.org/wiki/File:College_Park_Route_One_downtown.jpg', OSM(613049744), AER(38.9799, -76.9376)],
    wall: '#9f553f', trim: '#e9e1d2',
    height: 5.2,
    windows: { type: 'storefront', floors: 1, floorHeight: 5.2, width: 1.6, spacing: 3.0 },
    roof: { shape: 'flat', parapet: 0.7, color: '#7e7b75' },
    notes: 'One-storey brick strip of student-oriented shops and restaurants along Route 1 (murals on the end walls).',
  },
  613049567: {
    name: '7315 Baltimore Avenue (shops)',
    sources: [OSM(613049567), AER(38.98029, -76.93761)],
    wall: '#a85d45', trim: '#e9e1d2',
    height: 7.8,
    windows: { type: 'storefront', floors: 2, floorHeight: 3.8, width: 1.3, spacing: 2.8 },
    roof: { shape: 'flat', parapet: 0.6, color: '#7e7b75' },
  },
  431684156: {
    name: 'College Park Professional Center',
    sources: [OSM(431684156), AER(38.98037, -76.93653)],
    wall: '#a35a43', trim: '#e3dccf',
    height: 9.6,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.2, width: 1.4, spacing: 3.0, frame: '#3f3a36' },
    roof: { shape: 'hip', pitch: 30, overhang: 0.5, color: '#6b5546' },
    notes: '3-storey brick office building at 4511 Knox Rd; brown hip roof in the aerial (L-shaped outline -> hipped inset).',
  },
  604775394: {
    name: 'Yale House',
    sources: [OSM(604775394), AER(38.98, -76.93722)],
    wall: '#a65840', trim: '#efe6d6',
    height: 9.6,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.1, width: 1.1, spacing: 3.0 },
    roof: { shape: 'gable', pitch: 35, ridge: 'long', overhang: 0.4, color: '#55585e' },
    notes: '3 levels + gabled roof level (OSM); appearance not researched beyond the aerial.',
  },

  // ───────────────────────────── Old Town sorority houses (UMD) ─────────────────────────────
  23988897: SOR('Alpha Chi Omega Sorority House', 23988897, '172', 'N', (e) => ({ type: 'entrance', edge: e, at: 0.5, width: 3, height: 3.4, canopy: true, steps: 6, color: '#f2eee6' }), {
    windows: { type: 'georgian', floors: 2, floorHeight: 3.5, width: 1.1, spacing: 2.9, shutters: true, frame: '#f2eee6' },
    notes: 'L-shaped; small iron-balconied entrance with canopy, bay windows with copper roofs (not modelled), green shutters, 6 dormers.',
  }),
  23988895: SOR('Phi Sigma Sigma Sorority House', 23988895, '171', 'N', STOOP),
  23988898: SOR('Alpha Delta Pi Sorority House', 23988898, '170', 'N', PORCH2),
  23988874: SOR('Delta Phi Epsilon Sorority House', 23988874, '173', 'S', STOOP),
  23988877: SOR('Sigma Delta Tau Sorority House', 23988877, '174', 'S', (e) => ({ type: 'portico', edge: e, at: 0.5, columns: 8, width: 17, depth: 2.6, height: 3.8, order: 'doric', pediment: false, steps: 7 })),
  23988878: SOR('Delta Gamma Sorority House', 23988878, '175', 'S', STOOP, {
    roof: { shape: 'gable', pitch: 40, overhang: 0.3, color: '#545961' },
    features: [STOOP('S'), { type: 'dormers', edges: ['S'], spacing: 3.0 }, { type: 'chimneys', count: 1 }],
    notes: 'L-shaped Tudor-flavoured Colonial: big front gable with a tall chimney and the Delta Gamma letters, small portico in the angle.',
  }),
  23988884: SOR('Alpha Phi Sorority House', 23988884, '176', 'E', PORCH2),

  // ───────────────────────────── Other Old Town Greek houses ─────────────────────────────
  604775395: SOR('Alpha Xi Delta Sorority House', 604775395, 'n/a', 'N', STOOP, {
    sources: [OSM(604775395), AER(38.98018, -76.93563)],
    height: 8.2,
    notes: '4517 Knox Rd; large brick Colonial (34 x 16 m), front assumed toward Knox Road. Not a UMD-owned house, no photo.',
  }),
  613050351: SOR('Kappa Delta Sorority House', 613050351, 'n/a', 'S', STOOP, {
    sources: [OSM(613050351), AER(38.98154, -76.93352)],
    roof: { shape: 'gable', pitch: 38, overhang: 0.3, color: '#545961' },
    notes: '4610 College Ave; rambling outline with several grey gable roofs (aerial). Brick colonial assumed.',
  }),
  613050344: SOR('Delta Delta Delta Sorority House', 613050344, 'n/a', 'S', PORCH2, {
    sources: [OSM(613050344), AER(38.98167, -76.93428)],
    roof: { shape: 'hip', pitch: 30, overhang: 0.3, color: '#cfcfcb' },
    notes: '4604 College Ave; light grey/white roof in the aerial. Brick colonial assumed.',
  }),
  613049946: SOR('Theta Chi Fraternity House', 613049946, 'n/a', 'W', STOOP, {
    sources: [OSM(613049946), AER(38.9804, -76.9348)],
    notes: '7401 Princeton Ave; front assumed on Princeton Ave (west). Brick colonial assumed.',
  }),
  613049828: SOR('Tau Epsilon Theta Fraternity House', 613049828, 'n/a', 'N', STOOP, {
    sources: [OSM(613049828), AER(38.97987, -76.93411)],
    roof: { shape: 'gable', pitch: 38, ridge: 'long', overhang: 0.3, color: '#545961' },
    notes: '4607 Knox Rd; front assumed toward Knox Road.',
  }),
  613049928: SOR('Phi Alpha Delta Fraternity House', 613049928, 'n/a', 'N', STOOP, {
    sources: [OSM(613049928), AER(38.98101, -76.93392)],
    roof: { shape: 'gable', pitch: 38, ridge: 'long', overhang: 0.3, color: '#545961' },
    notes: '4605 College Ave; front toward College Ave.',
  }),
  613049982: SOR('Alpha Tau Omega Fraternity House', 613049982, 'n/a', 'N', STOOP, {
    sources: [OSM(613049982), AER(38.98082, -76.93314)],
    notes: 'Just south of College Ave near Hopkins Ave; front assumed toward College Ave. Brick colonial assumed (no photo).',
  }),
  613049571: {
    name: 'Smith Manor Apartments',
    sources: [OSM(613049571), AER(38.98029, -76.93416)],
    wall: '#a65a42', trim: '#efe6d6', base: BASE,
    height: 9.4,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.1, width: 1.4, spacing: 3.0 },
    roof: { shape: 'hip', pitch: 25, overhang: 0.3, color: '#5f6f62' },
    notes: 'Small 3-storey 1960 garden apartment at 4604 Knox Rd: OSM height 9.36 and listings agree on 3 storeys; hipped grey-green roof from the aerial. Wall colour is an assumption (no exterior photo found).',
  },
  613049556: {
    name: '4624 Knox Road apartments',
    sources: [OSM(613049556), AER(38.97985, -76.93165)],
    wall: '#a2563f', trim: '#efe6d6', base: BASE,
    height: 9.0,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.0, width: 1.1, spacing: 3.2 },
    roof: { shape: 'hip', pitch: 28, overhang: 0.4, color: '#55585e' },
    notes: 'One half of a U-shaped 1950s brick garden apartment around a courtyard (with 613049568).',
  },
  613049568: {
    name: '4620 Knox Road apartments',
    sources: [OSM(613049568), AER(38.97985, -76.93165)],
    wall: '#a2563f', trim: '#efe6d6', base: BASE,
    height: 9.0,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.0, width: 1.1, spacing: 3.2 },
    roof: { shape: 'hip', pitch: 28, overhang: 0.4, color: '#55585e' },
    notes: 'Other half of the U-shaped garden apartment (with 613049556).',
  },

  // ───────────────────────────── Churches and student centres ─────────────────────────────
  613050415: {
    name: "St. Andrew's Episcopal Church",
    sources: [
      "https://commons.wikimedia.org/wiki/File:St._Andrew's_Episcopal_Church_01.jpg", "https://commons.wikimedia.org/wiki/File:St._Andrew's_Episcopal_Church_03.jpg",
      OSM(613050415), AER(38.98205, -76.9354),
    ],
    wall: '#9b968b', trim: '#d9d3c6', base: '#77736b',
    height: 6.8,
    windows: { type: 'arched', floors: 1, floorHeight: 6.0, width: 1.0, spacing: 3.6, frame: '#3d3a36' },
    roof: { shape: 'gable', pitch: 48, overhang: 0.3, color: '#4e5560' },
    features: [
      { type: 'tower', edge: 'S', at: 0.5, width: 6.2, height: 16.5, roof: 'flat', wall: '#a39e92', windows: { type: 'slit' } },
      { type: 'entrance', edge: 'S', at: 0.5, width: 2.6, height: 3.4, steps: 3, color: '#9c2a2a' },
    ],
    notes: 'Gothic Revival fieldstone church (grey random-coursed stone, slate roofs, lancet windows, rose window in the gables) with a square crenellated stone tower over the red-doored entrance on College Ave (south). Cross-shaped outline -> hipped inset roof.',
  },
  1499355410: {
    name: "St. Andrew's Episcopal Church parish hall",
    sources: ["https://commons.wikimedia.org/wiki/File:St._Andrew's_Episcopal_Church_05.jpg", OSM(1499355410), AER(38.98205, -76.9354)],
    wall: '#9b968b', trim: '#d9d3c6', base: '#77736b',
    height: 6.4,
    windows: { type: 'georgian', floors: 2, floorHeight: 3.1, width: 1.2, spacing: 3.2, frame: '#3d3a36' },
    roof: { shape: 'gable', pitch: 42, overhang: 0.3, color: '#4e5560' },
    features: [{ type: 'dormers', spacing: 4.5 }],
    notes: 'Stone parish hall / school wing with gabled wall dormers (photo 05); L-shaped -> hipped inset roof.',
  },
  1499355409: {
    name: "St. Andrew's Episcopal Church link",
    sources: [OSM(1499355409), AER(38.98205, -76.9354)],
    wall: '#9b968b', trim: '#d9d3c6',
    height: 3.8,
    windows: { type: 'arched', floors: 1, width: 0.9, spacing: 3 },
    roof: { shape: 'gable', pitch: 40, color: '#4e5560' },
  },
  26376184: {
    name: 'Episcopal Student Center',
    sources: [OSM(26376184), UMDIO, AER(38.98208, -76.93586)],
    wall: '#a7573e', trim: '#efe6d6',
    height: 6.0,
    windows: { type: 'house', floors: 2, width: 1.0, spacing: 2.8 },
    roof: { shape: 'gable', pitch: 38, overhang: 0.3, color: '#55585e' },
    notes: 'Small house at 4508 College Ave next to the church (aerial only).',
  },
  26375892: {
    name: 'Chabad Jewish Student Center',
    sources: [OSM(26375892), UMDIO, AER(38.98035, -76.93313)],
    wall: '#e7e2d6', trim: '#ffffff',
    height: 5.6,
    windows: { type: 'house', floors: 2, width: 1.0, spacing: 3.0 },
    roof: { shape: 'gable', pitch: 35, overhang: 0.4, color: '#4f5258' },
    notes: '7403 Hopkins Ave: converted house with additions (aerial only; colour assumed).',
  },
  613049562: {
    name: 'SCETA Japan Center',
    sources: [OSM(613049562), AER(38.98139, -76.93666)],
    wall: '#d9d2c2', trim: '#ffffff',
    height: 5.6,
    windows: { type: 'house', floors: 2, width: 1.0, spacing: 3.0 },
    roof: { shape: 'gable', pitch: 35, ridge: 'long', overhang: 0.4, color: '#4f5258' },
    notes: '4500 Lehigh Rd: house-scale building (aerial only; colour assumed).',
  },
};

// Baltimore Ave / College Ave east-side retail strip (round 3, dossier r3/dossiers/78456669.md). One-storey tan-brick
// bays with black fabric awnings (awning features deferred until a render shows which edge fronts College Ave).
const BAY = (id, name, o = {}) => ({
  name,
  sources: [OSM(id), 'https://commons.wikimedia.org/wiki/File:College_Ave_College_Park_MD.jpg'],
  wall: '#b79b74', trim: '#222222', roofColor: '#8a8580',
  height: 5,
  windows: { type: 'storefront', floors: 1 },
  roof: { shape: 'flat', parapet: 0.5, color: '#8a8580' },
  notes: 'One-storey tan-brick bay with black awning (2023 photo); OSM height ~10.5 m contradicts the photo, 5 m used (by eye).',
  ...o,
});
spec[78456663] = BAY(78456663, 'College Ave shop bay');
spec[78456664] = BAY(78456664, 'College Ave shop bay');
spec[78456665] = BAY(78456665, 'College Ave shop bay');
spec[78456666] = BAY(78456666, '4509 College Ave');
spec[78456667] = BAY(78456667, 'College Ave shop bay');
spec[78456672] = BAY(78456672, 'College Ave shop bay');
spec[697162282] = BAY(697162282, '4511 College Ave (Aroy Thai)');
spec[78456669] = BAY(78456669, '7415-7417 Baltimore Ave', { wall: '#a89578', height: 5.2, notes: 'One storey (OSM levels=1), 5.2 m kept; Baltimore Ave facade unphotographed, tan brick assumed.' });
spec[78456671] = BAY(78456671, 'Strip NW end', { height: 11.8, notes: 'OSM 11.8 m kept, unconfirmed (no photo); flat roof on the aerial.' });
spec[78456668] = BAY(78456668, 'Strip rear block', { height: 11.4, notes: 'OSM 11.4 m kept, unconfirmed (no photo).' });
spec[697162281] = {
  name: '4513 College Ave (white clapboard house)',
  sources: [OSM(697162281), 'https://commons.wikimedia.org/wiki/File:College_Ave_College_Park_MD.jpg'],
  wall: '#e4e1da', trim: '#f2efe8', roofColor: '#4f5258',
  height: 7.5,
  windows: { type: 'house', floors: 2, floorHeight: 3.2, shutters: true, frame: '#2f3438' },
  roof: { shape: 'gable', pitch: 38, ridge: 'short', overhang: 0.3, color: '#4f5258' },
  notes: '2-storey white clapboard gable-front house with dark shutters (photo); ridge direction assumed (gable faces the street); OSM 11.2 m too high, 7.5 m eave-to-ridge used.',
};

// ───────────────────────────── Unnamed Old Town houses and outbuildings ─────────────────────────────
// Residential-size buildings (OSM gabled roofs, 8-12 m to the ridge) get the house look instead of the generic
// Georgian brick; tiny ones (< 60 m2) become plain garages/sheds. Route 1 retail (generic shop style) is left alone.
const HOUSES = [
  613050347, 613049916, 613049561, 613050150, 613050256, 613049544, 613049755, 613050243, 613049558, 613049925,
  613049832, 613049759, 613049557, 613049849, 613049807, 613050457, 613050071, 613049543, 613050387, 613049868,
  613049984, 613049579, 613049876, 613049844, 613049861, 613050325, 613049775, 613049817, 613049903, 613050349,
  613049892, 613049973, 613050375, 613049825, 613050087, 613049867, 613050287, 613050323, 613050510, 613050106,
  613050097, 613050031, 613050402, 613049749, 613049834, 613049854, 613049912, 613049864, 613050002, 613049863,
  613049727, 613049971, 613050417, 613050471, 613049856, 613049551, 613049555, 613049570, 1184228663,
];
const SHEDS = [
  613049836, 613050197, 613049830, 613049782, 613049741, 613050027, 613049736, 613050378, 613050193, 613049983,
  613049841, 613050373, 613050418, 613050198, 613049881, 613050225, 613050327, 613050419, 1184228658, 613049578,
  613049833, 613049882, 613049590, 613050214, 613050091, 613050400,
];
for (const id of HOUSES) if (!spec[id]) spec[id] = HOUSE(id);
for (const id of SHEDS) if (!spec[id]) spec[id] = SHED(id);
// Rhode Island Ave 2-storey brick duplex rows by Leonardtown
for (const id of [613049551, 613049555, 613049570]) spec[id] = HOUSE(id, { wall: '#a85b42', name: 'Rhode Island Avenue apartments', notes: 'Two-storey brick garden apartments (OSM building=apartments, 2 levels).' });
// 4517 College Ave: big flat-patched house next to Route 1 (aerial); keep brick.
spec[613050347] = HOUSE(613050347, { wall: '#a5523a', name: '4517 College Avenue', roof: { shape: 'hip', pitch: 30, overhang: 0.4, color: '#55585e' } });
spec[613049916] = HOUSE(613049916, { wall: '#a5523a', name: '7407 Princeton Avenue', roof: { shape: 'gable', pitch: 38, ridge: 'long', overhang: 0.4, color: '#4f5258' }, features: [{ type: 'dormers', edges: ['W'], spacing: 3.2 }], notes: 'Long brick house/fraternity with a row of dormers facing Princeton Ave (aerial).' });

export default spec;
