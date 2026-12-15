// Building specs for the athletics zone. Format: docs/buildings/SPEC.md. Research: docs/buildings/research/athletics.md
// Ids taken from other zones (athletic facilities): 23545078 (pool bathhouse, north-campus-west),
// 1499355469 (Shipley concourse roof, stamp-hornbake), 23544340 (Xfinity Center) and 23545796 (softball stands),
// both outside the inventory's campus ring.
const AERIAL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (z18-20)';

export default {
  // ------------------------------------------------------------------ Shipley Field / Bob "Turtle" Smith Stadium
  // OSM maps the whole seating bowl as one building (612768251, building=stadium, no height -> 14.5 m solid block with
  // windows), and an M-NCPPC import added the colonnaded concourse roof behind the top row as a separate full building
  // (1499355469, height 4.54, roof:shape gabled) that shares the bowl's back edge. The renderer built both: coplanar
  // walls z-fought, and the thin 16-point crescent got an inverted inset roof. Both are replaced by the custom
  // grandstand extra below; the OSM id 612768251 is re-used for the small field house behind home plate.
  612768251: {
    name: 'Shipley Field House',
    sources: [
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/159.jpg', 'https://www.ballparchitecture.com/shipley-field-maryland', 'https://www.openstreetmap.org/way/612768251', 'https://commons.wikimedia.org/wiki/File:Shipley_Field.jpg',
      'https://www.ballparkbrothers.com/bob-smith-stadium', AERIAL],
    footprint: [[38.988758, -76.944703], [38.988758, -76.944506], [38.988685, -76.944506], [38.988685, -76.944703]],
    wall: '#9c4f3b', trim: '#e9e4d8', roofColor: '#4d5156', base: '#8a8378',
    baseLevel: 2.5, // the reused stadium id is based at field level; the gate opens onto the higher street
    height: 4.2,
    windows: { type: 'none' },
    roof: { shape: 'gable', pitch: 16, overhang: 0.25 },
    features: [
      { type: 'archway', edge: 'S', toEdge: 'N', at: 0.38, width: 3.15, height: 3.3 },
      { type: 'archway', edge: 'S', toEdge: 'N', at: 0.62, width: 3.15, height: 3.3 },
      { type: 'sign', edge: 'S', text: 'BOB “TURTLE” SMITH STADIUM', width: 8.5, y: 3.82, offset: 0.32, color: '#463d31' },
    ],
    notes: 'Two open brick arches lead from the street toward the concourse under a slate roof. Their exact span is estimated.',
  },
  1499355469: {
    name: 'Shipley Field concourse roof (duplicate of the bowl edge)',
    sources: ['https://www.openstreetmap.org/way/1499355469', AERIAL],
    hide: true,
    notes: 'M-NCPPC import of the concourse roof as a 4.5 m gabled building overlapping 612768251: built in the custom grandstand instead.',
  },

  // ------------------------------------------------------------------ Arenas and field houses
  23544340: {
    name: 'Xfinity Center',
    sources: [
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/360.jpg', 'https://www.openstreetmap.org/way/23544340', 'https://commons.wikimedia.org/wiki/File:Comcast_Center_OUTSIDE.jpg',
      'https://commons.wikimedia.org/wiki/File:Comcast_Center_at_UMCP,_main_entrance,_August_21,_2006.jpg', AERIAL],
    wall: '#a24d36', trim: '#d9d3c5', roofColor: '#c9ccce', base: '#cfc8b8',
    height: 12,
    windows: { type: 'ribbon', floors: 2, floorHeight: 5, width: 2.4, spacing: 9 },
    parts: [
      { name: 'brick concourse ring', height: 12, roof: { shape: 'flat', parapet: 0.8 }, windows: { type: 'ribbon', floors: 2, floorHeight: 5, width: 2.4, spacing: 9 },
        ring: [[38.995637, -76.942386], [38.995637, -76.942291], [38.995904, -76.942291], [38.995904, -76.942232], [38.996009, -76.942231], [38.996013, -76.94214],
          [38.996051, -76.942143], [38.996038, -76.940927], [38.995984, -76.940927], [38.995987, -76.940798], [38.99585, -76.940798], [38.995858, -76.9406],
          [38.996298, -76.940678], [38.996304, -76.940558], [38.996158, -76.940472], [38.996204, -76.940214], [38.995797, -76.940146], [38.995781, -76.940307],
          [38.995497, -76.940266], [38.995313, -76.940262], [38.995009, -76.940343], [38.994998, -76.940462], [38.995033, -76.94047], [38.995028, -76.940492],
          [38.995158, -76.940517], [38.995157, -76.940798], [38.99503, -76.940815], [38.995024, -76.940953], [38.994957, -76.940953], [38.994983, -76.942172],
          [38.995036, -76.942172], [38.995036, -76.94224], [38.995164, -76.94224], [38.995164, -76.942308], [38.995404, -76.942308], [38.995404, -76.942386]] },
      { name: 'north arena bay', minHeight: 12, height: 23.5, wall: '#82898e', windows: { type: 'none' },
        roof: { shape: 'barrel', ridge: 'long', rise: 2.6, color: '#bac0c2' },
        ring: [[38.996015, -76.942127], [38.996015, -76.940877], [38.995735, -76.940877], [38.995735, -76.942127]] },
      { name: 'central arena bay', minHeight: 12, height: 25, wall: '#8f969c', windows: { type: 'ribbon', floorHeight: 4.3 },
        roof: { shape: 'barrel', ridge: 'long', rise: 5, color: '#d3d6d8' },
        ring: [[38.995735, -76.942127], [38.995735, -76.940877], [38.995311, -76.940877], [38.995311, -76.942127]] },
      { name: 'south arena bay', minHeight: 12, height: 23.5, wall: '#82898e', windows: { type: 'none' },
        roof: { shape: 'barrel', ridge: 'long', rise: 2.6, color: '#bac0c2' },
        ring: [[38.995311, -76.942127], [38.995311, -76.940877], [38.995031, -76.940877], [38.995031, -76.942127]] },
      { name: 'Heritage Hall rotunda', height: 16, wall: '#d4dadd', trim: '#eef0f0', windows: { type: 'curtain', floorHeight: 4 },
        roof: { shape: 'flat', parapet: 0.6, color: '#3e4246' },
        ring: [[38.995515, -76.940405], [38.995463, -76.940422], [38.995424, -76.940472], [38.995411, -76.940539], [38.995424, -76.940606], [38.995463, -76.940655],
          [38.995515, -76.940673], [38.995567, -76.940655], [38.995605, -76.940606], [38.995619, -76.940539], [38.995605, -76.940472], [38.995567, -76.940422]] },
    ],
    features: [
      { type: 'portico', edge: 'facing:108,-976', at: 0.5, columns: 4, order: 'square', pediment: false, width: 21, depth: 4, height: 7.5, steps: 20 },
      { type: 'sign', edge: 'facing:108,-976', at: 0.5, text: 'XFINITY CENTER', y: 11.3, width: 11, offset: 4.4, font: 'sans', color: '#93273a' },
    ],
    notes: 'Three shallow arena bays sit above the brick concourse ring. The central bay stands proud of the darker side bays. A broad southeast stair climbs toward the entrance beside the Heritage Hall drum. Heights and tread count are estimated.',
  },
  23545077: {
    name: 'Eppley Recreation Center',
    sources: [
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/068.jpg', 'https://recwell.umd.edu/la-plata-beach', 'https://www.openstreetmap.org/way/23545077', 'https://recwell.umd.edu/eppley-recreation-center-0',
      'https://recwell.umd.edu/sites/default/files/styles/UMDDL_carousel/public/2021-08/FR1A9908.jpg', AERIAL],
    wall: '#a55a40', trim: '#d9d1c1', roofColor: '#8e8c88', base: '#8c4b36',
    height: 13,
    windows: { type: 'ribbon', floors: 3, floorHeight: 4.2, width: 2.2, spacing: 7 },
    parts: [
      { name: 'main block', height: 13, roof: { shape: 'flat', parapet: 0.6 },
        ring: [[38.993941, -76.94593], [38.993941, -76.944375], [38.993605, -76.944375], [38.993605, -76.944334], [38.99354, -76.944334], [38.99354, -76.944279],
          [38.993474, -76.944279], [38.993474, -76.944333], [38.993456, -76.944333], [38.993456, -76.944376], [38.993322, -76.944376], [38.993322, -76.944856],
          [38.993417, -76.944856], [38.993417, -76.945272], [38.993126, -76.945272], [38.993126, -76.945451], [38.993179, -76.945451], [38.993179, -76.945956],
          [38.993315, -76.945956], [38.993315, -76.946131], [38.994011, -76.946131], [38.994011, -76.94593]] },
      { name: 'natatorium roof', minHeight: 12.6, height: 13.4, wall: '#9e9b92', windows: { type: 'none' },
        roof: { shape: 'barrel', ridge: 'long', rise: 1.6, color: '#958d78' },
        ring: [[38.9939123, -76.9459280], [38.9939123, -76.9453039], [38.9936229, -76.9453039], [38.9936229, -76.9459280]] },
      { name: 'glass barrel-vault skylight spine', minHeight: 12.4, height: 14.2, wall: '#d6dde0', trim: '#eef1f2', windows: { type: 'curtain', floorHeight: 2 },
        roof: { shape: 'barrel', ridge: 'long', rise: 2.4, color: '#dfe6e8' },
        ring: [[38.993597, -76.946054], [38.993597, -76.944337], [38.993505, -76.944337], [38.993505, -76.946054]] },
    ],
    features: [
      { type: 'glassBox', edge: 'facing:-277,-817', width: 26, depth: 0.38, height: 12.5, color: '#75a8b3' },
      { type: 'entrance', edge: 'facing:-277,-817', at: 0.88, width: 5.5, height: 3.6, ground: true },
      { type: 'sign', edge: 'facing:-277,-817', at: 0.90, text: 'GEARY F. EPPLEY RECREATION CENTER', width: 6.5, y: 10.4, font: 'sans' },
      { type: 'band', y: 12.2, height: 0.8, color: '#d9d1c1' },
    ],
    notes: "The recreation center opens onto the south forecourt across from La Plata Beach. A blue glazed curtain wall meets a lettered brick panel; the long skylight and low natatorium roof rise separately above the rear volumes. Roof rise is estimated.",
  },
  23988568: {
    name: 'Ritchie Coliseum',
    sources: [
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/004.jpg', 'https://recwell.umd.edu/ritchie-coliseum-0', 'https://www.openstreetmap.org/way/23988568', 'https://commons.wikimedia.org/wiki/File:Ritchie_Coliseum_OUTSIDE.jpg', AERIAL],
    wall: '#a5452f', trim: '#e3dccb', roofColor: '#5f646a', base: '#d4cdbd',
    height: 13.5,
    windows: { type: 'georgian', floors: 2, floorHeight: 5.6, width: 1.3, spacing: 4.6, groundFloor: 'arched' },
    roof: { shape: 'hip', pitch: 18, deck: 2.2, overhang: 0.2 },
    features: [
      { type: 'portico', edge: 'W', at: 0.5, columns: 6, order: 'doric', pediment: true, width: 25, depth: 1.1, height: 11.5, steps: 1 },
      { type: 'custom', name: 'ritchieFront' },
      { type: 'sign', edge: 'W', at: 0.5, text: 'RITCHIE COLISEUM', y: 12.15, width: 7, offset: 1.45 },
      { type: 'quoins', color: '#dad3c3' },
      { type: 'band', y: 12.0, height: 1.0, color: '#e3dccb' },
    ],
    notes: 'The Route 1 front has a shallow engaged limestone colonnade and three white fanlight doors. A long low glazed monitor follows the arena ridge. Its height is estimated.',
  },
  143466875: {
    name: 'Reckord Armory',
    sources: [
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/078.jpg', 'https://armyrotc.umd.edu/about', 'https://www.openstreetmap.org/way/143466875', 'https://sites.google.com/umd.edu/umd-campus-history-map/home/reckord-armory', AERIAL],
    wall: '#a5523a', trim: '#efe6d6', roofColor: '#4e5560', base: '#7d3a2a',
    height: 10.5,
    windows: { type: 'georgian', floors: 2, floorHeight: 4.4, width: 1.3, spacing: 4.2 },
    footprint: [[38.9861917, -76.9394538], [38.9862034, -76.9385025], [38.9858706, -76.9384921], [38.9858580, -76.9394469]],
    roof: { shape: 'gable', pitch: 22, ridge: 'long', overhang: 0.3 },
    features: [
      { type: 'portico', edge: 'E', columns: 10, order: 'ionic', width: 26, depth: 6.7, height: 9.2, steps: 11, pediment: true, color: '#f3eee4' },
      { type: 'sign', edge: 'E', text: 'A R M O R Y', y: 11.55, width: 7.4, offset: 7.05, color: '#544d42' },
    ],
    notes: 'The east projection of the mapped footprint is an open portico. Giant white columns stand on the broad stair below the white pediment and its lettered frieze. Capitals and crest are simplified.',
  },
  23579420: {
    name: 'Preinkert Field House',
    sources: [
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/054.jpg', 'https://arch.umd.edu/about/news-and-events/news/new-exhibit-frames-architectures-unsung-hero', 'https://www.openstreetmap.org/way/23579420', 'https://commons.wikimedia.org/wiki/File:0049-0050_-_UMD_-_Preinkert_Field_House.jpg'],
    wall: '#a24a35', trim: '#f0ece2', roofColor: '#7d7f82', base: '#7f3a2a',
    height: 9.3,
    windows: { type: 'georgian', floors: 2, floorHeight: 4.2, width: 1.5, spacing: 3.4 },
    roof: { shape: 'flat', parapet: 0.5 },
    parts: [
      { name: 'entry pavilion', height: 8.8, windows: { type: 'georgian', floors: 2, width: 1.45, spacing: 3.2 },
        ring: [[38.9847112, -76.9463533], [38.9847148, -76.9462123], [38.9845141, -76.9462054], [38.9845114, -76.9463464]] },
      { name: 'west classroom wing', height: 4.7, windows: { type: 'georgian', floors: 1, width: 1.45, spacing: 3.3 },
        ring: [[38.9846488, -76.9467058], [38.9846561, -76.9463510], [38.9845114, -76.9463464], [38.9845041, -76.9467012]] },
      { name: 'gymnasium', height: 10.2, windows: { type: 'arched', floors: 2, width: 2.1, spacing: 4.8 },
        ring: [[38.9845692, -76.9462077], [38.9845756, -76.9459280], [38.9844128, -76.9459222], [38.9844128, -76.9459072], [38.9843594, -76.9459049], [38.9843594, -76.9459211], [38.9841966, -76.9459153], [38.9841903, -76.9462019], [38.9841948, -76.9462019], [38.9841948, -76.9462354], [38.9842455, -76.9462377], [38.9842464, -76.9462042], [38.9844851, -76.9462123], [38.9844833, -76.9462909], [38.9845123, -76.9462920], [38.9845141, -76.9462054]] },
    ],
    features: [
      { type: 'band', y: 4.2, height: 0.5, color: '#f0ece2' },
      { type: 'band', parts: [0, 2], y: 8.5, height: 0.5, color: '#f0ece2' },
      { type: 'entrance', edge: 'N', part: 0, width: 4.2, height: 4.2, steps: 2, color: '#f0ece2' },
      { type: 'sign', edge: 'N', part: 0, text: 'PREINKERT FIELD HOUSE', y: 4.75, width: 5.8 },
    ],
    notes: "The two-storey entry pavilion faces the north lawn, with the west classroom wing one storey lower and a taller gym behind toward the southeast. The doorway and cornices follow the Facilities and historic survey photographs.",
  },
  23545796: {
    name: 'Robert E. Taylor Softball Stadium grandstand',
    sources: ['https://www.openstreetmap.org/way/23545796', AERIAL],
    wall: '#9a9a96', trim: '#c9cbcc', roofColor: '#b9bcbd',
    windows: { type: 'none' },
    parts: [
      { name: 'third-base stand', height: 1.6, roof: { shape: 'shed', pitch: 14, high: 'W' },
        ring: [[38.996576, -76.939776], [38.996571, -76.939627], [38.996236, -76.939627], [38.996236, -76.939776]] },
      { name: 'first-base stand', height: 1.6, roof: { shape: 'shed', pitch: 14, high: 'S' },
        ring: [[38.996225, -76.93963], [38.996225, -76.939178], [38.996136, -76.939178], [38.996136, -76.93963]] },
    ],
    notes: 'OSM maps the L of aluminium bleachers (3B and 1B lines) as one building=stadium with no height, so the game drew a 13.9 m solid block. Two low sloped stands instead. Not in inventory.json (outside the campus ring).',
  },

  // ------------------------------------------------------------------ Eppley Outdoor Aquatic Center
  23545078: {
    name: 'Outdoor Aquatic Center bathhouse',
    sources: ['https://www.openstreetmap.org/way/23545078', 'https://recwell.umd.edu/outdoor-aquatic-center',
      'https://recwell.umd.edu/sites/default/files/styles/UMDDL_carousel/public/2021-08/FR1A9918.jpg', AERIAL],
    wall: '#ad5c40', trim: '#e6e0d4', roofColor: '#8d8b86', base: '#8f4a35',
    height: 4.6,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.4, rooftopUnits: 2 },
    features: [
      { type: 'archway', edge: 'E', toEdge: 'W', width: 4.2, height: 3.1, at: 0.5 },
      { type: 'sign', edge: 'E', at: 0.5, text: 'OUTDOOR AQUATIC CENTER', y: 3.55, width: 6.5, font: 'sans', color: '#f2f2f2', panel: '#1c1c1c' },
      { type: 'band', y: 4.2, height: 0.4, color: '#e6e0d4' },
    ],
    notes: 'One-storey orange-red brick bathhouse (UMD bldg 399 "Aquatics Center") between Eppley and the pool; you walk through an open passage (archway) from the Eppley side onto the deck. Passage position along the wall is a guess (mid-length).',
  },

  // ------------------------------------------------------------------ Stadium Drive Garage (UMD bldg 218, ele 43)
  // Crescent of red-brick open-deck garage hugging the west side of SECU Stadium. The outer (west) edge sits on Stadium
  // Drive (~10 m); the inner edge looks down ~8 m onto the stadium plaza, hence baseLevel 'lowest' and the garage
  // openings on three storeys. Commons photos show a brick arcade with concrete lintels at street level, a tan precast
  // parapet band round the top deck, and brick stair towers with a glazed lantern and a teal pyramid roof. The walk-through
  // arch to the stadium plaza lies between the two west towers (Facilities photo 218 and the Commons entrance photo).
  23502759: {
    name: 'Stadium Drive Garage',
    sources: [
      'https://commons.wikimedia.org/wiki/File:2008_05_06_-_College_Park_-_UMD_Stadium_Dr_Parking_Garage.jpg',
      'https://commons.wikimedia.org/wiki/File:2008_05_06_-_College_Park_-_UMD_Stadium_Dr_Parking_Garage_arcade_1.JPG',
      'https://commons.wikimedia.org/wiki/File:2008_05_06_-_College_Park_-_UMD_Stadium_Dr_Parking_Garage_arcade_2.JPG',
      'https://commons.wikimedia.org/wiki/File:Entrance,_Stadium_Drive_Garage.jpg',
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/218.jpg', 'https://www.openstreetmap.org/way/23502759', AERIAL],
    wall: '#9c4b38', trim: '#cdbf9f', roofColor: '#b9b2a3', base: '#8c4331',
    baseLevel: 'lowest',
    height: 12.45, // top deck floor = street (10 m) + 4.15; parapet 2.4 m on top gives OSM's 14.85 m above the lowest ground
    windows: { type: 'garage', floors: 3, floorHeight: 4.15, width: 4.4, spacing: 5.2 },
    roof: { shape: 'flat', parapet: 0, color: '#b9b2a3' },
    features: [
      { type: 'archway', from: [-620, -587], to: [-590.5, -565], width: 9, height: 12.0, arched: false },
      { type: 'custom', name: 'stadiumGarage',
        towers: [
          { at: [38.991177, -76.949046], bearing: 32, w: 7.4 },
          { at: [38.991352, -76.948883], bearing: 43, w: 7.4 },
          { at: [38.991777, -76.947905], bearing: 73, w: 7.4 },
          { at: [38.990345, -76.949266], bearing: 0, w: 7.4 },
        ] },
    ],
    notes: 'OSM outline kept (it traces the crescent and the tower jogs). Tower positions come from the jogs and the aerial; tower height (about 14 m above the street) and the deck/parapet heights are measured from the Commons photo against the bay and car sizes. Split-level ramps between the half decks and the stairs inside are not modelled.',
  },

  // ------------------------------------------------------------------ UMD Golf Course Clubhouse (UMD bldg 166)
  // Red-brick clubhouse (Facilities photo 166): a gabled hall with a white-columned portico and teal metal canopy
  // facing the drive circle (SSE), a long lower grey-shingle hip wing to the SW. Plan from the OSM outline, which is
  // rectilinear on a 62 degree axis (checked on the aerial).
  24794773: {
    name: 'UMD Golf Course Clubhouse',
    sources: ['https://facilities.umd.edu/sites/default/files/UMDBuildings/166.jpg', 'https://www.openstreetmap.org/way/24794773', AERIAL],
    wall: '#8c4838', trim: '#f0ede5', roofColor: '#696b6f', base: '#7a3d2f',
    height: 5.6,
    windows: { type: 'georgian', floors: 1, floorHeight: 5.0, width: 1.3, spacing: 4.6 },
    parts: [
      { name: 'west wing', height: 4.6, roof: { shape: 'hip', pitch: 22, overhang: 0.4, color: '#696b6f' },
        ring: [[38.991113, -76.955037], [38.99126, -76.954683], [38.991107, -76.954578], [38.99096, -76.954933]] },
      { name: 'gabled hall', height: 5.0, roof: { shape: 'gable', pitch: 36, ridge: 'long', overhang: 0.2, color: '#696b6f' },
        ring: [[38.991268, -76.954688], [38.991333, -76.954529], [38.991147, -76.954402], [38.991081, -76.954561]] },
      { name: 'front bay', height: 3.6, roof: { shape: 'flat', parapet: 0.2, color: '#696b6f' },
        ring: [[38.991084, -76.954634], [38.991107, -76.954578], [38.991074, -76.954556], [38.991051, -76.954611]] },
      { name: 'east bay', height: 4.0, roof: { shape: 'flat', parapet: 0.2, color: '#696b6f' },
        ring: [[38.991282, -76.954494], [38.991293, -76.954466], [38.99121, -76.954409], [38.991198, -76.954437]] },
    ],
    features: [
      { type: 'portico', part: 1, edge: 'facing:-1091.5,-559.4', at: 0.5, columns: 2, order: 'square', pediment: false, width: 4.4, depth: 2.2, height: 3.1, steps: 3, color: '#f0ede5' },
    ],
    notes: 'Walls and roof from the Facilities photo (red brick, grey shingle, teal canopy over white columns). Storey heights from the photo; the OSM 11.3 m is the gable ridge. The portico is placed at the middle of the hall front.',
  },

  // ------------------------------------------------------------------ Byrd Stadium Maintenance (UMD bldg 369)
  // Grounds-crew garage (Facilities photo 369): one-storey brick, low tan standing-seam hip roof, two wide open bays.
  24304932: {
    name: 'Byrd Stadium Maintenance',
    sources: ['https://facilities.umd.edu/sites/default/files/UMDBuildings/369.jpg', 'https://www.openstreetmap.org/way/24304932', AERIAL],
    wall: '#a4513b', trim: '#cdbd9d', roofColor: '#9c8a64', base: '#8d4331',
    height: 3.8,
    windows: { type: 'none' },
    roof: { shape: 'hip', pitch: 13, overhang: 0.8, color: '#9c8a64' },
    features: [
      { type: 'entrance', edge: 'facing:-336,-462', at: 0.3, width: 3.6, height: 3.1, ground: true, color: '#cdbd9d' },
      { type: 'entrance', edge: 'facing:-336,-462', at: 0.7, width: 3.6, height: 3.1, ground: true, color: '#cdbd9d' },
    ],
    notes: 'Outline is the OSM pentagon (checked on the aerial). The photo has two open bays on one long face; which face it is cannot be told from the photo, so they sit on the face towards the parking lot.',
  },

  extra: [
    // Main pool: L-shape (lap pool + diving well at the south-west), traced from Esri z20 imagery.
    { name: 'Eppley outdoor pool', kind: 'pool', depth: 2.2, deckWidth: 1.0, deck: '#ddd6c8', coping: '#f2eee6',
      ring: [[38.993487, -76.947089], [38.993487, -76.947012], [38.993455, -76.947012], [38.993455, -76.946818],
        [38.993223, -76.946818], [38.993223, -76.946982], [38.993322, -76.946982], [38.993322, -76.947089]],
      sources: ['https://recwell.umd.edu/outdoor-aquatic-center', AERIAL],
      notes: '25 m lanes N-S; the deep diving end is the narrow southern part.' },
    // Round leisure / spray pool with a red mushroom fountain on the west, inside the rounded end of the deck.
    { name: 'Eppley outdoor leisure pool', kind: 'pool', depth: 0.9, deckWidth: 1.0, deck: '#ddd6c8', coping: '#f2eee6',
      ring: [[38.993437, -76.947153], [38.993407, -76.947163], [38.993387, -76.947191], [38.993379, -76.947227], [38.993387, -76.947263],
        [38.993407, -76.947291], [38.993437, -76.947301], [38.993465, -76.947291], [38.993487, -76.947265], [38.993494, -76.947227],
        [38.993487, -76.947191], [38.993466, -76.947163]],
      sources: [AERIAL] },
    // The deck: concrete, rounded west end, fenced; the east edge (index 0) is the bathhouse wall, left open.
    { name: 'Outdoor Aquatic Center deck', kind: 'custom', fn: 'eppleyPoolDeck', deck: '#ddd6c8', pad: 1.0, openEdges: [0],
      ring: [[38.993562, -76.94656], [38.993176, -76.94656], [38.993176, -76.947153], [38.993317, -76.947153], [38.993317, -76.947267],
        [38.993325, -76.947328], [38.993352, -76.947379], [38.993392, -76.947413], [38.993439, -76.947425], [38.993486, -76.947413],
        [38.993525, -76.947379], [38.993552, -76.947328], [38.993562, -76.947267]],
      pools: [
        [[38.993487, -76.947089], [38.993487, -76.947012], [38.993455, -76.947012], [38.993455, -76.946818],
          [38.993223, -76.946818], [38.993223, -76.946982], [38.993322, -76.946982], [38.993322, -76.947089]],
        [[38.993437, -76.947153], [38.993407, -76.947163], [38.993387, -76.947191], [38.993379, -76.947227], [38.993387, -76.947263],
          [38.993407, -76.947291], [38.993437, -76.947301], [38.993465, -76.947291], [38.993487, -76.947265], [38.993494, -76.947227],
          [38.993487, -76.947191], [38.993466, -76.947163]],
      ],
      canopy: { center: [38.993535, -76.94672], size: [16, 4.5], rotation: 0 },
      umbrellas: [[38.993300, -76.947120], [38.993200, -76.946700], [38.993400, -76.946700], [38.993520, -76.947030]],
      loungers: [[38.993250, -76.946650, 90], [38.993280, -76.946650, 90], [38.993310, -76.946650, 90], [38.993340, -76.946650, 90],
        [38.993370, -76.946650, 90], [38.993200, -76.947060, 0], [38.993200, -76.947030, 0]],
      sources: ['https://recwell.umd.edu/outdoor-aquatic-center', AERIAL] },
    { name: 'Outdoor Aquatic Center sand volleyball', kind: 'volleyball', center: [38.993313, -76.947507], rotation: 0,
      sources: ['https://recwell.umd.edu/outdoor-aquatic-center', AERIAL] },

    // Shipley Field grandstand (replaces OSM 612768251's block + 1499355469): stations from the 3B end to the 1B end.
    { name: 'Shipley Field grandstand', kind: 'custom', fn: 'shipleyGrandstand', rows: 8, concourse: 4, roofFrom: 2, roofTo: 7,
      ring: [[38.989104, -76.944877], [38.988841, -76.944584], [38.988961, -76.9441], [38.988894, -76.944066], [38.988766, -76.944509], [38.989082, -76.944951]],
      front: [[38.989104, -76.944877], [38.989005, -76.944817], [38.988929, -76.94472], [38.988841, -76.944584], [38.988831, -76.944488],
        [38.988873, -76.944328], [38.988919, -76.944207], [38.988961, -76.9441]],
      back: [[38.989082, -76.944951], [38.988985, -76.944884], [38.98888, -76.944806], [38.988792, -76.944676], [38.988766, -76.944509],
        [38.988802, -76.944328], [38.988844, -76.9442], [38.988894, -76.944066]],
      dugouts: [
        [[38.989099, -76.94486], [38.989115, -76.944826], [38.988979, -76.944723], [38.988964, -76.944757]],
        [[38.988917, -76.944348], [38.988985, -76.944176], [38.988953, -76.944157], [38.988886, -76.944332]],
      ],
      field: [38.98915, -76.94445],
      sources: ['https://www.ballparkbrothers.com/bob-smith-stadium', 'https://commons.wikimedia.org/wiki/File:Shipley_Field.jpg', AERIAL],
      notes: 'Red seats on concrete steps, white Tuscan columns carrying the concourse roof behind home plate, silver barrel-roofed dugouts with red fascia.' },
  ],
};
