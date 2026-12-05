// Sample specs for testing the renderer: loaded only with ?bldgtest in the URL (or node tools/shoot.mjs --test).
// Not real research: they exercise every roof shape, feature and extra. Zone specs override nothing here.
export default {
  23502752: { // Woods Hall: mansard (any outline), portico with steps, cupola, dormers, chimneys
    name: 'Woods Hall (test)', sources: [],
    wall: '#a5523a', trim: '#efe6d6', base: '#6e3426', height: 12,
    windows: { type: 'georgian', floors: 3, shutters: true, groundFloor: 'arched' },
    roof: { shape: 'mansard', color: '#4e5560', slateBands: true },
    features: [
      { type: 'portico', edge: 'S', columns: 4, order: 'ionic', steps: 4 },
      { type: 'cupola', at: 'center', size: 3, clock: true },
      { type: 'dormers', edges: ['N', 'S'], spacing: 4 },
      { type: 'chimneys', count: 2 },
      { type: 'sign', edge: 'S', at: 0.2, text: 'WOODS HALL', y: 3.6 },
    ],
  },
  23579209: { // Skinner: three rectangular parts with gable / hip / gambrel, quoins, band, entrance with canopy
    name: 'Skinner Building (test)', sources: [], wall: '#b0583f', trim: '#f1ebdf',
    parts: [
      { ring: [[38.9848957, -76.9422067], [38.9847329, -76.9422067], [38.9847329, -76.9419756], [38.9848957, -76.9419756]], height: 10, roof: { shape: 'gable', pitch: 38, color: '#4e5560' } },
      { ring: [[38.9848957, -76.9419756], [38.9847058, -76.9419756], [38.9847058, -76.941756], [38.9848957, -76.941756]], height: 12, roof: { shape: 'hip', color: '#4e5560' }, windows: { type: 'arched', floorHeight: 4 } },
      { ring: [[38.9848957, -76.941756], [38.984742, -76.941756], [38.984742, -76.9414902], [38.9848957, -76.9414902]], height: 9, roof: { shape: 'gambrel', color: '#5b4a42', ridge: 'short' } },
    ],
    features: [
      { type: 'quoins' }, { type: 'band', y: 4.6 },
      { type: 'entrance', edge: 'N', at: 0.5, canopy: true, steps: 2 },
      { type: 'stairs', edge: 'S', at: 0.15, rise: 1.4, width: 2.6 },
      { type: 'balconies', edges: ['S'], floors: [1], part: 2 },
    ],
  },
  23891545: { // Lee Building: sawtooth roof, ribbon windows, slit tower
    name: 'Lee Building (test)', sources: [], wall: '#c9c0b0', trim: '#e8e2d6', height: 9,
    windows: { type: 'ribbon', frame: '#2b2b2b' },
    roof: { shape: 'sawtooth', color: '#8d8f91' },
    features: [{ type: 'tower', edge: 'E', width: 5, height: 18, roof: 'pyramid' }],
  },
  23544752: { // Miller Administration: shed roof, glass box, canopy, spire tower, colonnade
    name: 'Miller Administration (test)', sources: [], wall: '#9a5a44', trim: '#ece6da', height: 11,
    windows: { type: 'storefront' },
    roof: { shape: 'flat', rooftopUnits: 4, parapet: 0.9 },
    features: [
      { type: 'glassBox', edge: 'W', at: 0.3, width: 9, depth: 4, height: 8, color: '#5f8f6a' },
      { type: 'canopy', edge: 'W', at: 0.75, width: 6, depth: 3 },
      { type: 'tower', at: 'center', width: 4, height: 22, roof: 'spire', wall: '#efe6d6' },
      { type: 'colonnade', edge: 'E', at: 0.5, width: 14, columns: 6, height: 5 },
    ],
  },
  23544871: { // Francis Scott Key: barrel roof fallback to flat (not rectangular), arcade, sign, base course
    name: 'Francis Scott Key Hall (test)', sources: [], wall: '#a24e36', base: '#5a2d22', height: 13,
    windows: { type: 'slit', spacing: 2.4 },
    roof: { shape: 'barrel' },
    features: [
      { type: 'arcade', edge: 'S', arches: 5, height: 4 },
      { type: 'sign', edge: 'N', text: 'Francis Scott Key Hall', font: 'sans', panel: '#1f2a33', color: '#ffffff', y: 5 },
      { type: 'terrace', edge: 'N', at: 0.3, width: 10, depth: 5, height: 1.2 },
      { type: 'pediment', edge: 'N', at: 0.7, width: 10 },
      { type: 'stairs', from: [-90, 70], to: [-90, 80], width: 3, rise: 1.0 },
    ],
  },
  964453319: { // Pyon-Chen Hall: archway from the south facade into the courtyard
    name: 'Pyon-Chen Hall (test)', sources: [], wall: '#a8604a', trim: '#e6e0d4', height: 20,
    windows: { type: 'georgian', floorHeight: 3.4 },
    roof: { shape: 'flat', parapet: 0.8 },
    features: [{ type: 'archway', from: [-268, -676], to: [-268, -645], width: 5, height: 6 }],
  },
  extra: [
    { name: 'test pool', kind: 'pool', ring: [[38.9864422, -76.9412244], [38.9864422, -76.9409355], [38.9863337, -76.9409355], [38.9863337, -76.9412244]], depth: 1.6 },
    { name: 'test shed', kind: 'building', ring: [[38.9864241, -76.9415133], [38.9864241, -76.9413977], [38.9863517, -76.9413977], [38.9863517, -76.9415133]], spec: { height: 3, wall: '#7d8a6a', roof: { shape: 'gable', color: '#5b4a42' }, windows: { type: 'none' } } },
    { name: 'test court', kind: 'volleyball', center: [38.9863698, -76.9425534], rotation: 90 },
  ],
};
