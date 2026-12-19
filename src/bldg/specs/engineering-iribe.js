// Building specs for the engineering-iribe zone. Format: docs/buildings/SPEC.md
// Research notes: docs/buildings/research/engineering-iribe.md
// Includes the Brendan Iribe Center (684949095) and its duplicate vestibule part (698370196), which the inventory
// lists under east-campus but which belong to this zone by agreement.

import { unproj } from '../../data.js';

const HDR = 'https://hdrinc.com/node/2393';
const IRIBE_SRC = [
  HDR,
  'https://commons.wikimedia.org/wiki/File:Iribe_Center_UMD_College_Park_MD.jpg',
  'https://www.hdrinc.com/sites/default/files/styles/carousel_image/public/2021-03/university-maryland-brendan-iribe-science-engineering-auditorium-building.jpg',
  'https://www.hdrinc.com/sites/default/files/styles/carousel_image/public/2021-03/university-maryland-brendan-iribe-science-engineering-cantilever.jpg',
  'https://www.hdrinc.com/sites/default/files/styles/carousel_image/public/2019-05/brendan-iribe-center-computer-science-engineering-corner.jpg',
  'https://www.hdrinc.com/sites/default/files/styles/carousel_image/public/2021-03/university-maryland-brendan-iribe-science-engineering-elevation.jpg',
  'https://www.metalarchitecture.com/projects/brendan-iribe-center-for-computer-science-and-engineering-college-park-md/print/',
  'https://www.glengery.com/design-channel/podcasts/design-vault-ep-31-brendan-iribe-center-simon-trumble',
  'https://en.wikipedia.org/wiki/Iribe_Center',
  'https://www.openstreetmap.org/way/684949095',
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (z19/z20 around 38.9893,-76.9362)',
];
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer';
const osm = (id) => `https://www.openstreetmap.org/${String(id).startsWith('r') ? 'relation/' + String(id).slice(1).split('_')[0] : 'way/' + id}`;

// Iribe palette
const IR_GLASS = '#8fa9b8';   // blue-grey reflective curtain wall
const IR_MULL = '#cfd6da';    // light aluminium mullions (curtain + shutters: true makes 'frame' the glass tint)
const IR_COPPER = '#c0622f';  // copper/orange sunshade bands and end panels
const IR_SILVER = '#b7bdc1';  // aluminium louvre screen, soffit, V-columns
const IR_BRICK = '#a8553a';   // Glen-Gery molded brick of the auditorium drum
const IR_ROOFCU = '#9c5a35';  // copper-brown standing-seam auditorium roof

// UMD north-campus science buildings (1940s to 1960s): red brick, limestone trim, flat roofs
const BRICK = '#a5523a', BRICK2 = '#9c5a44', LIME = '#d9d1c1', TRIM = '#efe6d6', FLAT = '#7b7d80';

