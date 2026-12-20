// Building specs for the mckeldin-mall zone. Format: docs/buildings/SPEC.md
// Research notes: docs/buildings/research/mckeldin-mall.md
// Orientation reminder: the Mall runs west (McKeldin, x≈-290) to east (Main Admin, x≈175); north buildings face 'S',
// south buildings face 'N'. Facade 'at' runs left→right as seen from outside.
const FAC = (n) => `https://facilities.umd.edu/sites/default/files/UMDBuildings/${n}.jpg`;
const INV = 'https://facilities.umd.edu/info-resources/building-inventory';

// Shared palette (DESIGN.md, nudged per building from photos)
const BRICK = '#a5523a', BASE = '#7d3a2a', TRIM = '#efe6d6', SLATE = '#4e5560', LIME = '#c9c0b0';

export default {
  // ── Edward St. John Learning and Teaching Center (2017, Ayers Saint Gross) + renovated Holzapfel Hall ──
  // The OSM way covers both: the new ESJ block along Campus Drive (north) and the 1930s Holzapfel Hall that faces the
  // Mall (south). Modelled as parts. The signature: on the west plaza, a red-brick gable wing with big multi-pane
  // windows, a white limestone "portal" of tall square piers with EDWARD ST. JOHN lettering, a glass curtain-wall
  // atrium, and a limestone plinth with a sunken lower entrance reached by stairs/ramps.
  476961971: {
    name: 'Edward St. John Learning and Teaching Center',
    sources: [
      'https://ayerssaintgross.com/portfolio/umcp-esj',
      'https://arboretum.umd.edu/pollinator-garden-edward-st-john-learning-and-teaching-center',
      'https://www.jonathanceci.com/umd-cp-edward-st-john-teaching-learning-center',
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/20/400792/300176',
      'https://esj.umd.edu/photos-and-statistics',
      'https://provost.umd.edu/resources/esjmaps',
      'https://provost.umd.edu/resources/esjphotos', // 10 and 14: west plaza and the full elevation
      'https://ayerssaintgross.com/work/project/university-of-maryland-edward-st-john-learning-and-teaching-center',
      'https://provost.umd.edu/resources/esjaccess',
      'https://www.clarkconstruction.com/our-work/projects/umd-edward-st-john-learning-teaching-center',
      'https://images.squarespace-cdn.com/content/v1/6426e4fdca999a71f4e99d4a/1680270733951-S2XD7O53REQP29EJK584/ESJ_photo_4.jpg',
      'https://external-preview.redd.it/i-managed-to-get-onto-the-rooftop-of-the-new-edward-st-john-v0-fXF-UWSaCkHXOq6-aQTj78z4ZV7jbYm0KWIMkOZw8wI.jpg?auto=webp&s=f60278499f6ed0ded01c6dd8574ead79e4b5b319',
      FAC('226'), FAC('074'), INV,
      'https://umd-sysprovost.transforms.svdcdn.com/production/images/provost/ESJ-Image09.jpg',
      'https://umd-sysprovost.transforms.svdcdn.com/production/images/provost/ESJ-Image08.jpg',
      'https://umd-sysprovost.transforms.svdcdn.com/production/images/provost/ESJ-Image18.jpg',
      'https://www.openstreetmap.org/way/476961971',
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (z20 around 38.9870,-76.9418)',
    ],
    wall: '#a24b34', trim: '#f2efe8', roofColor: '#545a62', base: LIME,
    height: 16,
    windows: { type: 'georgian', floors: 3, floorHeight: 4.6, width: 1.6, spacing: 3.6 },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 3 },
    parts: [
      // ESJ north wing along Campus Drive: brick, slate gable roof running E-W, big gable end on the west plaza
      { ring: [[38.9874099, -76.9422645], [38.9874099, -76.9416058], [38.9872833, -76.9416058], [38.9872833, -76.9422645]],
        // Part heights start at 2.36 m. The west plaza is at 7.80 m; the eave is 11.8 m above it.
        height: 17.24, wall: '#a0553d',
        roof: { shape: 'gable', pitch: 37, ridge: 'long', overhang: 0.3, color: '#545a62' },
        windows: { type: 'georgian', floors: 3, floorHeight: 5.2, width: 2.8, spacing: 5.2 } },
      // ESJ central teaching block: white precast/limestone frame with tall glass bays, flat roof + mechanical penthouse
      { ring: [[38.9872833, -76.9422587], [38.9872833, -76.9414960], [38.9870843, -76.9414960], [38.9870843, -76.9422587]],
        height: 17.24, wall: '#e9e5dc',
        roof: { shape: 'flat', parapet: 0.35, color: '#b9b6ae' },
        windows: { type: 'curtain', floors: 3, floorHeight: 5.4, glass: '#527278' } },
      // glass link between north wing and east wing
      { ring: [[38.9873954, -76.9416058], [38.9873954, -76.9414960], [38.9872833, -76.9414960], [38.9872833, -76.9416058]],
        height: 16.9, wall: '#e9e5dc',
        roof: { shape: 'flat', parapet: 0.5, color: '#b9b6ae' },
        windows: { type: 'curtain', floors: 3, floorHeight: 5, frame: '#f2efe8' } },
      // ESJ east wing (along the walk to Symons): brick, slate hip roof, ridge N-S, mechanical penthouse in the roof
      { ring: [[38.9874370, -76.9414960], [38.9874370, -76.9412533], [38.9869034, -76.9412533], [38.9869034, -76.9414960]],
        height: 16.5, wall: '#a8553b',
        roof: { shape: 'hip', pitch: 31, ridge: 'long', overhang: 0.3, color: '#545a62' },
        windows: { type: 'georgian', floors: 3, floorHeight: 5, width: 1.6, spacing: 3.4 } },
      // low two-storey brick block at the Mall end of the east wing, flat green roof
      { ring: [[38.9869034, -76.9414867], [38.9869034, -76.9412452], [38.9867904, -76.9412452], [38.9867904, -76.9414867]],
        height: 8, wall: '#a24b34',
        roof: { shape: 'flat', parapet: 0.6, color: '#6f8a4a' },
        windows: { type: 'georgian', floors: 2, floorHeight: 3.8, width: 1.4, spacing: 3.2 } },
      // Holzapfel Hall (1930s Georgian, renovated with ESJ): west wing
      { ring: [[38.9869957, -76.9422587], [38.9869034, -76.9422587], [38.9869034, -76.9421605], [38.9869957, -76.9421605]],
        height: 10.2, wall: '#904733',
        roof: { shape: 'hip', pitch: 27, overhang: 0.4, color: SLATE },
        windows: { type: 'georgian', floors: 2, floorHeight: 4.5, width: 1.5, spacing: 3.3 } },
      // The glazed link fills the full depth to the west brick wall, including its roof and collision.
      { ring: [[38.9870843, -76.9422587], [38.9870843, -76.9416924], [38.9869034, -76.9416924], [38.9869034, -76.9421605], [38.9869957, -76.9421605], [38.9869957, -76.9422587]],
        height: 10.6, wall: '#e9e5dc',
        roof: { shape: 'flat', parapet: 0.8, color: '#6f8a4a' },
        windows: { type: 'curtain', floors: 2, floorHeight: 4.2 } },
      // Holzapfel east wing
      { ring: [[38.9870843, -76.9416924], [38.9870843, -76.9415907], [38.9869034, -76.9415907], [38.9869034, -76.9416924]],
        height: 12, wall: '#9c4a35',
        roof: { shape: 'hip', pitch: 32, overhang: 0.4, color: SLATE },
        windows: { type: 'georgian', floors: 3, floorHeight: 3.8, width: 1.3, spacing: 3.3 } },
      // Lower wings flank the raised center behind the six-column Mall entrance.
      { ring: [[38.9869034, -76.9422587], [38.9869034, -76.9420750], [38.9867497, -76.9420761], [38.9867452, -76.9422587]],
        height: 10.2, wall: '#904733', roof: { shape: 'hip', pitch: 27, color: SLATE },
        windows: { type: 'georgian', floors: 2, floorHeight: 4.5, width: 1.5, spacing: 3.3 } },
      { ring: [[38.9869034, -76.9420750], [38.9869034, -76.9417537], [38.9867334, -76.9417537], [38.9867253, -76.9420750]],
        height: 12, wall: '#9c4a35', roof: { shape: 'hip', pitch: 28, color: SLATE },
        windows: { type: 'georgian', floors: 3, width: 1.3, spacing: 3.3 } },
      { ring: [[38.9869034, -76.9417537], [38.9869034, -76.9415907], [38.9867596, -76.9415861], [38.9867551, -76.9417548]],
        height: 10.2, wall: '#904733', roof: { shape: 'hip', pitch: 27, color: SLATE },
        windows: { type: 'georgian', floors: 2, floorHeight: 4.5, width: 1.5, spacing: 3.3 } },
    ],
    features: [
      // west entrance (FAC 226, ESJ-Image10/14, model ESJ-Image07): limestone plinth over the sunken court with the
      // glass vestibule of the lower entrance, the 4-pier limestone portal on it, the upper terrace in front of the
      // brick gable with stairs down to the court and the plaza; all in custom/mckeldin-mall.js esjWest (game metres)
      { type: 'custom', name: 'esjWest' },
      { type: 'custom', name: 'esjCampusDrive' },
      // north (Campus Drive) entrance near the east wing
      { type: 'custom', name: 'esjNorth' },
      { type: 'custom', name: 'esjParking' },
      // Holzapfel Hall's Mall front: six white columns with a pediment and lunette, broad steps
      { type: 'portico', edge: 'S', part: 9, at: 0.5, columns: 6, width: 13, depth: 3.2, height: 9.5, order: 'ionic', pediment: true, steps: 11 },
      { type: 'custom', name: 'porticoFront', edge: 'S', inscription: 'EDWARD ST. JOHN LEARNING AND TEACHING CENTER', backing: '#e5e1d3', light: 'fan' },
      { type: 'chimneys', part: 9, count: 2 },
    ],
    notes: 'One OSM way = new ESJ (north/east, 2017) + old Holzapfel Hall (south, faces the Mall), so parts carry the massing. Main ESJ entrance faces WEST onto the plaza next to H.J. Patterson (not the Mall). The real west side has a limestone plinth with a sunken lower entrance and stairs/ramps up to plaza level; plinth, portal, vestibule, terrace and stairs are the custom esjWest builder. Imagery: penthouses at about (-10,-147) and (37,-135).',
  },
  // Duplicate building:part of ESJ with the same outline (overlaps and z-fights): hide it.
  697457105: {
    name: 'Edward St. John Learning and Teaching Center (duplicate building:part)',
    sources: ['https://www.openstreetmap.org/way/697457105'],
    hide: true,
    notes: 'Same footprint as way 476961971; that one carries the spec.',
  },

  // ── H. J. Patterson Hall (1931): north side of the Mall, west of ESJ ──
  // Taller 3-storey centre block (hip roof with arched dormers, flat deck with balustrade and a white domed cupola),
  // giant six-column Ionic portico with a flat entablature (no pediment), lower 2-storey wings with louvred dormers,
  // limestone water table. Long east wing runs north to Campus Drive.
  23585339: {
    name: 'H. J. Patterson Hall',
    sources: [FAC('073'), INV,
      'https://commons.wikimedia.org/wiki/File:HJ_Patterson_building_at_UMCP,_main_entrance,_morning,_August_21,_2006.jpg',
      'https://www.openstreetmap.org/way/23585339'],
    wall: '#92654f', trim: '#eeeae1', roofColor: '#4e5560', base: LIME,
    height: 14,
    windows: { type: 'georgian', floors: 3, floorHeight: 4.0, width: 1.3, spacing: 3.1 },
    roof: { shape: 'hip', pitch: 30, overhang: 0.4 },
    parts: [
      { ring: [[38.9870119, -76.9438478], [38.9870119, -76.9433739], [38.9867786, -76.9433739], [38.9867786, -76.9438478]],
        height: 14, roof: { shape: 'hip', deck: 3.2, pitch: 35, overhang: 0.4, color: '#4a505a' },
        windows: { type: 'georgian', floors: 3, floorHeight: 4.0, width: 1.3, spacing: 3.1 } },
      { ring: [[38.9867723, -76.9440812], [38.9867732, -76.9440350], [38.9867596, -76.9440338], [38.9867587, -76.9439448], [38.9867623, -76.9439125], [38.9867768, -76.9439125], [38.9867768, -76.9438478], [38.9869703, -76.9438478], [38.9869703, -76.9438027], [38.9870282, -76.9438039], [38.9870309, -76.9438848], [38.9870942, -76.9438882], [38.9870924, -76.9440882]],
        height: 10.5, roof: { shape: 'hip', pitch: 30, overhang: 0.4 },
        windows: { type: 'georgian', floors: 2, floorHeight: 4.2, width: 1.3, spacing: 3.9 } },
      { ring: [[38.9867795, -76.9433739], [38.9867868, -76.9433497], [38.9867877, -76.9433046], [38.9867759, -76.9433034], [38.9867777, -76.9432156], [38.9867777, -76.9431798], [38.9867858, -76.9431798], [38.9867868, -76.9431393], [38.9869523, -76.9431440], [38.9869523, -76.9431359], [38.9870273, -76.9431382], [38.9870282, -76.9431104], [38.9870897, -76.9431093], [38.9871584, -76.9431139], [38.9871584, -76.9431393], [38.9872335, -76.9431417], [38.9872335, -76.9431532], [38.9873945, -76.9431578], [38.9873909, -76.9433647], [38.9872263, -76.9433601], [38.9872254, -76.9433682], [38.9872019, -76.9433682], [38.9869441, -76.9433612], [38.9869441, -76.9433739]],
        height: 10.5, roof: { shape: 'hip', pitch: 32, ridge: 'long', overhang: 0.4 },
        windows: { type: 'georgian', floors: 2, floorHeight: 4.2, width: 1.3, spacing: 3.4 } },
    ],
    features: [
      { type: 'portico', edge: 'S', part: 0, at: 0.5, columns: 6, width: 19.5, depth: 3.6, height: 9.5, order: 'ionic', pediment: false, steps: 5 },
      { type: 'custom', name: 'porticoFront', edge: 'S', inscription: 'H. J. PATTERSON HALL' },
      { type: 'custom', name: 'pattersonLantern', at: [-151, -99] },
      { type: 'custom', name: 'pattersonChimneys', part: 0 },
      { type: 'dormers', part: 0, edges: ['S', 'N'], spacing: 7.8, width: 1.6, head: 'round' },
      { type: 'dormers', part: 1, edges: ['S'], spacing: 9, width: 1.4, head: 'round' },
      { type: 'chimneys', count: 3 },
      { type: 'band', y: 0, height: 1.2, color: LIME },
    ],
    notes: 'The lantern stands above the flat, balustraded deck of the central Mall range. The portico has a flat Ionic entablature below the upper sash windows.',
  },

  // ── Jimenez Hall (1960s Georgian revival): NW corner of the Mall, beside McKeldin ──
  // Two parallel hip-roofed bars joined by a link; the south bar faces the Mall with a giant four-column portico and
  // pediment over a limestone ground storey pierced by three arches, broad steps. Dormers on the roof.
  23578622: {
    name: 'Jimenez Hall',
    sources: [FAC('034'), INV, 'https://commons.wikimedia.org/wiki/File:UMD_McKeldin_Jiminez.JPG',
      'https://www.openstreetmap.org/way/23578622'],
    wall: '#a3503a', trim: TRIM, roofColor: SLATE, base: LIME,
    height: 12.5,
    windows: { type: 'georgian', floors: 3, floorHeight: 4.0, width: 1.25, spacing: 3.6 },
    roof: { shape: 'hip', pitch: 32, ridge: 'long', overhang: 0.4 },
    parts: [
      { ring: [[38.9866574, -76.9448197], [38.9866592, -76.9443343], [38.9867949, -76.9443366], [38.9867913, -76.9448220]],
        height: 12.5, roof: { shape: 'hip', pitch: 32, ridge: 'long', overhang: 0.4 } },
      { ring: [[38.9869794, -76.9448243], [38.9869794, -76.9443378], [38.9868392, -76.9443378], [38.9868392, -76.9448243]],
        height: 12.5, roof: { shape: 'hip', pitch: 32, ridge: 'long', overhang: 0.4 } },
      { ring: [[38.9868419, -76.9445793], [38.9868419, -76.9445423], [38.9867922, -76.9445423], [38.9867922, -76.9445793]],
        height: 11, roof: { shape: 'flat', parapet: 0.5 } },
    ],
    features: [
      { type: 'arcade', edge: 'S', part: 0, width: 12, arches: 3, height: 3.55, depth: 3.25, color: LIME },
      { type: 'custom', name: 'raisedPortico', inscription: 'JUAN RAMON JIMENEZ HALL' },
      { type: 'stairs', edge: 'S', part: 0, width: 15, rise: 0.82, run: 3.4, landing: 3.4 },
      { type: 'dormers', edges: ['S'], part: 0, spacing: 3.8, width: 1.3 },
      { type: 'dormers', edges: ['N'], part: 1, spacing: 3.8, width: 1.3 },
    ],
    notes: 'Three stone arches carry four upper columns. Only the projecting porch has a limestone lower storey. Punched windows continue across the brick flanks.',
  },

  // ── University Health Center: on Campus Drive, behind Jimenez ──
  // Two storeys of brick under a slate hip roof with dormers; front (Campus Drive, north) has a central pedimented
  // frontispiece with an oculus over a white door surround.
  23585331: {
    name: 'UMD Health Center',
    sources: [FAC('140'), INV, 'https://www.openstreetmap.org/way/23585331'],
    wall: '#9e4f3a', trim: TRIM, roofColor: '#6a7078', base: BASE,
    height: 8.5,
    windows: { type: 'georgian', floors: 2, floorHeight: 3.9, width: 1.2, spacing: 3.7 },
    roof: { shape: 'hip', pitch: 32, ridge: 'long', overhang: 0.4 },
    features: [
      { type: 'entrance', edge: 'facing:-240,-148.5', at: 0.5, width: 2.2, height: 3.0, canopy: false, steps: 2, color: TRIM },
      { type: 'pediment', edge: 'facing:-240,-148.5', width: 9.5, height: 2.6, depth: 0.65, color: TRIM },
      { type: 'custom', name: 'entranceOculus', edge: 'facing:-240,-148.5', depth: 0.65 },
      { type: 'dormers', edges: ['N', 'S'], spacing: 5, width: 1.2, head: 'round' },
    ],
    notes: 'A columnless white gable with an oculus rises above the central door and breaks the dormered roof towards Campus Drive.',
  },
  // Cooling towers in the screened yard behind H. J. Patterson: plain grey boxes, not brick.
  1524240273: {
    name: 'Cooling Tower (H. J. Patterson)',
    sources: ['https://www.openstreetmap.org/way/1524240273'],
    wall: '#8d9096', trim: '#8d9096', height: 4.5,
    windows: { type: 'none' }, roof: { shape: 'flat', parapet: 0, color: '#6c7076' },
    notes: 'Seen from imagery only; mostly hidden by the screen walls.',
  },
  1524240274: {
    name: 'Cooling Tower (H. J. Patterson)',
    sources: ['https://www.openstreetmap.org/way/1524240274'],
    wall: '#8d9096', trim: '#8d9096', height: 4.5,
    windows: { type: 'none' }, roof: { shape: 'flat', parapet: 0, color: '#6c7076' },
    notes: 'Seen from imagery only.',
  },

  // ── Tydings Hall (1960s): south-west of the Mall ──
  // U-plan opening north: limestone-faced ground storey + four brick storeys, low light-grey hip roof on the main
  // range, flat-roofed wings. North court: giant four-column portico with flat entablature "MILLARD E. TYDINGS" over
  // a rusticated stone base with an arched door and long steps. South front: giant six-column portico with a
  // pediment and oculus (ground is a storey higher on the south).
  23546167: {
    name: 'Tydings Hall',
    sources: [FAC('042'), INV, 'https://commons.wikimedia.org/wiki/File:UMD_Tydings_North.JPG',
      'https://commons.wikimedia.org/wiki/File:UMD_Tydings_South.JPG', 'https://www.openstreetmap.org/way/23546167'],
    wall: '#a14f3a', trim: TRIM, roofColor: '#8f969c', base: '#7d3a2a',
    height: 19,
    windows: { type: 'georgian', floors: 5, floorHeight: 3.6, width: 1.4, spacing: 2.6 },
    roof: { shape: 'hip', pitch: 24, ridge: 'long', overhang: 0.4, color: '#8f969c' },
    parts: [
      { ring: [[38.9848840, -76.9443863], [38.9848867, -76.9437022], [38.9847040, -76.9437010], [38.9847004, -76.9439633], [38.9846750, -76.9439622], [38.9846732, -76.9441263], [38.9846958, -76.9441263], [38.9846922, -76.9443829]],
        height: 19, roof: { shape: 'hip', pitch: 24, ridge: 'long', overhang: 0.4, color: '#8f969c' } },
      { ring: [[38.9850259, -76.9443909], [38.9850259, -76.9441806], [38.9848840, -76.9441806], [38.9848840, -76.9443909]],
        height: 19, roof: { shape: 'hip', pitch: 22, overhang: 0.4, color: '#8f969c' } },
      { ring: [[38.9850495, -76.9439344], [38.9850495, -76.9437045], [38.9848867, -76.9437045], [38.9848867, -76.9439344]],
        height: 19, roof: { shape: 'hip', pitch: 22, overhang: 0.4, color: '#8f969c' } },
    ],
    features: [
      // north court portico (faces the Mall side), centred on x≈-190
      { type: 'portico', edge: 'N', part: 0, at: 0.5, columns: 4, width: 11, depth: 3, height: 10.5, order: 'ionic', pediment: false, steps: 10 },
      { type: 'custom', name: 'porticoFront', edge: 'N', inscription: 'MILLARD E. TYDINGS', backing: '#a14f3a' },
      // south front portico with pediment
      { type: 'portico', edge: 'facing:-189,300', at: 0.5, columns: 6, width: 13.5, depth: 3, height: 11, order: 'ionic', pediment: true, steps: 6 },
      { type: 'band', y: 0, height: 4.6, color: '#c9c2b4', parts: [1, 2] },
      { type: 'custom', name: 'porticoFront', edge: 'facing:-189,300', light: 'round' },
      { type: 'band', y: 14.4, height: 0.7, color: TRIM },
    ],
    notes: 'The north court has a flat inscribed entablature, a dressed-stone lower storey and a pale door surround. The higher south approach terminates at a pedimented portico with a round light.',
  },

  // ── Chincoteague Hall: Mall's SW corner, beside McKeldin ──
  // Three brick storeys over a limestone ground storey with three arched openings, giant four-column portico with
  // pediment facing the Mall (north), slate hip roof with a row of dormers. Twin of Jimenez across the Mall.
  23546179: {
    name: 'Chincoteague Hall',
    sources: [FAC('059'), INV, 'https://www.openstreetmap.org/way/23546179'],
    wall: '#a3503a', trim: TRIM, roofColor: '#5d646c', base: LIME,
    // The arcade models the projecting porch separately from the hipped brick range.
    footprint: [[38.9851562, -76.9448047], [38.9852891, -76.9448070], [38.9852900, -76.9443285], [38.9851598, -76.9443274]],
    height: 12.5,
    windows: { type: 'georgian', floors: 3, floorHeight: 4.0, width: 1.25, spacing: 3.6 },
    roof: { shape: 'hip', pitch: 32, ridge: 'long', overhang: 0.4 },
    features: [
      { type: 'arcade', edge: 'N', width: 10, arches: 3, height: 3.55, depth: 3.85, color: LIME },
      { type: 'custom', name: 'raisedPortico', inscription: 'CHINCOTEAGUE HALL' },
      { type: 'stairs', edge: 'N', width: 11.5, rise: 0.82, run: 3.4, landing: 3.85 },
      { type: 'dormers', edges: ['N', 'S'], spacing: 7.5, width: 1.3, head: 'gable' },
      { type: 'chimneys', count: 1 },
    ],
    notes: 'Three stone arches carry four upper columns. Only the projecting porch has a limestone lower storey. Punched windows continue across the brick flanks.',
  },

  // Worcester Hall. The split stair faces the curved road on the west of the long range.
  23546215: {
    name: 'Worcester Hall',
    sources: [FAC('051'), INV, 'https://www.openstreetmap.org/way/23546215'],
    wall: '#a3503a', trim: TRIM, roofColor: '#868b90', base: '#a3503a',
    height: 8.6,
    windows: { type: 'georgian', floors: 2, floorHeight: 4.3, width: 1.2, spacing: 3.3 },
    roof: { shape: 'hip', pitch: 35, ridge: 'long', overhang: 0.4 },
    features: [
      { type: 'custom', name: 'worcesterStair', edge: 'W', at: 0.615 },
      { type: 'entrance', edge: 'S', at: 0.20, width: 2.5, height: 3, canopy: false, steps: 3, color: TRIM },
      { type: 'dormers', edges: ['S', 'W', 'E'], spacing: 5.5, width: 1.3 },
      { type: 'chimneys', count: 1 },
    ],
    notes: 'The principal entry has a lower door and two opposing flights converging at a raised door under a circular sash. Tread dimensions are estimated.',
  },

  // ── Morrill Hall (1898): oldest academic building on campus, behind Tydings ──
  // Three storeys of red brick with a Second Empire mansard roof and dormers; a central tower pavilion with a taller
  // mansard cap over an arched entrance up a short flight of steps.
  24306090: {
    name: 'Morrill Hall',
    sources: [FAC('040'), INV, 'https://commons.wikimedia.org/wiki/File:Morrill_Hall_in_the_Winter.jpg',
      'https://commons.wikimedia.org/wiki/File:UMD_Morrill.jpg', 'https://commons.wikimedia.org/wiki/File:UMD_Morrill_Hall.JPG',
      'https://www.openstreetmap.org/way/24306090'],
    wall: '#9a4834', trim: '#e9e1cf', roofColor: '#4f545b', base: BASE,
    height: 10.5,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.5, width: 1.1, spacing: 3.0 },
    roof: { shape: 'mansard', rise: 3.5, overhang: 0.3 },
    features: [
      { type: 'tower', at: [-197.5, 185.3], width: 4, height: 15.5, roof: 'pyramid', windows: { type: 'georgian', floors: 3, width: 1.1, spacing: 1.9 }, wall: '#9a4834' },
      { type: 'entrance', edge: 'E', at: 0.5, width: 2.2, height: 3, canopy: false, steps: 8, color: '#e9e1cf' },
      { type: 'entrance', edge: 'W', at: 0.5, width: 2.2, height: 3, canopy: false, steps: 3, color: '#e9e1cf' },
      { type: 'dormers', edges: ['E', 'S', 'N', 'W'], spacing: 2.3, width: 1.0 },
    ],
    notes: 'The entrance pavilion carries a steep, flat-topped slate mansard above the lower dormered roof. The two central sash windows face the approach.',
  },

  // ── Francis Scott Key Hall (1930s): south side of the Mall ──
  // Two slate-hipped end blocks flanking a flat-roofed centre with a giant six-column portico and pediment facing the
  // Mall, broad steps, three brick storeys over a raised basement.
  23544871: {
    name: 'Francis Scott Key Hall',
    sources: [FAC('048'), INV, 'https://www.openstreetmap.org/way/23544871'],
    wall: '#a3503a', trim: TRIM, roofColor: SLATE, base: LIME,
    height: 16.5,
    windows: { type: 'georgian', floors: 4, floorHeight: 4.2, width: 1.25, spacing: 3.2 },
    roof: { shape: 'hip', pitch: 28, overhang: 0.4 },
    parts: [
      { ring: [[38.9851860, -76.9434976], [38.9851860, -76.9432746], [38.9850277, -76.9432746], [38.9850277, -76.9434976]],
        height: 16.5, roof: { shape: 'hip', pitch: 22, overhang: 0.4 } },
      { ring: [[38.9852195, -76.9432746], [38.9852195, -76.9429807], [38.9850404, -76.9429807], [38.9850404, -76.9432746]],
        height: 18, roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 3 } },
      { ring: [[38.9851960, -76.9429807], [38.9851960, -76.9427522], [38.9850332, -76.9427522], [38.9850332, -76.9429807]],
        height: 16.5, roof: { shape: 'hip', pitch: 22, overhang: 0.4 } },
      { ring: [[38.9850332, -76.9429807], [38.9850332, -76.9428192], [38.9848821, -76.9428192], [38.9848821, -76.9429807]],
        height: 10, roof: { shape: 'flat', parapet: 0.6 } },
    ],
    features: [
      { type: 'portico', edge: 'N', part: 1, at: 0.6, columns: 6, width: 18, depth: 3.5, height: 10.5, color: '#cbbfb0', order: 'ionic', pediment: true, steps: 16 },
      { type: 'custom', name: 'porticoFront', edge: 'N', inscription: 'FRANCIS SCOTT KEY HALL' },
      { type: 'band', y: 2.3, height: 4.4, color: LIME, parts: [0, 2] },
      { type: 'band', y: 1.25, height: 2.5, color: LIME, parts: [1, 3] },
    ],
    notes: 'Portico pediment rises above the flat centre roof. Raised basement makes about 10 steps up to the portico.',
  },

  // ── Taliaferro Hall: directly behind (south of) Key Hall ──
  // Three-storey centre with a heavy white cornice and a four-to-six column Ionic portico with flat entablature
  // "TALIAFERRO BUILDING" (faces south), two-storey wings with white cornices and low hidden hip roofs.
  24942053: {
    name: 'Taliaferro Hall',
    sources: [FAC('043'), INV, 'https://www.openstreetmap.org/way/24942053'],
    wall: '#a6553d', trim: TRIM, roofColor: SLATE, base: BASE,
    height: 14.5,
    windows: { type: 'georgian', floors: 2, floorHeight: 6.2, width: 1.3, spacing: 3.0 },
    roof: { shape: 'hip', pitch: 22, overhang: 0.6 },
    parts: [
      { ring: [[38.9849952, -76.9434849], [38.9849952, -76.9432353], [38.9848659, -76.9432353], [38.9848659, -76.9434849]],
        height: 14.5, roof: { shape: 'flat', parapet: 0.6 } },
      { ring: [[38.9848659, -76.9434941], [38.9848659, -76.9432353], [38.9847356, -76.9432353], [38.9847356, -76.9434941]],
        height: 14.5, roof: { shape: 'hip', pitch: 15, overhang: 0 } },
      { ring: [[38.9848776, -76.9432353], [38.9848803, -76.9430111], [38.9847166, -76.9430111], [38.9847157, -76.9431151], [38.9847139, -76.9432306]],
        height: 22, roof: { shape: 'hip', pitch: 15, overhang: 0 },
        windows: { type: 'georgian', floors: 3, floorHeight: 6.5, width: 1.3, spacing: 3.0 } },
      { ring: [[38.9848821, -76.9430111], [38.9848821, -76.9427499], [38.9847465, -76.9427499], [38.9847465, -76.9430111]],
        height: 14.5, roof: { shape: 'hip', pitch: 15, overhang: 0 } },
    ],
    features: [
      { type: 'portico', edge: 'facing:-109,250', at: 0.5, columns: 6, width: 18, depth: 3, height: 12.5, order: 'ionic', pediment: false, steps: 4 },
      { type: 'custom', name: 'porticoFront', edge: 'facing:-109,250', inscription: 'TALIAFERRO BUILDING' },
      { type: 'band', y: 12.8, height: 1.7, color: TRIM, parts: [0, 1, 3] },
      { type: 'band', y: 20.2, height: 1.8, color: TRIM, parts: [2] },
    ],
    notes: 'Six columns carry a flat lettered entablature. The evergreen trees in the winter photograph partly conceal the outside pair. A deep cornice steps up from the wings to the central block.',
  },

  // ── Woods Hall (1930s): south side of the Mall, centre ──
  // Three-storey pedimented centre pavilion with a giant six-column Ionic portico (fanlight in the pediment, white
  // walls behind the columns), long flight of steps through a brick terrace wall; low two-storey wings with pale
  // slate hip roofs and brick pilaster strips. A rear wing links south to Skinner.
  23502752: {
    name: 'Woods Hall',
    sources: [FAC('047'), INV, 'https://www.openstreetmap.org/way/23502752'],
    wall: '#a4563d', trim: TRIM, roofColor: '#7c8289', base: BASE,
    height: 8,
    windows: { type: 'georgian', floors: 2, floorHeight: 3.7, width: 1.3, spacing: 3.0 },
    roof: { shape: 'hip', pitch: 25, overhang: 0.4 },
    parts: [
      { ring: [[38.9852466, -76.9420287], [38.9852466, -76.9417040], [38.9851037, -76.9417040], [38.9851037, -76.9420287]],
        height: 12, roof: { shape: 'flat', parapet: 0.6, color: '#8a8d90' },
        windows: { type: 'georgian', floors: 3, floorHeight: 3.9, width: 1.3, spacing: 3.2 } },
      { ring: [[38.9852050, -76.9422032], [38.9852050, -76.9420287], [38.9850268, -76.9420287], [38.9850268, -76.9422032]],
        height: 6.8, roof: { shape: 'hip', pitch: 25, overhang: 0.4 },
        windows: { type: 'georgian', floors: 2, floorHeight: 3.3, width: 1.3, spacing: 3.0 } },
      { ring: [[38.9852131, -76.9417040], [38.9852131, -76.9415329], [38.9850341, -76.9415329], [38.9850341, -76.9417040]],
        height: 6.8, roof: { shape: 'hip', pitch: 25, overhang: 0.4 },
        windows: { type: 'georgian', floors: 2, floorHeight: 3.3, width: 1.3, spacing: 3.0 } },
      { ring: [[38.9851037, -76.9419733], [38.9851037, -76.9417733], [38.9848948, -76.9417733], [38.9848948, -76.9419733]],
        height: 11, roof: { shape: 'hip', pitch: 28, ridge: 'long', overhang: 0.4, color: SLATE } },
    ],
    features: [
      { type: 'portico', edge: 'N', part: 0, at: 0.5, columns: 6, width: 13.9, depth: 3, height: 8.4, order: 'ionic', pediment: true, steps: 12, landing: 1.6 },
      { type: 'custom', name: 'porticoFront', edge: 'N', inscription: 'WOODS HALL', backing: '#d8d1be', light: 'fan', wingWall: 7 },
      { type: 'band', y: 0, height: 1.0, color: LIME },
      { type: 'chimneys', part: 0, count: 2 },
    ],
    notes: 'Portico sits on a raised terrace behind a low brick wall: a short flight up to the terrace, then the main flight to the portico. Wall behind the columns is painted white.',
  },

  // ── Skinner Building: directly south of Woods, faces Regents Drive (south) ──
  // Four storeys (raised basement + three) of brick, hip roof behind a cornice, centre pavilion with a giant six-column
  // portico and a sculpted pediment, broad steps.
  23579209: {
    name: 'Skinner Building',
    sources: [FAC('044'), INV, 'https://www.openstreetmap.org/way/23579209'],
    wall: '#a65a42', trim: TRIM, roofColor: SLATE, base: BASE,
    height: 14,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.7, width: 2.0, spacing: 3.8 },
    roof: { shape: 'hip', pitch: 18, ridge: 'long', overhang: 0.3 },
    features: [
      { type: 'portico', edge: 'facing:1,145', at: 0.5, columns: 6, width: 15, depth: 4.5, height: 11, color: '#ded2bb', order: 'ionic', pediment: true, steps: 6 },
      { type: 'custom', name: 'porticoFront', edge: 'facing:1,145', inscription: 'SKINNER BUILDING' },
      { type: 'band', y: 13, height: 1.0, color: LIME },
    ],
    notes: 'The south front has six warm limestone-colored columns, an inscribed frieze and shallow steps. The irregular carved relief in the pediment is simplified.',
  },

  // ── Marie Mount Hall (1940): SE corner of the Mall ──
  // Long brick front range on the Mall with a slate hip roof, round-headed dormers and chimneys; a giant four-column
  // portico with a lunette in the pediment on a high podium reached by a long straight stair. A big low-hipped
  // block (former dining/assembly hall) fills the rear.
  23544831: {
    name: 'Marie Mount Hall',
    sources: [FAC('046'), INV, 'https://www.openstreetmap.org/way/23544831'],
    wall: '#8b4b3a', trim: '#f1eee6', roofColor: '#9a9fa4', base: LIME,
    height: 11.5,
    windows: { type: 'georgian', floors: 2, floorHeight: 4.1, width: 1.3, spacing: 3.0 },
    roof: { shape: 'hip', pitch: 30, ridge: 'long', overhang: 0.4 },
    parts: [
      { ring: [[38.9852520, -76.9411608], [38.9852520, -76.9405402], [38.9851037, -76.9405402], [38.9851037, -76.9411608]],
        height: 11.5, roof: { shape: 'hip', pitch: 30, ridge: 'long', overhang: 0.4 } },
      { ring: [[38.9849762, -76.9411204], [38.9850440, -76.9410395], [38.9851037, -76.9410395], [38.9851037, -76.9405992], [38.9849852, -76.9404524], [38.9847501, -76.9404443], [38.9847194, -76.9404905], [38.9847130, -76.9410302], [38.9847962, -76.9410302], [38.9848650, -76.9411238]],
        height: 14, roof: { shape: 'flat', parapet: 0.45, color: '#a5a39b', rooftopUnits: 2 } },
    ],
    features: [
      { type: 'portico', edge: 'N', part: 0, at: 0.41, columns: 4, width: 11, depth: 3.2, height: 8.8, order: 'ionic', pediment: true, steps: 14, landing: 1.8 },
      { type: 'custom', name: 'porticoFront', edge: 'N', inscription: 'MARIE MOUNT HALL', backing: '#dcd7c6', light: 'fan', wingWall: 4 },
      { type: 'dormers', part: 0, edges: ['N'], spacing: 4.5, width: 1.3, head: 'round' },
      { type: 'chimneys', count: 4 },
    ],
    notes: 'Portico (OSM bump x 86.6..97.9 game) sits on a podium about one storey high; a brick landing separates the two flights. Wall behind the portico is painted white.',
  },

  // ── Memorial Chapel (1952): south of Marie Mount across Regents Drive ──
  // Latin-cross plan; brick nave with slate gable roof, pedimented four-column white portico on the east front with a
  // tall white multi-stage steeple (clock stage, spire) rising behind it; long wide steps down to the road.
  23579314: {
    name: 'Memorial Chapel',
    sources: [FAC('009'), INV, 'https://en.wikipedia.org/wiki/Memorial_Chapel_(University_of_Maryland)',
      'https://www.openstreetmap.org/way/23579314'],
    wall: '#a3503a', trim: '#f4efe6', roofColor: SLATE, base: BASE,
    height: 11,
    windows: { type: 'arched', floors: 1, floorHeight: 6.2, width: 2.1, spacing: 5 },
    roof: { shape: 'gable', pitch: 28, ridge: 'long', overhang: 0.4 },
    parts: [
      { ring: [[38.9841767, -76.9413134], [38.9841984, -76.9412868], [38.9842030, -76.9411354], [38.9842590, -76.9411354], [38.9842608, -76.9405610], [38.9840718, -76.9405610], [38.9840709, -76.9411331], [38.9841053, -76.9411331], [38.9841044, -76.9412879], [38.9841234, -76.9413134]],
        height: 11, roof: { shape: 'gable', pitch: 28, ridge: 'long', overhang: 0.4 } },
      { ring: [[38.9843097, -76.9410637], [38.9843097, -76.9408592], [38.9840049, -76.9408592], [38.9840049, -76.9410637]],
        height: 11, roof: { shape: 'gable', pitch: 28, ridge: 'long', overhang: 0.4 } },
    ],
    features: [
      // the portico's own podium carries the long flight (a separate 'stairs' here overlapped it, rails through the steps)
      { type: 'portico', edge: 'E', at: 0.5, columns: 4, part: 0, width: 15.5, depth: 4.4, height: 10, order: 'doric', pediment: true, steps: 14 },
      { type: 'custom', name: 'porticoFront', edge: 'E', doors: 3, light: 'round' },
      { type: 'custom', name: 'chapelSteeple', at: [110, 201.7] },
    ],
    notes: 'Four east columns frame three white doors. A brick plinth, four clock faces, louvered bell stage, glazed octagonal lantern and tapered metal spire rise behind the portico. The finial height is estimated at 46 m.',
  },
  // Marie Mount cooling-tower yard: brick screen wall enclosing round cooling towers.
  1524240276: {
    name: 'Marie Mount Cooling tower',
    sources: ['https://www.openstreetmap.org/way/1524240276'],
    wall: '#9e4f3a', trim: '#9e4f3a', base: BASE, height: 4,
    windows: { type: 'none' }, roof: { shape: 'flat', parapet: 0, color: '#6c7076' },
    notes: 'From imagery: an open-topped screened yard with round towers inside; modelled as a low brick box.',
  },

  // ── Thomas V. Miller, Jr. Administration Building (1950s): closes the east end of the Mall ──
  // Long N-S brick range of three storeys over a raised base, three pavilions under green copper hip roofs joined by
  // lower links; the centre pavilion faces the Mall (west) with a giant six-column portico and a big pediment with a
  // carved cartouche and oculus, above a wide stair and brick plaza at the head of the reflecting pool.
  23544752: {
    name: 'Thomas V. Miller, Jr. Administration Building',
    sources: [FAC('077'), INV,
      'https://commons.wikimedia.org/wiki/File:UMCP_Administration_building,_seen_from_end_of_reflecting_pool_at_morning,_August_21,_2006.jpg',
      'https://www.openstreetmap.org/way/23544752'],
    wall: '#a14f39', trim: TRIM, roofColor: '#6fa596', base: BASE,
    height: 13.5,
    windows: { type: 'georgian', floors: 3, floorHeight: 4.0, width: 1.3, spacing: 3.0 },
    roof: { shape: 'hip', pitch: 28, overhang: 0.4, color: '#6fa596' },
    parts: [
      { ring: [[38.9863309, -76.9399393], [38.9863309, -76.9397289], [38.9862505, -76.9397289], [38.9862505, -76.9399393]],
        height: 11, windows: { type: 'georgian', floors: 3, floorHeight: 3.6, width: 1.3, spacing: 3.0 }, roof: { shape: 'hip', pitch: 28, overhang: 0.4, color: '#6fa596' } },
      { ring: [[38.9862505, -76.9398988], [38.9862505, -76.9397278], [38.9861175, -76.9397278], [38.9861175, -76.9398988]],
        height: 10, windows: { type: 'georgian', floors: 3, floorHeight: 3.3, width: 1.3, spacing: 3.0 }, roof: { shape: 'hip', pitch: 25, ridge: 'long', overhang: 0.3, color: '#52585a' } },
      { ring: [[38.9861175, -76.9399323], [38.9861175, -76.9396411], [38.9859366, -76.9396411], [38.9859366, -76.9399323]],
        height: 14, roof: { shape: 'hip', deck: 2, pitch: 28, overhang: 0.4, color: '#6fa596' } },
      { ring: [[38.9859366, -76.9398745], [38.9859366, -76.9397231], [38.9858173, -76.9397231], [38.9858173, -76.9398745]],
        height: 10, windows: { type: 'georgian', floors: 3, floorHeight: 3.3, width: 1.3, spacing: 3.0 }, roof: { shape: 'hip', pitch: 25, ridge: 'long', overhang: 0.3, color: '#52585a' } },
      { ring: [[38.9858173, -76.9399254], [38.9858173, -76.9397231], [38.9857033, -76.9397231], [38.9857033, -76.9399254]],
        height: 11, windows: { type: 'georgian', floors: 3, floorHeight: 3.6, width: 1.3, spacing: 3.0 }, roof: { shape: 'hip', pitch: 28, overhang: 0.4, color: '#6fa596' } },
    ],
    features: [
      { type: 'portico', edge: 'W', part: 2, at: 0.5, columns: 6, width: 17.5, depth: 3.5, height: 10.5, order: 'ionic', pediment: true, steps: 20 },
      { type: 'portico', edge: 'W', part: 0, at: 0.5, columns: 4, width: 7, depth: 2.5, height: 7.5, order: 'ionic', pediment: true, steps: 3 },
      { type: 'portico', edge: 'W', part: 4, at: 0.5, columns: 4, width: 7, depth: 2.5, height: 7.5, order: 'ionic', pediment: true, steps: 3 },
      { type: 'custom', name: 'porticoFront', edge: 'W', inscription: 'THOMAS V. MILLER, JR. ADMINISTRATION BUILDING', doors: 3, backing: '#e5dfd2', backingHeight: 6.4, light: 'round', cartouche: true, wingWall: 5, wingWallColor: '#c7beaf' },
    ],
    notes: 'Three copper-roof pavilions flank darker links. The center has a six-column west porch, a circular light and a broad stair overlooking the brick forecourt.',
  },

  // ── Symons Hall (1940): NE corner of the Mall ──
  // Long three-storey Mall front with a slate hip roof, many dormers and tall chimneys, giant six-column portico with
  // pediment; wings run north along Regents Drive and back west along Campus Drive (C-plan opening west).
  23937007: {
    name: 'Symons Hall',
    sources: [FAC('076'), INV, 'https://www.openstreetmap.org/way/23937007'],
    wall: '#a3503a', trim: TRIM, roofColor: '#8e959c', base: BASE,
    height: 10.5,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.5, width: 1.25, spacing: 3.0 },
    roof: { shape: 'hip', pitch: 35, ridge: 'long', overhang: 0.4 },
    parts: [
      { ring: [[38.9868781, -76.9410811], [38.9868781, -76.9405772], [38.9867343, -76.9405772], [38.9867343, -76.9410811]],
        height: 10.5, roof: { shape: 'hip', pitch: 35, ridge: 'long', overhang: 0.4 } },
      { ring: [[38.9873068, -76.9407563], [38.9873068, -76.9405656], [38.9868781, -76.9405656], [38.9868781, -76.9407563]],
        height: 10.5, roof: { shape: 'hip', pitch: 35, ridge: 'long', overhang: 0.4 } },
      { ring: [[38.9874343, -76.9411030], [38.9874343, -76.9405968], [38.9872878, -76.9405968], [38.9872878, -76.9411030]],
        height: 10.5, roof: { shape: 'hip', pitch: 35, ridge: 'long', overhang: 0.4 } },
      { ring: [[38.9871000, -76.9405968], [38.9871000, -76.9405356], [38.9870291, -76.9405356], [38.9870291, -76.9405968]],
        height: 9, roofColor: '#b9bec2', roof: { shape: 'gable', pitch: 35, ridge: 'short', overhang: 0.3 } },
    ],
    features: [
      { type: 'portico', edge: 'S', part: 0, at: 0.5, columns: 6, width: 9.8, depth: 3, height: 9.8, order: 'corinthian', pediment: true, steps: 9 },
      { type: 'custom', name: 'porticoFront', edge: 'S', inscription: 'SYMONS HALL', light: 'round', cartouche: true },
      { type: 'dormers', part: 0, edges: ['S', 'N'], spacing: 4, width: 1.2, head: 'round' },
      { type: 'dormers', part: 1, edges: ['E', 'W'], spacing: 5, width: 1.2 },
      { type: 'dormers', part: 2, edges: ['N', 'S'], spacing: 5, width: 1.2 },
      { type: 'chimneys', count: 4 },
    ],
    notes: 'Portico bump in OSM at x 84..94 (game). Parking court inside the C. Pediment has a lunette/plaque.',
  },

  // ── Clarence M. Mitchell, Jr. Building: north of the Admin Building on Campus Drive ──
  // Long two-storey brick range over a raised basement, slate hip roof with dormers and chimneys, centred pedimented
  // four-column portico; cross-gabled centre pavilion on both long sides.
  23970685: {
    name: 'Mitchell Building',
    sources: [FAC('052'), INV, 'https://commons.wikimedia.org/wiki/File:Mitchell_building.jpg',
      'https://www.openstreetmap.org/way/23970685'],
    wall: '#92472f', trim: TRIM, roofColor: SLATE, base: BASE,
    height: 10,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.3, width: 1.25, spacing: 3.1 },
    roof: { shape: 'hip', pitch: 32, ridge: 'long', overhang: 0.4 },
    parts: [
      { ring: [[38.9867795, -76.9399185], [38.9867795, -76.9391615], [38.9866547, -76.9391615], [38.9866547, -76.9399185]],
        height: 10.5, roof: { shape: 'hip', pitch: 32, ridge: 'long', overhang: 0.4 } },
      { ring: [[38.9866547, -76.9399185], [38.9866547, -76.9397601], [38.9866104, -76.9397601], [38.9866104, -76.9399185]],
        height: 10.5, roof: { shape: 'hip', pitch: 32, ridge: 'long', overhang: 0.4 } },
      { ring: [[38.9867795, -76.9396203], [38.9867795, -76.9394412], [38.9866104, -76.9394412], [38.9866104, -76.9396203]],
        height: 10.8, roof: { shape: 'gable', pitch: 35, ridge: 'long', overhang: 0.4 } },
      { ring: [[38.9866547, -76.9393048], [38.9866547, -76.9391603], [38.9866104, -76.9391603], [38.9866104, -76.9393048]],
        height: 10.5, roof: { shape: 'hip', pitch: 32, ridge: 'long', overhang: 0.4 } },
      { ring: [[38.9868284, -76.9396122], [38.9868284, -76.9394839], [38.9867795, -76.9394839], [38.9867795, -76.9396122]],
        height: 10, roof: { shape: 'gable', pitch: 35, ridge: 'short', overhang: 0.3 } },
    ],
    features: [
      { type: 'portico', edge: 'facing:200,-200', at: 0.5, columns: 4, width: 10.5, depth: 4.5, height: 7.5, order: 'doric', pediment: true, steps: 10 },
      { type: 'custom', name: 'porticoFront', edge: 'facing:200,-200', inscription: 'CLARENCE M. MITCHELL, JR. BUILDING', light: 'round' },
      { type: 'entrance', edge: 'facing:180,-55', at: 0.5, width: 2.3, height: 3.2, canopy: false, steps: 4, color: TRIM },
      { type: 'entrance', edge: 'facing:219,-55', width: 2.3, height: 3.2, steps: 4, color: TRIM },
      { type: 'dormers', part: 0, edges: ['S'], spacing: 4.5, width: 1.2 },
      { type: 'chimneys', count: 2 },
    ],
    notes: 'The principal porch aligns with the single stepped doorway on the north. Two secondary entries on the south face the parking court.',
  },

  // ── Lee Building: south of the Admin Building ──
  // Two storeys over a raised basement, slate hip roof with dormers, centred four-column portico with a pediment
  // and oculus; brick, white trim.
  23891545: {
    name: 'Lee Building',
    sources: [FAC('071'), INV, 'https://www.openstreetmap.org/way/23891545'],
    wall: '#a3503a', trim: TRIM, roofColor: '#69707a', base: BASE,
    height: 9.5,
    windows: { type: 'georgian', floors: 2, floorHeight: 4.2, width: 1.6, spacing: 4.3 },
    roof: { shape: 'hip', pitch: 32, ridge: 'long', overhang: 0.4 },
    features: [
      { type: 'portico', edge: 'facing:204,200', at: 0.5, columns: 4, width: 12, depth: 4, height: 7.5, order: 'doric', pediment: true, steps: 8 },
      { type: 'custom', name: 'porticoFront', edge: 'facing:204,200', inscription: 'LEE BUILDING', light: 'round' },
      { type: 'dormers', edges: ['N', 'S'], spacing: 3.6, width: 1.2 },
      { type: 'entrance', edge: 'W', width: 2.1, height: 2.8, color: TRIM },
      { type: 'chimneys', count: 2 },
    ],
    notes: 'Portico on the south (OSM bump x 198..211 game).',
  },

  // ── Thurgood Marshall Hall (2023, School of Public Policy): east of the Lee Building ──
  // Modern: four storeys, glass curtain wall behind slender white vertical fins, a ground floor of terracotta-red
  // brick piers and glass, a thin white roof canopy/frame overhanging the top, bent plan following the green.
  958049551: {
    name: 'Thurgood Marshall Hall',
    sources: [FAC('433'), INV, 'https://commons.wikimedia.org/wiki/File:TMH_West_Entrance.jpg',
      'https://commons.wikimedia.org/wiki/File:Thurgood_Marshall_Hall,_University_of_Maryland_School_of_Public_Policy.jpg',
      'https://www.openstreetmap.org/way/958049551'],
    wall: '#eef0ee', trim: '#ffffff', roofColor: '#cfd2d2', base: '#a6553d',
    height: 17,
    windows: { type: 'curtain', floors: 4, floorHeight: 4.1, glass: '#567889', groundFloor: 'storefront' },
    roof: { shape: 'flat', parapet: 0.4, rooftopUnits: 2 },
    parts: [
      // west brick base (two storeys) under glass floors | centre-east glazed block, double-height glass lobby
      { ring: [[38.9849151, -76.9392383], [38.9850855, -76.9392968], [38.9851275, -76.9390944], [38.9849573, -76.9390348]],
        height: 7.4, wall: '#a6553d', windows: { type: 'georgian', floors: 2, floorHeight: 3.7, width: 0.8, spacing: 3.8 }, roof: { shape: 'flat', parapet: 0.3 } },
      // glass floors stacked over the brick base, as in the south-lawn photograph
      { ring: [[38.9849151, -76.9392383], [38.9850855, -76.9392968], [38.9851275, -76.9390944], [38.9849573, -76.9390348]],
        minHeight: 7.4, height: 13.4, wall: '#eef0ee', windows: { type: 'curtain', floors: 2, floorHeight: 3.0, glass: '#567889' }, roof: { shape: 'flat', parapet: 0.4 } },
      { ring: [[38.9849573, -76.9390348], [38.9851275, -76.9390944], [38.9852056, -76.9387185], [38.9850358, -76.9386569]],
        height: 16.3, wall: '#eef0ee', windows: { type: 'curtain', floors: 3, glass: '#567889', groundFloor: 'curtain' }, roof: { shape: 'flat', parapet: 0.4, rooftopUnits: 2 } },
      { ring: [[38.9849093, -76.9392663], [38.9850797, -76.9393247], [38.9850925, -76.9392633], [38.9849220, -76.9392048]],
        minHeight: 4.6, height: 12.4, wall: '#eef0ee', windows: { type: 'curtain', floors: 2, floorHeight: 3.9, glass: '#567889' }, roof: { shape: 'flat', parapet: 0.3 } },
      { ring: [[38.9850358, -76.9386569], [38.9852056, -76.9387185], [38.9852062, -76.9386010], [38.9851680, -76.9383483], [38.9849947, -76.9383918]],
        height: 16.3, wall: '#eef0ee', windows: { type: 'curtain', floors: 4, floorHeight: 4.1, glass: '#567889', groundFloor: 'storefront' }, roof: { shape: 'flat', parapet: 0.4, rooftopUnits: 1 } },
      { ring: [[38.9854637, -76.9387547], [38.9854637, -76.9385605], [38.9852059, -76.9385605], [38.9852059, -76.9387547]],
        height: 16.3, wall: '#eef0ee', windows: { type: 'curtain', floors: 4, floorHeight: 4.1, glass: '#567889' }, roof: { shape: 'flat', parapet: 0.4, rooftopUnits: 2 } },
    ],
    features: [
      { type: 'entrance', edge: 'facing:216,109', at: 0.5, width: 6, height: 4, canopy: true, steps: 0 },
      { type: 'custom', name: 'marshallScreens' },
    ],
    notes: 'The aluminum fins follow the bend of the lawn facade. Alternating brick piers articulate the glass lower floor, and slender posts carry the projecting roof screen at the west end.',
  },
};
