// Building specs for the north-campus-east zone. Format: docs/buildings/SPEC.md
// Research notes: docs/buildings/research/north-campus-east.md
// Also covers the North Campus dorms just west of the zone line that the task assigned here (La Plata Hall etc.).
import { unproj } from '../../data.js';
import { HERITAGE } from '../../grades.js';
const campusRing = points => points.map(([x, z]) => unproj(x, z));

// Inner ring of OSM relation 2909990, in campus metres. The four wings
// and their courtyard-facing window panels share these vertices.
const physicsCourt = [[20.4,-556],[17.4,-554.3],[16.3,-552.3],[15.7,-547],[16.7,-541.4],
  [19.7,-535.7],[23.8,-533.3],[27.5,-533.4],[30.2,-535.9],[30.9,-537.8],[31.6,-541.5],
  [31.1,-546.1],[29,-550.9],[26.5,-554.1],[23.7,-555.9]];

// Heritage Community (2021-22, Ayers Saint Gross / Holder): shared palette
const HC_WHITE = '#ecebe5';   // off-white fibre-cement / metal panel cladding
const HC_DARK = '#33373c';    // charcoal window frames, fascias, canopies
const HC_BRICK = '#9a4a36';   // red-brown brick base course on the ground floor
const ASG = 'https://ayerssaintgross.com/work/project/university-of-maryland-college-park-residence-halls';

// 1960s North Campus brick dorms
const BRICK = '#a5583f';
const LIME = '#d6cfc0';
const TRIM = '#efe6d6';
const yahentamitsiRoof = campusRing([[-267,-517],[-267,-573.1],[-261.4,-573.1],[-261.4,-605.8],
  [-226.2,-605.8],[-226.2,-603.4],[-216.8,-603.4],[-216.8,-589.9],[-205.3,-589.9],
  [-205.3,-563.2],[-231.5,-563.2],[-231.5,-545.4],[-206.9,-545.4],[-206.9,-517]]);