export default {
  // ------------------------------------------------------------------ Iribe Center
  684949095: {
    name: 'Brendan Iribe Center for Computer Science and Engineering',
    sources: IRIBE_SRC,
    wall: IR_MULL, trim: '#d6dde1', base: '#6f7a80',
    height: 30,
    windows: { type: 'curtain', floors: 6, floorHeight: 4.4, width: 1.5, spacing: 1.6, frame: IR_GLASS, shutters: true },
    roof: { shape: 'flat', parapet: 0.3, rooftopUnits: 4, color: '#c9cccd' }, // colour inside the object (a second 'roof' key would drop it)
    // Massing: 6-storey curved glass tower (boomerang: south bar on Campus Dr + NW wing on Paint Branch Dr),
    // its east end cantilevered two storeys over the plaza on V-shaped silver columns; a low glass lobby on the
    // courtyard (north) side; and the elliptical brick Antonoff Auditorium drum with a sloping copper roof.
    // Rings are the OSM outline (way 684949095) split along chords; see the research note.
    parts: [
      { // tower, west + middle (solid to the ground)
        ring: [[38.989245, -76.9363361], [38.9891689, -76.9359177], [38.9891625, -76.9358568], [38.9891579, -76.9358133],
          [38.9891731, -76.935758], [38.9889789, -76.935758], [38.9889585, -76.9359213], [38.9889556, -76.9359737],
          [38.9889583, -76.9360728], [38.9889573, -76.9360973], [38.9889687, -76.9364468], [38.9889813, -76.9365232],
          [38.9890126, -76.9365896], [38.9890534, -76.9366436], [38.9891059, -76.9366814], [38.9893487, -76.9368699],
          [38.9894485, -76.9367516], [38.98949, -76.936701], [38.9894148, -76.9365971], [38.9893774, -76.9365454],
          [38.9892859, -76.936419]],
        height: 30, wall: IR_MULL,
        windows: { type: 'curtain', floors: 6, floorHeight: 4.4, width: 1.5, spacing: 1.6, frame: IR_GLASS, shutters: true },
        roof: { shape: 'flat', parapet: 0.3, rooftopUnits: 4, color: '#c9cccd' },
      },
      { // tower, east end: cantilevered 2 storeys over the plaza (V-columns underneath)
        ring: [[38.9891731, -76.935758], [38.9891293, -76.9355415], [38.988989, -76.9355674], [38.9889589, -76.935573],
          [38.9889789, -76.935758]],
        height: 30, minHeight: 9, wall: IR_MULL,
        windows: { type: 'curtain', floors: 6, floorHeight: 4.4, width: 1.5, spacing: 1.6, frame: IR_GLASS, shutters: true },
        roof: { shape: 'flat', parapet: 1.1, color: '#7d9a5a' }, // rooftop garden terrace with glass rail
      },
      { // low glass lobby / connector on the courtyard side, incl. the NW entrance vestibule
        ring: [[38.989245, -76.9363361], [38.9892887, -76.9362447], [38.9893067, -76.9362621], [38.9893246, -76.9362315],
          [38.9893427, -76.9362006], [38.9893221, -76.9361808], [38.9893383, -76.9361454], [38.9893687, -76.9361025],
          [38.9893948, -76.936134], [38.9894176, -76.9358366], [38.9891689, -76.9359177]],
        height: 9, wall: '#e4e8ea',
        windows: { type: 'curtain', floors: 2, floorHeight: 4.5, width: 1.6, spacing: 1.7, frame: '#9fc0cf', shutters: true },
        roof: { shape: 'flat', parapet: 0.6, color: IR_SILVER },
      },
      { // Antonoff Auditorium: elliptical brick drum, sloping copper roof (higher towards the tower)
        ring: [[38.9893948, -76.936134], [38.9894282, -76.9361427], [38.9894917, -76.9361427], [38.9895439, -76.9361367],
          [38.989557, -76.9361315], [38.9895725, -76.9361253], [38.989597, -76.9361072], [38.98962, -76.9360562],
          [38.98962, -76.9360106], [38.9896158, -76.9359577], [38.9896145, -76.9359486], [38.9896109, -76.9359244],
          [38.9895927, -76.9358862], [38.9895746, -76.9358685], [38.9895449, -76.935863], [38.9895411, -76.9358259],
          [38.9895368, -76.9357853], [38.9894176, -76.9358366]],
        height: 13, wall: IR_BRICK, noBands: true, // the tower's copper bands must not wrap the brick drum
        windows: { type: 'none' },
        roof: { shape: 'shed', pitch: 14, color: IR_ROOFCU, overhang: 0.4 },
      },
    ],
    features: [
      // copper sunshade bands at every floor line (south/curved facades); silver louvre screen as the top band
      { type: 'band', y: 4.7, height: 0.55, color: IR_COPPER },
      { type: 'band', y: 9.1, height: 0.55, color: IR_COPPER },
      { type: 'band', y: 13.5, height: 0.55, color: IR_COPPER },
      { type: 'band', y: 17.9, height: 0.55, color: IR_COPPER },
      { type: 'band', y: 22.3, height: 0.55, color: IR_COPPER },
      { type: 'band', y: 26.7, height: 0.55, color: IR_COPPER },
      { type: 'band', y: 28.3, height: 2.6, color: IR_SILVER }, // starts above the top copper band: overlapping, the two flickered
      // main entrance on Campus Drive, glass doors under a canopy. At the OSM entrance node 6417808817 (38.9889573, -76.9360973):
      // the west end of the south run, where the curve begins (the run is 45.4 m, so 0.07 is 3.2 m in: the 6 m door starts flush there)
      { type: 'entrance', edge: 'S', at: 0.07, width: 6, height: 4.2, canopy: true, color: '#5d6d76' },
      // courtyard-side entrance: glass vestibule next to the auditorium, facing the north lawn/plaza
      { type: 'entrance', edge: 'facing:480,-374', at: 0.5, width: 3.2, height: 4, canopy: false, color: '#5d6d76' },
      // the wall curves here, so the flat sign stands 0.9 m off it (flush, the curve swallowed the middle letters)
      { type: 'sign', edge: 'S', at: 0.3, text: 'IRIBE CENTER', y: 3.0, width: 8, offset: 0.9, font: 'sans', color: '#f4f6f7' },
    ],
    notes: 'Real look: 6 storeys of blue-grey glass with copper-orange sunshade bands, vertical glass/white fins on ' +
      'the west and east ends, silver louvred rooftop screen; east end cantilevers ~2 storeys over the plaza on ' +
      'splayed silver V-columns (part uses minHeight: 9, which SPEC.md parts do not define yet, so a renderer ' +
      'that ignores it draws a solid block; the V-columns would need a custom builder). The brick auditorium drum ' +
      'is really an ellipse with brick that "falls out" of the wall; its roof is a curved copper surface. The ' +
      'OSM outline traces the upper floors. Floor height 4.4 m is estimated from photos.',
  },
  698370196: {
    name: 'Iribe Center courtyard-entrance vestibule (duplicate OSM building:part)',
    sources: ['https://www.openstreetmap.org/way/698370196', 'https://www.openstreetmap.org/way/684949095', HDR],
    hide: true,
    notes: 'The "glitched building at the Iribe inner entrance". OSM way 698370196 is a 17 m2, 4.8 m building:part ' +
      '(also tagged building=yes, entrance node 6417812294) whose 4 nodes are shared with the Iribe outline: Iribe\'s ' +
      'own ring already detours around it, so the bake extrudes it a second time inside Iribe. Three of its walls ' +
      'are coplanar with Iribe walls (z-fighting, two facade styles flickering) and its roof is buried in Iribe. ' +
      'Hidden; the vestibule is kept as part of the Iribe lobby part.',
  },

  // ------------------------------------------------------------------ engineering quad
  23546641: {
    name: 'Glenn L. Martin Hall',
    sources: ['https://commons.wikimedia.org/wiki/File:Glenn_L_Martin_Hall.jpg', osm(23546641), ESRI],
    wall: BRICK, trim: TRIM, roofColor: FLAT, base: '#7d3a2a',
    height: 17,
    windows: { type: 'georgian', floors: 4, floorHeight: 4.0, width: 1.3, spacing: 3.5 },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 3 },
    features: [
      // limestone entrance pavilion on the south (quad) side, rising a little above the brick wings
      { type: 'custom', name: 'martinPortal', edge: 'facing:299,-298' },
      { type: 'entrance', edge: 'facing:299,-298', width: 4.2, height: 3.2, steps: 4, color: LIME },
      { type: 'custom', name: 'martinPortal', edge: 'facing:375,-298' }, // east pavilion (x 368-382), same limestone loggia
      { type: 'sign', edge: 'facing:299,-298', text: 'GLENN L. MARTIN HALL', y: 17.5, width: 11, offset: 0.8, color: '#524f48', panel: '#d9d0bd' },
      { type: 'band', y: 16.6, height: 0.4, color: LIME },
      { type: 'band', y: 1.4, height: 0.5, color: '#8a8a82' },
    ],
    notes: 'Photo shows 3 brick storeys above a raised basement plus the limestone entrance block; OSM levels=5 ' +
      'probably counts basement and penthouse. Pavilion position (about a fifth of the way from the west end) ' +
      'estimated from the photo.',
  },
  23546680: {
    name: 'Engineering Laboratory Building (C.D. Mote Jr. Engineering Laboratory)',
    sources: [osm(23546680), ESRI, 'https://facilities.umd.edu/sites/default/files/UMDBuildings/089.jpg'],
    wall: BRICK2, trim: TRIM, roofColor: FLAT, base: '#7d3a2a',
    height: 10,
    windows: { type: 'georgian', floors: 2, floorHeight: 4.4, width: 1.4, spacing: 3.6 },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 5 },
    features: [
      { type: 'custom', name: 'labGlazing', edge: 'N', width: 99, sill: 1, height: 8.4, floors: 2, spacing: 2.1, depth: 0.22, color: '#83999f' },
      { type: 'custom', name: 'labGlazing', edge: 'S', width: 99, sill: 1, height: 8.4, floors: 2, spacing: 2.1, depth: 0.22, color: '#83999f' }, // S face assumed glazed like the N (unverified)
      { type: 'entrance', edge: 'N', at: 0.18, width: 2.5, height: 2.8, ground: true, color: '#c9cfc9' },
      { type: 'band', y: 9.5, height: 0.5, color: '#7e8384' },
      { type: 'band', y: 4.6, height: 0.9, color: '#8f9798' },
    ],
    notes: 'Long high-bay laboratory elevation with silver curtain-wall mullions, a low brick sill and a service court; glazing width estimated from the Facilities photo.',
  },
  23546738: {
    name: 'Satellite Central Utilities Building (DTP-4)',
    sources: [osm(23546738), ESRI],
    wall: '#a35a43', trim: '#cfc8bb', roofColor: '#6e7276',
    height: 11,
    windows: { type: 'ribbon', floors: 2, floorHeight: 5.4, width: 2.4, spacing: 4 },
    roof: { shape: 'barrel', rise: 4, color: '#5a606a', rooftopUnits: 4 },
    features: [
      { type: 'custom', name: 'roofBlock', ring: [[291,-429.5],[302,-429.5],[302,-416.5],[291,-416.5]], minHeight: 13.5, height: 18.6, wall: '#7f868c', roof: { shape: 'flat' } },
      { type: 'custom', name: 'roofBlock', ring: [[304.5,-429.5],[320.5,-429.5],[320.5,-416.5],[304.5,-416.5]], minHeight: 13.5, height: 18.6, wall: '#7f868c', roof: { shape: 'flat' } },
    ],
    notes: 'Utility plant. Photo: barrel-vaulted metal roof with open steel cooling frames up to the OSM 18.6 m; ' +
      'eave 14 m plus a 3.2 m barrel rise plus roof equipment (P4 fix 2026-12-16). Glass stair tower and garage doors at the ends not modelled.',
  },
  // E.A. Fernandez IDEA Factory (opened 2022) and the M-NCPPC building shapes that make up the complex
  964454799: {
    name: 'E.A. Fernandez IDEA Factory',
    sources: ['https://commons.wikimedia.org/wiki/File:IDEA_Factory_UMD_College_Park_MD.jpg', 'https://www.clarkconstruction.com/our-work/projects/umd-ea-fernandez-idea-factory', 'https://eng.umd.edu/facilities/idea-factory', osm(964454799)],
    wall: '#dcd9d1', trim: '#efedea', roofColor: '#a9abad', base: '#5b5150',
    height: 22,
    windows: { type: 'storefront', floors: 5, floorHeight: 4.4, width: 1.0, spacing: 5.5, groundFloor: 'curtain' },
    roof: { shape: 'flat', parapet: 1.1 },
    features: [
      { type: 'glassBox', edge: 'S', at: 0.25, width: 16, depth: 1.4, height: 5, color: '#92a6a7' },
    ],
    notes: 'Five surveyed volumes form the tall lab, the rooftop café terrace and the bridge to Kim. The custom plaza window uses violet and turquoise panels for the dichroic glass.',
  },
  1499355517: {
    name: 'IDEA Factory, tall block (unnamed OSM shape)',
    sources: [osm(1499355517), 'https://commons.wikimedia.org/wiki/File:IDEA_Factory_UMD_College_Park_MD.jpg'],
    wall: '#dcd9d1', trim: '#efedea', roofColor: '#a9abad', base: '#5b5150',
    windows: { type: 'slit', floors: 6, floorHeight: 4.4, width: 0.8, spacing: 7 },
    roof: { shape: 'flat', parapet: 0.6 },
    notes: 'M-NCPPC shape, height 26.95 m; matches the white precast tower of the IDEA Factory in the photo.',
  },
  1499355424: {
    name: 'IDEA Factory, stair/connector (unnamed OSM shape)',
    sources: [osm(1499355424)],
    wall: '#4f4a4b', trim: '#d9d6d0', roofColor: '#8d8f91',
    windows: { type: 'curtain', floors: 5, floorHeight: 4.4 },
    roof: { shape: 'flat' },
    features: [{ type: 'custom', name: 'ideaWindow', edge: 'facing:352,-488' }],
  },
  1499355426: {
    name: 'IDEA Factory, east block (unnamed OSM shape)',
    sources: [osm(1499355426)],
    wall: '#dcd9d1', trim: '#efedea', roofColor: '#a9abad', base: '#5b5150',
    windows: { type: 'storefront', floors: 4, floorHeight: 4.4, width: 1.2, spacing: 3.5, groundFloor: 'curtain' },
    roof: { shape: 'flat', parapet: 0.6 },
  },
  1499355425: {
    name: 'IDEA Factory, low east pavilion / terrace (unnamed OSM shape)',
    sources: [osm(1499355425), ESRI],
    wall: '#5b5150', trim: '#d9d6d0', roofColor: '#8d8f91',
    windows: { type: 'curtain', floors: 1, floorHeight: 5 },
    roof: { shape: 'flat', parapet: 0.15, color: '#aea99e' },
    features: [{ type: 'stairs', from: [355,-493], to: [340,-493], width: 6, rise: 5.1, landing: 2.5 }],
    notes: 'The café roof is the terrace. The broad flight rises westward beside the pavilion from Kim Plaza.',
  },
  1499355423: {
    name: 'IDEA Factory, glass bridge stair (unnamed OSM shape)',
    sources: [osm(1499355423)],
    wall: '#8fa9b8', trim: '#e3e6e8', roofColor: '#8d8f91',
    minHeight: 4.4,
    windows: { type: 'curtain', floors: 1, floorHeight: 4.2, shutters: true, frame: '#94a8ad' },
    roof: { shape: 'flat' },
  },

  // ------------------------------------------------------------------ science buildings along Regents/Campus Dr
  23580263: {
    name: 'Hornbake Library',
    sources: [
      'https://commons.wikimedia.org/wiki/File:UMD_Hornbake_Library.JPG',
      'https://commons.wikimedia.org/wiki/File:Hornbake_Library,_main_entrance,_August_21,_2006.jpg',
      osm(23580263), ESRI,
    ],
    wall: '#a85a3e', trim: '#e8e2d4', roofColor: FLAT, base: '#d2cab9',
    height: 18,
    windows: { type: 'georgian', floors: 5, floorHeight: 3.5, width: 1.2, spacing: 4.2 },
    roof: { shape: 'flat', parapet: 1.0 },
    features: [
      // low hipped slate roof over the central block (x 0-54, z -221..-254); wings stay flat
      { type: 'custom', name: 'roofBlock', ring: [[0.3,-221.3],[53.2,-221.3],[53.2,-253.5],[0.3,-253.5]], minHeight: 17.6, height: 20.8, wall: '#a85a3e', roof: { shape: 'hip', pitch: 14, color: '#4f565e', overhang: 0.2 } },
      // giant Tuscan colonnade in antis, flat entablature with balustrade and "R. LEE HORNBAKE LIBRARY"
      { type: 'portico', edge: 'facing:-12,-238', columns: 6, width: 24, depth: 4, height: 14, order: 'doric', pediment: false, steps: 3 },
      { type: 'custom', name: 'libraryBalustrade', edge: 'facing:-12,-238', height: 15.85 },
      { type: 'sign', edge: 'facing:-12,-238', text: 'R. LEE HORNBAKE LIBRARY', y: 14.3, width: 16, offset: 4.4, panel: '#ded7c8', color: '#58524a' },
      { type: 'entrance', edge: 'facing:-12,-210', width: 3.8, height: 3.2, color: LIME, ground: true },
      { type: 'entrance', edge: 'facing:-12,-266', width: 3.8, height: 3.2, color: LIME, ground: true },
      { type: 'band', y: 4.2, height: 0.5, color: '#d9d1c1' },
      { type: 'band', y: 15.6, height: 0.8, color: '#d9d1c1' },
    ],
    notes: 'Six columns and a balustraded roof face west over Hornbake Plaza. The south wing has a separate entrance on this side.',
  },
  24305537: {
    name: 'Plant Science Building',
    sources: [osm(24305537), ESRI, 'https://facilities.umd.edu/sites/default/files/UMDBuildings/036.jpg'],
    wall: BRICK2, trim: TRIM, roofColor: FLAT, base: '#7d3a2a',
    height: 17,
    windows: { type: 'georgian', floors: 4, floorHeight: 4.0, width: 2, spacing: 3.7, frame: '#dbd8cd' },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 6 },
    features: [
      { type: 'entrance', edge: 'facing:96,-295', width: 4.3, height: 4.6, ground: true, color: LIME },
      { type: 'band', y: 4.8, height: 0.55, color: LIME },
      { type: 'band', y: 12.2, height: 0.35, color: LIME },
      { type: 'band', y: 16.4, height: 0.7, color: '#d5cbb7' },
      // rooftop greenhouse over the east wing (teal glass roof, about 14 x 42 m)
      { type: 'custom', name: 'roofBlock', ring: [[70,-324],[84,-324],[84,-284],[70,-284]], minHeight: 16.6, height: 18.2, wall: '#86b4b0', roof: { shape: 'gable', pitch: 20, ridge: 'long', color: '#6fa9a6' } },
    ],
    notes: 'Tall brick lab ranges have grouped sash, pale string courses and a stone door surround. The rooftop plant block remains approximate. Greenhouse roof profile and the entry portico face are unresolved (photo 1 suggests the SE corner).',
  },
  23887405: {
    name: 'Geology Building',
    sources: [osm(23887405), ESRI],
    wall: BRICK, trim: TRIM, roofColor: '#4e5560', base: '#7d3a2a',
    height: 13,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.9, width: 1.2, spacing: 3.6 },
    roof: { shape: 'hip', pitch: 30, overhang: 0.3 },
    features: [
      // central 4-column pedimented portico on the east (Regents Drive) facade, two tall chimneys at the ridge ends
      { type: 'portico', edge: 'E', columns: 4, width: 8.5, depth: 2.6, height: 11.5, order: 'doric', pediment: true, steps: 4, color: '#eee9dd' },
      { type: 'chimneys', count: 2, color: '#8e4a38' },
    ],
    notes: 'Narrow N-S Georgian brick block with a dark pitched roof in the aerial; OSM levels=4 likely includes ' +
      'the basement.',
  },
  613049694: {
    name: 'Shed by Geology Building',
    sources: [osm(613049694), ESRI],
    wall: '#b8b0a2', height: 3.2,
    roof: { shape: 'gable', pitch: 25, color: '#5b5e62' },
  },
  23888747: {
    name: 'John S. Toll Physics Building',
    sources: [osm(23888747), 'https://sites.google.com/umd.edu/umd-campus-history-map/home/john-s-toll-physics-building', ESRI],
    wall: BRICK, trim: TRIM, roofColor: FLAT, base: '#7d3a2a',
    height: 12,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.6, width: 1.3, spacing: 3.4 },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 4 },
    features: [
      { type: 'portico', edge: 'facing:147,-230', columns: 4, width: 13.5, depth: 3.1, height: 9.4, steps: 3, order: 'doric', pediment: false, color: '#eee9dd' },
      { type: 'sign', edge: 'facing:147,-230', text: 'JOHN S. TOLL PHYSICS BUILDING', width: 10.5, y: 9.5, offset: 3.6, panel: '#eee9dd', color: '#625c55' },
      { type: 'band', y: 11.6, height: 0.5, color: LIME },
      // set-back fourth (attic) row over the centre of the south range
      { type: 'custom', name: 'roofBlock', ring: [[124,-248],[172,-248],[172,-272],[124,-272]], minHeight: 11.5, height: 15, wall: BRICK, roof: { shape: 'flat', parapet: 0.4 } },
    ],
    notes: 'The Campus Drive entrance has a flat, lettered entablature on four white columns. The curved lecture room at the east end follows the original outline.',
  },
  612768392: {
    name: 'The University of Maryland Physics Vortex',
    sources: [osm(612768392), ESRI],
    wall: '#b8b0a2', height: 4.3,
    roof: { shape: 'gable', pitch: 20, color: '#6a6d70' },
    notes: 'Small single-storey shed-like structure between Physics and Chemistry; nature unclear.',
  },
  23546586: {
    name: 'William E. Kirwan Hall (Mathematics Building)',
    sources: [osm(23546586), 'https://api.umd.io/v1/map/buildings', ESRI],
    wall: BRICK, trim: TRIM, roofColor: FLAT, base: '#7d3a2a',
    height: 17,
    windows: { type: 'georgian', floors: 4, floorHeight: 4.0, width: 1.3, spacing: 3.4 },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 2 },
    features: [
      // domed rotunda at the SW arm (ring vertices 13-17)
      { type: 'custom', name: 'roofBlock', ring: Array.from({ length: 12 }, (_, i) => [218.5 + 9.5 * Math.cos(i * Math.PI / 6), -262 + 9.5 * Math.sin(i * Math.PI / 6)]), minHeight: 16.6, height: 18.5, wall: '#a04c36', roof: { shape: 'dome', rise: 4.5, color: '#7f8a8c' } },
      // hexastyle pedimented limestone portico with a wide stair, facing SE over the plaza
      { type: 'portico', edge: 'facing:252,-250', columns: 6, width: 16, depth: 4, height: 13.5, order: 'doric', pediment: true, steps: 12, color: '#e9e5da' },
    ],
    notes: 'Brick wings, flat roof. P4 2026-12-16: the signature SE portico added (position from the Facilities photo + ring ' +
      'vertices 2-6). The circular domed rotunda at the SW arm (ring vertices 13-17, not glazed) is not modelled yet.',
  },
  'r2063641_1723': {
    name: 'Chemistry Building',
    sources: [osm('r2063641_1723'), 'https://chem.umd.edu/news/new-chemistry-building-dedicated', 'https://today.umd.edu/new-chemistry-building-dedicated', ESRI],
    wall: BRICK, trim: TRIM, roofColor: FLAT, base: '#7d3a2a',
    height: 18,
    windows: { type: 'ribbon', floors: 4, floorHeight: 4.2, width: 1.6, spacing: 2.6 },
    roof: { shape: 'flat', parapet: 0.9, rooftopUnits: 8 },
    features: [
      { type: 'custom', name: 'chemistryCrown' },
      { type: 'custom', name: 'labGlazing', edge: 'facing:281,-404', width: 66, sill: 4.4, height: 12.8, floors: 3, spacing: 2.6, depth: 0.85, color: '#8f9ea3' },
      { type: 'custom', name: 'labGlazing', edge: 'facing:281,-404', width: 66, sill: 0.3, height: 4, floors: 1, spacing: 2.6, depth: 0.4, color: '#5d7480' }, // glass lobby under the fin wall
      // brick crown continues over the glass pavilion to the chamfered south end
      { type: 'custom', name: 'roofBlock', ring: [[240,-377],[260,-377],[260,-359],[254,-353],[240,-353]], minHeight: 17.6, height: 25.2, wall: '#a95e42', roof: { shape: 'flat', parapet: 0.4, color: '#b3b4ad' } },
      { type: 'colonnade', edge: 'facing:262,-350', columns: 3, width: 11, height: 4.5, order: 'doric', color: '#f0efea', depth: 1.2 },
      { type: 'glassBox', edge: 'facing:262,-350', width: 12.5, depth: 1.4, height: 17, color: '#799ba7' },
    ],
    notes: 'Older brick wings enclose the courtyard. Ballinger’s taller replacement wing follows the east side of Regents Drive with silver blades, a glazed end bay and a continuous brick crown.',
  },
  23937504: {
    name: 'J.M. Patterson Building',
    sources: [osm(23937504), ESRI],
    wall: BRICK, trim: TRIM, roofColor: FLAT, base: '#7d3a2a',
    height: 13,
    windows: { type: 'georgian', floors: 3, floorHeight: 4.2, width: 1.3, spacing: 3.6 },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 4 },
    features: [
      // four white round columns carrying a flat entablature lettered with the name, on the south front
      { type: 'portico', edge: 'facing:140,-465', columns: 4, width: 11, depth: 3, height: 7.4, order: 'doric', pediment: false, steps: 5, color: '#f2f0ea' },
      { type: 'band', y: 8.3, height: 0.5, color: '#cfc3a8' },
      { type: 'sign', edge: 'facing:140,-465', text: 'J. M. PATTERSON BUILDING', y: 6.6, width: 9.5, offset: 3.2, panel: '#f2f0ea', color: '#5b564f' },
    ],
  },
  'r20447085_1738': {
    name: 'Chemical and Nuclear Engineering Building',
    sources: [osm('r20447085_1738'), 'https://api.umd.io/v1/map/buildings', 'https://facilities.umd.edu/sites/default/files/UMDBuildings/090.jpg', ESRI],
    // The OSM inner ring is the recessed entrance court; its front wall closes it off. Build the mass from its
    // footprint with the court cut open to the south facade (a notch instead of a hole), so it reads as a deep open
    // porch between the two brick piers under the lettered limestone beam. Features still measure from the OSM ring, so 'S'
    // remains the full south frontage centred on the porch.
    parts: [{
      height: 12,
      ring: [
        [264.9,-528.6],[265.3,-482.4],[266,-482.4],[266,-474.8],
        [243.8,-474.6],[243.8,-476.0],[243.7,-481.8],[222.2,-481.5],[222.3,-475.7],[222.3,-474.4],
        [200,-474.2],[199.9,-481.9],[200.5,-481.9],[200.4,-502.8],[182.8,-502.7],[182.7,-510.9],
        [184.9,-510.9],[184.9,-512.9],[182.7,-512.9],[182.5,-528.3],[196.3,-528.4],[196.2,-541.8],
        [216.1,-542],[216.4,-504.2],[240.3,-504.4],[240.2,-511],[246.6,-511],[246.4,-504.4],
        [252.2,-504.5],[252.1,-515.3],[250.1,-515.3],[250.1,-518.5],[252,-518.5],[251.9,-528.4],
        [230.1,-528.2],[230,-546.8],[265.4,-547.1],[265.6,-528.6],
      ].map(([x, z]) => unproj(x, z)),
    }],
    wall: BRICK2, trim: TRIM, roofColor: FLAT, base: '#7d3a2a',
    height: 12,
    windows: { type: 'georgian', floors: 2, floorHeight: 5, width: 1.6, spacing: 2.9, frame: '#d6d6cc' },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 4 },
    features: [
      { type: 'band', y: 11.75, height: 0.22, color: '#8f9396' }, // thin metal coping
      { type: 'sign', edge: 'S', text: 'CHEMICAL & NUCLEAR ENGINEERING BUILDING', y: 10.6, width: 13, offset: 0.18, color: '#2f2b26' },
      { type: 'custom', name: 'chePortico' }, // the entrance: beam, piers, glass doors, walk and planting
    ],
    notes: 'Unnamed in OSM; identified as CHE from the UMD building list (38.99061,-76.93954). U-shaped around a ' +
      'parking court open to the north. South entrance after the UMD Facilities photo (building 090): a deep ' +
      'limestone beam with the name on two brick piers, glass doors on the west side wall, junipers to the sidewalk.',
  },
  23544624: {
    name: 'Regents Drive Parking Garage',
    sources: [osm(23544624), ESRI],
    wall: '#a9684f', trim: '#cfc8bc', roofColor: '#3e4650', // red-brick spandrels between the open decks
    height: 18,
    windows: { type: 'garage', floors: 6, floorHeight: 3.0, width: 6, spacing: 7 },
    roof: { shape: 'flat', parapet: 1.1 },
    features: [
      // two glazed stair towers on the SW corner, and the round concrete drum at the corner bump (outline vertices 5-9)
      { type: 'custom', name: 'roofBlock', ring: [[-9.5,-372],[-3.5,-372],[-3.5,-366.5],[-9.5,-366.5]], minHeight: 16, height: 22.5, wall: '#9fb3ba', roof: { shape: 'flat' } },
      { type: 'custom', name: 'roofBlock', ring: [[-9.5,-383],[-3.5,-383],[-3.5,-377.5],[-9.5,-377.5]], minHeight: 16, height: 22.5, wall: '#9fb3ba', roof: { shape: 'flat' } },
      { type: 'custom', name: 'roofBlock', ring: Array.from({ length: 10 }, (_, i) => [3 + 6 * Math.cos(i * Math.PI / 5), -361 + 6 * Math.sin(i * Math.PI / 5)]), minHeight: 0, height: 19, wall: '#b9b3a7', roof: { shape: 'flat' } },
    ],
    notes: 'Concrete multi-storey garage; the top deck is covered with dark solar-panel canopies (aerial), ' +
      'hence the dark roof colour.',
  },

  // ------------------------------------------------------------------ west end (Biosciences, Microbiology)
  'r9681971_1730': {
    name: 'Biosciences Research Building',
    sources: [osm('r9681971_1730'), ESRI],
    wall: '#a65a40', trim: TRIM, roofColor: '#5a6068', base: '#c9c0b0',
    footprint: [[38.9891833, -76.9432661], [38.9891808, -76.9433836], [38.9893088, -76.9433882], [38.9893306, -76.9423643], [38.9891995, -76.9423597], [38.9891989, -76.9423848], [38.9888982, -76.9423877], [38.9888858, -76.9429579], [38.9889744, -76.9429579], [38.9889744, -76.9428654], [38.9891734, -76.9428654], [38.9891734, -76.943048], [38.9886217, -76.943048], [38.9886202, -76.9432463]],
    height: 13,
    windows: { type: 'georgian', floors: 3, floorHeight: 4.2, width: 1.8, spacing: 3.4 },
    roof: { shape: 'flat', parapet: 1.0, rooftopUnits: 6 },
    features: [
      // west wing (18.5 x 62 m): steep N-S gable of dark metal, brick gable end facing the Campus Drive court
      { type: 'custom', name: 'roofBlock', ring: [[-121.3,-352.7],[-102.8,-352.7],[-102.8,-291.4],[-121.3,-291.4]], minHeight: 12.6, height: 13.2, wall: '#a65a40', roof: { shape: 'gable', pitch: 50, ridge: 'long', color: '#4b5560' } },
      { type: 'custom', name: 'biosciencePorch', edge: 'facing:-108,-275' },
      // entrance court: the U open to Campus Drive between the west wing and Biology-Psychology, beds, racks, doors at the back
      { type: 'custom', name: 'bioCourt' },
      { type: 'entrance', edge: 'facing:-108,-275', width: 3.6, height: 3.6, color: LIME, ground: true },
      { type: 'entrance', edge: 'facing:-95,-340', width: 3.4, height: 3.2, color: LIME, ground: true },
    ],
    notes: 'A semicircular limestone balcony and tall freestanding columns project from the brick entrance gable. The OSM ring is re-cut into a U (footprint): the mapped inner court is joined to Campus Drive by a 7.8 m walk between the wing and Biology-Psychology (aerial z20: paved strip, not a roof), with bush beds, bike racks and the doors at the back.',
  },
  24942368: {
    name: 'Microbiology Building',
    sources: [osm(24942368), ESRI],
    wall: BRICK, trim: TRIM, roofColor: '#7b8786', base: '#7d3a2a',
    height: 13,
    windows: { type: 'georgian', floors: 3, floorHeight: 4.0, width: 1.2, spacing: 3.6 },
    roof: { shape: 'hip', pitch: 30, overhang: 0.3 },
    features: [
      { type: 'dormers', edges: ['E', 'W'], spacing: 11, width: 1.4, head: 'round' },
      { type: 'cupola', at: [-124, -236], size: 2.6, height: 4.5, color: '#f0eee8', spire: true },
      { type: 'chimneys', count: 3, color: '#8e4a38' },
    ],
    notes: 'Older Georgian brick block with slate roofs and dormer/skylight rows (aerial). The real roof is a ' +
      'set of wings; a single hip over the whole footprint is an approximation.',
  },
  23958004: {
    name: 'Patuxent Building',
    sources: [osm(23958004), ESRI],
    wall: BRICK, trim: TRIM, roofColor: '#4e5560', base: '#7d3a2a',
    height: 11,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.6, width: 1.6, spacing: 3.4, shutters: false, frame: '#f1efe8' },
    roof: { shape: 'gable', pitch: 40, ridge: 'long', overhang: 0.3 },
    features: [
      // white flat entrance canopy lettered with the name, south side
      { type: 'canopy', edge: 'S', width: 11, depth: 2.6, height: 3.8, color: '#f1efe8' },
      { type: 'sign', edge: 'S', text: 'PATUXENT BUILDING', y: 4.4, width: 7, offset: 2.7, panel: '#f1efe8', color: '#5b564f' },
    ],
    notes: 'OSM height 16.5 m probably includes the gable; eave set to 11 m.',
  },
  612768247: {
    name: 'Shed near Biosciences Research Building',
    sources: [osm(612768247), ESRI],
    wall: '#b8b0a2', height: 3.0,
    roof: { shape: 'gable', pitch: 22, color: '#5b5e62' },
  },
};
