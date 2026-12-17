// Building specs for the west-campus zone. Format: docs/buildings/SPEC.md
// Research notes: docs/buildings/research/west-campus.md
// Part rings are written in game metres (x east, z south; read off the OSM outlines) and converted to lat/lon by LL()
// with the same projection as tools/config.mjs, so the parts tile the OSM footprints.
const LAT0 = 38.98599, LON0 = -76.94186, KX = 111320 * Math.cos((LAT0 * Math.PI) / 180), KZ = 110574;
const LL = (pts) => pts.map(([x, z]) => [+(LAT0 - z / KZ).toFixed(7), +(LON0 + x / KX).toFixed(7)]);

// Rotated rectangle: centre c, unit axis u (game metres), offset t along the axis, length len, width w.
const RECT = (c, u, t, len, w) => {
  const n = [-u[1], u[0]], m = [c[0] + u[0] * t, c[1] + u[1] * t], a = len / 2, b = w / 2;
  return LL([[-a, -b], [a, -b], [a, b], [-a, b]].map(([p, q]) => [m[0] + u[0] * p + n[0] * q, m[1] + u[1] * p + n[1] * q]));
};
const FAC = (n) => `https://facilities.umd.edu/sites/default/files/UMDBuildings/${n}.jpg`;
const OSM = (id) => `https://www.openstreetmap.org/way/${id}`;
const AERIAL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (z19)';

// palette (DESIGN.md, nudged from photos)
const BRICK = '#a5523a', DARKBRICK = '#8e4632', TRIM = '#efe6d6', SLATE = '#4e5560', LIME = '#c9c0b0';
const GEORGIAN = (floors, fh = 3.8) => ({ type: 'georgian', floors, floorHeight: fh, width: 1.3, spacing: 3.6 });

