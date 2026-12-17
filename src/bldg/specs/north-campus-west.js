// Building specs for the north-campus-west zone. Format: docs/buildings/SPEC.md
// Research notes: docs/buildings/research/north-campus-west.md
// The North Campus dorms in this zone (La Plata, Ellicott, Hagerstown, Denton, Easton, Elkton, Oakland) are specced
// in north-campus-east.js; the Outdoor Aquatic Center bathhouse (23545078) in athletics.js.

const PHOTO = (n) => `https://facilities.umd.edu/sites/default/files/UMDBuildings/${n}.jpg`;
const UMDIO = 'https://api.umd.io/v1/map/buildings';
const AERIAL = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (z19-20)';

const LIME = '#d6cfbf';   // limestone / cast-stone trim
const TRIM = '#efe9dd';   // white-painted wood trim

// OSM outlines re-used as the low part of buildings that get a taller part on top
const DINER_RING = [[38.9922128, -76.9462991], [38.9922096, -76.9462953], [38.9922057, -76.9462865], [38.9922044, -76.9462765], [38.9922058, -76.9462666], [38.9922097, -76.9462579], [38.9922158, -76.9462514], [38.9922232, -76.946248], [38.992231, -76.9462481], [38.9922384, -76.9462516], [38.992243, -76.9462554], [38.9922525, -76.9462426], [38.9926375, -76.946244], [38.9926376, -76.9463747], [38.9926683, -76.9463747], [38.9926669, -76.9465143], [38.9927464, -76.9465156], [38.992746, -76.9465865], [38.9927451, -76.9467971], [38.9927529, -76.9467972], [38.9927525, -76.9468269], [38.9927529, -76.9468849], [38.9926692, -76.9468858], [38.9926711, -76.9469775], [38.9923823, -76.9469814], [38.9922826, -76.9469833], [38.9922839, -76.9468647], [38.9922148, -76.9468636], [38.9922149, -76.9468357], [38.9922081, -76.9468357], [38.9922082, -76.9468011], [38.9922082, -76.9467522], [38.9922136, -76.9467522], [38.9922168, -76.9464723], [38.992217, -76.946456], [38.9921996, -76.9464557], [38.992201, -76.946313]];
const N251_RING = [[38.9928361, -76.9492262], [38.9924895, -76.9494641], [38.9925064, -76.949504], [38.9924219, -76.9495631], [38.9924372, -76.9495984], [38.9924863, -76.9497145], [38.9924786, -76.9497199], [38.9925447, -76.9498752], [38.9925524, -76.9498698], [38.9926034, -76.9499908], [38.9926165, -76.9500205], [38.9927004, -76.9499618], [38.992718, -76.9500032], [38.9930621, -76.9497575]];
const CYC_RING = [[38.993734, -76.948658], [38.9937163, -76.9486169], [38.9937021, -76.948627], [38.9936818, -76.9485799], [38.9936963, -76.9485697], [38.9936789, -76.9485293], [38.9936649, -76.9485393], [38.9936411, -76.9484842], [38.9936555, -76.9484741], [38.993638, -76.9484336], [38.9936242, -76.9484434], [38.9936045, -76.9483976], [38.9936188, -76.9483875], [38.9936013, -76.948347], [38.9935872, -76.9483569], [38.9935736, -76.9483255], [38.9935468, -76.9483445], [38.9935406, -76.94833], [38.993545, -76.9483269], [38.9935189, -76.9482664], [38.9934317, -76.9483281], [38.9934099, -76.9482777], [38.9933846, -76.9482954], [38.9933729, -76.9483039], [38.9933941, -76.948353], [38.9933069, -76.9484147], [38.9933407, -76.9484874], [38.9933163, -76.9485047], [38.9933293, -76.948535], [38.993315, -76.9485451], [38.9933326, -76.9485859], [38.9933464, -76.9485761], [38.9933672, -76.9486245], [38.9933535, -76.9486342], [38.9933711, -76.9486751], [38.9933847, -76.9486655], [38.9933928, -76.9486855], [38.9933978, -76.9486958], [38.9934465, -76.9486613], [38.9934586, -76.9486892], [38.9935212, -76.9486449], [38.9935079, -76.9486142], [38.9935411, -76.9485907], [38.9936172, -76.9487672], [38.9936367, -76.9487533], [38.9936408, -76.9487628], [38.9937325, -76.9486978], [38.9937197, -76.9486681]];

