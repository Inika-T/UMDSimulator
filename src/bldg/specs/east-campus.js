// Building specs for the east-campus zone. Format: docs/buildings/SPEC.md
// Research notes: docs/buildings/research/east-campus.md
// The Iribe Center (684949095) and its vestibule (698370196) are specced in engineering-iribe.js.

const FAC = (n) => `https://facilities.umd.edu/sites/default/files/UMDBuildings/${n}.jpg`;
const osm = (id) => `https://www.openstreetmap.org/way/${id}`;
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (z19 tiles around 38.9900,-76.9355)';
const UMDIO = 'https://api.umd.io/v1/map/buildings';

const BRICK = '#a5563c', PRECAST = '#cfc7b7', TRIM = '#efe6d6';

// Lakeland Road / 48th Avenue townhouses (off campus, 2-storey rows, ridge along the row)
const TOWNHOUSE_SRC = [ESRI, 'https://www.openstreetmap.org/api/0.6/way/1499355496'];
const townhouse = (id, addr) => ({
  name: `Townhouse, ${addr}`,
  sources: [osm(id), ...TOWNHOUSE_SRC],
  wall: '#a86650', trim: TRIM, base: '#6f6a64',
  height: 5.8,
  windows: { type: 'house', floors: 2, width: 1.0, spacing: 3.0 },
  roof: { shape: 'gable', pitch: 32, ridge: 'short', overhang: 0.25, color: '#5d5550' },
  notes: 'Attached townhouse unit; walls not visible in aerial imagery, brick/siding colour assumed. OSM height ' +
    '(~7.5 m) is the ridge, so eave 5.8 m + 32 degree roof over the ~6.7 m wide unit.',
});