export default {
  // ── Tawes Hall (1965 fine arts building, re-clad Georgian when converted for English, 2007-09 and later) ──
  // East range faces the fountain plaza: 3 floors of red brick, white cornice, slate hip roof with dormers, a central
  // white pediment pavilion with three white door surrounds ("TAWES HALL"). Centre block hipped around a flat roof;
  // west block (former theatre, now lecture halls) a big slate hip.
  23543131: {
    name: 'Tawes Hall',
    sources: [FAC('141'), OSM(23543131), AERIAL, 'https://today.umd.edu/whatever-happened-to-tawes-theatre',
      'https://www.gwwoinc.com/projects/university-of-maryland-college-park-tawes-hall'],
    wall: '#b0603f', trim: TRIM, roofColor: '#707880', base: '#8e4632',
    height: 13.5,
    windows: GEORGIAN(3, 4.2),
    roof: { shape: 'hip', pitch: 32, overhang: 0.4 },
    parts: [
      { name: 'east range', ring: LL([[-526.8, -40], [-524.5, -40], [-524.5, -44.3], [-513.2, -44.3], [-513.2, -39.9], [-510.5, -39.9], [-510.5, -18.6], [-509, -18.6], [-509, 28], [-510.7, 28], [-510.7, 49.4], [-512.8, 49.4], [-512.8, 53.5], [-524.4, 53.5], [-524.4, 49.7], [-526.8, 49.7]]),
        height: 13.5, roof: { shape: 'hip', pitch: 32, ridge: 'long', overhang: 0.4 }, windows: GEORGIAN(3, 4.2) },
      // The teaching wings frame an open paved court immediately behind the east range.
      { name: 'north gallery', ring: LL([[-561.8,-18.1],[-526.8,-18.1],[-526.8,-10.5],[-561.8,-10.5]]), height: 13.5 },
      { name: 'south gallery', ring: LL([[-561.8,8.2],[-526.8,8.2],[-526.8,28.6],[-561.8,28.6]]), height: 13.5 },
      { name: 'west gallery', ring: LL([[-561.8,-10.5],[-542,-10.5],[-542,8.2],[-561.8,8.2]]), height: 13.5 },
      { name: 'west hall (old theatre)', ring: LL([[-600.6, -4], [-596.5, -4], [-596.5, -8], [-592, -8], [-592, -13.3], [-561.8, -13.3], [-561.8, 21.6], [-591.8, 21.6], [-591.8, 18.2], [-596.4, 18.2], [-596.4, 14.1], [-600.6, 14.1]]),
        height: 15.5, roof: { shape: 'hip', pitch: 30, ridge: 'long', overhang: 0.4 }, windows: GEORGIAN(3, 4.0) },
    ],
    features: [
      { type: 'portico', edge: 'W', part: 4, width: 14, height: 10.5, depth: 3.6, columns: 6, order: 'ionic', steps: 3, pediment: true },
      { type: 'arcade', edge: 'S', part: 4, at: 0.5, width: 29, arches: 7, height: 4, depth: 0.6 },
      // East side faces the fountain. Three doorcases stand below the columnless gable.
      { type: 'pediment', edge: 'E', part: 0, at: 0.5, width: 16, depth: 0.8 },
      { type: 'entrance', edge: 'E', part: 0, at: 0.415, width: 2.35, height: 3.55, steps: 3, color: TRIM },
      { type: 'entrance', edge: 'E', part: 0, at: 0.5, width: 2.35, height: 3.55, steps: 3, color: TRIM },
      { type: 'entrance', edge: 'E', part: 0, at: 0.585, width: 2.35, height: 3.55, steps: 3, color: TRIM },
      { type: 'sign', edge: 'E', part: 0, at: 0.5, text: 'TAWES HALL', y: 4.0, width: 4, font: 'serif' },
      { type: 'dormers', edges: ['N', 'S', 'E'], spacing: 6, width: 1.6 },
    ],
    notes: 'The fountain side has three separate doors below a white pediment. The opposite auditorium front has a columned porch. The wings enclose a small open court. West roof pitch is estimated.',
  },

  // ── Parren J. Mitchell Art-Sociology Building (1970s brutalist brick) ──
  // North block on the plaza: 3 floors of brown-red brick, small square windows, recessed glass ground floor behind
  // brick piers, green copper standing-seam roof. South body: flat white roof full of north-light studio monitors.
  23543523: {
    name: 'Parren J. Mitchell Art-Sociology Building',
    sources: [FAC('146'), OSM(23543523), AERIAL],
    wall: '#9c5a43', trim: '#b9a48e', roofColor: '#d6d6d0', base: '#8a4c38',
    height: 12,
    windows: { type: 'georgian', floors: 3, floorHeight: 4.0, width: 1.6, spacing: 4.4, frame: '#3a3a3a', groundFloor: 'storefront' },
    roof: { shape: 'flat', parapet: 0.6 },
    parts: [
      { name: 'north block (copper roof)', ring: LL([[-494.8, 54.8], [-457.6, 54.7], [-457.7, 72.6], [-460.5, 72.6], [-460.5, 73.1], [-494.9, 73.2]]),
        height: 12.5, roof: { shape: 'mansard', rise: 1.0, color: '#6fa496' },
        windows: { type: 'georgian', floors: 3, floorHeight: 4.0, width: 1.9, spacing: 6.0, frame: '#2a2a2a', groundFloor: 'storefront' } },
      { name: 'studio body', ring: LL([[-553.9, 75.9], [-499.7, 76.2], [-499.6, 93.3], [-481.8, 93.2], [-481.9, 73.1], [-460.5, 73.1], [-460.5, 76.8], [-459.1, 78.8], [-459.4, 92.3], [-459.3, 107.5], [-501.1, 108.1], [-501.1, 106.5], [-502.9, 106.5], [-505.9, 109.2], [-554.4, 108.6], [-554.2, 97.5], [-552.3, 95.8], [-552.3, 91.4], [-554.1, 89.1]]),
        height: 11, roof: { shape: 'flat', parapet: 0.6, color: '#dcdcd6' },
        windows: { type: 'ribbon', floors: 2, floorHeight: 5 } },
    ],
    features: [
      { type: 'custom', name: 'studioMonitors' },
      { type: 'colonnade', edge: 'N', part: 0, width: 35, depth: 1.3, columns: 6, height: 3.75, order: 'square', color: '#9c5a43' },
      { type: 'entrance', edge: 'N', part: 0, at: 0.5, width: 8, height: 3.6, canopy: false, steps: 0, color: '#3a3a3a' },
      { type: 'sign', edge: 'N', part: 0, at: 0.5, text: 'PARREN J. MITCHELL ART-SOCIOLOGY BUILDING', y: 6.2, width: 16, font: 'serif' },
    ],
    notes: 'The north plaza elevation has recessed glazing behind brick piers and two rows of punched windows. The studio roof carries north-facing monitors. Their pitches and lengths are approximate.',
  },

  // ── Architecture Building (1970s, dark brown brick, monopitch slate roofs) ──
  23587113: {
    name: 'Architecture Building',
    sources: [FAC('145'), OSM(23587113), AERIAL],
    wall: '#6e3a2c', trim: '#c9bfae', roofColor: '#3f444b', base: '#5e3226',
    height: 8,
    windows: { type: 'ribbon', floors: 2, floorHeight: 4.0 },
    roof: { shape: 'flat', parapet: 0.5 },
    parts: [
      { name: 'north studios (shed roofs)', ring: LL([[-488.1, 188.5], [-494.3, 187.3], [-532.8, 188.5], [-534.3, 189.1], [-545.7, 189.5], [-545.9, 179.7], [-543.4, 179.7], [-543.8, 166.6], [-546.5, 166.6], [-546.9, 156.6], [-535.2, 156.2], [-535.1, 158.9], [-495.3, 157.6], [-495.4, 154.8], [-491.6, 154.7], [-491.4, 158], [-488.8, 158], [-488.9, 155.1], [-476.7, 154.7], [-476.4, 165], [-475.9, 178.3], [-475.6, 188]]),
        height: 5.5, roof: { shape: 'flat', parapet: 0.2, color: '#55595c' },
        windows: { type: 'ribbon', floors: 1, floorHeight: 3.2 } },
      { name: 'south wing + link', ring: LL([[-494.3, 187.3], [-488.1, 188.5], [-490.3, 188.5], [-490, 198], [-486.9, 197.9], [-486.8, 199.4], [-483.4, 199.3], [-465.3, 198.7], [-457.3, 198.4], [-457.2, 200.9], [-459.3, 201], [-458.7, 219.5], [-457.1, 219.5], [-457, 223.6], [-464.5, 223.8], [-469, 222.1], [-485.6, 224.3], [-501.9, 224.9], [-502.7, 198.4], [-497, 198.2], [-497.2, 192.3], [-494.2, 192.2]]),
        height: 9, roof: { shape: 'flat', parapet: 0.6, color: '#3c3f44', rooftopUnits: 1 },
        windows: { type: 'ribbon', floors: 2, floorHeight: 4.2 } },
    ],
    features: [
      { type: 'custom', name: 'architectureStudios' },
      { type: 'custom', name: 'architectureBridge' },
      { type: 'entrance', edge: 'facing:-525,200', part: 0, at: 0.85, width: 6, height: 3.2, canopy: false, steps: 0, color: '#403c38' },
    ],
    notes: 'A pair of long opaque end sheds flanks six studio roof lights, arranged in three pairs. The low brick approach walls follow the north-facing entrance. Roof pitches and approach length are estimated.',
  },

  // ── Knight Hall (Merrill College of Journalism, 2010) ──
  25202315: {
    name: 'Knight Hall',
    sources: [FAC('417'), OSM(25202315), AERIAL],
    wall: '#a85a3f', trim: '#d9d4c6', roofColor: '#8b8f93', base: '#8a3f28',
    height: 15,
    windows: { type: 'georgian', floors: 3, floorHeight: 4.4, width: 1.0, spacing: 2.1, frame: '#cfd3d4' },
    roof: { shape: 'flat', parapet: 1.2, rooftopUnits: 3 },
    features: [
      { type: 'glassBox', edge: 'W', at: 0.45, width: 7, depth: 1.5, height: 13 },
      { type: 'pediment', edge: 'W', at: 0.45, width: 8.8, depth: 1.4, height: 2.7, color: '#a65d44' },
      { type: 'custom', name: 'knightPortal' },
      { type: 'custom', name: 'knightCourtyard' },
      { type: 'tower', at: [-600.5, -113], width: 5, height: 3.2, roof: 'flat', wall: '#7d8185' },
      { type: 'sign', edge: 'W', at: 0.45, text: 'KNIGHT HALL', y: 10.5, offset: 1.6, width: 6, font: 'serif' },
      { type: 'entrance', edge: 'W', at: 0.45, width: 5, height: 3.4, canopy: false, steps: 2 },
      { type: 'band', y: 8.8, height: 0.35, color: '#d9d4c6' },
      { type: 'pediment', edge: 'W', at: 0.93, width: 6.5, depth: 1.2, height: 3.5, color: '#a65d44' },
    ],
    notes: 'The entrance glazing is bracketed by brick jambs under a shaped brick parapet. External horizontal blades stop below the name panel.',
  },

  // ── Benjamin Building (College of Education, 1940s Georgian) ──
  r9692235_1731: {
    name: 'Benjamin Building',
    sources: [FAC('143'), 'https://www.openstreetmap.org/relation/9692235', AERIAL],
    wall: '#c07555', trim: TRIM, roofColor: SLATE, base: '#8e4632',
    height: 12,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.9, width: 1.4, spacing: 3.6 },
    roof: { shape: 'hip', pitch: 22, deck: 6 },
    // Parts follow the OSM ring: a long N-S spine, two end blocks projecting east (each with its own E-W hip) and the west annex.
    parts: [
      { name: 'spine', ring: LL([[-461.7, -56.9], [-461.7, -100.35], [-485.95, -100.35], [-485.95, -94.44], [-487.4, -94.44], [-487.4, -56.9]]),
        height: 11.7, roof: { shape: 'hip', pitch: 22, ridge: 'long', deck: 6 } },
      { name: 'north end block', ring: LL([[-454.69, -119.4], [-491.17, -119.4], [-491.17, -100.35], [-454.69, -100.35]]),
        height: 11.7, roof: { shape: 'hip', pitch: 22, ridge: 'long', deck: 2 } },
      { name: 'south end block', ring: LL([[-454.05, -56.9], [-494.8, -56.9], [-494.8, -39.72], [-454.05, -39.72]]),
        height: 11.7, roof: { shape: 'hip', pitch: 22, ridge: 'long', deck: 2 } },
      { name: 'west annex', ring: LL([[-487.4, -94.44], [-505.84, -94.44], [-505.84, -66.41], [-487.4, -66.41]]),
        height: 8, roof: { shape: 'flat', parapet: 0.5, color: '#5f8f86' }, windows: { type: 'georgian', floors: 2, floorHeight: 3.9, width: 1.4, spacing: 3.6 } },
    ],
    features: [
      { type: 'portico', edge: 'E', part: 0, at: 0.5, columns: 4, order: 'doric', pediment: false, width: 6, depth: 2.2, height: 3.6, steps: 4 },
      { type: 'sign', edge: 'E', part: 0, at: 0.5, text: 'BENJAMIN BUILDING', y: 4.4, width: 5.5, font: 'serif' },
      { type: 'pediment', edge: 'E', part: 0, at: 0.5, width: 11, depth: 0.6, height: 5, color: '#f0eee8' },
      { type: 'custom', name: 'gableWindow', edge: 'E', part: 0, y: 14.5, radius: 0.5, offset: 0.68 },
    ],
    notes: 'Built 1966. The east pediment carries a small oculus above the four-column porch. Low-pitch hips sit behind a parapet cornice; the two end blocks run east-west. West annex has no photo (heights guessed).',
  },

  // ── Queen Anne's Hall (1950s Georgian) ──
  23891414: {
    name: "Queen Anne's Hall",
    sources: [FAC('061'), OSM(23891414), AERIAL],
    wall: '#9e4b35', trim: TRIM, roofColor: '#7a8089',
    height: 11.5,
    windows: GEORGIAN(3, 3.7),
    roof: { shape: 'gable', pitch: 40, ridge: 'long', overhang: 0.3 },
    parts: [
      { name: 'main range', ring: LL([[-383.8, 62.9], [-383.7, 67], [-382.4, 67], [-382.4, 71.1], [-354.3, 70.6], [-354.3, 72.8], [-351.8, 72.8], [-351.6, 81.4], [-354.3, 81.4], [-354.2, 84], [-369.1, 83.7], [-387, 84.1], [-395.9, 84.1], [-396.1, 71.1], [-395.4, 71.1], [-395.5, 67.2], [-394.1, 67.1], [-394.1, 63]]),
        height: 11.5, roof: { shape: 'gable', pitch: 40, ridge: 'long', overhang: 0.3 }, windows: GEORGIAN(3, 3.7) },
      { name: 'south wing', ring: LL([[-369.1, 83.7], [-354.2, 84], [-353.9, 106.7], [-367, 106.9], [-367.3, 85.5], [-368.5, 84.7]]),
        height: 11.5, roof: { shape: 'gable', pitch: 40, ridge: 'long', overhang: 0.3 }, windows: GEORGIAN(3, 3.7) },
    ],
    features: [
      { type: 'portico', edge: 'facing:-389,30', part: 0, at: 0.5, columns: 4, order: 'ionic', pediment: false, width: 9, depth: 3.2, height: 8, steps: 6 },
      { type: 'pediment', edge: 'facing:-389,30', part: 0, width: 10.4, depth: 0.36, height: 3.7, color: '#9e4b35' },
      { type: 'sign', edge: 'facing:-389,30', part: 0, at: 0.5, text: "QUEEN ANNE'S HALL", y: 9.45, offset: 3.43, width: 7, font: 'serif' },
      { type: 'dormers', edges: ['N', 'S', 'E', 'W'], spacing: 4.5, width: 1.5 },
    ],
    notes: 'The tall central brick gable rises behind the flat-roofed white portico. The gable is on the north projection of the main range.',
  },

  // ── Somerset Hall (1950s Georgian, giant portico) ──
  23891435: {
    name: 'Somerset Hall',
    sources: [FAC('063'), OSM(23891435), AERIAL],
    wall: '#94472f', trim: TRIM, roofColor: '#8d939a',
    height: 12,
    windows: GEORGIAN(3, 3.8),
    roof: { shape: 'hip', pitch: 35, overhang: 0.3 },
    parts: [
      { name: 'centre', ring: LL([[-332.85, 98.1], [-327.1, 98.2], [-327.1, 94.9], [-317, 94.9], [-317, 98.3], [-310.75, 98.3], [-310.7, 110.9], [-332.8, 110.8]]),
        height: 12, roof: { shape: 'hip', pitch: 35, ridge: 'long', overhang: 0.3 }, windows: GEORGIAN(3, 3.8) },
      { name: 'west wing', ring: LL([[-344.2, 99.7], [-335.2, 99.7], [-335.2, 98.1], [-332.85, 98.1], [-332.9, 120.7], [-344.3, 120.6]]),
        height: 8, roof: { shape: 'hip', pitch: 35, ridge: 'long', overhang: 0.3 }, windows: GEORGIAN(2, 3.7) },
      { name: 'east wing', ring: LL([[-310.75, 98.3], [-308.6, 98.3], [-308.6, 99.4], [-299.4, 99.5], [-299.5, 120.5], [-310.8, 120.5]]),
        height: 8, roof: { shape: 'hip', pitch: 35, ridge: 'long', overhang: 0.3 }, windows: GEORGIAN(2, 3.7) },
    ],
    features: [
      { type: 'portico', edge: 'facing:-322,70', part: 0, at: 0.5, columns: 4, order: 'ionic', pediment: true, width: 11, depth: 3, height: 11.2, steps: 3 },
      { type: 'custom', name: 'gableWindow', edge: 'facing:-322,70', part: 0, half: true, porch: true, y: 12.85, radius: 0.95, offset: 3.32 },
      { type: 'sign', edge: 'facing:-322,70', part: 0, at: 0.5, text: 'SOMERSET HALL', y: 12.1, offset: 3.23, width: 6, font: 'serif' },
      { type: 'dormers', edges: ['N', 'S'], spacing: 5, width: 1.5 },
      { type: 'chimneys', count: 2 },
    ],
    notes: 'The central portico has four full-height columns and a small semicircular fanlight. The lower wings turn back from the lawn.',
  },

  // ── Anne Arundel Hall (Georgian, white portico + domed cupola) ──
  23543512: {
    name: 'Anne Arundel Hall',
    sources: [FAC('060'), OSM(23543512), AERIAL],
    wall: '#9a4a33', trim: TRIM, roofColor: '#a3a6a8',
    height: 12,
    windows: GEORGIAN(3, 3.8),
    roof: { shape: 'hip', pitch: 35, ridge: 'long', overhang: 0.3 },
    features: [
      { type: 'portico', edge: 'facing:-380,5', at: 0.5, columns: 4, order: 'doric', pediment: true, width: 11, depth: 2.5, height: 11, steps: 2 },
      { type: 'sign', edge: 'facing:-380,5', at: 0.5, text: 'ANNE ARUNDEL HALL', y: 11.6, width: 6.5, font: 'serif' },
      { type: 'custom', name: 'gableWindow', edge: 'facing:-380,5', half: true, porch: true, y: 12.6, radius: 0.9, offset: 2.83 },
      { type: 'cupola', at: 'center', size: 4, height: 9, color: TRIM },
      { type: 'dormers', edges: ['E', 'W'], spacing: 5, width: 1.5 },
      { type: 'chimneys', count: 2 },
    ],
    notes: 'The cupola has a copper dome and weathervane (cupola builder draws its own cap). A brick terrace wall runs in front of the portico (not modelled). Roof shingles are pale grey.',
  },

  // ── Dorchester Hall (Georgian residence hall, L plan) ──
  23585307: {
    name: 'Dorchester Hall',
    sources: [FAC('064'), OSM(23585307), AERIAL],
    wall: '#9a4430', trim: TRIM, roofColor: '#4f565e',
    height: 11.5,
    windows: GEORGIAN(3, 3.7),
    roof: { shape: 'hip', pitch: 35, overhang: 0.3 },
    parts: [
      { name: 'front gable pavilion', ring: LL([[-397.3, -67.7], [-383.6, -68.2], [-383.9, -84.9], [-397.9, -84.5]]),
        height: 11.5, roof: { shape: 'gable', pitch: 42, ridge: 'long', overhang: 0.3 }, windows: GEORGIAN(3, 3.7) },
      // the L split into two near-rectangles so both get real hips (one L ring fell back to a flat roof, dropping the dormers)
      { name: 'range', ring: LL([[-383.7,-72],[-355.1,-73],[-355.5,-85.7],[-383.9,-84.9]]),
        height: 11.5, roof: { shape: 'hip', pitch: 35, ridge: 'long', overhang: 0.3 }, windows: GEORGIAN(3, 3.7) },
      { name: 'north wing', ring: LL([[-368.7,-85.4],[-355.5,-85.7],[-356.4,-109.1],[-369.6,-108.6]]),
        height: 11.5, roof: { shape: 'hip', pitch: 35, ridge: 'long', overhang: 0.3 }, windows: GEORGIAN(3, 3.7) },
    ],
    features: [
      { type: 'entrance', edge: 'S', part: 0, at: 0.5, width: 3, height: 4.5, canopy: false, steps: 5, color: TRIM },
      { type: 'sign', edge: 'S', part: 0, at: 0.5, text: 'DORCHESTER HALL', y: 4.0, width: 4, font: 'serif' },
      { type: 'custom', name: 'gableWindow', edge: 'S', part: 0, half: true, y: 14.05, radius: 0.9, offset: 0.07 },
      { type: 'dormers', part: 1, edges: ['S'], spacing: 4.5, width: 1.5 },
      { type: 'dormers', part: 2, edges: ['W','E'], spacing: 4.5, width: 1.5 },
      { type: 'chimneys', count: 1 },
    ],
  },

  // ── St. Mary's Hall (Georgian, centre block + lower wings) ──
  23585323: {
    name: "St. Mary's Hall",
    sources: [FAC('062'), OSM(23585323), AERIAL],
    wall: '#a24d34', trim: TRIM, roofColor: '#9a9fa5',
    height: 12,
    windows: GEORGIAN(3, 3.8),
    roof: { shape: 'hip', pitch: 35, overhang: 0.3 },
    parts: [
      { name: 'centre', ring: LL([[-337.5, -101.7], [-337.5, -100], [-326.1, -100.1], [-311.2, -100.1], [-311.2, -102.6], [-312.7, -102.6], [-312.7, -113.9], [-336.3, -113.9], [-336.3, -101.7]]),
        height: 12, roof: { shape: 'hip', pitch: 35, ridge: 'long', overhang: 0.3 }, windows: GEORGIAN(3, 3.8) },
      { name: 'west wing', ring: LL([[-346.1, -101.7], [-336.3, -101.7], [-336.3, -121.6], [-346.1, -121.6]]),
        height: 10, roof: { shape: 'hip', pitch: 35, ridge: 'long', overhang: 0.3 }, windows: GEORGIAN(3, 3.3) },
      { name: 'east wing', ring: LL([[-312.7, -102.6], [-302.3, -102.7], [-302.3, -122.3], [-312.7, -122.3]]),
        height: 10, roof: { shape: 'hip', pitch: 35, ridge: 'long', overhang: 0.3 }, windows: GEORGIAN(3, 3.3) },
    ],
    features: [
      { type: 'entrance', edge: 'S', part: 0, at: 0.5, width: 2.8, height: 4.2, canopy: false, steps: 1, color: TRIM },
      { type: 'custom', name: 'quadBays' },
      { type: 'sign', edge: 'S', part: 0, at: 0.5, text: "ST. MARY'S HALL", y: 7.2, width: 2.6, font: 'serif' },
      { type: 'dormers', edges: ['N', 'S'], spacing: 4.5, width: 1.5 },
      { type: 'chimneys', count: 2 },
    ],
    notes: 'Front side (S, at the centre projection) inferred; the facade has two white bay windows either side of the door.',
  },

  // ── Satellite Central Utilities Building 5 (SCUB V): brick box with a tall grey louvred screen on top ──
  613935283: {
    name: 'Satellite Central Utilities Building 5',
    sources: [FAC('416'), OSM(613935283)],
    wall: '#9a4c36', trim: '#b9bec2', roofColor: '#9ca1a5',
    height: 8.5,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.2 },
    features: [{ type: 'band', y: 5.2, height: 3.3, color: '#c4c9cc' }],
    notes: 'Top 3.3 m is an open louvred equipment screen, drawn as a grey band.',
  },

  // ── University United Methodist Church (1950s-60s, brick, marble-faced gable, tall white spire) ──
  r9724109_1732: {
    name: 'University United Methodist Church',
    sources: ['https://commons.wikimedia.org/wiki/File:University_United_Methodist_Church,_College_Park,_Maryland._01.jpg',
      'https://commons.wikimedia.org/wiki/File:University_United_Methodist_Church,_College_Park,_Maryland._03.jpg',
      'https://www.openstreetmap.org/relation/9724109', AERIAL],
    wall: '#8e4b36', trim: '#ece8df', roofColor: '#5a6068',
    height: 7,
    windows: { type: 'georgian', floors: 2, floorHeight: 3.3, width: 1.2, spacing: 3.6 },
    roof: { shape: 'hip', pitch: 28, overhang: 0.4 },
    parts: [
      { name: 'sanctuary', ring: LL([[-834.1, 166.5], [-824.8, 166.9], [-824.9, 168.6], [-816.5, 169], [-816.6, 170.6], [-799.5, 171.3], [-799.8, 179.3], [-800.2, 187.7], [-835.1, 186], [-837.8, 185.9], [-837.7, 184.4], [-838.5, 184.4], [-837.9, 171], [-837, 171], [-836.9, 169.7], [-834.2, 169.8]]),
        height: 9, roof: { shape: 'gable', pitch: 33, ridge: 'long', overhang: 0.4 },
        windows: { type: 'slit', floors: 1, floorHeight: 8, width: 1.4, spacing: 5 } },
      { name: 'education wings around the courtyard', ring: LL([[-835.1, 186], [-800.2, 187.7], [-803, 187.5], [-804, 209], [-803, 209], [-803.1, 211.1], [-802.7, 211.1], [-803.5, 222.5], [-809.8, 222.3], [-809.8, 221.4], [-826.5, 220.7], [-826.6, 222.5], [-843.9, 222], [-843.7, 218.6], [-844.5, 218.5], [-844.1, 209.2], [-843.2, 209.2], [-842.5, 192.8], [-835.4, 193.1]]),
        height: 7, roof: { shape: 'hip', pitch: 28, overhang: 0.4 }, windows: { type: 'georgian', floors: 2, floorHeight: 3.3, width: 1.2, spacing: 3.6 } },
    ],
    features: [
      { type: 'glassBox', edge: 'W', part: 0, at: 0.5, width: 9, depth: 0.5, height: 2.6 },
      { type: 'glassBox', edge: 'W', part: 0, at: 0.28, width: 1.2, depth: 0.4, height: 7.5 },
      { type: 'glassBox', edge: 'W', part: 0, at: 0.72, width: 1.2, depth: 0.4, height: 7.5 },
      { type: 'pediment', edge: 'W', part: 0, at: 0.5, width: 15, depth: 0.35, height: 5.5, color: '#ece8df' },
      { type: 'entrance', edge: 'W', part: 0, at: 0.5, width: 3, height: 2.8, canopy: false, steps: 0 },
      { type: 'tower', at: [-826, 178.5], width: 0.8, height: 21, roof: 'spire', wall: '#3a3d42', windows: { type: 'none' } },
    ],
    notes: 'West gable front (spire is 12 m from the west end, as in photo c1) is a pale marble panel flanked by tall glass strips (glassBox approximates). Courtyard (OSM r20402516) is roofed over here. Spire position along the ridge approximate.',
  },
  // courtyard of the Methodist church tagged as a separate building with height 58.8 m (absolute elevation): hide
  r20402516_1735: { name: 'University United Methodist Church courtyard (duplicate)', sources: ['https://www.openstreetmap.org/relation/20402516', AERIAL], hide: true },

  // ── University Baptist Church: buff brick, flat roofs, standing-seam metal canopy over a glass entrance ──
  26368319: {
    name: 'University Baptist Church',
    sources: ['https://commons.wikimedia.org/wiki/File:University_Baptist_Church,_College_Park,_Maryland_01.jpg', OSM(26368319), AERIAL],
    wall: '#cbb798', trim: '#b7a88f', roofColor: '#8a8a86',
    height: 8,
    windows: { type: 'slit', floors: 1, floorHeight: 6, width: 1.0, spacing: 4.5 },
    roof: { shape: 'flat', parapet: 0.4 },
    features: [
      { type: 'canopy', edge: 'S', at: 0.6, width: 12, depth: 3, height: 3.6, color: '#b6b3ab' },
      { type: 'sign', edge: 'S', at: 0.6, text: 'UNIVERSITY BAPTIST CHURCH', y: 5.6, width: 7, font: 'sans' },
    ],
    notes: 'Entrance side guessed (parking lot side). Two cell-tower monopoles behind the church are not modelled.',
  },

  // ── The Domain (apartments, 2014, 5 storeys around a pool courtyard) ──
  // The OSM ring has no hole (the courtyard is the separate relation r20402515_1734, hidden below), so the building is
  // split into 5 parts around the courtyard (N wing, W wing, E wing x2, S wing). The pieces are the OSM ring clipped
  // against a clean courtyard quad; the cut seams are interior.
  r9621713_1726: {
    name: 'The Domain',
    sources: ['https://www.openstreetmap.org/relation/9621713', 'https://www.openstreetmap.org/relation/20402515', 'https://www.udr.com/washington-dc-apartments/college-park/domain-college-park/', AERIAL],
    wall: '#b3664a', trim: '#d8cfb8', base: '#8a8d92', roofColor: '#c4c4bf',
    height: 18,
    windows: { type: 'georgian', floors: 5, floorHeight: 3.4, width: 1.5, spacing: 3.6, frame: '#f2efe8' },
    roof: { shape: 'flat', parapet: 0.9, rooftopUnits: 8 },
    parts: [
      { ring: [[38.9846322, -76.9490424], [38.9845925, -76.9489651], [38.9845802, -76.9489423], [38.9845831, -76.9489317], [38.9845422, -76.9489157], [38.9845400, -76.9489249], [38.9844644, -76.9488953], [38.9844711, -76.9488676], [38.9844345, -76.9488532], [38.9844345, -76.9498212], [38.9845555, -76.9498369], [38.9845648, -76.9497291], [38.9845724, -76.9497295], [38.9845768, -76.9496791], [38.9845702, -76.9496782], [38.9845855, -76.9495176], [38.9845937, -76.9495188], [38.9846206, -76.9492571], [38.9846129, -76.9492559], [38.9846139, -76.9492209], [38.9846284, -76.9491014], [38.9846362, -76.9491021], [38.9846422, -76.9490438]], height: 18, windows: { type: 'georgian', floors: 5, floorHeight: 3.4, width: 1.5, spacing: 3.6, frame: '#f2efe8' } },
      { ring: [[38.9839642, -76.9494367], [38.9839642, -76.9494595], [38.9839891, -76.9494693], [38.9839876, -76.9494753], [38.9840230, -76.9494892], [38.9840245, -76.9494830], [38.9840568, -76.9494957], [38.9840617, -76.9494754], [38.9840762, -76.9494811], [38.9840916, -76.9494718], [38.9841050, -76.9495086], [38.9840921, -76.9495165], [38.9840860, -76.9495421], [38.9840709, -76.9495362], [38.9840622, -76.9495727], [38.9840563, -76.9495704], [38.9840445, -76.9496198], [38.9840515, -76.9496225], [38.9840430, -76.9496579], [38.9840278, -76.9496519], [38.9840172, -76.9496963], [38.9840205, -76.9496976], [38.9840135, -76.9497883], [38.9842255, -76.9498126], [38.9842318, -76.9497343], [38.9842280, -76.9497331], [38.9842382, -76.9496904], [38.9842292, -76.9496868], [38.9842455, -76.9496053], [38.9842302, -76.9495992], [38.9842363, -76.9495733], [38.9842301, -76.9495584], [38.9842555, -76.9495391], [38.9842620, -76.9495539], [38.9842834, -76.9495617], [38.9842780, -76.9495835], [38.9843084, -76.9495954], [38.9843074, -76.9495999], [38.9843755, -76.9496212], [38.9843808, -76.9495988], [38.9843979, -76.9496061], [38.9843935, -76.9496443], [38.9843867, -76.9496434], [38.9843839, -76.9496916], [38.9843627, -76.9496899], [38.9843518, -76.9498084], [38.9843731, -76.9498132], [38.9844345, -76.9498212], [38.9844345, -76.9494066], [38.9839642, -76.9492217]], height: 18, windows: { type: 'georgian', floors: 5, floorHeight: 3.4, width: 1.5, spacing: 3.6, frame: '#f2efe8' } },
      { ring: [[38.9844345, -76.9488532], [38.9844030, -76.9488409], [38.9844003, -76.9488522], [38.9842795, -76.9488049], [38.9842821, -76.9487939], [38.9841336, -76.9487357], [38.9841312, -76.9487459], [38.9840123, -76.9486993], [38.9840149, -76.9486882], [38.9839642, -76.9486683], [38.9839642, -76.9488877], [38.9844345, -76.9491870]], height: 18, windows: { type: 'georgian', floors: 5, floorHeight: 3.4, width: 1.5, spacing: 3.6, frame: '#f2efe8', groundFloor: 'storefront' } },
      { ring: [[38.9840610, -76.9489490], [38.9839642, -76.9488877], [38.9839642, -76.9492217]], height: 18, windows: { type: 'georgian', floors: 5, floorHeight: 3.4, width: 1.5, spacing: 3.6, frame: '#f2efe8', groundFloor: 'storefront' } },
      { ring: [[38.9839642, -76.9486683], [38.9839418, -76.9486595], [38.9839283, -76.9487161], [38.9839124, -76.9487098], [38.9838819, -76.9488375], [38.9838865, -76.9488393], [38.9838679, -76.9489173], [38.9838636, -76.9489156], [38.9838435, -76.9490000], [38.9838478, -76.9490017], [38.9838396, -76.9490359], [38.9838334, -76.9490335], [38.9837833, -76.9492426], [38.9837900, -76.9492452], [38.9837813, -76.9492816], [38.9837743, -76.9492788], [38.9837536, -76.9493657], [38.9837618, -76.9493689], [38.9837434, -76.9494463], [38.9837366, -76.9494437], [38.9836972, -76.9496086], [38.9837210, -76.9496180], [38.9837130, -76.9496515], [38.9837070, -76.9497495], [38.9838915, -76.9497703], [38.9838982, -76.9496887], [38.9838941, -76.9496874], [38.9839034, -76.9496473], [38.9838864, -76.9496406], [38.9838951, -76.9496042], [38.9839015, -76.9496067], [38.9839226, -76.9495182], [38.9839155, -76.9495155], [38.9839245, -76.9494778], [38.9839098, -76.9494720], [38.9839161, -76.9494456], [38.9839100, -76.9494319], [38.9839353, -76.9494121], [38.9839429, -76.9494278], [38.9839642, -76.9494367], [38.9839586, -76.9494573], [38.9839642, -76.9494595]], height: 18, windows: { type: 'georgian', floors: 5, floorHeight: 3.4, width: 1.5, spacing: 3.6, frame: '#f2efe8', groundFloor: 'storefront' } },
    ],
    features: [
      { type: 'band', y: 6.7, height: 0.4, color: '#3c3f45' },
      { type: 'band', y: 13.4, height: 3.8, color: '#8a8d92' },
      { type: 'band', y: 13.2, height: 0.3, color: '#3c3f45' },
      { type: 'band', y: 17.2, height: 0.6, color: '#3c3f45' },
      { type: 'entrance', edge: 'facing:-612,150', at: 0.5, width: 5, height: 4.2, canopy: true, steps: 3, color: '#3c3f45' },
      { type: 'sign', edge: 'facing:-612,150', at: 0.5, text: 'DOMAIN', y: 5.2, width: 5, font: 'sans', color: '#f2efe8', panel: '#3c3f45' },
    ],
    notes: 'UDR photos: red-orange brick with grey stucco ground floor and bays, charcoal bands. Arched barrel pediments (3 bays), stepped box bays, Juliet balconies and the 4-storey west end are not modelled. Courtyard (pool, terraces) is open ground now; no pool geometry added. Storey height 3.4 m not measured.',
  },
  // courtyard of The Domain tagged as a building with height 69.5 m (absolute elevation): hidden, the main building leaves it open
  r20402515_1734: { name: 'The Domain courtyard (duplicate)', sources: ['https://www.openstreetmap.org/relation/20402515', AERIAL], hide: true },

  // ── Off-campus garden apartments on Adelphi Road / Tulane Drive: 3-storey brick, dark gable roofs ──
  26764749: {
    name: 'Garden apartments (Tulane Drive)',
    sources: [OSM(26764749), AERIAL],
    wall: '#9b5a45', trim: '#efe9de', roofColor: '#4b4d50',
    height: 8.5,
    windows: { type: 'house', floors: 3, floorHeight: 2.8 },
    roof: { shape: 'hip', pitch: 25, overhang: 0.4 },
  },
  26764772: {
    name: 'Garden apartments (Adelphi Road)',
    sources: [OSM(26764772), AERIAL],
    wall: '#9b5a45', trim: '#efe9de', roofColor: '#4b4d50',
    height: 8.5,
    windows: { type: 'house', floors: 3, floorHeight: 2.8 },
    roof: { shape: 'hip', pitch: 25, overhang: 0.4 },
  },

  // ── Purple Line traction power substation (prefab enclosure) ──
  1564583661: {
    name: 'Purple Line TPSS Q5',
    sources: [OSM(1564583661), AERIAL],
    wall: '#cfc8b8', trim: '#b8b2a5', roofColor: '#9d9d98',
    height: 4.5,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.3 },
    notes: 'OSM marks location/size as tentative.',
  },

  // ── UMGC campus (Adelphi Road): neo-Georgian brick, 1990s-2000s ──
  24305863: {
    name: 'UMGC Garage',
    sources: [FAC('347'), OSM(24305863), AERIAL],
    wall: '#c58a63', trim: '#d6d6d0', roofColor: '#8e8e8a',
    height: 12,
    windows: { type: 'garage', floors: 4, floorHeight: 3.0 },
    roof: { shape: 'flat', parapet: 1.1 },
    features: [
      { type: 'band', y: 1.2, height: 0.35, color: '#c9c9c4' },
      { type: 'band', y: 4.2, height: 0.35, color: '#c9c9c4' },
      { type: 'band', y: 7.2, height: 0.35, color: '#c9c9c4' },
      { type: 'band', y: 10.2, height: 0.35, color: '#c9c9c4' },
      { type: 'tower', edge: 'SE', at: 0.5, width: 4, height: 18.5, roof: 'flat', wall: '#c58a63', windows: { type: 'slit', floorHeight: 3, width: 1.8 } },
      { type: 'tower', edge: 'E', at: 0.5, width: 4, height: 18.5, roof: 'flat', wall: '#c58a63', windows: { type: 'slit', floorHeight: 3, width: 1.8 } },
      { type: 'tower', edge: 'W', at: 0.5, width: 4, height: 18.5, roof: 'flat', wall: '#c58a63', windows: { type: 'slit', floorHeight: 3, width: 1.8 } },
    ],
    notes: 'Brick spandrels with precast bands; brick stair towers with tall glazing at the corners (SE, E and W modelled; the aerial shows at least four).',
  },
  24305843: {
    name: 'UMGC Inn & Conference Center',
    sources: [FAC('345'), OSM(24305843), AERIAL],
    wall: '#c07a52', trim: TRIM, roofColor: '#d4d4d0',
    height: 11,
    windows: GEORGIAN(3, 3.5),
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 4 },
    features: [{ type: 'glassBox', edge: 'N', at: 0.5, width: 14, depth: 3, height: 6 }],
    notes: 'Conference core with white flat roofs; the dormered ranges around its courtyard are the neighbouring ways.',
  },
  1495484498: {
    name: 'UMGC Inn & Conference Center (west wing)',
    sources: [FAC('345'), OSM(1495484498), AERIAL],
    wall: '#c07a52', trim: TRIM, roofColor: '#7a6b5c',
    height: 12,
    windows: GEORGIAN(3, 3.8),
    roof: { shape: 'hip', pitch: 35, ridge: 'long', overhang: 0.4 },
    features: [
      { type: 'dormers', edges: ['E', 'W'], spacing: 5, width: 1.5 },
    ],
  },
  1495484497: {
    name: 'UMGC Inn & Conference Center (east wing)',
    sources: [FAC('346'), OSM(1495484497), AERIAL],
    wall: '#c07a52', trim: TRIM, roofColor: '#7a6b5c',
    height: 13,
    windows: GEORGIAN(3, 4.0),
    roof: { shape: 'hip', pitch: 35, ridge: 'long', overhang: 0.4 },
    features: [
      { type: 'dormers', edges: ['E', 'W'], spacing: 6.5, width: 1.5, head: 'round' },
    ],
    notes: 'East dormered wing of the Inn courtyard (not the Student & Faculty Services Center; the arched gable entrance belongs to way 24305857).',
  },
  24305857: {
    name: 'UMGC Student & Faculty Services Center',
    sources: [FAC('346'), OSM(24305857), AERIAL],
    wall: '#bd7248', trim: TRIM, roofColor: '#7a6b5c',
    height: 15,
    windows: GEORGIAN(4, 3.7),
    roof: { shape: 'hip', pitch: 30, overhang: 0.4 },
    // Chain of five hip pavilions stepping NW (bearing 150, ~142 m long, 36 m wide at the middle), rotated rectangles along the OSM ring's axis.
    parts: [
      { name: 'SE end pavilion', ring: RECT([-1022, -120], [-0.4746, -0.8802], -61, 22, 22), height: 14, roof: { shape: 'hip', pitch: 30, overhang: 0.4 } },
      { name: 'SE wing', ring: RECT([-1022, -120], [-0.4746, -0.8802], -37, 26, 24), height: 14, roof: { shape: 'hip', pitch: 30, ridge: 'long', overhang: 0.4 }, windows: GEORGIAN(4, 3.5) },
      { name: 'middle block', ring: RECT([-1022, -120], [-0.4746, -0.8802], 0, 40, 34), height: 14, roof: { shape: 'hip', pitch: 26, deck: 8, overhang: 0.4 } },
      { name: 'NW wing', ring: RECT([-1022, -120], [-0.4746, -0.8802], 37, 26, 24), height: 14, roof: { shape: 'hip', pitch: 30, ridge: 'long', overhang: 0.4 } },
      { name: 'NW end pavilion', ring: RECT([-1022, -120], [-0.4746, -0.8802], 61, 22, 22), height: 14, roof: { shape: 'hip', pitch: 30, overhang: 0.4 } },
      // Lower 2-storey brick gable pavilion on the SW (plaza) face of the SE wing, in front of the 4-storey hips.
      { name: 'entrance pavilion', ring: RECT([-1036.1, -112.4], [-0.4746, -0.8802], -37, 16, 8), height: 8.5, roof: { shape: 'gable', pitch: 38, ridge: 'short', overhang: 0.3 }, windows: { type: 'none' } },
    ],
    features: [
      { type: 'cupola', at: [-1022, -120], size: 4, height: 8, color: TRIM },
      // Arched-window gable over a glass entrance, facing the circular plaza on the SW side (photos s0, hq1).
      // The plaza is 2.6 m below the building datum. Keep the doorway at plaza level.
      { type: 'custom', name: 'servicesGlazing', edge: 'SW', part: 5 },
      { type: 'custom', name: 'gableWindow', edge: 'SW', part: 5, half: true, radius: 2.65, y: 3.65, offset: 0.36 },
      { type: 'pediment', edge: 'SW', part: 5, at: 0.5, width: 15, depth: 0.5, height: 4.2, color: '#c07a52' },
      { type: 'entrance', edge: 'SW', part: 5, width: 4.9, height: 3.1, ground: true, color: '#e9e3d5' },
      { type: 'dormers', edges: ['NE', 'SW'], spacing: 6, width: 1.5 },
    ],
    notes: 'Chain of five hip pavilions with a cupola on the middle block. Part sizes are read from the aerial; which wing carries the arched gable is not photographed from the side (SE wing on the plaza side assumed).',
  },

  26764779: {
    name: 'College Park Marriott Hotel & Conference Center',
    sources: [FAC('348'), OSM(26764779), 'https://www.marriott.com/hotels/travel/wasum-college-park-marriott-hotel-and-conference-center/', AERIAL],
    wall: '#b9704c', trim: TRIM, roofColor: '#7a6a5a',
    height: 18,
    windows: { type: 'georgian', floors: 6, floorHeight: 3.0, width: 1.8, spacing: 3.4 },
    roof: { shape: 'hip', pitch: 14 },
    parts: [
      { name: 'north wing', ring: LL([[-1153, -55], [-1114.8, -49.1], [-1117.3, -34.5], [-1156.5, -35.5]]), height: 18, roof: { shape: 'hip', pitch: 14, ridge: 'long' } },
      { name: 'spine', ring: LL([[-1156.5, -35.5], [-1135.1, -35.9], [-1141.6, 6.4], [-1162.6, 6]]), height: 18, roof: { shape: 'hip', pitch: 14, ridge: 'long' } },
      { name: 'entrance tower', ring: RECT([-1122, -42], [1, 0], 0, 12, 12), height: 21, roof: { shape: 'flat', parapet: 0.6 } },
      { name: 'south arm', ring: LL([[-1162.6, 6], [-1124.2, 9.1], [-1127.2, 28.1], [-1165, 22.3]]), height: 18, roof: { shape: 'hip', pitch: 14, ridge: 'long' } },
    ],
    features: [
      { type: 'canopy', edge: 'E', part: 1, at: 0.5, width: 14, depth: 8, height: 4.2, color: '#eef0f0' },
      { type: 'entrance', edge: 'E', part: 1, at: 0.68, width: 5.2, height: 3.5, ground: true, color: '#b8c1c1' },
      { type: 'sign', edge: 'E', part: 1, at: 0.68, y: 16.55, width: 6, text: 'MARRIOTT', color: '#883b37', panel: '#f0eee7' },
      { type: 'band', y: 3, height: 0.3, color: '#e6e0d4' },
      { type: 'band', y: 6, height: 0.3, color: '#e6e0d4' },
      { type: 'band', y: 9, height: 0.3, color: '#e6e0d4' },
      { type: 'band', y: 12, height: 0.3, color: '#e6e0d4' },
      { type: 'band', y: 15, height: 0.3, color: '#e6e0d4' },
    ],
    notes: 'Photo shows six floors with a flat-looking parapet; aerial shows brown hipped roof edges, so a low mansard. Porte-cochere side inferred.',
  },

  1495484499: {
    name: 'UMGC Inn & Conference Center covered link',
    sources: [
      OSM(1495484499),
      'https://commons.wikimedia.org/wiki/File:UMUC3.jpg',
      AERIAL,
    ],
    wall: '#eef0f0', trim: '#eeeeee', roofColor: '#eef0f0',
    height: 3.6, minHeight: 3.28,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.1, color: '#eef0f0' },
    features: [{ type: 'custom', name: 'innWalkway' }],
    notes: 'Critique fix 2026-12-17: the real link is a low white open canopy walkway (Marriott patio photo), not a glass tube; the earlier pale-blue curtain-glass box showed as blue planes in the Marriott court.',
  },

  613935066: {
    name: 'West Campus house (Oakdale Ave)',
    sources: [
      OSM(613935066),
      AERIAL,
    ],
    wall: '#d8d4c6', roofColor: '#6a6d70',
    height: 6.4,
    windows: { type: 'house', floors: 1, floorHeight: 5 },
    roof: { shape: 'gable', pitch: 32, ridge: 'long', overhang: 0.4 },
    notes: 'Round 3 simple spec from west-campus-small.md; render pending. Small house, cream siding, grey roof.',
  },

  613935244: {
    name: 'West Campus house (Oakdale Ave)',
    sources: [
      OSM(613935244),
      AERIAL,
    ],
    wall: '#d8d4c6', roofColor: '#6a6d70',
    height: 8.2,
    windows: { type: 'house', floors: 2, floorHeight: 4.1 },
    roof: { shape: 'gable', pitch: 32, ridge: 'long', overhang: 0.4 },
    notes: 'Round 3 simple spec from west-campus-small.md; render pending. Two-storey house, cream siding, grey roof.',
  },

  613935240: {
    name: 'West Campus house (Oakdale Ave)',
    sources: [
      OSM(613935240),
      AERIAL,
    ],
    wall: '#d8d4c6', roofColor: '#6a6d70',
    height: 8.4,
    windows: { type: 'house', floors: 2, floorHeight: 4.2 },
    roof: { shape: 'gable', pitch: 32, ridge: 'long', overhang: 0.4 },
    notes: 'Round 3 simple spec from west-campus-small.md; render pending. Two-storey house, cream siding, grey roof.',
  },
};
