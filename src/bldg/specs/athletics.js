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
    sources: ['https://www.openstreetmap.org/way/612768251', 'https://commons.wikimedia.org/wiki/File:Shipley_Field.jpg',
      'https://www.ballparkbrothers.com/bob-smith-stadium', AERIAL],
    footprint: [[38.988758, -76.944703], [38.988758, -76.944506], [38.988685, -76.944506], [38.988685, -76.944703]],
    wall: '#9c4f3b', trim: '#e9e4d8', roofColor: '#4d5156', base: '#8a8378',
    height: 4.2,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.3 },
    features: [{ type: 'entrance', edge: 'S', at: 0.5, width: 2.4, height: 2.6, canopy: true }],
    notes: 'Footprint = the dark flat roof behind home plate in aerials (clubhouse/locker rooms, built into the slope under the concourse); the seating bowl is the shipleyGrandstand extra. Exact use of this block is a guess.',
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
    sources: ['https://www.openstreetmap.org/way/23544340', 'https://commons.wikimedia.org/wiki/File:Comcast_Center_OUTSIDE.jpg',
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
      { name: 'arena bowl (metal-clad upper drum)', height: 25, wall: '#8f969c', trim: '#b9bec2', windows: { type: 'none' },
        roof: { shape: 'barrel', ridge: 'long', rise: 5, color: '#d3d6d8' },
        ring: [[38.996015, -76.942127], [38.996015, -76.940877], [38.995031, -76.940877], [38.995031, -76.942127]] },
      { name: 'Heritage Hall rotunda', height: 16, wall: '#d4dadd', trim: '#eef0f0', windows: { type: 'curtain', floorHeight: 4 },
        roof: { shape: 'flat', parapet: 0.6, color: '#3e4246' },
        ring: [[38.995515, -76.940405], [38.995463, -76.940422], [38.995424, -76.940472], [38.995411, -76.940539], [38.995424, -76.940606], [38.995463, -76.940655],
          [38.995515, -76.940673], [38.995567, -76.940655], [38.995605, -76.940606], [38.995619, -76.940539], [38.995605, -76.940472], [38.995567, -76.940422]] },
    ],
    features: [
      { type: 'portico', edge: 'facing:108,-976', at: 0.5, columns: 4, order: 'square', pediment: false, width: 16, depth: 4, height: 9, steps: 6 },
      { type: 'sign', edge: 'facing:108,-976', at: 0.5, text: 'XFINITY CENTER', y: 10.2, font: 'sans', color: '#c8102e' },
    ],
    notes: 'Replaces the buildings.js OVERRIDE look. Brick + cream precast lower ring with tall glass slots, grey corrugated-metal upper bowl under a shallow curved roof, glass rotunda at the east entrance. The roof is really three shallow E-W bays; one barrel here. Main entrance and its big stair face the SE "M" plaza; the position along that edge is approximate.',
  },
  23545077: {
    name: 'Eppley Recreation Center',
    sources: ['https://www.openstreetmap.org/way/23545077', 'https://recwell.umd.edu/eppley-recreation-center-0',
      'https://recwell.umd.edu/sites/default/files/styles/UMDDL_carousel/public/2021-08/FR1A9908.jpg', AERIAL],
    wall: '#a55a40', trim: '#d9d1c1', roofColor: '#8e8c88', base: '#8c4b36',
    height: 13,
    windows: { type: 'ribbon', floors: 3, floorHeight: 4.2, width: 2.2, spacing: 7 },
    parts: [
      { name: 'main block', height: 13, roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 6 },
        ring: [[38.993941, -76.94593], [38.993941, -76.944375], [38.993605, -76.944375], [38.993605, -76.944334], [38.99354, -76.944334], [38.99354, -76.944279],
          [38.993474, -76.944279], [38.993474, -76.944333], [38.993456, -76.944333], [38.993456, -76.944376], [38.993322, -76.944376], [38.993322, -76.944856],
          [38.993417, -76.944856], [38.993417, -76.945272], [38.993126, -76.945272], [38.993126, -76.945451], [38.993179, -76.945451], [38.993179, -76.945956],
          [38.993315, -76.945956], [38.993315, -76.946131], [38.994011, -76.946131], [38.994011, -76.94593]] },
      { name: 'glass barrel-vault skylight spine', minHeight: 12.4, height: 14.2, wall: '#d6dde0', trim: '#eef1f2', windows: { type: 'curtain', floorHeight: 2 },
        roof: { shape: 'barrel', ridge: 'long', rise: 2.4, color: '#dfe6e8' },
        ring: [[38.993597, -76.946054], [38.993597, -76.944337], [38.993505, -76.944337], [38.993505, -76.946054]] },
    ],
    features: [
      { type: 'entrance', edge: 'S', at: 0.55, width: 6, height: 4, canopy: true, steps: 2 },
      { type: 'sign', edge: 'S', at: 0.55, text: 'EPPLEY RECREATION CENTER', y: 5.2, font: 'sans' },
      { type: 'band', y: 12.2, height: 0.8, color: '#d9d1c1' },
    ],
    notes: 'Orange-red brick 1970s rec centre with precast bands; the long white E-W strip on the roof in aerials is a glazed barrel-vault spine; the natatorium (west) has a curved trussed roof that is only flat here. Main entrance on the south (La Plata Beach) side is a guess at 0.55.',
  },
  23988568: {
    name: 'Ritchie Coliseum',
    sources: ['https://www.openstreetmap.org/way/23988568', 'https://commons.wikimedia.org/wiki/File:Ritchie_Coliseum_OUTSIDE.jpg', AERIAL],
    wall: '#a5452f', trim: '#e3dccb', roofColor: '#5f646a', base: '#d4cdbd',
    height: 13.5,
    windows: { type: 'georgian', floors: 2, floorHeight: 5.6, width: 1.3, spacing: 4.6, groundFloor: 'arched' },
    roof: { shape: 'hip', pitch: 18, overhang: 0.2 },
    features: [
      { type: 'portico', edge: 'W', at: 0.5, columns: 6, order: 'doric', pediment: true, width: 22, depth: 1.8, height: 11.5, steps: 2 },
      { type: 'sign', edge: 'W', at: 0.5, text: 'RITCHIE COLISEUM', y: 11.0, width: 7 },
      { type: 'quoins', color: '#dad3c3' },
      { type: 'band', y: 12.0, height: 1.0, color: '#e3dccb' },
    ],
    notes: '1931 coliseum, red brick with limestone pilasters and a pedimented engaged portico (6 Tuscan columns, crest in the tympanum, 3 arched doors) facing Route 1. Hip roof with a central skylight monitor in aerials (monitor not modelled).',
  },
  143466875: {
    name: 'Reckord Armory',
    sources: ['https://www.openstreetmap.org/way/143466875', 'https://sites.google.com/umd.edu/umd-campus-history-map/home/reckord-armory', AERIAL],
    wall: '#a5523a', trim: '#efe6d6', roofColor: '#4e5560', base: '#7d3a2a',
    height: 10.5,
    windows: { type: 'georgian', floors: 2, floorHeight: 4.4, width: 1.3, spacing: 4.2 },
    roof: { shape: 'gable', pitch: 24, ridge: 'long', overhang: 0.3 },
    features: [
      { type: 'entrance', edge: 'E', at: 0.5, width: 4, height: 4, canopy: false, steps: 3 },
      { type: 'sign', edge: 'E', at: 0.5, text: 'RECKORD ARMORY', y: 6.4 },
    ],
    notes: '1944 armory (Hopkins and Fletcher), red brick, long drill hall under an E-W gable (aerials), entrance pavilion on the east toward Route 1. OSM says 2 levels / 8.9 m; the drill hall is taller, so 10.5 m eave. No good exterior photo found; window rhythm guessed.',
  },
  23579420: {
    name: 'Preinkert Field House',
    sources: ['https://www.openstreetmap.org/way/23579420', 'https://commons.wikimedia.org/wiki/File:0049-0050_-_UMD_-_Preinkert_Field_House.jpg'],
    wall: '#a24a35', trim: '#f0ece2', roofColor: '#7d7f82', base: '#7f3a2a',
    height: 9.3,
    windows: { type: 'georgian', floors: 2, floorHeight: 4.2, width: 1.5, spacing: 3.4 },
    roof: { shape: 'flat', parapet: 0.5 },
    features: [
      { type: 'band', y: 4.2, height: 0.5, color: '#f0ece2' },
      { type: 'band', y: 8.8, height: 0.5, color: '#f0ece2' },
      { type: 'portico', edge: 'E', at: 0.5, columns: 2, order: 'square', pediment: false, width: 5, depth: 2.5, height: 4.2, steps: 2 },
    ],
    notes: 'Red brick, white cornice bands, small flat-roofed white entrance porch; a one-storey front range with a two-storey gym/pool block behind it (one mass here). Front side (E) inferred from the photo angle.',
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
