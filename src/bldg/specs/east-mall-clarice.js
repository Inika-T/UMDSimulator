// Building specs for the east-mall-clarice zone. Format: docs/buildings/SPEC.md
// Research notes: docs/buildings/research/east-mall-clarice.md
// Area: both sides of Route 1 (Baltimore Ave) at the east end of campus: Turner Hall + Rossborough Inn (west side),
// the Discovery District (The Hotel, CHP plant, Service Building, WeWork, Hall CP) and Fraternity Row + Leonardtown.
// Route 1 runs NNE (bearing ~27 deg), so most buildings here are rotated ~27 deg off the grid.
// Parts were cut from the OSM outlines (game metres -> lat/lon) so they tile the footprint exactly.
const FAC = (n) => `https://facilities.umd.edu/sites/default/files/UMDBuildings/${n}.jpg`;
const OSM = (id) => `https://www.openstreetmap.org/way/${id}`;
const UMDIO = 'https://api.umd.io/v1/map/buildings';
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer';

const BRICK = '#a5523a', OLDBRICK = '#9a4a36', TRIM = '#efe6d6', SLATE = '#4e5560', LIME = '#c9c0b0';
// The renderer uses the curtain style's frame colour as the glass tint when shutters is set.
const hotelGlazing = { type: 'curtain', floors: 10, floorHeight: 3.5, spacing: 1.8, shutters: true, frame: '#98b9ce' };

// ---- Fraternity Row: seven near-identical 1950s Georgian Revival houses (3 storeys, red brick, slate hip roof with
// dormers, a full-height portico of 6 white columns with a flat entablature, central door up a short flight of steps).
const FRAT = (name, id, fac, edge, at, extra = {}) => ({
  name,
  sources: [FAC(fac), OSM(id), UMDIO, `${ESRI} (z19 around 38.9846,-76.9355)`],
  wall: '#9e4b36', trim: TRIM, roofColor: '#5d6168', base: '#7d3a2a',
  // Same 1950s type as the south row (south-east.js FRAT), checked against UMD photos 127/129 vs 133/136: two full
  // storeys over a raised basement, slate hip roof with a flat deck, dormers on the front, 6 plain columns.
  height: 8.6,
  windows: { type: 'georgian', floors: 2, floorHeight: 3.8, width: 1.2, spacing: 3.2 },
  roof: { shape: 'hip', pitch: 32, deck: 2.5, overhang: 0.35 },
  features: [
    { type: 'portico', edge, at, columns: 6, width: 11.5, depth: 2.8, height: 7.8, order: 'doric', pediment: false, steps: 5 },
    { type: 'dormers', edges: [edge], spacing: 4.2 },
    { type: 'chimneys', count: 1 },
  ],
  notes: 'OSM outline includes the ~11 x 3 m porch: footprint drops it so the portico stands there, centred on the front. Current chapter names differ from OSM (e.g. the house OSM calls Phi Sigma Kappa is signed Zeta Beta Tau on the UMD photo).',
  ...extra,
});