export default {
  // ---------------------------------------------------------------- The Diner (now North Campus Market)
  23579583: {
    name: 'The Diner',
    sources: ['https://www.openstreetmap.org/way/23579583', PHOTO(257), UMDIO, AERIAL,
      'https://today.umd.edu/what-you-need-to-know-in-fall-2023-dining-services'],
    // One-storey red-brown brick dining hall between Ellicott, Hagerstown and La Plata, flat roof full of mechanical
    // units. Entrance pavilion on the south (Ellicott plaza) side: buff brick, cast-stone entablature with
    // "THE DINER" and a round window, two pairs of white doors in a stone surround, clerestory under a white
    // overhanging flat roof.
    wall: '#a0603f', trim: LIME, roofColor: '#9a968e', base: '#8a4f36',
    height: 6.5,
    windows: { type: 'georgian', floors: 1, floorHeight: 5, width: 1.6, spacing: 7.5 },
    roof: { shape: 'flat', parapet: 0.5, rooftopUnits: 8, color: '#9a968e' },
    parts: [
      { ring: DINER_RING, height: 6.5 },
      // entrance pavilion (x -433..-423, z -687.3..-695.5), front 0.3 m proud of the main wall
      {
        ring: [[38.9922057, -76.9468654], [38.9922057, -76.9467487], [38.9922798, -76.9467487], [38.9922798, -76.9468654]],
        height: 10.6, wall: '#b88458', trim: LIME,
        windows: { type: 'none' },
        roof: { shape: 'flat', overhang: 0.9, parapet: 0.2, color: '#ece8df' },
      },
      // raised inner roof block seen in the aerial (darker roof inside the lower perimeter ring); height unmeasured
      { ring: [[38.9923296,-76.9469103],[38.9923296,-76.9463094],[38.9926462,-76.9463094],[38.9926462,-76.9469103]], height: 8.0, windows: { type: 'none' }, roof: { shape: 'flat', parapet: 0.3, rooftopUnits: 6, color: '#8c8982' } },
    ],
    features: [
      { type: 'entrance', part: 1, edge: 'S', at: 0.5, width: 7.2, height: 3.6, canopy: false, steps: 1, color: LIME },
      { type: 'sign', part: 1, edge: 'S', at: 0.5, text: 'THE DINER', y: 6.1, width: 5, font: 'serif', color: '#efeae0' },
      { type: 'band', y: 8.9, height: 1.5, color: '#f0ece4' },   // clerestory frame band under the roof slab (pavilion only rises that high)
      { type: 'band', y: 6.1, height: 0.4, color: LIME },        // stone coping of the low hall / pavilion string course
    ],
    notes: 'Closed as a dining hall in 2022 (replaced by Yahentamitsi) and reopened as the North Campus Market; the facade lettering in the facilities photo still reads THE DINER, current signage unknown. Pavilion height and the clerestory are from the photo; rear (north) loading side not seen.',
  },

  // ---------------------------------------------------------------- 251 North
  23899291: {
    name: '251 North',
    sources: ['https://www.openstreetmap.org/way/23899291', PHOTO(251), UMDIO, AERIAL],
    // Low red brick dining hall (Denton community). South-west front onto a brick plaza with benches: stone-framed
    // doors under "24 SHOP" lettering, big white-framed windows, cast-stone coping. A taller dining-room volume
    // rises behind, its roof covered in mechanical units.
    wall: '#a65b3d', trim: LIME, roofColor: '#9a968e', base: '#8b4a32',
    height: 5.2,
    windows: { type: 'georgian', floors: 1, floorHeight: 4.6, width: 2.4, spacing: 6.5 },
    roof: { shape: 'flat', parapet: 0.4, rooftopUnits: 10, color: '#9a968e' },
    parts: [
      // high roof (OSM 9.19 m) over the NE part; lower roofs only on the SW front strip (~11 m deep, aerial)
      { ring: [[38.9928361,-76.9492262],[38.9924915,-76.9494627],[38.9927206,-76.9500014],[38.9930621,-76.9497575]], height: 9.19, windows: { type: 'none' } },
      { ring: [[38.9924915,-76.9494627],[38.9924895,-76.9494641],[38.9925064,-76.949504],[38.9924219,-76.9495631],[38.9924372,-76.9495984],[38.9924863,-76.9497145],[38.9924786,-76.9497199],[38.9925447,-76.9498752],[38.9925524,-76.9498698],[38.9926034,-76.9499908],[38.9926165,-76.9500205],[38.9927004,-76.9499618],[38.992718,-76.9500032],[38.9927206,-76.9500014]], height: 5.2 },
    ],
    features: [
      { type: 'entrance', edge: 'facing:-702,-716', at: 0.3, width: 3.2, height: 3.3, canopy: false, steps: 1, color: LIME },
      { type: 'sign', edge: 'facing:-702,-716', at: 0.3, text: '24 SHOP', y: 4.0, width: 3.2, font: 'sans', color: '#c9c3b6' },
      { type: 'band', y: 4.8, height: 0.4, color: LIME },
    ],
    notes: 'Inner raised block is a 4 m inset rectangle guessed from the aerial (darker roof, lighter low roofs along the SW front); its height is a guess that keeps the OSM 9.19 m below the rooftop units. Main dining entrance location (NW side toward Denton Service Lane?) not confirmed.',
  },

  // ---------------------------------------------------------------- Center for Young Children
  24304793: {
    name: 'Center for Young Children',
    sources: ['https://www.openstreetmap.org/way/24304793', PHOTO(381), UMDIO, AERIAL],
    // One-storey red brick school wings with white trim under brown asphalt-shingle hip roofs, a cast-block base,
    // a square two-storey centre block with a white louvred cupola, and a small white portico with a yellow
    // sunburst pediment at the south-east entrance off the drop-off circle.
    wall: '#a8543c', trim: '#f3f1ec', roofColor: '#5a4638', base: '#8f8a80',
    height: 4.0,
    windows: { type: 'georgian', floors: 1, floorHeight: 3.6, width: 2.2, spacing: 5.0 },
    roof: { shape: 'hip', pitch: 24, overhang: 0.5, color: '#5a4638' },
    parts: [
      { ring: CYC_RING, height: 4.0 },
      { ring: [[38.9935233, -76.9484263], [38.9934189, -76.9485002], [38.9934767, -76.9486337], [38.9935811, -76.9485598]], height: 7.8, roof: { shape: 'hip', pitch: 26, overhang: 0.5, color: '#5a4638' } },
    ],
    features: [
      { type: 'portico', edge: 'facing:-545,-805', at: 0.5, columns: 2, width: 5, depth: 3.2, height: 3.6, order: 'square', pediment: true, steps: 0 },
      { type: 'cupola', at: [-577.1, -830.4], size: 2.4, height: 2.6, color: '#f3f1ec' },
    ],
    notes: 'Footprint has many small bays (OSM) so the wing roofs become an inset hip. Sunburst painted pediment not modelled (white pediment). Centre block position/size from the z20 aerial.',
  },

  238874925: {
    name: 'Center for Young Children playground shed',
    sources: ['https://www.openstreetmap.org/way/238874925', AERIAL],
    wall: '#a8543c', trim: '#f3f1ec', roofColor: '#5a4638',
    height: 3.0,
    windows: { type: 'none' },
    roof: { shape: 'hip', pitch: 24, overhang: 0.3, color: '#5a4638' },
    notes: 'Untagged building=public beside the CYC playground; generic gave it 10 m. Treated as a small brick storage building matching the school.',
  },

  // ---------------------------------------------------------------- Apiary
  24941920: {
    name: 'Apiary',
    sources: ['https://www.openstreetmap.org/way/24941920', PHOTO(156), UMDIO, AERIAL],
    // Small 1930s-style red brick Colonial Revival building: grey hip roof, white six-over-six windows, a white
    // portico with paired round columns, pediment and "APIARY" on the frieze, stone steps on the south front.
    wall: '#9c4a35', trim: TRIM, roofColor: '#8f9496', base: '#874232',
    height: 4.3,
    windows: { type: 'georgian', floors: 1, floorHeight: 3.6, width: 1.3, spacing: 4.2 },
    roof: { shape: 'hip', pitch: 26, overhang: 0.35, color: '#8f9496' },
    features: [
      { type: 'portico', edge: 'S', at: 0.5, columns: 4, width: 4.2, depth: 1.6, height: 3.6, order: 'doric', pediment: true, steps: 4 },
      { type: 'sign', edge: 'S', at: 0.5, text: 'APIARY', y: 4.2, width: 2.2, font: 'serif', color: '#2a2a2a', panel: TRIM },
      { type: 'chimneys', count: 1, color: '#9c4a35' },
    ],
    notes: 'Ramp along the front not modelled. Entrance side (S, toward the parking lot) from the OSM porch bump and the photo.',
  },

  // ---------------------------------------------------------------- West Gate security booth
  24942384: {
    name: 'West Gate security booth',
    sources: ['https://www.openstreetmap.org/way/24942384', PHOTO(297), UMDIO],
    // Tiny gate house on Stadium Drive: white panelled walls and multi-pane windows between red brick corner
    // piers, cedar-shingle gable roof with a white pedimented gable and lunette vent.
    wall: '#f1eee7', trim: '#ffffff', roofColor: '#6f6a63', base: '#a24a35',
    height: 2.9,
    windows: { type: 'georgian', floors: 1, floorHeight: 2.6, width: 0.8, spacing: 1.1 },
    roof: { shape: 'gable', pitch: 42, ridge: 'long', overhang: 0.35, color: '#6f6a63' },
    features: [
      { type: 'quoins', color: '#a24a35' },
    ],
    notes: 'UMD calls it Security Booth (Stadium Drive), building 297. Brick piers approximated as quoins.',
  },

  // ---------------------------------------------------------------- SECU Stadium west concourse
  980371041: {
    name: 'SECU Stadium west concourse',
    sources: ['https://www.openstreetmap.org/way/980371041', AERIAL],
    // Curved band of concession / restroom buildings under the west stands, between the stands and the Stadium
    // Drive Garage; grey-green metal roofs with a few small gabled pavilions. Matches 980371044 (south concourse).
    wall: '#bdb8ae', trim: '#d9d4ca', roofColor: '#8f998c',
    height: 5.6,
    windows: { type: 'storefront', floors: 1, floorHeight: 4.5 },
    roof: { shape: 'flat', parapet: 0.4, color: '#8f998c' },
    notes: 'Thin crescent footprint; OSM roof:shape gabled cannot ridge on a curve, so flat. No close photo.',
  },

  // ---------------------------------------------------------------- North Campus tennis courts shelter
  1183444277: {
    name: 'Tennis court shelter',
    sources: ['https://www.openstreetmap.org/way/1183444277', AERIAL],
    wall: '#cfc8bb', trim: '#efe9dd', roofColor: '#eeeeea',
    height: 3.4,
    windows: { type: 'none' },
    roof: { shape: 'gable', pitch: 20, ridge: 'long', overhang: 0.4, color: '#eeeeea' },
    notes: 'Small white-roofed building at the corner of the north campus tennis courts (aerial only).',
  },

  612764382: {
    name: '3801 Golf Course Road building',
    sources: [
      'https://www.openstreetmap.org/way/612764382',
      AERIAL,
    ],
    wall: '#d8d2c0', roofColor: '#65746b',
    height: 4.7,
    windows: { type: 'none' },
    roof: { shape: 'gable', pitch: 25, ridge: 'long', overhang: 0.3 },
    notes: 'Round 3 simple spec from 612764382.md; render-checked 2026-12-16 (.audit/r3scratch/w1). Small gable building beside the practice tee line, purpose unknown.',
  },
};