export default {
  // ------------------------------------------------------------------ A.V. Williams Building (AVW, #115)
  23502735: {
    name: 'A.V. Williams Building',
    sources: [FAC(115), osm(23502735), UMDIO, ESRI],
    wall: '#a8553b', trim: '#cfcbc0', roofColor: '#7e8082', base: '#8f897e',
    height: 17.5,
    // OSM ring without the 4x9 m jog on the east wall (verts 15-22): that jog is a low red service enclosure, see `parts`.
    footprint: [[38.9902599, -76.9371059], [38.9904848, -76.9371082], [38.9904864, -76.9370294], [38.9904888, -76.9364742], [38.9904992, -76.9364757], [38.9908006, -76.9364794], [38.9910885, -76.9364804], [38.9910877, -76.936506], [38.9910845, -76.9370632], [38.9910845, -76.9371161], [38.9913096, -76.9371184], [38.9913102, -76.9370646], [38.9913147, -76.9364746], [38.9913156, -76.9361567], [38.9908628, -76.9361522], [38.9904185, -76.9361475], [38.9904036, -76.9361474], [38.9902666, -76.936146], [38.9902661, -76.9362077], [38.9902661, -76.9362249], [38.9902661, -76.9362411], [38.9902655, -76.9362694], [38.9902655, -76.9363187], [38.9902645, -76.936422], [38.9902622, -76.9367597], [38.9902612, -76.9368978]],
    parts: [
      { ring: [[38.9902599, -76.9371059], [38.9904848, -76.9371082], [38.9904864, -76.9370294], [38.9904888, -76.9364742], [38.9904992, -76.9364757], [38.9908006, -76.9364794], [38.9910885, -76.9364804], [38.9910877, -76.936506], [38.9910845, -76.9370632], [38.9910845, -76.9371161], [38.9913096, -76.9371184], [38.9913102, -76.9370646], [38.9913147, -76.9364746], [38.9913156, -76.9361567], [38.9908628, -76.9361522], [38.9904185, -76.9361475], [38.9904036, -76.9361474], [38.9902666, -76.936146], [38.9902661, -76.9362077], [38.9902661, -76.9362249], [38.9902661, -76.9362411], [38.9902655, -76.9362694], [38.9902655, -76.9363187], [38.9902645, -76.936422], [38.9902622, -76.9367597], [38.9902612, -76.9368978]], height: 17.5 },
      { ring: [[38.9904185, -76.9361475], [38.9904186, -76.9361228], [38.9904499, -76.9361232], [38.9904502, -76.936076], [38.9903668, -76.9360751], [38.9903665, -76.936122], [38.9904037, -76.9361224], [38.9904036, -76.9361474]], height: 4.5, wall: '#8b3a30', windows: { type: 'none' }, roof: { shape: 'flat', parapet: 0.3 }, noBands: true },
    ],
    // Real look: plain orange-red brick walls punctuated by full-height precast concrete strips, each carrying a
    // stack of paired windows (no windows in the brick between): drawn by the custom `piers` builder.
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.6 },
    features: [
      { type: 'custom', name: 'piers', spacing: 6.2, width: 2.5, depth: 0.25, color: '#cfcbc0', minLen: 10, top: 1.1,
        win: { floors: 4, floorHeight: 4.0, y0: 1.2, h: 1.5, w: 1.4, color: '#4a5560', pair: true } },
      // precast cornice/coping band
      { type: 'band', y: 16.4, height: 1.1, color: '#cfcbc0', parts: [0] },
      // cream precast mechanical penthouses on the tall east bar (positions from aerial, shifted onto OSM)
      { type: 'custom', name: 'roofBoxes', louveredNorth: true, boxes: [
        [485, -561, 12, 32, 5.5, '#ddd5c6'],
        [480, -513, 11, 14, 3.5, '#ddd5c6'],
        [480, -494, 10.5, 15, 3.5, '#ddd5c6'],
      ] },
      // main entrance + elevators: centre of the base of the U = courtyard (west) face of the east bar (cs.umd.edu directions)
      { type: 'entrance', edge: 'facing:440,-531', at: 0.5, width: 5, height: 3.8, canopy: true, steps: 3, color: '#cfc7b7' },
      // east entrance on the parking-loop side (OSM entrance node at the jog in the east wall), with steps
      { type: 'entrance', edge: 'facing:530,-545', at: 0.06, width: 4, height: 3.6, canopy: true, steps: 3, color: '#cfc7b7' },
      // north-west entrance with steps (OSM entrance node at the west end of the north wall)
      { type: 'entrance', edge: 'facing:440,-610', at: 0.94, width: 4, height: 3.6, canopy: true, steps: 3, color: '#cfc7b7' },
      { type: 'sign', edge: 'facing:440,-531', at: 0.5, text: 'A.V. WILLIAMS BUILDING', y: 4.4, width: 8, font: 'sans' },
    ],
    notes: 'C-shaped (north bar, tall east bar, south bar) wrapped around the Engineering Annex courtyard. 4 storeys ' +
      '(~4 m) + parapet = 17.5 m; OSM height 21.56 includes the penthouses. Photo shows the east facade only; the ' +
      'other facades are assumed to share the brick + precast-strip treatment (iMAP aerial shows strips on both ' +
      'courtyard facades). Round-3 fix: main entrance added at the centre of the east bar courtyard face (cs.umd.edu ' +
      'directions); east jog stub drawn full height (unknown).',
  },
  612767851: {
    name: 'A.V. Williams south annex (low service block)',
    sources: [osm(612767851), ESRI],
    wall: BRICK, trim: PRECAST, roofColor: '#7e8082',
    height: 4.0,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.3 },
    notes: 'One-storey (OSM 4.0 m) block against the south wall of AVW, just west of the AVW-CSIC skybridge. Purpose ' +
      'unknown (service/vestibule); generic brick.',
  },

  // ------------------------------------------------------------------ Computer Science Instructional Center (CSI, #406)
  23591142: {
    name: 'Computer Science Instructional Center',
    sources: [FAC(406), 'https://commons.wikimedia.org/wiki/File:University_of_Maryland_Computer_Science_Instructional_Center_(west).jpg',
      osm(23591142), UMDIO, ESRI],
    wall: '#93503a', trim: '#d9d1c1', roofColor: '#76797c', base: '#8a8378',
    height: 18,
    windows: { type: 'georgian', floors: 4, floorHeight: 4.2, width: 1.1, spacing: 7, frame: '#e9e9e4' },
    roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 2 },
    // OSM building:part measurements: 4-storey main block, 1-storey east annex, 1-storey south vestibule, and the
    // central pavilion that the south photo shows about one storey above the outer wings (+4 m, unmeasured).
    parts: [
      { // main 4-storey block (west + centre + east bars)
        ring: [[38.990128, -76.9363647], [38.9900766, -76.9363651], [38.9900764, -76.9363966], [38.9900643, -76.9364026],
          [38.9900502, -76.9364062], [38.9900302, -76.9364077], [38.9900168, -76.9364062], [38.9900004, -76.9364046],
          [38.9899856, -76.9364013], [38.9899858, -76.9363643], [38.9898462, -76.9363635], [38.9898456, -76.9363037],
          [38.9898451, -76.9362603], [38.9898468, -76.9361909], [38.989847, -76.9361736], [38.9898474, -76.9361306],
          [38.9898479, -76.936078], [38.9898688, -76.9360784], [38.9898868, -76.9360787], [38.9900946, -76.9360758],
          [38.9901289, -76.9360775], [38.9901287, -76.936132], [38.9901286, -76.9361749], [38.9901285, -76.9362055],
          [38.9901285, -76.9362246], [38.9901284, -76.9362408], [38.9901284, -76.9362514], [38.9901284, -76.9362641],
          [38.9901282, -76.936309]],
        height: 18 },
      { // 1-storey east annex with curved east wall
        ring: [[38.9898868, -76.9360787], [38.9898881, -76.9359392], [38.9899629, -76.9359186], [38.9900316, -76.9359176],
          [38.9900807, -76.9359305], [38.9900943, -76.9359337], [38.9900946, -76.9360758]],
        height: 5, windows: { type: 'georgian', floors: 1, floorHeight: 4.2, width: 1.3, spacing: 5.5, frame: '#e9e9e4' },
        roof: { shape: 'flat', parapet: 0.4, rooftopUnits: 1 } },
      { // small south glass vestibule
        ring: [[38.9898451, -76.9362603], [38.9898248, -76.9362607], [38.9898257, -76.9362231], [38.9898256, -76.9361906],
          [38.9898468, -76.9361909]],
        height: 4, windows: { type: 'storefront', floors: 1, width: 1.6, spacing: 2.2 }, roof: { shape: 'flat', parapet: 0.2 } },
      { // central pavilion, one storey above the wings
        ring: [[38.9901284, -76.9362603], [38.9901284, -76.9361736], [38.9898451, -76.9361736], [38.9898451, -76.9362603]],
        height: 24, windows: { type: 'georgian', floors: 4, floorHeight: 4.2, width: 1.1, spacing: 7, frame: '#e9e9e4' } },
    ],
    features: [
      // tall glass bay over the curved limestone entrance on the west (brick plaza) side
      { type: 'custom', name: 'csicEntry', edge: 'facing:440,-447' },
      { type: 'entrance', edge: 'facing:440,-447', width: 7.5, height: 4.2, color: '#bfd0d6', ground: true },
      { type: 'entrance', edge: 'facing:489,-415', width: 5.4, height: 3.2, color: '#bfd0d6', ground: true },
      // limestone string course at the 3rd floor and a thin cornice line
      { type: 'band', y: 13.2, height: 0.35, color: '#d9d1c1' },
      // brick chimney fin rising at the north-west corner
      { type: 'tower', at: [476.5, -456.5], width: 1.6, height: 21.5, roof: 'flat', wall: '#93503a', windows: { type: 'none' } },
    ],
    notes: '1990s 4-storey brown-red brick block with limestone trim; skybridge at level 3 to AVW (extra below). The ' +
      'curved entrance bay is the bump in the OSM west wall; "facing" point chosen to hit it. Round-3 fix: parts ' +
      'for the 1-storey east annex (OSM part 6), the south vestibule (part 5) and a central pavilion +4 m (south ' +
      'photo; height unmeasured); windows thinned to 5.5 m spacing.',
  },

  // ------------------------------------------------------------------ Wind Tunnel Building (WTU, #081)
  23972957: {
    name: 'Wind Tunnel Building (Glenn L. Martin Wind Tunnel)',
    sources: [FAC('081'), osm(23972957), UMDIO, ESRI],
    wall: '#7b4034', trim: TRIM, roofColor: '#6f7a78', base: '#6e3a2d',
    height: 9.5,
    // OSM ring without the collinear vertex on the west wall, so the whole Paint Branch Drive facade is one edge
    footprint: [[38.9900443, -76.9371688], [38.9900991, -76.936962], [38.9901143, -76.9369686], [38.990123, -76.9369361],
      [38.9901656, -76.9367751], [38.9896896, -76.9365664], [38.9896584, -76.936684], [38.9896983, -76.9367014],
      [38.9896766, -76.9367833], [38.9896233, -76.9369843]],
    windows: { type: 'georgian', floors: 2, floorHeight: 4.3, width: 1.5, spacing: 4.4, frame: '#f2f0ea' },
    roof: { shape: 'flat', parapet: 0.5, rooftopUnits: 2 },
    // Wings in the building's own frame (long axis 161 deg), measured from the Esri/iMAP roof plan:
    parts: [
      { // 1-storey blank brick north wing (west half), roll-up door on its west face in the 1949 photo
        ring: [[38.9900443, -76.9371688], [38.9900991, -76.9369619], [38.9900050, -76.9369207], [38.9899502, -76.9371276]],
        height: 5, windows: { type: 'none' }, roof: { shape: 'flat', parapet: 0.3, color: '#6f7a78' } },
      { // north-end verdigris copper hipped roof (~18 x 12 m)
        ring: [[38.9901143, -76.9369686], [38.9901657, -76.9367748], [38.9900563, -76.9367270], [38.9900050, -76.9369207]],
        height: 5.5, windows: { type: 'none' }, roof: { shape: 'hip', pitch: 35, overhang: 0.2, color: '#5f9a85' } },
      { // west block: 2 storeys with the loggia
        ring: [[38.9899502, -76.9371276], [38.9900050, -76.9369207], [38.9896781, -76.9367777], [38.9896233, -76.9369846]],
        height: 9.5, trim: '#8a7a68' },
      { // east wing, lower perimeter
        ring: [[38.9900050, -76.9369207], [38.9900563, -76.9367270], [38.9897740, -76.9366034], [38.9897429, -76.9367206],
          [38.9896984, -76.9367011], [38.9896781, -76.9367777]],
        height: 8.5, windows: { type: 'georgian', floors: 2, floorHeight: 3.9, width: 1.4, spacing: 5, frame: '#f2f0ea' } },
      { // south-east verdigris hipped roof
        ring: [[38.9897429, -76.9367206], [38.9897740, -76.9366034], [38.9896895, -76.9365665], [38.9896585, -76.9366836]],
        height: 6, windows: { type: 'none' }, roof: { shape: 'hip', pitch: 35, overhang: 0.2, color: '#5f9a85' } },
      { // taller central tunnel block (iMAP roof plan, height not measured)
        ring: [[38.9899361, -76.9370726], [38.9899999, -76.9368318], [38.9897946, -76.9367419], [38.9897308, -76.9369828]],
        height: 13, windows: { type: 'none' }, roof: { shape: 'flat', parapet: 0.4, color: '#6f7a78', rooftopUnits: 2 } },
    ],
    features: [
      // the flat concrete loggia on square posts along the street, lettered fascia
      { type: 'colonnade', edge: 'W', at: 0.4, width: 22, columns: 6, order: 'square', height: 4.6, depth: 3.6, color: '#d8d0bb' },
      { type: 'canopy', edge: 'W', at: 0.4, width: 22, depth: 3.8, height: 4.6, color: '#d8d0bb' },
      { type: 'sign', edge: 'W', at: 0.4, text: 'WIND TUNNEL BUILDING', y: 4.25, offset: 3.85, width: 9, font: 'serif', color: '#3a3430' },
      { type: 'entrance', edge: 'W', at: 0.4, width: 4.0, height: 3, canopy: false, color: '#9fb4bd' },
      { type: 'entrance', part: 0, edge: 'W', at: 0.5, width: 3.2, height: 3, canopy: false, color: '#6b7075' },
    ],
    notes: '1949 brick wind-tunnel lab, 2 storeys on Paint Branch Drive with a ~22 m, 6-post concrete loggia. Parts ' +
      '(round 3 fix): blank 1-storey north wing (~5 m), two verdigris copper hipped roofs at the north and south-east ' +
      'ends, lower east wing, taller central tunnel block (13 m is unmeasured). Part boundaries are read off the iMAP roof plan.',
  },

  // ------------------------------------------------------------------ Stanley R. Zupnik Hall (2026)
  1577597019: {
    name: 'Stanley R. Zupnik Hall',
    sources: ['https://eng.umd.edu/node/2690', 'https://eng.umd.edu/sites/clark.umd.edu/files/zupnik-hall-aerial1184x740.jpg',
      'https://today.umd.edu/a-hub-for-discussion-integration-of-ideas-innovation-and-discovery', osm(1577597019), ESRI],
    wall: '#3f5d63', trim: '#eceae4', roofColor: '#cfd2d2', base: '#6d757a',
    height: 23,
    windows: { type: 'curtain', floors: 5, floorHeight: 4.4, width: 1.5, spacing: 1.6, glass: '#5f8f98' },
    roof: { shape: 'flat', parapet: 1.0 },
    parts: [
      { // five glass storeys (OSM outline)
        ring: [[38.9900457, -76.938043], [38.9899888, -76.938043], [38.9899888, -76.9380593], [38.9897455, -76.938056],
          [38.9897423, -76.9378747], [38.9897366, -76.937839], [38.9897272, -76.9378105], [38.9897114, -76.9377869],
          [38.9895369, -76.9376771], [38.9895473, -76.9373239], [38.9895633, -76.9373267], [38.9895643, -76.9372973],
          [38.989566, -76.9372517], [38.9899723, -76.937488], [38.9900608, -76.9375311], [38.9900481, -76.9376352]],
        height: 23,
        windows: { type: 'curtain', floors: 5, floorHeight: 4.4, width: 1.5, spacing: 1.6, glass: '#5f8f98' },
        roof: { shape: 'flat', parapet: 1.0 },
      },
      { // set-back 6th floor: terracotta/copper louvre screen with brick ends (outline inset 4 m)
        ring: [[38.9900098, -76.9379983], [38.9897808, -76.9380082], [38.9897783, -76.9378643], [38.9897391, -76.9377528],
          [38.9895751, -76.9376496], [38.9895976, -76.9373209], [38.9899584, -76.9375307], [38.9900205, -76.937561],
          [38.9900119, -76.9376314]],
        height: 29, minHeight: 23, wall: '#b8775a', trim: '#a5563c',
        windows: { type: 'none' },
        roof: { shape: 'flat', parapet: 0.4, color: '#b9bec0', rooftopUnits: 3 },
      },
    ],
    features: [
      // white vertical fins on the glass storeys (above the recessed glass ground floor)
      { type: 'custom', name: 'piers', spacing: 3.6, width: 0.22, depth: 0.35, color: '#d9dcd9', minLen: 9, y0: 4.6, top: 6.1, margin: 0.8 },
      { type: 'custom', name: 'zupnikCrown' },
      // main entrance at the rounded south-west corner (OSM entrance node), plaza steps
      { type: 'entrance', edge: 'facing:337,-395', at: 0.8, width: 7, height: 4.4, canopy: true, steps: 3, color: '#2f4a52' },
      // second main entrance near the south-east end of the south facade (OSM entrance node)
      { type: 'entrance', edge: 'S', at: 0.88, width: 5, height: 4.2, canopy: true, color: '#2f4a52' },
      { type: 'band', parts: [0], y: 4.5, height: 0.9, color: '#26302f' },
      { type: 'sign', edge: 'S', at: 0.5, text: 'ZUPNIK HALL', y: 4.9, width: 9, font: 'sans' },
    ],
    notes: 'Opened 2026; Esri imagery still shows construction, so massing is from the official rendering + OSM ' +
      'outline: 5 storeys of glass with white vertical fins, a 6-level atrium at the corner entrance, and a set-back ' +
      'top floor clad in terracotta louvres with brick ends and a roof terrace (terrace not modelled). Which corner the ' +
      'rendering shows is uncertain; entrances follow the OSM entrance nodes. Round-3 fix: glass darkened to teal (construction photo); fins thinned to 2.4 m spacing so the teal reads (fins seen only in the rendering).',
  },

  // ------------------------------------------------------------------ gates on Campus Drive
  24942379: {
    name: 'Gate House',
    sources: [FAC(299), osm(24942379), UMDIO],
    wall: '#9a4a36', trim: TRIM, roofColor: '#4a4d52',
    height: 2.8,
    windows: { type: 'georgian', floors: 1, width: 1.0, spacing: 7 },
    roof: { shape: 'gable', pitch: 40, ridge: 'long', overhang: 0.25 },
    features: [
      // photo: one big chimney on the east gable end, a small one on the ridge left of centre
      { type: 'chimneys', count: 1, color: '#9a4a36' },
      { type: 'entrance', edge: 'S', at: 0.4, width: 1.0, height: 2.1, canopy: false, color: '#f2f0ea' },
    ],
    notes: 'Colonial-revival brick gatehouse with a dark shingle roof, two end chimneys and a bronze university seal ' +
      'on the gable, beside the brick gate piers and arches of the Campus Drive (Route 1) entrance (piers not modelled). Eave 2.8 m + 40 ' +
      'degrees gives the OSM ridge of 4.81 m. Door and window are on the south long wall (photo); north side unseen.',
  },
  24942439: {
    name: 'North Gate (guard booth)',
    sources: [FAC(295), osm(24942439), UMDIO],
    wall: '#6b4033', trim: '#f2f0ea', roofColor: '#8c9196', base: '#a1655a',
    // Omit the collinear OSM vertex midway along the west gable so the sash spans one wall.
    footprint: [[38.9885742, -76.9364707], [38.988559, -76.9365236], [38.9885921, -76.9365392], [38.9886073, -76.9364863]],
    height: 2.95,
    windows: { type: 'arched', floorHeight: 1.0, width: 0.8, spacing: 3.9, frame: '#f2f0ea' },
    roof: { shape: 'gable', pitch: 34, ridge: 'long', overhang: 0.45 },
    notes: 'Small dark-brick booth on a paved island, grey slate gable roof with white bargeboards, round-headed sash ' +
      'window in the gable end. Eave 2.95 m + 34 degrees gives the OSM ridge of 4.26 m. Keep below the 3 m cornice threshold so ' +
      'only one large arched window shows per wall (photo: arched in the gable end, small rectangular on the side).',
  },

  // ------------------------------------------------------------------ Route 1 / College Park (off campus)
  24924692: {
    name: 'College Park Fire Station Company 12',
    sources: ['https://commons.wikimedia.org/wiki/File:College_Park_Volunteer_Fire_Department.jpg', FAC(802),
      osm(24924692), ESRI],
    wall: '#a4543b', trim: '#d8cfbd', roofColor: '#7e8a94', base: '#8a8378',
    height: 8,
    windows: { type: 'ribbon', floors: 1, floorHeight: 2, width: 1.4, spacing: 1.6, frame: '#3d4348' },
    roof: { shape: 'gable', pitch: 40, ridge: 'long', overhang: 0.3 },
    parts: [
      { // 52 m apparatus hall along Baltimore Avenue: brick, standing-seam gable roof, clerestory, parapeted gable ends
        ring: [[38.9906489, -76.9338029], [38.9902937, -76.9339673], [38.9902559, -76.9338323],
          [38.9903206, -76.9338024], [38.9905179, -76.933712], [38.9906114, -76.9336687], [38.9906306, -76.9337373]],
        height: 8,
        windows: { type: 'georgian', floors: 2, floorHeight: 3.6, width: 1.3, spacing: 3.3, frame: '#e9e4d8' },
        roof: { shape: 'gable', pitch: 36, ridge: 'long', overhang: 0.3, color: '#7e8a94' },
      },
      { // south pavilion: blank brick gable end (stone-trimmed half-round recess, recessed double door), no punched windows
        ring: [[38.9902937, -76.9339673], [38.9902091, -76.9340065], [38.9901905, -76.93394], [38.9901713, -76.9338715],
          [38.9902559, -76.9338323]],
        height: 8, windows: { type: 'none' },
        roof: { shape: 'gable', pitch: 36, ridge: 'short', overhang: 0.3, color: '#7e8a94' },
      },
      { // east wing with three more bays facing the south apron
        ring: [[38.9903206, -76.9338024], [38.9902475, -76.9335408], [38.9904446, -76.9334496], [38.9905179, -76.933712]],
        height: 4.8,
        windows: { type: 'ribbon', floors: 1, floorHeight: 1.5, width: 1.3, spacing: 1.5, frame: '#3d4348' },
        roof: { shape: 'gable', pitch: 25, ridge: 'long', overhang: 0.3, color: '#7e8a94' },
      },
    ],
    features: [
      // hose tower on the arched south gable, smaller chimney-tower on the north gable
      { type: 'tower', at: [686, -467], width: 4.5, height: 14, roof: 'flat', wall: '#a4543b', windows: { type: 'none' } },
      { type: 'tower', at: [703.2, -512], width: 2.6, height: 12.5, roof: 'flat', wall: '#a4543b', windows: { type: 'none' } },
      // three apparatus bay doors on the east wing's south face (south apron), none on the Baltimore Ave facade
      { type: 'entrance', part: 2, edge: 'S', at: 0.2, width: 4.0, height: 3.8, canopy: false, color: '#566068' },
      { type: 'entrance', part: 2, edge: 'S', at: 0.5, width: 4.0, height: 3.8, canopy: false, color: '#566068' },
      { type: 'entrance', part: 2, edge: 'S', at: 0.8, width: 4.0, height: 3.8, canopy: false, color: '#566068' },
      { type: 'entrance', edge: 'facing:686,-440', width: 4, height: 4.5, canopy: false, color: '#2f3438' },
      { type: 'band', y: 5.0, height: 0.3, color: '#d8cfbd' },
      { type: 'band', parts: [1], y: 7.4, height: 0.35, color: '#d8cfbd' },
    ],
    notes: '1990s postmodern station: big parapeted brick gable with a half-round recessed window and a hose tower on ' +
      'top (south end, ~15.6 m, height unmeasured), clerestory band under a grey standing-seam roof. Half-round windows ' +
      'not expressible. Round-3 fix: Baltimore Ave facade has two rows of punched windows and no bay doors (west ' +
      'photo); the three bays PUMPER/TRUCK/WAGON face the south apron on the east wing; towers sit on the gable centrelines.',
  },
  375608482: {
    name: 'Commercial building, 4701 Melbourne Place',
    sources: [osm(375608482), ESRI],
    wall: '#cbbfa9', trim: TRIM, roofColor: '#d9d9d6', base: '#7d776e',
    height: 9,
    windows: { type: 'storefront', floors: 2, width: 1.6, spacing: 3.2 },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 2 },
    notes: 'Off-campus commercial building behind Route 1 (white membrane roof in aerial). Use and wall colour not ' +
      'researched; OSM height 12.24 m probably includes a raised parapet/gable piece.',
  },
  612768599: {
    name: 'Shed by the fire station',
    sources: [osm(612768599), ESRI],
    wall: '#9a8f80', roofColor: '#6b6e70',
    height: 2.75,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.1 },
    notes: '16 m2 utility shed (OSM 2.75 m).',
  },

  1499355484: townhouse(1499355484, '8124 48th Avenue'),
  1499355486: townhouse(1499355486, '8122 48th Avenue'),
  1499355489: townhouse(1499355489, '8120 48th Avenue'),
  1499355448: townhouse(1499355448, '8118 48th Avenue'),
  1499355460: townhouse(1499355460, '8116 48th Avenue'),
  1499355505: townhouse(1499355505, '8114 48th Avenue'),
  1499355504: townhouse(1499355504, '8112 48th Avenue'),
  1499355488: townhouse(1499355488, '4712 Lakeland Road'),
  1499355467: townhouse(1499355467, '4714 Lakeland Road'),
  1499355461: townhouse(1499355461, '4716 Lakeland Road'),
  1499355450: townhouse(1499355450, '4718 Lakeland Road'),
  1499355462: townhouse(1499355462, '4720 Lakeland Road'),
  1499355508: townhouse(1499355508, '4722 Lakeland Road'),
  1499355496: townhouse(1499355496, '4724 Lakeland Road'),
  1499355497: townhouse(1499355497, '4732 Lakeland Road'),
  1499355470: townhouse(1499355470, '4734 Lakeland Road'),
  1499355471: townhouse(1499355471, '4736 Lakeland Road'),
  1499355449: townhouse(1499355449, '4738 Lakeland Road'),
  1499355472: townhouse(1499355472, '4742 Lakeland Road'),
  1499355492: townhouse(1499355492, '4740 Lakeland Road'),
  1499355493: townhouse(1499355493, '4744 Lakeland Road'),

  extra: [
    { // AVW <-> CSIC skybridge at level 3 (OSM level-3 entrance nodes on both buildings at lon -76.93622)
      name: 'A.V. Williams - CSIC skybridge', kind: 'building',
      ring: [[38.9902661, -76.9362465], [38.9902661, -76.9362035], [38.9901285, -76.9362035], [38.9901285, -76.9362465]],
      spec: {
        name: 'A.V. Williams - CSIC skybridge',
        sources: [FAC(406), osm(23502735), osm(23591142)],
        wall: '#e4e2dc', trim: '#e4e2dc', roofColor: '#cfcfcb',
        minHeight: 8.4, height: 12.2,
        windows: { type: 'ribbon', floors: 1, floorHeight: 3.8, width: 1.4, spacing: 1.6, frame: '#e4e2dc' },
        roof: { shape: 'flat', parapet: 0.2 },
        notes: 'White enclosed bridge with a continuous window band, underside ~8.4 m.',
      },
    },
  ],
};