export default {
  // ── The Hotel at the University of Maryland (2017): 10-storey glass hotel with a red-brick podium and brick end
  // piers along Route 1, plus the 850-car brick parking garage behind it (both in the one OSM way).
  571025620: {
    name: 'The Hotel',
    sources: [
      'https://commons.wikimedia.org/wiki/File:Hotel_UMD_College_Park_MD.jpg',
      'https://commons.wikimedia.org/wiki/File:The_Hotel_at_the_University_of_Maryland_01.jpg',
      'https://commons.wikimedia.org/wiki/File:The_Hotel_at_the_University_of_Maryland_02.jpg',
      'https://thebluebook.com/iProView/1191271/building-envelope-consulting-llc/engineers//construction-projects/the-hotel-at-university-of-maryland-415510',
      OSM(571025620), `${ESRI} (z19 around 38.9868,-76.9350)`,
    ],
    wall: '#4b6074', trim: '#d9dde0', roofColor: '#8d9296', base: '#7d3a2a',
    height: 36,
    windows: hotelGlazing,
    roof: { shape: 'flat', parapet: 1.0, rooftopUnits: 4 },
    parts: [
      { // hotel tower: slab along Route 1 + the blocks behind it, ~5500 m2
        name: 'hotel',
        ring: [[38.9868423,-76.9359933],[38.9874622,-76.9355718],[38.9875517,-76.9355124],[38.9872718,-76.9348071],[38.9864671,-76.9352800],[38.9866683,-76.9351631],[38.9867257,-76.9353079],[38.9868004,-76.9355043],[38.9868049,-76.9355192],[38.9868737,-76.9356959],[38.9867746,-76.9357541],[38.9867976,-76.9358128],[38.9867747,-76.9358303]],
        height: 36, wall: '#4b6074',
        roof: { shape: 'flat', parapet: 1.0, rooftopUnits: 4, color: '#8d9296' },
        windows: hotelGlazing },
      { // parking garage (east), ~3400 m2, 8 levels, red brick with open bays
        name: 'garage',
        ring: [[38.9872718,-76.9348071],[38.9871222,-76.9344302],[38.9870870,-76.9344526],[38.9863440,-76.9349264],[38.9864324,-76.9351850],[38.9864671,-76.9352800]],
        height: 23, wall: '#b0543a',
        roof: { shape: 'flat', parapet: 1.1, color: '#9b9993' },
        windows: { type: 'garage', floors: 8, floorHeight: 2.9 } },
    ],
    features: [
      { type: 'band', y: 3.5, height: 7, color: '#a24d37' }, // two-storey brick podium (retail/lobby) under the glass
      { type: 'custom', name: 'hotelFrame' },
      { type: 'sign', edge: 'W', at: 0.15, text: 'THE HOTEL', y: 8.5, font: 'sans', color: '#f2ede2' },
      { type: 'canopy', edge: 'W', at: 0.5, width: 30, depth: 2.5, height: 4.2, color: '#3d4247' },
    ],
    notes: 'Deep brick piers and an open parapet frame the north end of the Route 1 glazing. Hotel and garage levels are estimated from exterior rows and roof shadows.',
  },
  // porte-cochere roof (glass canopy) in front of the hotel lobby on the south side: lifted slab you can walk under
  1184228653: {
    name: 'The Hotel porte-cochere',
    sources: ['https://commons.wikimedia.org/wiki/File:The_Hotel_at_the_University_of_Maryland_02.jpg', OSM(1184228653)],
    wall: '#3a4350', trim: '#3a4350', roofColor: '#c9ced2',
    minHeight: 5.8, height: 6.7,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.1 },
    features: [{ type: 'custom', name: 'posts', inset: 1.2 }],
    notes: 'OSM building:part=roof; thin steel posts at the corners (custom posts).',
  },

  // ── CHP Energy Plant (2003, Trigen; gas combined heat and power, decommissioned 2025): two tall red-brick boxes with
  // a light precast base, tall vertical glazed bays and louvres, and two steel stacks, joined by a lower middle block.
  24941232: {
    name: 'CHP Energy Plant',
    sources: [FAC('001'), OSM(24941232), UMDIO, `${ESRI} (z19 around 38.9859,-76.9356)`],
    wall: '#b05a3e', trim: '#d8d2c4', roofColor: '#6d6f70', base: '#d2cbbb',
    height: 20,
    windows: { type: 'slit', floors: 1, floorHeight: 12, width: 2.6, spacing: 8 },
    roof: { shape: 'flat', parapet: 0.6 },
    parts: [
      { // west box ~450 m2
        name: 'west',
        ring: [[38.9859790,-76.9357040],[38.9859871,-76.9357249],[38.9860262,-76.9357000],[38.9860871,-76.9358578],[38.9858717,-76.9359956],[38.9858017,-76.9358145]],
        height: 20, roof: { shape: 'flat', parapet: 0.6, color: '#7a6a5c' },
        windows: { type: 'slit', floors: 1, floorHeight: 12, width: 1.6, spacing: 6 } },
      { // lower middle block ~490 m2
        name: 'middle',
        ring: [[38.9858893,-76.9354720],[38.9859790,-76.9357040],[38.9858017,-76.9358145],[38.9857120,-76.9355823]],
        height: 11, roof: { shape: 'flat', parapet: 0.5, color: '#55585b' },
        windows: { type: 'none' } },
      { // east (main) box with the stacks ~550 m2
        name: 'east',
        ring: [[38.9856212,-76.9353473],[38.9857803,-76.9352456],[38.9858100,-76.9353224],[38.9858631,-76.9352884],[38.9859243,-76.9354467],[38.9858884,-76.9354696],[38.9858893,-76.9354720],[38.9857120,-76.9355823]],
        height: 24, roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 2, color: '#6d6f70' },
        windows: { type: 'slit', floors: 1, floorHeight: 13, width: 2.8, spacing: 7.5 } },
    ],
    features: [
      { type: 'band', y: 2.6, height: 5.2, color: '#d2cbbb' }, // precast base storey with roll-up doors
      { type: 'custom', name: 'plantStacks' },
    ],
    notes: 'Which box is tallest is judged from aerial shadows + one street photo; stack positions approximate.',
  },

  // ── Turner Hall (1920s dairy; now the Visitor Center + Maryland Dairy): 3-storey red-brick Georgian block with
  // a slate gable roof whose north gable end is a stepped brick parapet with two tall chimney stacks and a big "M",
  // a white pergola/colonnade along the north entrance front, and a one-storey east wing with arched windows.
  23989098: {
    name: 'Turner Hall Visitor Center',
    sources: [FAC('079'), OSM(23989098), UMDIO, `${ESRI} (z20 around 38.9861,-76.9373)`],
    wall: BRICK, trim: TRIM, roofColor: SLATE, base: '#7d3a2a',
    height: 11.5,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.7, width: 1.4, spacing: 3.2 },
    roof: { shape: 'gable', pitch: 35, ridge: 'long', overhang: 0.2 },
    parts: [
      { // main gabled block ~650 m2, ridge NNE-SSW, gable end on the parking-lot (north) side
        name: 'main',
        ring: [[38.9863491,-76.9374071],[38.9863100,-76.9373073],[38.9863295,-76.9372948],[38.9862887,-76.9371906],[38.9860000,-76.9373786],[38.9860429,-76.9374908],[38.9860687,-76.9374745],[38.9860932,-76.9375367],[38.9861503,-76.9375000],[38.9861590,-76.9375224],[38.9862024,-76.9374945],[38.9862090,-76.9375112],[38.9863246,-76.9374369],[38.9863202,-76.9374256]],
        height: 11.5, roof: { shape: 'gable', pitch: 35, ridge: 'long', overhang: 0.2, color: SLATE },
        windows: { type: 'georgian', floors: 3, floorHeight: 3.7, width: 1.4, spacing: 3.2 } },
      { // one-storey east wing ~390 m2: arched windows, white cornice, flat roof
        name: 'east wing',
        ring: [[38.9862887,-76.9371906],[38.9862765,-76.9371594],[38.9862266,-76.9371908],[38.9862210,-76.9371765],[38.9861991,-76.9371903],[38.9861631,-76.9370962],[38.9861103,-76.9371293],[38.9861048,-76.9371149],[38.9860483,-76.9371497],[38.9860147,-76.9371715],[38.9860210,-76.9371879],[38.9859684,-76.9372208],[38.9859852,-76.9372653],[38.9860053,-76.9373172],[38.9859821,-76.9373317],[38.9860000,-76.9373786]],
        height: 5.5, roof: { shape: 'flat', parapet: 0.7, color: '#8b8f93' },
        windows: { type: 'arched', floors: 1, floorHeight: 5, width: 1.6, spacing: 3.6 } },
    ],
    features: [
      { type: 'custom', name: 'turnerGable' },
      { type: 'colonnade', edge: 'N', part: 0, columns: 6, height: 4.2, depth: 4 }, // white pergola entrance
      { type: 'sign', edge: 'N', part: 0, text: 'VISITOR CENTER', y: 4.6, width: 6, font: 'sans' },
      { type: 'band', y: 5.2, height: 0.5, color: TRIM },
    ],
    notes: 'The stepped gable above the visitor approach faces the parking court. Twin shoulders surround the small circular window and pale M. Pergola ends are simplified.',
  },

  // ── Rossborough Inn (1798-1812, Federal style; oldest building on campus): 2.5-storey Flemish-bond brick, black
  // shutters, slate gable roof with pedimented dormers and end chimneys, arched fanlight door on the Route 1 front.
  23988920: {
    name: 'Rossborough Inn',
    sources: [
      FAC('080'),
      'https://commons.wikimedia.org/wiki/File:UMD_Rossborough_Inn.JPG',
      'https://en.wikipedia.org/wiki/Rossborough_Inn',
      OSM(23988920), `${ESRI} (z19 around 38.9853,-76.9376)`,
    ],
    wall: OLDBRICK, trim: TRIM, roofColor: '#55595e', base: '#6e3426',
    height: 7,
    windows: { type: 'georgian', floors: 2, floorHeight: 3.3, width: 1.1, spacing: 2.9, shutters: true },
    roof: { shape: 'gable', pitch: 42, ridge: 'long', overhang: 0.25 },
    parts: [
      { name: 'main house', height: 7.6, ring: [[38.985385,-76.9376695],[38.9853542,-76.9375412],[38.9852339,-76.9375944],[38.9852656,-76.9377192]] },
      { name: 'north wing', height: 4.55, ring: [[38.9854528,-76.937614],[38.9854338,-76.9375389],[38.9853615,-76.937569],[38.9853786,-76.9376452]], windows: { type: 'georgian', floors: 1, shutters: true }, roof: { shape: 'gable', ridge: 'long', pitch: 42 } },
      { name: 'south wing', height: 4.55, ring: [[38.9852629,-76.9377065],[38.9852339,-76.9375944],[38.9851724,-76.937621],[38.9852005,-76.9377319]], windows: { type: 'georgian', floors: 1, shutters: true }, roof: { shape: 'gable', ridge: 'short', pitch: 42 } },
    ],
    features: [
      { type: 'custom', name: 'innGarden' },
      { type: 'entrance', edge: 'E', part: 0, at: 0.5, width: 1.6, height: 3.0, steps: 4 },
      { type: 'dormers', part: 0, edges: ['E','W'], spacing: 5, width: 1.35 },
      { type: 'dormers', part: 1, edges: ['E'], spacing: 3.5, width: 1.1 },
      { type: 'dormers', part: 2, edges: ['E'], spacing: 3.5, width: 1.1 },
      { type: 'chimneys', count: 2, color: '#8a3f2c' },
    ],
    notes: 'The two-storey centre house rises above the one-and-a-half-storey wings. The garden walls curve toward the front walk with a gap opposite the door. Their radii are estimated.',
  },
  1499355407: {
    name: 'Rossborough Inn (west wing)',
    sources: [FAC('080'), OSM(1499355407)],
    wall: OLDBRICK, trim: TRIM, roofColor: '#55595e', base: '#6e3426',
    height: 5,
    windows: { type: 'georgian', floors: 1, floorHeight: 3.3, width: 1.1, spacing: 3, shutters: true },
    roof: { shape: 'gable', pitch: 42, ridge: 'long', overhang: 0.25 },
    features: [{ type: 'dormers', spacing: 4.5, width: 1.2 }, { type: 'chimneys', count: 1 }],
  },

  // ── Service Building (University Police, 1940s): 2-storey red-brick Georgian, low slate hip roof with a flat top,
  // end chimneys, and a tetrastyle pedimented portico (in antis) facing Route 1. "SERVICE BUILDING" on the frieze.
  1499355523: {
    name: 'Service Building',
    sources: [FAC('003'), OSM(1499355523), UMDIO, `${ESRI} (z19 around 38.9861,-76.9362)`],
    wall: '#9c4a35', trim: TRIM, roofColor: '#5a5f66', base: '#7d3a2a',
    height: 8,
    windows: { type: 'georgian', floors: 2, floorHeight: 3.6, width: 1.3, spacing: 3.3 },
    roof: { shape: 'mansard', rise: 2.2 },
    features: [
      { type: 'portico', edge: 'W', at: 0.5, columns: 4, width: 11, depth: 3, order: 'doric', pediment: true, steps: 2 },
      { type: 'chimneys', count: 2 },
    ],
    notes: 'Low hip roof with flat top modelled as a mansard; portico is really recessed between the wall ends.',
  },

  // ── WeWork (former Plant Operations shops, building 006, rebuilt 2018 in the Discovery District): 2-storey red brick,
  // flat roof, large dark-framed windows, glass ground-floor entrances, a 2-storey glazed bay, rooftop units.
  25725637: {
    name: 'WeWork',
    sources: [FAC('006'), OSM(25725637), UMDIO],
    wall: '#a04a34', trim: '#2b2b2b', roofColor: '#6e7174', base: '#8a3d2c',
    height: 8.9,
    windows: { type: 'storefront', floors: 2, floorHeight: 4.2, width: 2.2, spacing: 4.6, frame: '#2b2b2b' },
    roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 4 },
    features: [
      { type: 'sign', edge: 'N', at: 0.2, text: 'wework', y: 5.4, font: 'sans', color: '#f2ede2' },
      { type: 'glassBox', edge: 'S', at: 0.55, width: 5, depth: 0.6, height: 8.4 },
      { type: 'canopy', edge: 'N', at: 0.45, width: 4, depth: 1.6, height: 3.4, color: '#d9d6cf' },
    ],
  },

  // ── Building 011 (Hall CP restaurant/beer garden, in the former Motor Transportation Facility): 1-storey, white-grey
  // stucco/panel box with flat roof, dark storefronts screened by vertical cedar slats, beer garden alongside.
  24941329: {
    name: 'Building 011 (Hall CP)',
    sources: [FAC('011'), OSM(24941329), UMDIO],
    wall: '#d9d9d5', trim: '#2b2b2b', roofColor: '#bdbdb8', base: '#c2c2bd',
    height: 5.2,
    windows: { type: 'storefront', floors: 1, floorHeight: 4.5, width: 2.4, spacing: 7, frame: '#2b2b2b' },
    roof: { shape: 'flat', parapet: 0.4, rooftopUnits: 2 },
    features: [{ type: 'sign', edge: 'W', at: 0.6, text: 'hall', y: 4.0, font: 'sans', color: '#2a2623' }],
    notes: 'Entrance side uncertain; the wood screen walls are not modelled.',
  },

  // ── Fraternity Row ──
  23988562: FRAT('Kappa Alpha Fraternity House', 23988562, '126', 'facing:433.7,162.1', 0.5, { footprint: [[38.9846271,-76.9366849],[38.9846778,-76.9367762],[38.9847049,-76.9368235],[38.9847935,-76.9367392],[38.9846796,-76.9365427],[38.9845937,-76.9366248]] }),
  23988121: FRAT('Phi Sigma Kappa Fraternity House', 23988121, '127', 'facing:489.5,172.3', 0.5, { footprint: [[38.9845955,-76.9361394],[38.9845955,-76.9362677],[38.9845946,-76.9363116],[38.9846877,-76.9363116],[38.9846886,-76.9360885],[38.9845955,-76.9360885]] }),
  23988113: FRAT('Tau Kappa Epsilon Fraternity House', 23988113, '128', 'facing:538.3,172.9', 0.5, { footprint: [[38.9845873,-76.9355766],[38.9845873,-76.9357014],[38.9845873,-76.9357499],[38.9846877,-76.9357499],[38.9846877,-76.9355292],[38.9845873,-76.9355292]] }),
  23988166: FRAT('Alpha Epsilon Pi Fraternity House', 23988166, '129', 'S', 0.5),
  23988082: FRAT('Phi Kappa Tau Fraternity House', 23988082, '130', 'facing:617.4,176.2', 0.5, { footprint: [[38.9845186,-76.9345503],[38.9845312,-76.9345977],[38.9845647,-76.9347133],[38.9845774,-76.9347606],[38.9846714,-76.934719],[38.9846154,-76.9345087]] }),
  23988058: FRAT('Beta Theta Pi Fraternity House', 23988058, '131', 'facing:644,198.5', 0.5, { footprint: [[38.9842464,-76.9342105],[38.9843178,-76.9342718],[38.9843621,-76.9343088],[38.9844173,-76.9341955],[38.9842636,-76.9340707],[38.9842102,-76.9341805]] }),

  // ── Leonardtown apartments (1982, Facilities): 3-storey red-brown brick walk-ups with recessed balconies (white rails)
  // in a saw-tooth plan, low dark-brown roofs behind white soffit (not mansards; r3 dossier 23988742).
  23988742: { name: 'Leonardtown Housing12', sources: [FAC('244'), OSM(23988742), UMDIO], wall: '#a85f48', trim: '#6b5a4e', roofColor: '#6a5b47', height: 9.3,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.1, width: 1.0, spacing: 3.4, frame: '#3a302c' }, roof: { shape: 'gable', pitch: 14, overhang: 0.5 },
    features: [{ type: 'balconies', edges: ['facing:718,143', 'facing:722,125', 'facing:679,118', 'facing:677,136'], floors: 3, spacing: 4 }],
    notes: 'Dossier 23988742: brick 1982, saw-tooth OSM ring kept; balconies on the W stair face (photo 244) only, other blocks not mapped. Roof ridge too irregular for a true gable so the renderer insets a hip.' },
  23988743: { name: 'Leonardtown Housing6', sources: [FAC('245'), OSM(23988743), UMDIO], wall: '#a85f48', trim: '#6b5a4e', roofColor: '#6a5b47', height: 9.3,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.1, width: 1.0, spacing: 3.4, frame: '#3a302c' }, roof: { shape: 'gable', pitch: 14, overhang: 0.5 },
    features: [{ type: 'balconies', edges: ['facing:738,132', 'facing:752,142', 'facing:726,177', 'facing:712,166'], floors: 3, spacing: 4 }], },
  23988744: { name: 'Leonardtown Housing5', sources: [FAC('246'), OSM(23988744), UMDIO], wall: '#a85f48', trim: '#6b5a4e', roofColor: '#6a5b47', height: 9.3,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.1, width: 1.0, spacing: 3.4, frame: '#3a302c' }, roof: { shape: 'gable', pitch: 14, overhang: 0.5 },
    features: [{ type: 'balconies', edges: ['facing:735,170', 'facing:741,187', 'facing:701,202', 'facing:695,185'], floors: 3, spacing: 4 }], },
  23988745: { name: 'Leonardtown Housing4', sources: [FAC('247'), OSM(23988745), UMDIO], wall: '#a85f48', trim: '#6b5a4e', roofColor: '#6a5b47', height: 9.3,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.1, width: 1.0, spacing: 3.4, frame: '#3a302c' }, roof: { shape: 'gable', pitch: 14, overhang: 0.5 },
    features: [{ type: 'balconies', edges: ['facing:780,199', 'facing:776,181', 'facing:734,189', 'facing:737,207'], floors: 3, spacing: 4 }] },

  // ── CHP plant vicinity shop buildings ──
  1499355428: {
    name: 'Shop block north of CHP plant',
    sources: [
      'https://www.openstreetmap.org/way/1499355428',
      'Esri World Imagery z19',
    ],
    wall: '#c8bfae', roofColor: '#85878a',
    height: 6.3,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.4, color: '#85878a' },
    notes: 'Round 3 simple spec from 1499355428.md; render pending. Long flat-roof shop building with buff precast walls, roll-up doors on the NE side.',
  },

  1499355431: {
    name: 'Low annex NW of shop block',
    sources: [
      'https://www.openstreetmap.org/way/1499355431',
      'Esri World Imagery z19',
    ],
    wall: '#c8bfae', roofColor: '#85878a',
    height: 5.7,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.4, color: '#85878a' },
    notes: 'Round 3 simple spec from 1499355431.md; render pending. Lower annex adjoining 1499355428, same buff and grey roof finish.',
  },

  1499355432: {
    name: 'Small block between Service Building and shops',
    sources: [
      'https://www.openstreetmap.org/way/1499355432',
      'Esri World Imagery z19',
    ],
    wall: '#b9a58a', roofColor: '#6f7275',
    height: 7.1,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.3, color: '#6f7275' },
    notes: 'Round 3 simple spec from 1499355432.md; render pending. Small intermediate block between the shop complex and Service Building.',
  },

  // ── small service structures ──
  25726010: {
    name: 'Motorcycle Storage Building',
    sources: [FAC('020'), OSM(25726010)],
    wall: '#9ea3a6', trim: '#d9dcde', roofColor: '#8e9396', height: 3.2,
    windows: { type: 'none' },
    roof: { shape: 'gable', pitch: 20, ridge: 'long', overhang: 0.2 },
    notes: 'Corrugated galvanised steel shed with one roll-up door.',
  },
};