export default {
  // ---------------------------------------------------------------- Heritage Community
  981881553: {
    name: 'Yahentamitsi Dining Hall',
    sources: [
      'https://www.openstreetmap.org/way/981881553',
      'https://today.umd.edu/a-new-recipe-for-success',
      'https://today.umd.edu/umd-honors-piscataway-heritage-at-yahentamitsi-dining-hall-dedication',
      'https://dining.umd.edu/sites/default/files/styles/optimized/public/2022-08/IMG-3834_0.jpeg?itok=rHfagtGo',
      'https://ayerssaintgross.com/work/project/yahentamitsi-dining-hall/',
      'https://today.umd.edu/what-you-need-to-know-in-fall-2022-dining-services',
      ASG,
    ],
    // Two-storey glass pavilion under a heavy charcoal roof slab. Lower floor (Honors Commons, servery) opens to
    // Stadium Drive. The upper dining entrance is in the recessed brick porch off the Heritage plaza.
    wall: HC_DARK, trim: HC_DARK, roofColor: '#d9d9d6',
    // the facade starts at Stadium Drive (lowest ground, 3.8 m) so the lower storey there is glass too; on the plaza
    // (north) side the terrain covers it and only the upper storey shows. Eave stays at 16.0 m (old base 6.8 + 9.2).
    baseLevel: 'lowest',
    height: 12.2,
    windows: { type: 'curtain', floors: 2, floorHeight: 4.6, width: 0.96, spacing: 1.05, glass: '#6f8d95', frame: '#9aa3a8' },
    roof: { shape: 'flat', parapet: 0 },
    parts: [
      // The west entrance notch is kept at the surveyed wall line. The glass on the
      // street recedes under the roof, and at the southwest corner under the balcony.
      { ring: campusRing([[-262,-528],[-267,-528],[-267,-573.1],[-261.4,-573.1],[-261.4,-605.8],
        [-226.2,-605.8],[-226.2,-603.4],[-216.8,-603.4],[-216.8,-563.2],[-231.5,-563.2],
        [-231.5,-545.4],[-209.4,-545.4],[-209.4,-519.5],[-262,-519.5]]), height: 11.05 },
      { ring: campusRing([[-216.8,-589.9],[-205.3,-589.9],[-205.3,-563.2],[-216.8,-563.2]]),
        height: 11.05, base: HC_BRICK, windows: { type: 'slit', floors: 2, floorHeight: 4.6, width: 0.55, spacing: 3.5 } },
      { ring: yahentamitsiRoof, minHeight: 10.95, height: 12.2, windows: { type: 'none' },
        roof: { shape: 'flat', parapet: 0.18, rooftopUnits: 4 } },
      // The exposed floor slab outside the recessed southwest glazing.
      { ring: campusRing([[-267,-528],[-262,-528],[-262,-519.5],[-253,-519.5],[-253,-517],[-267,-517]]),
        minHeight: 4.2, height: 4.65, windows: { type: 'none' }, roof: { shape: 'flat', parapet: 0 } },
    ],
    features: [
      { type: 'band', parts: [0], y: 4.6, height: 0.42, color: '#2f3337' },
      { type: 'entrance', part: 0, edge: 'S', at: 0.25, width: 6, height: 4.2, canopy: true, ground: true, color: HC_DARK },
      // Enter the short return in the plaza-side notch. The long brick face carries the letters.
      { type: 'entrance', edge: 'facing:-264.2,-574', width: 3.8, height: 3.4, floorY: HERITAGE.U, color: HC_DARK },
      { type: 'custom', name: 'yahentamitsiPorch' },
      // a second upper door in the west wall, right at the head of the big stair up from Stadium Drive
      { type: 'entrance', edge: 'facing:-272,-569', at: 0.068, width: 3.4, height: 3.2, floorY: HERITAGE.U, canopy: true, color: HC_DARK },
      // the stair between the dining hall and Johnson-Whittle: the walk between them is at Stadium Drive level (regraded
      // in src/grades.js) and one standard flight at its north end (OSM steps 1056440490) climbs to the plaza, between
      // brick retaining blocks. Rise = plaza 7.05 - walk 4.15; landing runs to the first terrain grid row.
      { type: 'stairs', from: [-273.6, -561.6], to: [-273.6, -567], width: 5, rise: 2.9, landing: 4.3 },
      { type: 'custom', name: 'heritageStair' },
    ],
    notes: 'South glazing sits under the measured roof outline. The southwest balcony setback and service-wing slit spacing are simplified from exterior evidence. The east elevation still needs a ground photo.',
  },

  964453319: {
    name: 'Pyon-Chen Hall',
    sources: [
      'https://www.openstreetmap.org/way/964453319',
      'https://www.openstreetmap.org/way/981881555',
      'https://reslife.umd.edu/explore-halls/residence-halls/heritage-community',
      'https://today.umd.edu/peek-inside-pyon-chen-hall-f6cfd131-39ef-460e-87dc-02bbd5a81ca0',
      'https://today.umd.edu/a-groundbreaking-naming',
      ASG,
    ],
    // Six-storey U opening south onto the Heritage plaza; the north bar faces La Plata Beach. Off-white panels with
    // recessed grey strips, tall dark-framed windows in pairs, glazed corner bays, a glass ground floor on a
    // brick base, and the covered archway through the north bar from the plaza to La Plata Beach.
    wall: HC_WHITE, trim: HC_DARK, roofColor: '#d6d6d2', base: HC_BRICK,
    height: 21.4,
    windows: { type: 'georgian', floors: 6, floorHeight: 3.4, width: 0.9, spacing: 3.1, frame: HC_DARK, groundFloor: 'storefront' },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 3, color: '#d6d6d2' },
    features: [
      // walk-through passage under the north bar: courtyard (z -652.7) -> La Plata Beach (z -666.5), OSM way 981881555
      { type: 'archway', from: [-271.6, -648], to: [-271.8, -670], width: 7, height: 4.6, arched: false }, // clean flat-topped opening, flush with the facade
      // the opening is cut flush into the facade (user feedback): no canopy posts, no glazing box or frame around it
      { type: 'sign', edge: 'facing:-271.6,-630', at: 0.9, text: 'Pyon-Chen Hall', y: 5.4, width: 5 },
      { type: 'band', y: 4.85, height: 0.35, color: '#b9bab6' },                                       // just above the 4.6 m opening
      // entrance at the south end of the west leg, onto the plaza
      { type: 'entrance', edge: 'facing:-306,-600', at: 0.5, width: 4, height: 3.6, canopy: true, steps: 2, color: HC_DARK },
      // steps from the beach side of the north bar down to La Plata Beach (OSM way 623184244)
      { type: 'stairs', from: [-290.3, -682], to: [-290.3, -668.5], width: 4, rise: 1.2, landing: 1.5 },
    ],
    notes: 'Archway position from OSM building_passage way 981881555 and the reslife photo (dark canopy with "Pyon-Chen Hall" lettering). Arch about 7 m wide, one tall storey high. Edge "facing:" picks the courtyard face of the north bar; at=0.9 assumes the segment runs x -295 (left) to -269 (right).',
  },

  964453320: {
    name: 'Johnson-Whittle Hall',
    sources: [
      'https://www.openstreetmap.org/way/964453320',
      'https://reslife.umd.edu/explore-halls/residence-halls/heritage-community',
      'https://today.umd.edu/trailblazers-honored-at-dedication-of-johnson-whittle-hall',
      ASG,
    ],
    // Six-storey L (long wing N-S along the west, short wing E-W toward Stadium Drive). Same cladding as Pyon-Chen.
    wall: HC_WHITE, trim: HC_DARK, roofColor: '#d6d6d2', base: HC_BRICK,
    height: 21.4,
    windows: { type: 'georgian', floors: 6, floorHeight: 3.4, width: 0.9, spacing: 3.1, frame: HC_DARK, groundFloor: 'storefront' },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 3, color: '#d6d6d2' },
    features: [
      { type: 'band', y: 4.6, height: 0.35, color: '#b9bab6' },
      // main entrance in the inner corner facing the plaza / grand stair, under the lettered canopy
      { type: 'canopy', edge: 'facing:-280,-590', at: 0.5, width: 12, depth: 4, height: 4.6, color: HC_DARK },
      { type: 'sign', edge: 'facing:-280,-590', at: 0.5, text: 'JOHNSON-WHITTLE HALL', y: 5.3, width: 11 },
      { type: 'entrance', edge: 'facing:-280,-590', at: 0.5, width: 5, height: 3.8, ground: true, color: HC_DARK },
      // Stadium Drive (south) end and east-side entrances: all at ground level (no steps up to Johnson-Whittle)
      { type: 'entrance', edge: 'facing:-291.9,-510', at: 0.5, width: 3.5, height: 3.4, canopy: true, ground: true, color: HC_DARK }, // south tip (OSM door -291,-523)
      { type: 'entrance', edge: 'facing:-270,-540', at: 0.4, width: 3.5, height: 3.4, canopy: true, ground: true, color: HC_DARK },
      { type: 'entrance', edge: 'W', at: 0.2, width: 3.5, height: 3.4, canopy: true, ground: true, color: HC_DARK },
    ],
    notes: 'OSM has no height/levels; six storeys per UMD (2022). Main canopy position (inner corner of the L facing the plaza stair) inferred from OSM entrance node at (-295,-563) and the reslife photo.',
  },

  // ---------------------------------------------------------------- La Plata Beach and La Plata Hall
  23543912: {
    name: 'La Plata Hall',
    sources: [
      'https://www.openstreetmap.org/way/23543912',
      'https://reslife.umd.edu/explore-halls/residence-halls/ellicott-community',
    ],
    // 1960s high-rise: red brick slab, white 6-over-6 windows, one-storey limestone-clad ground floor, entrance
    // pavilions on east (beach) and west faces with stairs.
    wall: BRICK, trim: TRIM, roofColor: '#55595e', base: '#7d3a2a',
    height: 32.5,
    windows: { type: 'georgian', floors: 10, floorHeight: 3.05, width: 1.1, spacing: 3.0 },
    roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 2 },
    features: [
      // limestone only on the two entrance pavilions; the rest of the base is brick
      { type: 'custom', name: 'limePavilion', edge: 'E', at: 0.5, width: 12, depth: 2.5, height: 4.0, doors: [0], steps: 8 },
      { type: 'custom', name: 'limePavilion', edge: 'W', at: 0.5, width: 12, depth: 2.5, height: 4.0, doors: [0], steps: 4 },
      { type: 'sign', edge: 'E', at: 0.7, text: 'LAPLATA HALL', y: 3.0, width: 6 },
    ],
    notes: 'Named "LaPlata Hall" in OSM (zone north-campus-west in inventory, specced here per task). East face looks onto La Plata Beach; OSM steps ways 695521146/7 lead down from the east entrances.',
  },

  // ---------------------------------------------------------------- Ellicott and Denton communities (high-rises)
  // Inventory zone north-campus-west; specced here because the task assigned the North Campus dorms to this file.
  23502767: {
    name: 'Ellicott Hall',
    sources: ['https://www.openstreetmap.org/way/23502767', 'https://reslife.umd.edu/explore-halls/residence-halls/ellicott-community'],
    wall: BRICK, trim: TRIM, roofColor: '#55595e', base: '#7d3a2a',
    height: 29,
    windows: { type: 'georgian', floors: 9, floorHeight: 3.1, width: 1.1, spacing: 3.0 },
    roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 2 },
    features: [
      // limestone only on the south entrance pavilion (two pedimented doors); the base elsewhere is brick
      { type: 'custom', name: 'limePavilion', edge: 'S', at: 0.5, width: 14, depth: 2.5, height: 4.2, doors: [-3.5, 3.5], steps: 3 },
      { type: 'entrance', edge: 'N', at: 0.5, width: 4, height: 3.2, steps: 2, color: LIME },
      { type: 'sign', edge: 'S', at: 0.5, text: 'ELLICOTT HALL', y: 3.0, width: 6 },
    ],
    notes: 'E-W slab, sister of La Plata and Hagerstown (late 1960s). Floor count from photos (OSM says 9 levels).',
  },
  23502732: {
    name: 'Hagerstown Hall',
    sources: ['https://www.openstreetmap.org/way/23502732', 'https://reslife.umd.edu/explore-halls/residence-halls/ellicott-community'],
    wall: BRICK, trim: TRIM, roofColor: '#55595e', base: '#7d3a2a',
    height: 25.5,
    windows: { type: 'georgian', floors: 8, floorHeight: 3.1, width: 1.1, spacing: 3.0 },
    roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 2 },
    features: [
      // east-face limestone pavilion with two pedimented doors, each up a long brick-walled stair
      { type: 'custom', name: 'limePavilion', edge: 'E', at: 0.52, width: 16, depth: 2.5, height: 4.0, doors: [-5, 5], steps: 12 },
      { type: 'sign', edge: 'E', at: 0.52, text: 'HAGERSTOWN HALL', y: 3.0, width: 7 },
    ],
    notes: 'OSM levels=6 is wrong: the photo shows a limestone ground floor and 9+ brick floors, same design as La Plata.',
  },
  23545038: {
    name: 'Denton Hall',
    sources: ['https://www.openstreetmap.org/way/23545038', 'https://reslife.umd.edu/explore-halls/residence-halls/denton-community'],
    wall: BRICK, trim: TRIM, roofColor: '#55595e', base: '#7d3a2a',
    height: 29.5,
    windows: { type: 'georgian', floors: 9, floorHeight: 3.1, width: 1.1, spacing: 3.0, groundFloor: 'arched' },
    roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 1 },
    features: [
      // one-storey solid limestone entrance pavilion (16 m, arched windows), pedimented doors at its two ends
      { type: 'custom', name: 'limePavilion', edge: 'S', at: 0.5, width: 16, depth: 3, height: 4.2, doors: [-6.2, 6.2], steps: 5 },
      { type: 'quoins', color: '#b5654a' },
    ],
    notes: 'glassBox stands in for the limestone entrance pavilion (ideally solid limestone #d6cfc0 with arched windows).',
  },
  23502736: {
    name: 'Elkton Hall',
    sources: ['https://www.openstreetmap.org/way/23502736', 'https://reslife.umd.edu/explore-halls/residence-halls/denton-community'],
    wall: BRICK, trim: TRIM, roofColor: '#55595e', base: '#7d3a2a',
    height: 26.5,
    windows: { type: 'georgian', floors: 8, floorHeight: 3.1, width: 1.1, spacing: 3.0, groundFloor: 'arched' },
    roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 1 },
    features: [
      // limestone pavilion at the centre of the east face (brick base elsewhere)
      { type: 'custom', name: 'limePavilion', edge: 'E', at: 0.5, width: 11, depth: 2.2, height: 4.2, doors: [0], steps: 3 },
      { type: 'sign', edge: 'E', at: 0.5, text: 'ELKTON HALL', y: 4.6, width: 5 },
    ],
    notes: 'Tall round-arched ground-floor windows with limestone surrounds; entrance side assumed east (toward Denton/Easton walk).',
  },
  23545068: {
    name: 'Easton Hall',
    sources: ['https://www.openstreetmap.org/way/23545068', 'https://reslife.umd.edu/explore-halls/residence-halls/denton-community'],
    wall: BRICK, trim: TRIM, roofColor: '#55595e', base: '#7d3a2a',
    height: 29.5,
    windows: { type: 'georgian', floors: 9, floorHeight: 3.1, width: 1.1, spacing: 3.0 },
    roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 1 },
    features: [
      // limestone entrance pavilion (about 15 m, three white doors) on the SE face; brick ground floor elsewhere
      { type: 'custom', name: 'limePavilion', edge: 'E', at: 0.6, width: 15, depth: 2.5, height: 4.0, doors: [-5, 0, 5], steps: 4 },
      { type: 'sign', edge: 'E', at: 0.6, text: 'EASTON HALL', y: 4.5, width: 5 },
    ],
    notes: 'Limestone ground-floor band with a small pedimented door; reached by brick-walled ramps/steps.',
  },
  120379719: {
    name: 'Oakland Hall',
    sources: ['https://www.openstreetmap.org/way/120379719', 'https://reslife.umd.edu/explore-halls/residence-halls/oakland-community'],
    // 2011: brick upper floors over a two-storey cream precast base, a cream precast + glass entrance tower,
    // glazed corner bays and a metal-clad penthouse.
    wall: '#a4573c', trim: '#e9e3d4', roofColor: '#9a9ea3', base: '#cfc8b6',
    height: 31,
    windows: { type: 'georgian', floors: 9, floorHeight: 3.2, width: 1.2, spacing: 3.0, frame: '#e9e3d4' },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 2 },
    features: [
      { type: 'band', y: 0, height: 7.0, color: '#ddd5c3' },
      // entrance tower in the inner corner of the two wings (reflex vertex 4 of the ring), only ~1.5 m above the parapet
      { type: 'custom', name: 'oaklandTower', at: [-674.45, -873.67], bearing: 164, height: 32.6 },
    ],
    notes: 'Newest of the North Campus dorms (2011). Tower moved to the inner corner of the wings (P4 fix); outer elevations unphotographed.',
  },

  // ---------------------------------------------------------------- Cambridge Community
  23543927: {
    name: 'Cumberland Hall',
    sources: ['https://www.openstreetmap.org/way/23543927', 'https://reslife.umd.edu/explore-halls/residence-halls/cambridge-community'],
    wall: BRICK, trim: TRIM, roofColor: '#55595e', base: '#7d3a2a',
    height: 25.5,
    windows: { type: 'georgian', floors: 8, floorHeight: 3.05, width: 1.1, spacing: 3.0 },
    roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 2 },
    features: [
      { type: 'band', y: 24.3, height: 0.5, color: TRIM },
      // small limestone portico (paired columns, flat entablature) up a flight of steps
      { type: 'portico', edge: 'W', at: 0.45, columns: 4, width: 6, depth: 3, height: 4.2, order: 'ionic', pediment: false, steps: 6 },
      { type: 'portico', edge: 'E', at: 0.45, columns: 4, width: 6, depth: 3, height: 4.2, order: 'ionic', pediment: false, steps: 4 },
      { type: 'entrance', edge: 'W', at: 0.15, width: 2.4, height: 3, steps: 3 },
      { type: 'entrance', edge: 'W', at: 0.85, width: 2.4, height: 3, steps: 3 },
    ],
    notes: 'N-S slab beside Farm Drive. OSM entrances on both long faces; portico on the west (Farm Drive) face per photo, east one assumed.',
  },
  23543957: {
    name: 'Centreville Hall',
    sources: ['https://www.openstreetmap.org/way/23543957', 'https://reslife.umd.edu/explore-halls/residence-halls/cambridge-community'],
    wall: BRICK, trim: TRIM, roofColor: '#55595e', base: '#7d3a2a',
    height: 28.5,
    windows: { type: 'georgian', floors: 9, floorHeight: 3.05, width: 1.1, spacing: 3.0 },
    roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 2 },
    features: [
      { type: 'band', y: 27.3, height: 0.5, color: TRIM },
      { type: 'portico', edge: 'W', at: 0.5, columns: 4, width: 6, depth: 3, height: 4.2, order: 'ionic', pediment: false, steps: 5 },
      { type: 'entrance', edge: 'E', at: 0.5, width: 2.6, height: 3, steps: 3 },
    ],
    notes: 'Same family as Cumberland; a small mechanical penthouse with an antenna on the roof.',
  },
  23543940: {
    name: 'Cambridge Hall',
    sources: ['https://www.openstreetmap.org/way/23543940', 'https://reslife.umd.edu/explore-halls/residence-halls/cambridge-community'],
    wall: BRICK, trim: TRIM, roofColor: '#55595e', base: '#7d3a2a',
    height: 14.5,
    windows: { type: 'georgian', floors: 4, floorHeight: 3.3, width: 1.1, spacing: 3.0 },
    roof: { shape: 'flat', parapet: 0.8 },
    features: [
      { type: 'band', y: 13.4, height: 0.6, color: TRIM },
      // full-height colonnaded portico with a flat entablature lettered CAMBRIDGE HALL, facing the road (south)
      { type: 'portico', edge: 'S', at: 0.5, columns: 6, width: 16, depth: 4, height: 11.5, order: 'doric', pediment: false, steps: 4 },
      { type: 'sign', edge: 'S', at: 0.5, text: 'CAMBRIDGE HALL', y: 11.8, width: 9 },
      { type: 'entrance', edge: 'N', at: 0.5, width: 3, height: 3, steps: 3 },
    ],
    notes: 'Portico position from the bump in the aerial at the middle of the south face.',
  },
  23543980: {
    name: 'Chestertown Hall',
    sources: ['https://www.openstreetmap.org/way/23543980', 'https://reslife.umd.edu/explore-halls/residence-halls/cambridge-community'],
    wall: BRICK, trim: TRIM, roofColor: '#55595e', base: '#7d3a2a',
    height: 16,
    windows: { type: 'georgian', floors: 5, floorHeight: 3.05, width: 1.2, spacing: 3.2 },
    roof: { shape: 'flat', parapet: 0.6 },
    features: [
      { type: 'entrance', edge: 'S', at: 0.5, width: 3, height: 3.2, steps: 2, color: TRIM },
      { type: 'entrance', edge: 'S', at: 0.85, width: 2, height: 2.8, steps: 1, color: TRIM },
    ],
  },
  23543989: {
    name: 'Bel Air Hall',
    sources: ['https://www.openstreetmap.org/way/23543989', 'https://reslife.umd.edu/explore-halls/residence-halls/cambridge-community'],
    wall: BRICK, trim: TRIM, roofColor: '#55595e', base: '#7d3a2a',
    height: 16,
    windows: { type: 'georgian', floors: 5, floorHeight: 3.05, width: 1.2, spacing: 3.2 },
    roof: { shape: 'flat', parapet: 0.6 },
    features: [
      { type: 'entrance', edge: 'S', at: 0.5, width: 3, height: 3.2, steps: 2, color: TRIM },
    ],
  },
  23547135: {
    name: 'Cambridge Community Center',
    sources: ['https://www.openstreetmap.org/way/23547135',
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/097.jpg'],
    wall: '#8b4a36', trim: '#f2efe8', roofColor: '#55595e', base: '#7d3a2a',
    height: 7.4,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.4 },
    parts: [
      { ring: campusRing([[-130,-706.3],[-75.5,-706.1],[-75.5,-679.5],[-89.5,-679.6],
        [-89.6,-668.5],[-116.4,-668.5],[-116.4,-679.7],[-130,-679.7]]), height: 7.4 },
      { ring: campusRing([[-135.3,-706.3],[-130,-706.3],[-130,-679.7],[-135.35,-679.75],
        [-135.33,-685.18],[-139.75,-685.19],[-139.96,-686.03],[-139.96,-700.33],[-135.36,-700.32]]),
        height: 4.9 },
      { ring: campusRing([[-75.5,-706.1],[-66.1,-706.07],[-66.12,-700.24],[-64.8,-700.24],
        [-64.81,-686.1],[-70.47,-686.1],[-70.49,-679.52],[-75.5,-679.5]]), height: 4.9 },
      { ring: campusRing([[-116.4,-668.5],[-89.6,-668.5],[-89.57,-660.97],[-95.63,-660.99],
        [-95.65,-656.57],[-110.84,-656.61],[-110.82,-660.62],[-116.43,-660.64]]), height: 4.5 },
      { ring: campusRing([[-140.96,-696.86],[-139.8,-696.86],[-139.8,-689.13],[-140.98,-689.13]]),
        height: 3.7, wall: '#f2efe8',
        windows: { type: 'curtain', floors: 1, floorHeight: 3.35, width: 1.12, spacing: 1.24, glass: '#9fb5bd' } },
    ],
    features: [
      { type: 'custom', name: 'cambridgeEntry' },
      { type: 'colonnade', part: 1, edge: 'facing:-154,-693', width: 14, depth: 2.3, height: 3.65,
        columns: 4, order: 'square', color: '#f2efe8' },
      { type: 'entrance', part: 1, edge: 'facing:-154,-693', at: 0.13, width: 1.8, height: 2.5, ground: true },
      { type: 'entrance', part: 1, edge: 'facing:-154,-693', at: 0.87, width: 2, height: 2.5, ground: true },
      { type: 'entrance', part: 3, edge: 'S', width: 3.5, height: 2.8, ground: true },
      { type: 'sign', part: 1, edge: 'facing:-154,-693', text: 'CAMBRIDGE COMMUNITY CENTER',
        y: 3.91, width: 8, offset: 2.46, color: '#35302b' },
      { type: 'chimneys', part: 0, count: 2 },
    ],
    notes: 'The west portico is aligned to the paired projections and paved terrace in the aerial. Low entry wings surround a taller flat-roofed core. Rear heights and the rooftop light well need a survey.',
  },

  // ---------------------------------------------------------------- Stadium Drive / Regents Drive academic
  23544006: {
    name: 'Jull Hall',
    sources: ['https://www.openstreetmap.org/way/23544006', 'https://facilities.umd.edu/sites/default/files/UMDBuildings/227.jpg'],
    wall: BRICK, trim: TRIM, roofColor: '#4e5560', base: '#7d3a2a',
    height: 8,
    windows: { type: 'georgian', floors: 2, floorHeight: 3.6, width: 1.2, spacing: 3.2 },
    roof: { shape: 'gable', pitch: 38, ridge: 'long', overhang: 0.3 },
    features: [
      { type: 'dormers', edges: ['N', 'S'], spacing: 4, width: 1.6 },
      { type: 'chimneys', count: 2 },
      { type: 'portico', edge: 'facing:-152,-515', columns: 4, width: 8, depth: 2.1, height: 6.6, order: 'doric', pediment: true, steps: 3, color: '#f1ede5' },
      { type: 'sign', edge: 'facing:-152,-515', text: 'JULL HALL', y: 7.45, width: 3.5, offset: 2.4 },
    ],
    notes: 'The white pedimented portico rises nearly to the eaves on the central south projection. The masonry wings have separate sash windows.',
  },
  23579495: {
    name: 'Atlantic Building',
    sources: ['https://www.openstreetmap.org/way/23579495', 'https://facilities.umd.edu/sites/default/files/UMDBuildings/224.jpg',
      'https://mariajmolina.github.io/IMG_fun2025.jpg'],
    // former Computer and Space Sciences Building: 1960s-80s brick, mostly four storeys, flat roofs
    wall: '#9a4a35', trim: '#d4ccba', roofColor: '#6e7277', base: '#b8aea0',
    height: 16.5,
    windows: { type: 'georgian', floors: 4, floorHeight: 3.8, width: 2.6, spacing: 4.5, frame: '#f0eee6', glass: '#8fb5ae' },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 4 },
    parts: [
      { height: 16.5, ring: campusRing([[-24,-583],[1,-583],[1,-521],[-24,-521],[-24,-523],[-49,-523],[-49,-521],[-74,-521],[-74,-555],[-84,-555],[-84,-560],[-74,-560],[-74,-579],[-49,-579],[-48,-544],[-40,-544],[-40,-551],[-32,-551],[-32,-544],[-24,-544],[-24,-568]]) },
      // The west plaza is 3.3 m above the baked base, with a further 0.9 m to the landing.
      { height: 19.3, minHeight: 8.1, ring: campusRing([[-122,-582],[-84,-582],[-84,-555],[-122,-555]]),
        windows: { type: 'georgian', floors: 4, floorHeight: 3.75, width: 2.6, spacing: 4.9,
          frame: '#f0eee6', glass: '#8fb5ae', groundFloor: 'none' },
        roof: { shape: 'flat', parapet: 1.5, color: '#d4ccba', rooftopUnits: 2 } },   // stepped limestone parapet + flat mechanical box (was a hip)
      { height: 8.1, ring: campusRing([[-122,-582],[-84,-582],[-84,-558],[-122,-558]]),
        windows: { type: 'none' }, roof: { shape: 'flat', parapet: 0 } },
    ],
    features: [
      { type: 'custom', name: 'atlanticBay', edge: 'facing:-103,-543', landingHeight: 4.2 },
      { type: 'pediment', edge: 'S', part: 1, width: 9.5, height: 2.6, color: '#bcbdb6' },
      { type: 'entrance', edge: 'S', part: 2, width: 3.5, height: 2.7, color: LIME, floorY: 3.81 },
      { type: 'sign', edge: 'S', part: 2, width: 4.3, y: 7.47, text: 'ATLANTIC BUILDING', color: '#51483b', panel: LIME },
      { type: 'stairs', edge: 'S', part: 2, width: 25, rise: 0.96, run: 2.4, landing: 3.65 },
      { type: 'band', parts: [0], y: 11.9, height: 0.42, color: '#c6c2b4' },
      { type: 'band', parts: [1], y: 16.1, height: 0.42, color: '#c6c2b4' },
      { type: 'entrance', edge: 'N', at: 0.5, width: 4, height: 3.4, steps: 2 },
    ],
    notes: 'The projecting round glass bay and recessed ground-floor arcade face the paved plaza on the western wing. Hipped slopes surround its flat roof deck.',
  },
  'r2909990_1724': {
    name: 'Physical Sciences Complex',
    sources: ['https://www.openstreetmap.org/relation/2909990', 'https://qlab.umd.edu/sites/default/files/inline-images/PSC_Ellipse_10162017_9310-1s.jpg', 'https://indico.cern.ch/event/1248281/attachments/2583965/4457298/PSC_5.jpg'],
    // 2013: red brick with large glass curtain walls; glazed elliptical atrium/entrance on the west
    wall: '#a3573d', trim: '#d9d4c9', roofColor: '#8d9196', base: '#c9c0b0',
    height: 24.6,
    windows: { type: 'ribbon', floors: 6, floorHeight: 4.1, groundFloor: 'storefront' },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 4 },
    // Two side wings and two overhead links preserve both the surveyed ellipse
    // and the north–south walking route beneath it. Coordinates are campus metres.
    parts: [
      { ring: [[1,-566],[17.4,-566],...physicsCourt.slice(1,6),[19.7,-525],[1.2,-524.9],[1.2,-532.8],[6.8,-532.8],[6.7,-556.7],[1.1,-556.7]] },
      { ring: [[26.5,-566],[43.2,-566.1],[43.3,-575.9],[57.9,-575.9],[58,-515.3],[42.4,-515.3],[42.4,-525],[30.2,-525],...physicsCourt.slice(8,14)] },
      { minHeight: 5.3, ring: [[17.4,-566],[26.5,-566],...physicsCourt.slice(13),...physicsCourt.slice(0,2)] },
      { minHeight: 5.3, ring: [[19.7,-525],...physicsCourt.slice(5,9),[30.2,-525]] },
    ].map(part => ({ ...part, height: 24.6, ring: campusRing(part.ring) })),
    features: [
      { type: 'custom', name: 'physicsEllipse', courtyard: physicsCourt },
      { type: 'entrance', edge: 'W', at: 0.5, width: 6, height: 4, canopy: true, steps: 2 },
    ],
    notes: 'The six-level height follows the east building part and courtyard photos. The ellipse remains open and the upper links clear the pedestrian route. Outer elevations still need photographs.',
  },
  23580194: {
    name: 'Institute for Physical Science & Technology',
    sources: ['https://www.openstreetmap.org/way/23580194', 'https://facilities.umd.edu/sites/default/files/UMDBuildings/085.jpg'],
    wall: '#a5583f', trim: TRIM, roofColor: '#6e7277', base: '#7d3a2a',
    height: 12.5,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.8, width: 1.15, spacing: 2.6, groundFloor: 'none', frame: '#c9c4ba' },
    roof: { shape: 'flat', parapet: 0.6 },
    features: [
      { type: 'entrance', edge: 'E', at: 0.53, width: 3.4, height: 2.8, color: LIME, ground: true },
      { type: 'sign', edge: 'E', at: 0.53, text: 'INSTITUTE FOR PHYSICAL SCIENCE AND TECHNOLOGY', width: 7.3, y: 3.4, panel: '#d8d3c7', color: '#514e43' },
      { type: 'band', y: 8.3, height: 0.22, color: '#c2bbae' },
    ],
  },
  23545670: {
    name: 'School of Public Health',
    sources: ['https://www.openstreetmap.org/way/23545670', 'https://facilities.umd.edu/sites/default/files/UMDBuildings/255.jpg',
      'https://sph.umd.edu/sites/default/files/2020-11/%20Box-IMG_8134-SPH-Building-600x600.JPG'],
    // 1970s brick complex (former Health and Human Performance building) with flat roofs
    wall: '#b3593c', trim: '#c4b9a7', roofColor: '#62656a', base: '#7d3a2a',
    height: 14,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.45 },
    parts: [
      { ring: campusRing([[-192.2,-834.3],[-157.65,-834.3],[-157.66,-797.63],[-192.22,-797.66]]),
        height: 13.1, roof: { shape: 'flat', parapet: 0.4, rooftopUnits: 3 } },
      { ring: campusRing([[-157.65,-834.3],[-132.45,-834.3],[-132.45,-824.78],[-147.26,-824.79],
        [-147.26,-820.36],[-157.65,-820.36]]), height: 6.1,
        windows: { type: 'ribbon', floors: 2, floorHeight: 2.9, width: 2.8, spacing: 6.4 } },
      { ring: campusRing([[-132.45,-834.3],[-95.28,-834.3],[-95.28,-799.7],[-101.22,-799.7],
        [-101.22,-795.27],[-132.48,-795.29]]), height: 14,
        roof: { shape: 'flat', parapet: 0.4, rooftopUnits: 3 } },
      { ring: campusRing([[-95.28,-824],[-33.3,-824],[-33.33,-795.73],[-80.43,-795.79],
        [-80.43,-790.86],[-83.4,-790.86],[-83.4,-796.01],[-95.28,-796.03]]), height: 6.3,
        windows: { type: 'ribbon', floors: 2, floorHeight: 2.85, width: 2.8, spacing: 6.4 },
        roof: { shape: 'flat', parapet: 0.4, color: '#d1d1cb' } },
      { ring: campusRing([[-180.33,-834.28],[-180.3,-861.24],[-148.79,-861.22],[-148.79,-868.26],
        [-93.83,-868.2],[-93.83,-863.39],[-65.05,-863.37],[-65.07,-848.7],[-58.1,-848.69],
        [-58.1,-852.47],[-53.98,-852.46],[-53.99,-848.32],[-33.28,-848.31],[-33.3,-824],
        [-95.28,-824],[-95.28,-834.3]]), height: 11.8,
        windows: { type: 'ribbon', floors: 3, floorHeight: 3.8, width: 2.8, spacing: 5.3 },
        roof: { shape: 'flat', parapet: 0.5, rooftopUnits: 4 } },
    ],
    features: [
      { type: 'custom', name: 'publicHealthEntry', edge: 'facing:-140,-824' },
      { type: 'entrance', edge: 'facing:-140,-824', width: 6, height: 3.1, color: '#b6c4c4', steps: 4 },
      { type: 'sign', part: 2, edge: 'facing:-119,-783', at: 0.22, width: 8.1, y: 12.4,
        text: 'SCHOOL OF PUBLIC HEALTH', color: '#3d3530' },
    ],
    notes: 'South photographs establish the entrance and windowless gym volumes. The white-roofed southeast wing steps down, and the unphotographed rear is grouped by its aerial roof breaks.',
  },
  23502762: {
    name: 'Terrapin Trail Parking Garage',
    sources: ['https://www.openstreetmap.org/way/23502762'],
    wall: '#cdc8bc', trim: '#b8b2a5', roofColor: '#4a5560',
    height: 15,
    windows: { type: 'garage', floors: 5, floorHeight: 3.0 },
    roof: { shape: 'flat', parapet: 1.1, color: '#34465a' },    // top deck covered by solar-panel canopies
    notes: 'Aerial shows the roof deck covered by solar canopies (dark blue).',
  },

  // ---------------------------------------------------------------- Engineering / agriculture north of Regents Drive
  23937556: {
    name: 'Jeong H. Kim Engineering Building',
    sources: ['https://www.openstreetmap.org/way/23937556',
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/225.jpg',
      'https://phoqus.us/images/keb.jpeg',
      'https://commons.wikimedia.org/wiki/File:2010_02_03_-_0866-0868_-_College_Park_-_Jeong_H_Kim_Engineering_Bldg_(4342883632).jpg'],
    // The OSM perimeter traces the rotunda as part of the brick wing. Stop the wing
    // on a chord inside the drum so its windows and cornice end behind the glass.
    footprint: campusRing([[373.1,-585.6],[373.1,-586.1],[377.8,-586.2],[377.9,-552.3],
      [371.9,-552.7],[371.4,-542.4],[352,-542.3],[352.1,-545.7],[349.1,-546],
      [331.2,-546],[331.3,-503.9],[328,-503.9],[328,-501.6],[304.4,-501.8],
      [304.4,-505.1],[307.1,-505.1],[307.1,-506.9],[304,-506.9],[304,-514.6],
      [289.1,-514.5],[288.8,-552.5],[282.8,-551.9],[282.5,-585.8],[287.1,-585.9],
      [287.1,-585.3],[288.6,-585.3],[288.6,-585.9],[321.4,-586.1],[321.4,-585.4],
      [322.8,-585.5],[322.8,-586],[337.4,-586.1],[337.4,-585.4],[338.9,-585.4],
      [338.9,-586.1],[371.7,-586.2],[371.7,-585.6]]),
    wall: '#a3573d', trim: '#ece7dc', roofColor: '#7a7e83', base: '#c9c0b0',
    height: 18.8,
    windows: { type: 'georgian', floors: 4, floorHeight: 4.4, width: 1.45, spacing: 3.4, frame: '#ece7dc' },
    roof: { shape: 'flat', parapet: 0.65 },
    parts: [
      // Rear brick bar, including the end bays flanking the plaza wings.
      { ring: campusRing([[373.1,-585.6],[373.1,-586.1],[377.8,-586.2],[377.9,-552.3],
        [371.9,-552.7],[351,-552.7],[349.1,-546],[331.2,-546],[288.8,-552.5],[282.8,-551.9],
        [282.5,-585.8],[287.1,-585.9],[287.1,-585.3],[288.6,-585.3],[288.6,-585.9],
        [321.4,-586.1],[321.4,-585.4],[322.8,-585.5],[322.8,-586],[337.4,-586.1],
        [337.4,-585.4],[338.9,-585.4],[338.9,-586.1],[371.7,-586.2],[371.7,-585.6]]), height: 18.8 },
      { ring: campusRing([[289,-552.5],[312,-549],[312,-514.55],[289.1,-514.5]]), height: 17.5 },
      // Low white-framed curtain wall facing the plaza, below the taller brick end block.
      { ring: campusRing([[312,-549],[331.2,-546],[331.28,-511.5],[304,-511.5],[304,-514.6],[312,-514.55]]),
        height: 13.8, wall: '#ece7dc',
        windows: { type: 'curtain', floors: 3, floorHeight: 4.4, width: 1.38, spacing: 1.5, glass: '#7f9fb0' } },
      { ring: campusRing([[304,-511.5],[331.28,-511.5],[331.3,-503.9],[328,-503.9],[328,-501.6],
        [304.4,-501.8],[304.4,-505.1],[307.1,-505.1],[307.1,-506.9],[304,-506.9]]),
        height: 17.5 },
      // Blank brick terrace front with the upper glass set back behind its white cap.
      { ring: campusRing([[351,-552.7],[371.9,-552.7],[371.4,-542.4],[352,-542.3],[352.1,-545.7],[349.1,-546]]),
        height: 13.6, windows: { type: 'none' } },
      { ring: campusRing([[351,-552.7],[371.9,-552.7],[371.48,-544.1],[352,-544.05],[352.1,-545.7],[349.1,-546]]),
        minHeight: 13.55, height: 18.4, wall: '#eeeae0',
        windows: { type: 'curtain', floorHeight: 4.5, width: 1.4, spacing: 1.55, glass: '#7f9fb0' },
        roof: { shape: 'flat', color: '#7b9b8c', parapet: 0.45, overhang: 1.45 } },
      // Raised enclosure measured on the north bar's flat roof.
      { ring: campusRing([[311,-583],[353,-583],[353,-565],[311,-565]]), minHeight: 18.05, height: 20.7,
        wall: '#74877d', windows: { type: 'none' }, roof: { shape: 'flat', color: '#7a7e83', parapet: 0.3 } },
    ],
    features: [
      { type: 'custom', name: 'kimRotunda', at: [341, -547], radius: 12.5, height: 19.8 },
      { type: 'band', parts: [0, 1, 3], y: 17.1, height: 0.55, color: '#ece7dc' },
      { type: 'band', parts: [4], y: 13.25, height: 0.65, color: '#ece7dc' },
    ],
    notes: 'Wing and rotunda heights come from the plaza elevations and the 20.71 m OSM height. The upper east balcony roof is simplified to a projecting cap. Rear elevations and exact roof levels still need survey evidence.',
  },
  1499355421: {
    name: 'A. James Clark Hall',
    sources: ['https://www.openstreetmap.org/way/1499355421', 'https://www.ballinger.com/design/a-james-clark-hall/', 'https://facilities.umd.edu/sites/default/files/UMDBuildings/429.jpg', 'https://commons.wikimedia.org/wiki/File:A._James_Clark_Hall_at_street_level.jpg'],
    // 2017: brick piers and base, glass curtain wall with a copper-coloured horizontal sunshade, white metal-panel
    // upper storey/penthouse; five storeys
    footprint: [[38.991489, -76.938023], [38.991498, -76.937827], [38.991525, -76.937572], [38.991724, -76.937526], [38.992194, -76.937526], [38.992303, -76.937515], [38.992284, -76.937757], [38.992275, -76.937908], [38.991823, -76.937919]],
    wall: '#b0603f', trim: '#cfd2d4', roofColor: '#d6d7d6', base: '#8f4a33',
    height: 24.2,
    windows: { type: 'curtain', floors: 5, floorHeight: 4.8, width: 1.5, spacing: 1.6, glass: '#7fa6bd' },
    roof: { shape: 'flat', parapet: 0.7 },
    parts: [
      // East and south street faces carry the screened curtain wall.
      { ring: campusRing([[340.4,-608.54],[348.97,-609.04],[371.04,-612.03],[375.02,-634.03],
        [375.02,-686],[375.97,-698.05],[355.03,-695.95],[348.2,-695.43],[347.3,-644.98]]),
        height: 24.2 },
      // Brick and horizontal glazing along the west elevation.
      { ring: campusRing([[332.01,-608.05],[340.4,-608.54],[347.3,-644.98],[348.2,-695.43],
        [341.96,-694.96],[341.01,-644.98]]), height: 24.2,
        windows: { type: 'ribbon', floors: 5, floorHeight: 4.8, width: 3.2, spacing: 4.4,
          groundFloor: 'curtain', glass: '#76929d' } },
      // Pale upper enclosure recessed behind the street-facing roof edge.
      { ring: campusRing([[348.5,-687],[371.2,-687],[371.2,-643],[366,-629],[342.8,-618],
        [347.9,-645]]), minHeight: 23.45, height: 27, wall: '#d7d8d5',
        windows: { type: 'none' }, roof: { shape: 'flat', parapet: 0.45, rooftopUnits: 2 } },
    ],
    features: [
      { type: 'custom', name: 'clarkSunshade', frontages: ['facing:395,-661', 'facing:391,-617', 'facing:355,-590', 'facing:338,-590'] },
      { type: 'band', parts: [0, 1], y: 5.45, height: 1.9, color: '#a85a3d' },
      { type: 'entrance', edge: 'facing:355,-590', width: 4.5, height: 4.4, color: '#dbad47', ground: true },
      { type: 'sign', edge: 'facing:391,-617', at: 0.22, text: 'A. JAMES CLARK HALL', y: 5.45, width: 12, color: '#eee6d9', offset: 0.18 },
    ],
    notes: 'The massing follows the existing union of the OSM outline and sliver 363185813, with a recessed pale enclosure and the west elevation in ribbon glazing. The cadastral height and exact roof breaks still need confirmation.',
  },
  363185813: { name: 'A. James Clark Hall (sliver)', sources: ['https://www.openstreetmap.org/way/363185813'], hide: true, notes: 'self-intersecting east sliver, merged into 1499355421' },
  1499355420: {
    name: 'A. James Clark Hall north wing',
    sources: ['https://www.openstreetmap.org/way/1499355420'],
    wall: '#b0603f', trim: '#cfd2d4', roofColor: '#9a9ea2', base: '#8f4a33',
    height: 11.2,
    windows: { type: 'curtain', floors: 2, floorHeight: 5 },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 2 },
  },
  'r20447083_1736': {
    name: 'Animal Science / Agricultural Engineering Building',
    sources: ['https://www.openstreetmap.org/relation/20447083', 'https://api.umd.io/v1/map/buildings',
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/142.jpg'],
    // 1960s brick quadrangle around a lawn courtyard
    wall: '#a5583f', trim: TRIM, roofColor: '#6e7277', base: '#7d3a2a',
    height: 9.5,
    windows: { type: 'slit', floors: 2, floorHeight: 4.5, width: 0.55, spacing: 9.5,
      groundFloor: 'none', frame: '#a79b8a' },
    roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 4 },
    features: [
      { type: 'custom', name: 'animalScienceEntry' },
      { type: 'pediment', edge: 'facing:255,-586', width: 5.2, height: 2.25, depth: 1.25, color: '#8fb3a2' },
      { type: 'entrance', edge: 'facing:255,-586', width: 9, height: 3.15, steps: 7, color: '#c9bfb6' },   // stair across tower + porch
      { type: 'entrance', edge: 'facing:185,-548', width: 3.0, height: 2.85, color: '#5e756a', ground: true },
    ],
    notes: 'The original courtyard cutout stays open. The stepped southeast entry in the aerial is aligned with the photographed glass-block tower and green gable. The other courtyard galleries need measured heights.',
  },
  24303490: {
    name: 'Energy Research Facility',
    sources: ['https://www.openstreetmap.org/way/24303490',
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/223.jpg'],
    wall: '#a95539', trim: '#c1b9ac', roofColor: '#575b60', base: '#7d3a2a',
    height: 8.7,
    windows: { type: 'slit', floors: 2, floorHeight: 3.95, width: 0.55, spacing: 5.6,
      groundFloor: 'none', frame: '#3f4345' },
    roof: { shape: 'flat', parapet: 0.4 },
    parts: [
      { ring: campusRing([[407.31,-694.32],[457.17,-694.59],[457.43,-655.5],[407.52,-655.5]]), height: 8.5 },
      { ring: campusRing([[407.52,-655.5],[457.43,-655.5],[457.85,-618.6],[407.75,-618.21]]), height: 9,
        roof: { shape: 'flat', parapet: 0.4, rooftopUnits: 4 } },
      { ring: campusRing([[434.37,-694.48],[434.37,-719.32],[448.52,-719.15],[448.58,-694.59]]), height: 8.5 },
      { ring: campusRing([[443,-693.4],[456.6,-693.4],[456.8,-656],[443,-656]]), height: 10.8,
        minHeight: 8.05, windows: { type: 'none' } },
      { ring: campusRing([[457.44,-647.53],[470.4,-647.6],[470.48,-631.37],[457.78,-631.3]]), height: 5.1,
        windows: { type: 'none' }, roof: { shape: 'shed', pitch: 7 } },
      { ring: campusRing([[404.4,-680.7],[407.6,-680.7],[407.6,-675.1],[404.4,-675.1]]),
        height: 11, windows: { type: 'none' } },
      { ring: campusRing([[404.4,-672.05],[407.6,-672.05],[407.6,-665.8],[404.4,-665.8]]),
        height: 11, windows: { type: 'none' } },
      { ring: campusRing([[405.15,-675.1],[407.65,-675.1],[407.65,-672.05],[405.15,-672.05]]),
        height: 10.1, wall: '#3a4046',
        windows: { type: 'curtain', floors: 3, floorHeight: 3.15, width: 1.27, spacing: 1.44, glass: '#506572' } },
    ],
    features: [
      { type: 'entrance', part: 7, edge: 'W', width: 2.7, height: 2.7, color: '#44494a', steps: 6 },
      { type: 'sign', part: 6, edge: 'W', width: 4.3, y: 3.3, text: 'IREAP', color: '#dfdad0' },
    ],
    notes: 'West photo sets the entrance position and stepped front heights. The north and east volumes follow roof breaks in the aerial; their exact heights remain unmeasured.',
  },
  24303349: {
    name: 'Biomolecular Sciences Building',
    sources: ['https://www.openstreetmap.org/way/24303349'],
    wall: '#a5583f', trim: TRIM, roofColor: '#6e7277', base: '#7d3a2a',
    height: 11.8,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.7, width: 1.3, spacing: 3.0 },
    roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 3 },
  },
  24303398: {
    name: 'Technology Advancement Building',
    sources: ['https://www.openstreetmap.org/way/24303398'],
    wall: '#b7a58c', trim: '#e2dccf', roofColor: '#6e7277',
    height: 12,
    windows: { type: 'ribbon', floors: 3, floorHeight: 3.8 },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 4 },
  },
  24303373: {
    name: 'Manufacturing Building',
    sources: ['https://www.openstreetmap.org/way/24303373'],
    wall: '#a8664c', trim: '#d8d1c2', roofColor: '#6a6e73',
    height: 10,
    windows: { type: 'ribbon', floors: 2, floorHeight: 4.5 },
    roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 2 },
  },
  24303369: {
    name: 'Neutral Buoyancy Research Facility',
    sources: ['https://www.openstreetmap.org/way/24303369'],
    // tall windowless high bay around the 50 ft buoyancy tank
    wall: '#c5bfb2', trim: '#a9a396', roofColor: '#6a6e73',
    height: 15,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.5 },
  },
  24303442: {
    name: 'Central Animal Resources Facility',
    sources: ['https://www.openstreetmap.org/way/24303442'],
    wall: '#a5583f', trim: '#d8d1c2', roofColor: '#6a6e73', base: '#7d3a2a',
    height: 10,
    windows: { type: 'slit', floors: 2, floorHeight: 4.5, width: 0.8, spacing: 4 },
    roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 3 },
  },
  368483988: {
    name: 'Animal Care Storage Facility',
    sources: ['https://www.openstreetmap.org/way/368483988'],
    wall: '#c5bfb2', height: 4, windows: { type: 'none' }, roof: { shape: 'flat', color: '#6a6e73' },
  },
  23591249: {
    name: 'Engineering Annex',
    sources: ['https://www.openstreetmap.org/way/23591249'],
    wall: '#a5583f', trim: TRIM, roofColor: '#4e5560', base: '#7d3a2a',
    height: 7.5,
    windows: { type: 'georgian', floors: 2, floorHeight: 3.5, width: 1.2, spacing: 3.0 },
    roof: { shape: 'hip', pitch: 25, overhang: 0.3 },
    notes: 'Grey pitched roofs in the aerial around a small courtyard.',
  },
  24303317: {
    name: 'Field Hockey and Lacrosse Complex',
    sources: ['https://www.openstreetmap.org/way/24303317'],
    wall: '#a5583f', trim: '#d8d1c2', roofColor: '#6a6e73',
    height: 9,
    windows: { type: 'ribbon', floors: 2, floorHeight: 4 },
    roof: { shape: 'flat', parapet: 0.6 },
  },

  // agricultural barns along Regents Drive (white-trimmed farm buildings with gable roofs)
  24924832: {
    name: 'Sheep Barn',
    sources: ['https://www.openstreetmap.org/way/24924832'],
    wall: '#a5523a', trim: TRIM, roofColor: '#5a5f66',
    height: 5,
    windows: { type: 'house', floors: 1, floorHeight: 4 },
    roof: { shape: 'gable', pitch: 40, ridge: 'long', overhang: 0.4 },
    features: [{ type: 'cupola', at: 'center', size: 1.6, height: 2.2, color: TRIM }],
  },
  24924851: {
    name: 'Horse Barn',
    sources: ['https://www.openstreetmap.org/way/24924851'],
    wall: '#a5523a', trim: TRIM, roofColor: '#5a5f66',
    height: 5,
    windows: { type: 'house', floors: 1, floorHeight: 4 },
    roof: { shape: 'gambrel', pitch: 45, ridge: 'long', overhang: 0.4 },
    features: [{ type: 'cupola', at: 'center', size: 1.6, height: 2.2, color: TRIM }],
  },
  24924849: {
    name: 'Poultry Barn',
    sources: ['https://www.openstreetmap.org/way/24924849'],
    wall: '#a5523a', trim: TRIM, roofColor: '#5a5f66', height: 3.5,
    windows: { type: 'house', floors: 1, floorHeight: 3 },
    roof: { shape: 'gable', pitch: 35, ridge: 'long', overhang: 0.3 },
  },
  24924847: {
    name: 'Agriculture Shed',
    sources: ['https://www.openstreetmap.org/way/24924847'],
    wall: '#b9ad97', roofColor: '#6b6f74', height: 3.5,
    windows: { type: 'none' },
    roof: { shape: 'gable', pitch: 20, ridge: 'long', overhang: 0.3 },
  },
  24924848: {
    name: 'Animal Science Service Building',
    sources: ['https://www.openstreetmap.org/way/24924848'],
    wall: '#a5523a', trim: TRIM, roofColor: '#5a5f66', height: 4,
    windows: { type: 'house', floors: 1, floorHeight: 3.5 },
    roof: { shape: 'gable', pitch: 30, ridge: 'long', overhang: 0.3 },
  },
  1499355498: {
    name: 'Cattle Barn',
    sources: ['https://www.openstreetmap.org/way/1499355498', 'https://api.umd.io/v1/map/buildings'],
    wall: '#a5523a', trim: TRIM, roofColor: '#5a5f66', height: 5,
    windows: { type: 'house', floors: 1, floorHeight: 4 },
    roof: { shape: 'gable', pitch: 38, ridge: 'long', overhang: 0.4 },
    notes: 'Unnamed in OSM (gabled, 14 m incl. roof); umd.io lists the Cattle Barn here.',
  },

  // ---------------------------------------------------------------- Route 1 (off campus, brief)
  'r8676516_1725': {
    name: 'The Varsity',
    sources: ['https://www.openstreetmap.org/relation/8676516', 'https://grimmandparker.com/projects/the-varsity', 'https://www.cbgbuildingcompany.com/projects/varsity-at-college-park/', 'https://varsitycollegepark.com/', 'Esri World Imagery z19 (tiles 150101-150103 x 200379-200382)'],
    // Six-storey perimeter bar round two open courts (OSM holes), tan lap siding and taupe panels with cream
    // surrounds, retail colonnade on Route 1, red-brick/black-base bowed glass lobby corner at the SW tip.
    wall: '#d7bf92', trim: '#e8e0cf', roofColor: '#d0d0cc', base: '#5a4f46',
    height: 22,
    windows: { type: 'georgian', floors: 6, floorHeight: 3.4, width: 1.2, spacing: 3.6, frame: '#7a6a5c', groundFloor: 'storefront' },
    roof: { shape: 'flat', parapet: 0.9, rooftopUnits: 12, color: '#d0d0cc' },
    features: [
      { type: 'band', y: 4.4, height: 0.35, color: '#e8e0cf' },
      { type: 'colonnade', edge: 'facing:760,-600', at: 0.5, width: 96, columns: 14, height: 4.4, depth: 2.4, color: '#5a4f46' },
      { type: 'entrance', edge: 'facing:657,-520', at: 0.5, width: 24, height: 4.5, steps: 12, canopy: false, color: '#c4b8a4' },
      { type: 'custom', name: 'varsityLobby' },
    ],
    notes: 'Outline from OSM (aerial roof edge leans 5-10 m west of it on the west side: off-nadir imagery, left alone). Route 1 and north-end elevations were never photographed, so they carry the courtyard siding. The extra garage storeys on the west/SW side and the vertical VARSITY banner are simplified (horizontal sign).',
  },
  'r20447084_1737': {
    name: 'University View',
    sources: ['https://www.openstreetmap.org/relation/20447084', 'https://www.openstreetmap.org/way/23591105', 'https://www.yardimatrix.com/property-types/multifamily/washingtondc-suburbanmaryland/university-view-8204-baltimore-avenue-md-20740--26935', 'https://www.universityliving.com/united-states/college-park/property/university-view', 'Esri World Imagery z20 (tiles 300197-300204 x 400768-400774)'],
    wall: '#c0795f', trim: '#e6dcc4', roofColor: '#aaa292', base: '#cbb897',
    height: 51.5,
    windows: { type: 'georgian', floors: 16, floorHeight: 3.1, width: 1.4, spacing: 3.0, frame: '#2f4540', glass: '#6f8fa8' },
    parts: [
      { name: 'east tower base (4 storeys, stone)', height: 13, wall: '#cbb897', roof: { shape: 'flat', parapet: 0.3 },
        windows: { type: 'georgian', floors: 4, floorHeight: 3.25, width: 1.4, spacing: 3.0, frame: '#2f4540', glass: '#6f8fa8', groundFloor: 'storefront' },
        ring: [[38.992954, -76.934313], [38.992890, -76.934094], [38.992872, -76.933990], [38.992800, -76.933897], [38.992511, -76.934024], [38.992492, -76.933955], [38.992375, -76.934013], [38.992230, -76.934175], [38.992222, -76.934300], [38.992300, -76.934335], [38.992429, -76.934233], [38.992456, -76.934360], [38.992709, -76.934394], [38.992773, -76.934348]] },
      { name: 'east tower brick shaft', minHeight: 13, height: 42.2, roof: { shape: 'flat', parapet: 0.3 },
        windows: { type: 'georgian', floors: 14, floorHeight: 3.01, width: 1.4, spacing: 3.0, frame: '#2f4540', glass: '#6f8fa8' },
        ring: [[38.992954, -76.934313], [38.992890, -76.934094], [38.992872, -76.933990], [38.992800, -76.933897], [38.992511, -76.934024], [38.992492, -76.933955], [38.992375, -76.934013], [38.992230, -76.934175], [38.992222, -76.934300], [38.992300, -76.934335], [38.992429, -76.934233], [38.992456, -76.934360], [38.992709, -76.934394], [38.992773, -76.934348]] },
      { name: 'north wing brick shaft', height: 37.2, roof: { shape: 'flat', parapet: 0.3 },
        windows: { type: 'georgian', floors: 12, floorHeight: 3.1, width: 1.4, spacing: 3.0, frame: '#2f4540', glass: '#6f8fa8' },
        ring: [[38.993017, -76.934579], [38.992954, -76.934313], [38.992773, -76.934348], [38.992709, -76.934394], [38.992836, -76.934545], [38.992809, -76.934625], [38.992791, -76.934706], [38.992917, -76.934649]] },
      { name: 'west wing brick shaft', height: 31.2, roof: { shape: 'flat', parapet: 0.3 },
        windows: { type: 'georgian', floors: 10, floorHeight: 3.12, width: 1.4, spacing: 3.0, frame: '#2f4540', glass: '#6f8fa8' },
        ring: [[38.992574, -76.934868], [38.992809, -76.934764], [38.992809, -76.934625], [38.992601, -76.934718], [38.992583, -76.934672], [38.992447, -76.934672], [38.992429, -76.934833], [38.992420, -76.934868], [38.992501, -76.934833], [38.992520, -76.934891]] },
      { name: 'south garage podium (5 open decks, orange brick)', height: 15.5, wall: '#b5673f', roof: { shape: 'flat', parapet: 1.0, color: '#aaa292' },
        windows: { type: 'garage', floors: 5, floorHeight: 3.1 },
        ring: [[38.992280, -76.934857], [38.992176, -76.934429], [38.992131, -76.934325], [38.992113, -76.934244], [38.992149, -76.934209], [38.992230, -76.934175], [38.992321, -76.934128], [38.992330, -76.934152], [38.992366, -76.934140], [38.992402, -76.934233], [38.992456, -76.934360], [38.992447, -76.934672], [38.992411, -76.934799]] },
      { name: 'east tower cream crown', minHeight: 42.2, height: 51.5, wall: '#e3d8bd', roof: { shape: 'flat', parapet: 1.2, color: '#b9b0a0', rooftopUnits: 3 },
        windows: { type: 'georgian', floors: 3, floorHeight: 3.1, width: 1.4, spacing: 3.0, frame: '#2f4540', glass: '#6f8fa8' },
        ring: [[38.992954, -76.934313], [38.992890, -76.934094], [38.992872, -76.933990], [38.992800, -76.933897], [38.992511, -76.934024], [38.992492, -76.933955], [38.992375, -76.934013], [38.992230, -76.934175], [38.992222, -76.934300], [38.992300, -76.934335], [38.992429, -76.934233], [38.992456, -76.934360], [38.992709, -76.934394], [38.992773, -76.934348]] },
      { name: 'north wing cream crown', minHeight: 37.2, height: 46.5, wall: '#e3d8bd', roof: { shape: 'flat', parapet: 1.2, color: '#b9b0a0', rooftopUnits: 2 },
        windows: { type: 'georgian', floors: 3, floorHeight: 3.1, width: 1.4, spacing: 3.0, frame: '#2f4540', glass: '#6f8fa8' },
        ring: [[38.993017, -76.934579], [38.992954, -76.934313], [38.992773, -76.934348], [38.992709, -76.934394], [38.992836, -76.934545], [38.992809, -76.934625], [38.992791, -76.934706], [38.992917, -76.934649]] },
      { name: 'west wing cream crown', minHeight: 31.2, height: 40.5, wall: '#e3d8bd', roof: { shape: 'flat', parapet: 1.2, color: '#b9b0a0', rooftopUnits: 1 },
        windows: { type: 'georgian', floors: 3, floorHeight: 3.1, width: 1.4, spacing: 3.0, frame: '#2f4540', glass: '#6f8fa8' },
        ring: [[38.992574, -76.934868], [38.992809, -76.934764], [38.992809, -76.934625], [38.992601, -76.934718], [38.992583, -76.934672], [38.992447, -76.934672], [38.992429, -76.934833], [38.992420, -76.934868], [38.992501, -76.934833], [38.992520, -76.934891]] },
    ],
    features: [
      { type: 'band', parts: [1, 2, 3], y: 13, height: 0.9, color: '#d8c9a9' },
      { type: 'band', parts: [1, 2, 3], y: 33, height: 0.8, color: '#cbb897' },
      { type: 'entrance', part: 0, edge: 'facing:700,-680', at: 0.5, width: 4.5, height: 6, canopy: true, color: '#d8c9a9' },
      { type: 'sign', part: 0, edge: 'facing:700,-680', at: 0.5, text: 'UVIEW', y: 9.5, width: 6, font: 'sans', color: '#d9a21b' },
    ],
    notes: 'Red brick with cream precast corner piers, a 4-storey stone base with an arched entrance and cream cap. Two towers (17 rows east, 15 north, 13 west; cream crowns on the top 3 floors) wrap a courtyard whose pool deck sits on a 5-level garage podium; the garage faces the plaza with open stone-piered decks. Part heights other than the OSM 51.47 m are read from photos only; the aerial is off-nadir.',
  },
  'r20447086_1739': {
    name: 'University View II',
    sources: ['https://www.openstreetmap.org/relation/20447086', 'https://www.openstreetmap.org/way/51575960', 'https://www.yardimatrix.com/property-types/multifamily/washingtondc-suburbanmaryland/university-view-8204-baltimore-avenue-md-20740--26935', 'Esri World Imagery z20 (tiles 300197-300204 x 400768-400774)'],
    wall: '#c0795f', trim: '#e6dcc4', roofColor: '#5f6368', base: '#cbb897',
    height: 36.3,
    windows: { type: 'georgian', floors: 12, floorHeight: 3.0, width: 1.4, spacing: 3.0, frame: '#2f4540', glass: '#6f8fa8' },
    parts: [
      { name: 'retail and garage base (2 storeys, cream precast)', height: 7, wall: '#cbb897', roof: { shape: 'flat', parapet: 0.3 },
        windows: { type: 'storefront', floors: 2, floorHeight: 3.5, frame: '#2f4540' }, ring: [[38.992601, -76.933389], [38.992610, -76.933424], [38.992556, -76.933447], [38.992574, -76.933528], [38.992592, -76.933562], [38.992574, -76.933574], [38.992565, -76.933551], [38.992456, -76.933597], [38.992429, -76.933620], [38.992429, -76.933597], [38.992420, -76.933504], [38.992357, -76.933528], [38.992348, -76.933493], [38.992248, -76.933528], [38.992230, -76.933551], [38.992254, -76.933655], [38.992293, -76.933863], [38.992330, -76.933932], [38.992411, -76.933886], [38.992719, -76.933736], [38.992737, -76.933747], [38.992818, -76.933712], [38.992818, -76.933632], [38.992764, -76.933424], [38.992728, -76.933331], [38.992700, -76.933343], [38.992610, -76.933377]] },
      { name: 'brick tower (to the cream crown)', minHeight: 7, height: 28.8, roof: { shape: 'flat', parapet: 0.3 },
        windows: { type: 'georgian', floors: 7, floorHeight: 3.1, width: 1.4, spacing: 3.0, frame: '#2f4540', glass: '#6f8fa8' }, ring: [[38.992601, -76.933389], [38.992610, -76.933424], [38.992556, -76.933447], [38.992574, -76.933528], [38.992592, -76.933562], [38.992574, -76.933574], [38.992565, -76.933551], [38.992456, -76.933597], [38.992429, -76.933620], [38.992429, -76.933597], [38.992420, -76.933504], [38.992357, -76.933528], [38.992348, -76.933493], [38.992248, -76.933528], [38.992230, -76.933551], [38.992254, -76.933655], [38.992293, -76.933863], [38.992330, -76.933932], [38.992411, -76.933886], [38.992719, -76.933736], [38.992737, -76.933747], [38.992818, -76.933712], [38.992818, -76.933632], [38.992764, -76.933424], [38.992728, -76.933331], [38.992700, -76.933343], [38.992610, -76.933377]] },
      { name: 'cream crown', minHeight: 28.8, height: 36.3, wall: '#e3d8bd', roof: { shape: 'flat', parapet: 1.0, rooftopUnits: 6 },
        windows: { type: 'georgian', floors: 2, floorHeight: 3.3, width: 1.4, spacing: 3.0, frame: '#2f4540', glass: '#6f8fa8' },
        ring: [[38.992601, -76.933389], [38.992610, -76.933424], [38.992556, -76.933447], [38.992574, -76.933528], [38.992592, -76.933562], [38.992574, -76.933574], [38.992565, -76.933551], [38.992456, -76.933597], [38.992429, -76.933620], [38.992429, -76.933597], [38.992420, -76.933504], [38.992357, -76.933528], [38.992348, -76.933493], [38.992248, -76.933528], [38.992230, -76.933551], [38.992254, -76.933655], [38.992293, -76.933863], [38.992330, -76.933932], [38.992411, -76.933886], [38.992719, -76.933736], [38.992737, -76.933747], [38.992818, -76.933712], [38.992818, -76.933632], [38.992764, -76.933424], [38.992728, -76.933331], [38.992700, -76.933343], [38.992610, -76.933377]] },
    ],
    features: [
      { type: 'band', parts: [1], y: 7, height: 0.8, color: '#d8c9a9' },
      { type: 'band', parts: [1], y: 28.8, height: 0.8, color: '#d8c9a9' },
      { type: 'entrance', edge: 'facing:705,-670', at: 0.12, width: 3.5, height: 4, color: '#4a4d50' },
      { type: 'entrance', edge: 'facing:705,-670', at: 0.3, width: 3.5, height: 4, color: '#4a4d50' },
      { type: 'entrance', edge: 'facing:705,-670', at: 0.55, width: 3.5, height: 4, color: '#4a4d50' },
      { type: 'entrance', edge: 'facing:705,-670', at: 0.8, width: 3.5, height: 4, color: '#4a4d50' },
      { type: 'entrance', edge: 'E', at: 0.5, width: 4, height: 4, canopy: true, color: '#d8c9a9' },
    ],
    notes: 'Single 12-storey red-brick block (OSM 36.3 m, 12 levels) on a 2-storey cream precast base: glazed retail on Route 1 and garage doors on the south side; small light-well courtyard. Roof is dark membrane with many mechanical boxes.',
  },
  'r9674475_1728': {
    name: 'Alloy by Alta',
    sources: ['https://www.openstreetmap.org/relation/9674475', 'https://www.hyattsvillewire.com/2018/03/23/alloy-alta-college-park/', 'https://www.fireengineering.com/fire-prevention-protection/the-fuse-47-fire-the-dangers-of-noncompliant-buildings-under-construction/', 'https://images.rentable.co/103713/112047276/large.jpeg', 'Esri World Imagery z19 (tiles 150102-150104 x 200386-200388)'],
    // 7 storeys (2 concrete podium + 5 wood-frame): red-brown brick with cream panel bays, paired windows with Juliet
    // balconies. NW wing and SE block with a roof courtyard; between them the pool terrace on the podium deck.
    wall: '#aa684f', trim: '#d9cfb8', roofColor: '#d0d0cc', base: '#8a4a38',
    height: 26.5,
    windows: { type: 'georgian', floors: 7, floorHeight: 3.6, width: 1.0, spacing: 2.6, frame: '#2b2b2d', groundFloor: 'georgian' },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 10, color: '#d0d0cc' },
    features: [
      { type: 'band', y: 8.0, height: 0.5, color: '#c9bfa8' },
      { type: 'band', y: 18.5, height: 0.5, color: '#c9bfa8' },
      { type: 'band', y: 23.4, height: 0.5, color: '#c9bfa8' },
      { type: 'terrace', ring: [[38.992151, -76.931906], [38.992218, -76.931842], [38.992246, -76.931841], [38.992239, -76.931757], [38.992223, -76.931635], [38.992165, -76.931537], [38.992142, -76.931458], [38.991986, -76.931608]], height: 8, color: '#cfc8b8', edge: 'SW', width: 6 },
      { type: 'custom', name: 'alloyTerrace' },
    ],
    notes: 'OSM outline kept (roof courtyard hole and the SW notch are real). Whole building at one height; the low connector at the notch is only suggested by the deck (podium count 2 vs 3 differs by source). Street facade from the developer rendering only.',
  },
  375608495: {
    name: 'Spellman House Apartments',
    sources: ['https://www.openstreetmap.org/way/375608495', 'https://www.arbormanagement.com/property/spellman-house-apartments', 'https://images.rentable.co/103713/112047291/large.jpeg'],
    // Seven-storey red-orange running-bond brick slab, full-height piers between paired narrow windows,
    // light grey precast coping, black flat entrance canopy on the SW face near the SE end (photo).
    wall: '#a8603f', trim: '#cfc8b8', roofColor: '#8a8d90', base: '#b05c3a',
    height: 22,
    windows: { type: 'georgian', floors: 7, floorHeight: 3.1, width: 0.9, spacing: 3.2, frame: '#2f3033' },
    roof: { shape: 'flat', parapet: 0.5, rooftopUnits: 5, color: '#8a8d90' },
    features: [
      { type: 'canopy', edge: 'facing:872,-584', at: 0.92, width: 8, depth: 2.5, height: 3.2, color: '#2a2a2c' },
      { type: 'sign', edge: 'facing:925,-570', at: 0.5, text: 'SPELLMAN HOUSE', y: 6.5, width: 9, font: 'sans', color: '#6a3a28' },
    ],
    notes: 'Entrance canopy side (SW vs NE long face) judged from the photo direction; the NW end, SW face and roof seen only on the aerial. Sawtooth skylight run on the SE roof and the NW penthouse are not modelled.',
  },
  696060578: {
    name: 'Cambria Hotel',
    sources: ['https://www.openstreetmap.org/way/696060578',
      'https://www.cambriacollegepark.com/resourcefiles/hotelimage/front-view-of-cambria-hotel-college-park-college-park.jpg',
      'https://www.pgatlas.com/Documents/DAMS/SR_DSP-12034-04_1.pdf'],
    wall: '#9a4a3c', trim: '#d5c9a8', roofColor: '#b8b2a9', base: '#784534',
    height: 22.1,
    windows: { type: 'storefront', floors: 6, floorHeight: 3.55, width: 1.8, spacing: 4.2, frame: '#303c48' },
    roof: { shape: 'flat', parapet: 1.0, rooftopUnits: 3 },
    features: [
      { type: 'band', y: 6.7, height: 0.55 },
      { type: 'band', y: 17.6, height: 0.45 },
      { type: 'band', y: 21.25, height: 0.75 },
      { type: 'tower', at: [806.5,-791], width: 17, height: 23.7, wall: '#9a4a3c', windows: { type: 'none' } },
      { type: 'glassBox', edge: 'facing:798,-819', at: 0.78, width: 5.3, depth: 1.1, height: 23.7, color: '#2b3a46' },
      { type: 'custom', name: 'cambriaFront' },
      { type: 'sign', edge: 'facing:798,-819', at: 0.78, text: 'CAMBRIA', y: 4.1, width: 4.1,
        offset: 1.2, color: '#ece5d5', panel: '#34404b' },
      { type: 'glassBox', edge: 'facing:766,-793', width: 33, depth: 1.4, height: 4.6, color: '#394650' },
      { type: 'sign', edge: 'facing:766,-793', text: 'COLLEGE PARK GRILL', y: 4.25, width: 8,
        offset: 1.5, color: '#ece5d5', panel: '#373a3e' },
    ],
    notes: 'Six levels and the 23.7 m upper silhouette use the baked building data. The Baltimore Avenue tower and storefront are modeled from the west photos; the base outline and rear remain unverified.',
  },
  696060582: {
    name: 'Route 1 parking garage',
    sources: ['https://www.openstreetmap.org/way/696060582'],
    wall: '#c9c4b8', roofColor: '#5a5e62', height: 17,
    windows: { type: 'garage', floors: 5, floorHeight: 3.2 },
    roof: { shape: 'flat', parapet: 1.1 },
    notes: 'OSM amenity=parking, multi-storey.',
  },
  302528834: {
    name: 'Best Western Plus',
    sources: ['https://www.openstreetmap.org/way/302528834'],
    wall: '#d8cbb3', trim: '#efe9dd', roofColor: '#8a8d90', height: 13,
    windows: { type: 'georgian', floors: 4, floorHeight: 3.1, width: 1.4, spacing: 3.6 },
    roof: { shape: 'flat', parapet: 0.8 },
  },
  302528827: {
    name: 'Peter Chang Kitchen & Bar',
    sources: ['https://www.openstreetmap.org/way/302528827'],
    wall: '#b9a58a', trim: '#efe9dd', roofColor: '#7a7e83', height: 7,
    windows: { type: 'storefront', floors: 1, floorHeight: 5 },
    roof: { shape: 'flat', parapet: 0.8 },
  },
  339268623: {
    name: "Denny's",
    sources: ['https://www.openstreetmap.org/way/339268623'],
    wall: '#c9b08c', trim: '#e9d9a8', roofColor: '#8a6a4a', height: 4.5,
    windows: { type: 'storefront', floors: 1, floorHeight: 4.5 },
    roof: { shape: 'flat', parapet: 1.0 },
  },
  339268622: {
    name: 'Taco Bell',
    sources: ['https://www.openstreetmap.org/way/339268622'],
    wall: '#d9cfc0', trim: '#6b3fa0', roofColor: '#7a7e83', height: 5,
    windows: { type: 'storefront', floors: 1, floorHeight: 5 },
    roof: { shape: 'flat', parapet: 1.0 },
  },
  220410640: {
    name: "McDonald's",
    sources: ['https://www.openstreetmap.org/way/220410640'],
    wall: '#c7beb1', trim: '#3d4146', roofColor: '#7a7e83', height: 5.5,
    windows: { type: 'storefront', floors: 1, floorHeight: 5 },
    roof: { shape: 'flat', parapet: 1.2 },
  },
  302528829: {
    name: 'Tiger Mart',
    sources: ['https://www.openstreetmap.org/way/302528829'],
    wall: '#e3ddd2', trim: '#c23a2e', roofColor: '#7a7e83', height: 4.5,
    windows: { type: 'storefront', floors: 1, floorHeight: 4.5 },
    roof: { shape: 'flat', parapet: 0.6 },
  },
  607743129: {
    name: 'CVS Pharmacy',
    sources: ['https://www.openstreetmap.org/way/607743129'],
    wall: '#a8604a', trim: '#e6e0d4', roofColor: '#cfcfcb', height: 6.9,
    windows: { type: 'storefront', floors: 1, floorHeight: 5.5 },
    roof: { shape: 'flat', parapet: 1.0, color: '#cfcfcb' },
  },
  1499355513: {
    name: 'CVS Pharmacy north wing (8319 Baltimore Ave)',
    sources: ['https://www.openstreetmap.org/way/1499355513', 'Esri World Imagery z19 (aerial_clean in .audit/r3scratch/T3c/1499355513)'],
    // Taller NW corner volume of the CVS block; abuts 607743129 along shared edges (0 m2 overlap checked), so it keeps CVS brick and white roof.
    wall: '#a8604a', trim: '#e6e0d4', roofColor: '#cfcfcb', height: 9.8,
    windows: { type: 'storefront', floors: 2, floorHeight: 4.5 },
    roof: { shape: 'flat', parapet: 0.8, color: '#cfcfcb' },
    notes: 'Not a duplicate: the OSM ring only touches the CVS ring. Render-checked 2026-12-16 (.audit/r3scratch/w1).',
  },
  207085455: {
    name: 'Vigilante Coffee',
    sources: ['https://www.openstreetmap.org/way/207085455'],
    wall: '#a5583f', trim: '#2f3337', roofColor: '#7a7e83', height: 7,
    windows: { type: 'storefront', floors: 2, floorHeight: 3.5 },
    roof: { shape: 'flat', parapet: 0.6 },
  },
  227830303: {
    name: 'Cypress Building',
    sources: ['https://www.openstreetmap.org/way/227830303'],
    wall: '#c9b79c', trim: '#efe9dd', roofColor: '#7a7e83', height: 5,
    windows: { type: 'storefront', floors: 1, floorHeight: 4.5 },
    roof: { shape: 'flat', parapet: 0.6 },
  },

  // ---------------------------------------------------------------- North edge (added after the inventory widening)
  // Facilities Management grounds yard off Landscape Lane (west of the Xfinity Center / Lot 4), the Shuttle-UM base on
  // Paint Branch Drive, and the north end of Route 1. Photos: facilities.umd.edu/sites/default/files/UMDBuildings/<n>.jpg.
  // OSM names vs the facilities inventory: bldg 124 = Grounds Material & Equipment (7,372 sf) and 328 = Grounds
  // Operations & Maintenance (3,157 sf), the reverse of the OSM place_number tags; matched here by floor area.
  24941716: {
    name: 'Environmental Services Facility',
    sources: [
      'https://www.openstreetmap.org/way/24941716',
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/344.jpg',
      'https://facilities.umd.edu/info-resources/building-inventory',
    ],
    // 1985, 7,752 sf on one floor: beige stucco/block box, flat roof crowded with ducts, fans and a railing.
    wall: '#d6cbb4', trim: '#ece6d8', roofColor: '#c9c7c1', base: '#bdb29c',
    height: 5.2,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.4, rooftopUnits: 6, color: '#c9c7c1' },
    features: [
      { type: 'entrance', edge: 'E', at: 0.3, width: 3, height: 3.4, color: '#b7ad98' },
    ],
    notes: 'Inventory height 13.6 m was far too tall; photo shows one storey (~5 m) plus rooftop plant. Barbed-wire fence not modelled.',
  },
  24941728: {
    name: 'Wye Oak Building',
    sources: [
      'https://www.openstreetmap.org/way/24941728',
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/428.jpg',
      'https://facilities.umd.edu/info-resources/building-inventory',
    ],
    // 2013 Facilities Management office (13,520 sf, 2 floors): red-brick ground storey, light grey horizontal metal
    // siding on the upper storey, flat roof; recessed glazed lobby under the cantilevered upper floor at the north end.
    wall: '#dfe2e1', trim: '#c9cdcd', roofColor: '#d2d2ce',
    height: 8.4,
    parts: [
      {
        name: 'brick ground floor', height: 4.0, wall: '#a5523a', trim: '#c9cdcd',
        ring: [[38.996137, -76.943715], [38.995829, -76.943848], [38.995820, -76.943814], [38.995793, -76.943826], [38.995756, -76.943684], [38.996078, -76.943544], [38.996096, -76.943613], [38.996118, -76.943603], [38.996129, -76.943644], [38.996119, -76.943648]],
        windows: { type: 'georgian', floors: 1, floorHeight: 3.8, width: 1.2, spacing: 3.2, frame: '#d4d8d8' },
        roof: { shape: 'flat' },
      },
      {
        name: 'siding upper floor', minHeight: 4.0, height: 8.4, wall: '#dfe2e1', trim: '#c9cdcd',
        ring: [[38.996137, -76.943715], [38.995829, -76.943848], [38.995820, -76.943814], [38.995793, -76.943826], [38.995756, -76.943684], [38.996078, -76.943544], [38.996096, -76.943613], [38.996118, -76.943603], [38.996129, -76.943644], [38.996119, -76.943648]],
        windows: { type: 'georgian', floors: 1, floorHeight: 4.2, width: 1.5, spacing: 3.2, frame: '#d4d8d8' },
        roof: { shape: 'flat', parapet: 0.3, color: '#d2d2ce' },
      },
    ],
    features: [
      { type: 'glassBox', edge: 'E', at: 0.88, width: 9, depth: 1.2, height: 3.9, color: '#5f7480' },
      { type: 'entrance', edge: 'E', at: 0.82, width: 2.4, height: 3.0, color: '#3e4448' },
    ],
    notes: 'Lobby edge assumed from the photo (parking on the east, lobby at the north end). Inventory height 13.1 m was wrong; two storeys ~8.4 m.',
  },
  26764679: {
    name: 'Grounds Material and Equipment Building',
    sources: [
      'https://www.openstreetmap.org/way/26764679',
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/124.jpg',
      'https://facilities.umd.edu/info-resources/building-inventory',
    ],
    // 1988, 7,372 sf: long one-storey vehicle garage of painted light-grey block, six or seven roll-up bays on the
    // yard side, grey asphalt-shingle gable roof with vent stacks.
    wall: '#d9d8d2', trim: '#eceae4', roofColor: '#5f666c',
    height: 4.6,
    windows: { type: 'none' },
    roof: { shape: 'gable', pitch: 20, ridge: 'long', overhang: 0.3, color: '#5f666c' },
    features: [
      { type: 'entrance', edge: 'S', at: 0.2, width: 4.2, height: 4.0, color: '#2c2f33' },
      { type: 'entrance', edge: 'S', at: 0.35, width: 4.2, height: 4.0, color: '#2c2f33' },
      { type: 'entrance', edge: 'S', at: 0.5, width: 4.2, height: 4.0, color: '#a9adb0' },
      { type: 'entrance', edge: 'S', at: 0.65, width: 4.2, height: 4.0, color: '#2c2f33' },
      { type: 'entrance', edge: 'S', at: 0.8, width: 4.2, height: 4.0, color: '#a9adb0' },
    ],
    notes: 'Inventory height 13.1 m wrong (one storey). Bays placed on the south (yard) side from the aerial; dark = open bay, grey = closed roll-up door.',
  },
  24941788: {
    name: 'Grounds Operations and Maintenance Facility',
    sources: [
      'https://www.openstreetmap.org/way/24941788',
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/328.jpg',
      'https://facilities.umd.edu/info-resources/building-inventory',
    ],
    // 1988, 3,157 sf: pre-engineered metal building, light grey ribbed panels with brown corner trim, low-pitch metal
    // roof, roll-up doors. Attached to the east end of the Material & Equipment garage.
    wall: '#c9cacb', trim: '#5b4a3e', roofColor: '#9c9fa1',
    height: 4.4,
    windows: { type: 'none' },
    roof: { shape: 'gable', pitch: 8, ridge: 'long', overhang: 0.2, color: '#9c9fa1' },
    features: [
      { type: 'entrance', edge: 'S', at: 0.35, width: 4, height: 3.8, color: '#a9adb0' },
      { type: 'entrance', edge: 'S', at: 0.8, width: 3, height: 3.4, color: '#e3e3e0' },
    ],
    notes: 'Inventory height 11.8 m wrong; one-storey metal shed ~4.5 m. Door side guessed.',
  },
  368483993: {
    name: 'Heavy Equipment Building',
    sources: [
      'https://www.openstreetmap.org/way/368483993',
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/426.jpg',
      'https://facilities.umd.edu/info-resources/building-inventory',
    ],
    // 2012, 7,136 sf: tall high-bay garage clad in light grey horizontal ribbed metal with three large white roll-up
    // doors, plus a lower office/shop wing (same cladding, low-slope roof, canopy over a door) on its west side.
    wall: '#d4d7d8', trim: '#e9ebeb', roofColor: '#c4c6c4',
    height: 8.8,
    parts: [
      {
        name: 'high bay', height: 8.8,
        ring: [[38.995956, -76.942894], [38.995959, -76.942635], [38.996106, -76.942638], [38.996105, -76.942696], [38.996122, -76.942696], [38.996120, -76.942897]],
        windows: { type: 'none' }, roof: { shape: 'flat', parapet: 0.3, rooftopUnits: 2 },
      },
      {
        name: 'low wing', height: 4.6,
        ring: [[38.996055, -76.943170], [38.995984, -76.943168], [38.995988, -76.942895], [38.996058, -76.942896]],
        windows: { type: 'none' }, roof: { shape: 'shed', pitch: 6, high: 'E', color: '#b9bcbc' },
      },
    ],
    features: [
      { type: 'entrance', part: 0, edge: 'N', at: 0.2, width: 4.4, height: 5.2, color: '#f1f1ee' },
      { type: 'entrance', part: 0, edge: 'N', at: 0.5, width: 4.4, height: 5.2, color: '#f1f1ee' },
      { type: 'entrance', part: 0, edge: 'N', at: 0.8, width: 4.4, height: 5.2, color: '#f1f1ee' },
      { type: 'entrance', part: 1, edge: 'N', at: 0.85, width: 1.4, height: 2.4, canopy: true, color: '#6b3a2c' },
    ],
    notes: 'Inventory height 13 m wrong. Door facade taken as north (photo has the low wing to the right of the doors; the low wing is the west strip in OSM).',
  },
  1183440429: {
    name: 'Grounds Herbicide/Pesticide Storage Building',
    sources: [
      'https://www.openstreetmap.org/way/1183440429',
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/327.jpg',
    ],
    // Bldg 327: tiny white-painted block shed with a black steel door and a dark, weathered wood gable.
    wall: '#ecebe6', trim: '#2f3133', roofColor: '#3a3c3e',
    height: 2.7,
    windows: { type: 'none' },
    roof: { shape: 'gable', pitch: 30, ridge: 'long', overhang: 0.3, color: '#3a3c3e' },
    notes: 'Matched to umd.io bldg 327 by position (just south-west of the Wye Oak Building, as in the photo).',
  },
  612768078: {
    name: 'Grounds salt dome',
    sources: ['https://www.openstreetmap.org/way/612768078'],
    // Round ~16 m structure at the SW corner of the grounds yard; the aerial shows a ribbed conical roof, typical of a
    // road-salt storage dome.
    wall: '#b9b5ac', trim: '#d8d4cb', roofColor: '#7c7f80',
    height: 2.4,
    windows: { type: 'none' },
    roof: { shape: 'cone', rise: 7.2, color: '#7c7f80' },
    notes: 'Function (salt dome) inferred from the aerial shape only; no photo found. Total height kept near OSM ~9.6 m.',
  },
  699660033: {
    name: 'Grounds hoop house',
    sources: ['https://www.openstreetmap.org/way/699660033'],
    // White plastic-film quonset/hoop house by the research greenhouses (aerial).
    wall: '#e9ebe8', trim: '#e9ebe8', roofColor: '#eef0ed',
    height: 1.4,
    windows: { type: 'none' },
    roof: { shape: 'barrel', ridge: 'long', rise: 2.4, color: '#eef0ed' },
    notes: 'Inventory height 10.6 m was a default (no OSM height); real hoop house ~3.8 m.',
  },
  612767793: {
    name: 'Shuttle-UM Base (Shuttle Bus Facility)',
    sources: [
      'https://www.openstreetmap.org/way/612767793',
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/424.jpg',
      'https://facilities.umd.edu/info-resources/building-inventory',
    ],
    // Bldg 424 (2012, 10,947 sf): one-storey red-brick DOTS / Shuttle-UM operations building, grey split-face block
    // base, brick pilasters with cast-stone caps rising through a flat parapet, grey-framed four-pane windows.
    wall: '#a9583d', trim: '#d6d1c4', roofColor: '#8a8c8c', base: '#b9b6ae',
    height: 5.8,
    windows: { type: 'georgian', floors: 1, floorHeight: 5.0, width: 1.7, spacing: 3.0, frame: '#7c8186' },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 4, color: '#8a8c8c' },
    features: [
      { type: 'entrance', edge: 'S', at: 0.3, width: 3, height: 3.2, canopy: true, color: '#5d6266' },
    ],
    notes: 'OSM roof:shape=gabled is wrong (aerial and photo show flat parapet roofs). Buses park in the open lot east of the building.',
  },

  // Route 1, north end (off campus, brief)
  'r19050997_1733': {
    name: 'Tempo',
    sources: [
      'https://www.openstreetmap.org/relation/19050997',
      'https://tempocollegepark.com/wp-content/uploads/2024/11/1632_01.webp',
      'https://www.hyattsvillewire.com/2020/11/04/tempo-college-park/',
      'https://www.multihousingnews.com/gilbane-development-completes-978-bed-student-property/',
      'Esri World Imagery z19 (tiles 150102-150106 x 200385-200388)',
    ],
    // 2022 student housing (Gilbane, 296 units): one-storey tan stone base, seven storeys of light grey panel with
    // recessed navy-grey strips on Route 1, plum-brown end walls, SE corner tower in red-brown wood-look cladding with
    // a glazed lantern, three enclosed courtyards (OSM holes).
    wall: '#d7d9dd', trim: '#ffffff', roofColor: '#d3d3d0', base: '#b49a80',
    height: 27.2,
    windows: { type: 'georgian', floors: 7, floorHeight: 3.3, width: 1.3, spacing: 2.4, frame: '#3b4558', groundFloor: 'georgian' },
    roof: { shape: 'flat', parapet: 0.9, rooftopUnits: 5, color: '#d3d3d0' },
    features: [
      { type: 'band', y: 4.0, height: 0.4, color: '#8c7b6a' },
      { type: 'canopy', edge: 'facing:860,-945', at: 0.9, width: 14, depth: 2.5, height: 3.5, color: '#2a2d31' },
      { type: 'custom', name: 'tempoCorner' },
    ],
    notes: 'OSM outline kept: the aerial roof edge sits 6-10 m NW of it because the imagery is off-nadir (taken from the SE), the south edge matches the shopfronts. Stepped-down north bays (about one storey lower) are not modelled. Wood-look tower and dark strips are overlays built in custom/north-campus-east.js.',
  },
  612768053: {
    name: '7-Eleven',
    sources: ['https://www.openstreetmap.org/way/612768053'],
    // Small one-storey convenience store, light walls with the brand's green/orange/red stripe fascia (aerial + brand).
    wall: '#ebe7de', trim: '#2c7a47', roofColor: '#8a8c8c', height: 5.2,
    windows: { type: 'storefront', floors: 1, floorHeight: 4.5 },
    roof: { shape: 'flat', parapet: 0.6, color: '#8a8c8c' },
    features: [
      { type: 'band', y: 4.0, height: 0.25, color: '#d22e2a' },
      { type: 'band', y: 4.3, height: 0.25, color: '#f18a20' },
      { type: 'band', y: 4.6, height: 0.25, color: '#2c7a47' },
    ],
  },
  700437469: {
    name: 'College Park Car Wash',
    sources: ['https://www.openstreetmap.org/way/700437469', 'http://us1carwash.com/'],
    // Long, low self-serve car-wash block with open wash bays (notched OSM outline), grey gable roof (aerial).
    wall: '#d9cdb2', trim: '#3b5f8a', roofColor: '#6a6e72', height: 4.2,
    windows: { type: 'none' },
    roof: { shape: 'gable', pitch: 18, ridge: 'long', overhang: 0.4, color: '#6a6e72' },
    notes: 'Inventory height 12.5 m was a default; one-storey wash bays ~4 m. Colours guessed.',
  },
  302528831: {
    name: '8505 Baltimore Avenue',
    sources: ['https://www.openstreetmap.org/way/302528831'],
    // Two-storey older house-type commercial building with a brown shingled gable roof (aerial).
    wall: '#e4ded2', trim: '#f1ede4', roofColor: '#6e5747', height: 6.2,
    windows: { type: 'house', floors: 2 },
    roof: { shape: 'gable', pitch: 32, ridge: 'long', overhang: 0.4, color: '#6e5747' },
    notes: 'Aerial only; wall colour guessed.',
  },

  612767790: {
    name: 'Grounds yard shed west of Wye Oak Building',
    sources: [
      'https://www.openstreetmap.org/way/612767790',
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (z19-20)',
    ],
    wall: '#c9cacb', roofColor: '#3a3d40',
    height: 5.1,
    windows: { type: 'none' },
    roof: { shape: 'gable', pitch: 15, ridge: 'long', overhang: 0.2 },
    notes: 'Round 3 simple spec from 612767790.md; render-checked 2026-12-16 (.audit/r3scratch/w1). Long yard shed with light grey walls and very dark roof.',
  },

  1499355507: {
    name: 'Town Hall Liquor (8133 Baltimore Ave)',
    sources: [
      'https://www.openstreetmap.org/way/1499355507',
      'https://dirtamericana.com/wp-content/uploads/IMG_4464.jpeg',
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (z19)',
    ],
    wall: '#d8c9a8', trim: '#b3352b', roofColor: '#7a7d80',
    height: 4.4,
    windows: { type: 'storefront', floors: 1, floorHeight: 4 },
    roof: { shape: 'flat', parapet: 0.3, color: '#7a7d80' },
    features: [
      { type: 'band', y: 2.8, height: 0.5, color: '#b3352b' },
    ],
    notes: 'Round 3 simple spec from 1499355507.md; render-checked 2026-12-16 (.audit/r3scratch/w1). One-storey tan commercial building with red awning band, now demolished or pending redevelopment.',
  },

  1499355515: {
    name: 'Former BP gas station (8153 Baltimore Ave)',
    sources: [
      'https://www.openstreetmap.org/way/1499355515',
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (z19)',
    ],
    wall: '#d8c9a8', roofColor: '#7a7d80',
    height: 5.0,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.3, color: '#7a7d80' },
    notes: 'Round 3 simple spec from nce-small.md; render-checked 2026-12-16 (.audit/r3scratch/w1). L-shaped pad, former gas station.',
  },

  1499355451: {
    name: 'Grain silo',
    sources: [
      'https://www.openstreetmap.org/way/1499355451',
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (z20)',
    ],
    wall: '#b8bbbd', roofColor: '#b8bbbd',
    height: 14.4,
    windows: { type: 'none' },
    roof: { shape: 'cone', rise: 2, color: '#b8bbbd' },
    notes: 'Round 3 simple spec from nce-small.md; render-checked 2026-12-16 (.audit/r3scratch/w1). Cylindrical silo with conical roof.',
  },

  extra: [
    // OSM pitch way 23579569 (x -262..-231, z -744..-720): one sand pit with two courts side by side, nets E-W,
    // court long axis N-S.
    { name: 'La Plata Beach volleyball (west court)', kind: 'volleyball', center: [38.992628, -76.944805], rotation: 0 },
    { name: 'La Plata Beach volleyball (east court)', kind: 'volleyball', center: [38.992628, -76.944635], rotation: 0 },
  ],
};
