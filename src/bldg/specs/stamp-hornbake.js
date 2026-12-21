// Building specs for the stamp-hornbake zone. Format: docs/buildings/SPEC.md
// Research notes: docs/buildings/research/stamp-hornbake.md
// The `parts` rings below were cut from the OSM outlines (game metres -> lat/lon) so the parts tile the footprint
// exactly with no overlaps; each comment gives the volume name and its area.

import { unproj } from '../../data.js';

const BRICK = '#a5523a', TRIM = '#efe6d6', SLATE = '#4e5560', LIME = '#e2d6bd';

// ---- The Clarice. Wings meet along shared survey lines in campus metres.
// The east courtyard is the gap between the lobby and School of Music.
const clariceRing = (...points) => points.map(([x, z]) => unproj(x, z));
// The Alumni Drive lobby opens on the long diagonal wall between the two theatres.
const CLARICE_DOOR = { part: 11, edge: 'facing:-718,-542.5', at: 0.35 };
const CLARICE_PARTS = [
  { // Kay Theatre fly tower
    ring: clariceRing(
      [-748, -577], [-757, -592], [-789, -573], [-780, -558]
    ),
    height: 26, roof: { shape: 'flat', parapet: 0.6 }, windows: { type: 'none' },
  },
  { // Kay Theatre auditorium
    ring: clariceRing(
      [-740, -563], [-748, -577], [-780, -558], [-772, -546]
    ),
    height: 18, roof: { shape: 'flat', parapet: 0.6 }, windows: { type: 'slit', floors: 1, floorHeight: 16, width: 1.0, spacing: 4.5 },
  },
  { // Dekelboum Concert Hall
    ring: clariceRing(
      [-721, -478], [-721, -536], [-748, -536], [-748, -478]
    ),
    height: 20, roof: { shape: 'hip', pitch: 35, ridge: 'long', deck: 2.8, color: '#959ca1' }, windows: { type: 'none' },
  },
  { // Cafritz Foundation Theatre
    ring: clariceRing(
      [-729.2, -587], [-723.9, -589.8], [-716.8, -577.1], [-707.4, -569.5], [-725.7, -544.2],
      [-730.7, -548.3], [-735, -560], [-740, -563], [-742, -576]
    ),
    height: 15, roof: { shape: 'flat', parapet: 0.6 }, windows: { type: 'none' },
  },
  { // Grand Pavilion
    ring: clariceRing(
      [-740, -540], [-736, -541.1], [-733, -543.1], [-731.2, -545.6], [-730.7, -548.3],
      [-735, -560], [-740, -563], [-772, -546], [-765, -545]
    ),
    height: 14, roof: { shape: 'flat', parapet: 0.4, color: '#8b9295' },
    windows: { type: 'curtain', floors: 2, floorHeight: 6, width: 1.5, spacing: 1.65, shutters: true, frame: '#9db7c0' },
  },
  { // Kogod Theatre
    ring: clariceRing(
      [-770.1883, -478], [-748, -478], [-748, -514], [-776, -514], [-775.9938, -487.9]
    ),
    height: 16, roof: { shape: 'flat', parapet: 0.6 }, windows: { type: 'none' },
  },
  { // Michelle Smith Performing Arts Library
    ring: clariceRing(
      [-758.8, -595.8], [-767.7, -611], [-779.4, -604.4], [-790.3, -612.5], [-773.6, -635],
      [-747.3, -616.2], [-751, -610.9], [-748.6, -605.9], [-750.1, -605], [-742, -590.8]
    ),
    height: 11, roof: { shape: 'hip', pitch: 28, color: '#7d858c' }, windows: { type: 'georgian', floors: 2, floorHeight: 4.5, width: 2.2, spacing: 5 },
  },
  { // School of Music
    ring: clariceRing(
      [-689.6, -521.3], [-689.5, -531.6], [-677, -531.3], [-677.2, -527.2], [-677.7, -469],
      [-690.1, -469]
    ),
    height: 11, roof: { shape: 'gable', pitch: 26, ridge: 'long', overhang: 0, color: '#5e646a' }, windows: { type: 'georgian', floors: 3, floorHeight: 3.6, width: 1.4, spacing: 4 },
  },
  { // North support wing
    ring: clariceRing(
      [-789, -573], [-757, -592], [-748, -577], [-740, -563], [-742, -576],
      [-729.2, -587], [-734.2, -595.4], [-742, -590.8], [-758.8, -595.8], [-775.3, -586.1],
      [-781.5, -596.5], [-787.1, -593.6], [-788.9, -594.6], [-805.5, -572], [-793.8, -563.7],
      [-788.7, -566.9], [-783.5323, -558], [-780, -558]
    ),
    height: 11.5,
  },
  { // South classrooms and rehearsal rooms
    ring: clariceRing(
      [-674.5029, -478], [-677.6227, -478], [-677.7, -469], [-690.1, -469], [-690.014, -478],
      [-701.3678, -478], [-701.3, -475.1], [-715.2, -475.1], [-715.2294, -478], [-770.1883, -478],
      [-764.5, -468.3], [-768.6, -465.9], [-771.8, -471.2], [-791.7, -459.4], [-785.8, -449.9],
      [-778.8, -453.7], [-774.5, -446.4], [-774.8, -403.6], [-761.5, -403.6], [-761.7, -414.8],
      [-740.9, -414.8], [-740.8, -403.4], [-714.6, -403.1], [-714.8, -424.7], [-761.6, -424.6],
      [-761.5, -449.8], [-752.6, -454.8], [-754.5, -458.2], [-731.5, -457.9], [-731.5, -448.1],
      [-715.4, -448.1], [-715.4, -470], [-701.6, -469.7], [-701.6, -448.2], [-686.4, -448.2],
      [-686.6, -438.3], [-669.4, -438.4], [-669.4, -443.1], [-667.9, -443.3], [-667.9, -468.5],
      [-674.6, -468.5]
    ),
    height: 11.5,
  },
  { // East service wing
    ring: clariceRing(
      [-674, -527.2], [-677.2, -527.2], [-677.6227, -478], [-674.5029, -478]
    ),
    height: 11.5,
  },
  { // West rehearsal wing and entrance lobby
    ring: clariceRing(
      [-689.6, -521.3], [-698, -521.2], [-702.7, -524.8], [-699.3, -529.2], [-712.8, -534.8],
      [-725.7, -544.2], [-730.7, -548.3], [-731.2, -545.6], [-733, -543.1], [-736, -541.1],
      [-740, -540], [-765, -545], [-772, -546], [-780, -558], [-783.5323, -558],
      [-783.3, -557.6], [-800.8, -548.1], [-796.5, -541], [-810.7, -532.7], [-805.4, -522.2],
      [-842.4, -501], [-834.8, -488.5], [-829.3, -491.6], [-831.2, -495], [-793, -516.9],
      [-775.9938, -487.9], [-776, -514], [-748, -514], [-748, -536], [-721, -536],
      [-721, -478], [-715.2294, -478], [-715.6, -514.5], [-707, -514.2], [-705.1, -499.1],
      [-707.3, -496.2], [-701.7, -492.2], [-701.3678, -478], [-690.014, -478]
    ),
    height: 11.5,
  },
];

// ---- Stamp Student Union: 3-storey Georgian ranges with slate roofs and dormers around flat-roofed infill.
const STAMP_PARTS = [
  { // nw ~727 m2
    ring: [[38.9883595,-76.9449607],[38.9886172,-76.944963],[38.9886199,-76.9452565],[38.9883595,-76.9452534]],
    height: 13, roof: {shape: 'hip', pitch: 33, overhang: 0.3}, windows: {type: 'georgian', floors: 3, floorHeight: 4.0, width: 1.3, spacing: 3.8} },
  { // main ~6485 m2
    ring: [[38.9878476,-76.9441448],[38.9883595,-76.9441448],[38.9883595,-76.9452534],[38.988241,-76.9452519],[38.988241,-76.9452947],[38.9877499,-76.9453028],[38.9877508,-76.9451537],[38.9877653,-76.9451537],[38.9877644,-76.9450751],[38.9877517,-76.9450751],[38.9877535,-76.944681],[38.9877644,-76.9446822],[38.9877644,-76.9446105],[38.9877517,-76.9446094],[38.9877544,-76.9444649],[38.9877779,-76.9444649],[38.9877816,-76.9442465],[38.9878476,-76.9442442]],
    height: 13, roof: {shape: 'mansard'}, windows: {type: 'georgian', floors: 3, floorHeight: 4.0, width: 1.3, spacing: 3.8} },
  { // base ~948 m2
    ring: [[38.98825,-76.9441205],[38.9882799,-76.9440835],[38.9883314,-76.9440847],[38.9883613,-76.944124],[38.9883649,-76.9441818],[38.9884662,-76.9441806],[38.988468,-76.9446776],[38.9885222,-76.9446799],[38.9885268,-76.9448266],[38.9884707,-76.9448266],[38.9884716,-76.9449572],[38.9886172,-76.944963],[38.9883595,-76.9449607],[38.9883595,-76.9441448],[38.9882492,-76.9441448]],
    height: 12, roof: {shape: 'flat', parapet: 0.9, rooftopUnits: 3}, windows: {type: 'georgian', floors: 3, floorHeight: 3.9, width: 1.3, spacing: 3.8} },
];

// ---- Jones-Hill House (Cole Field House, 1955; rebuilt 2019-22 by CannonDesign).
const JONES_HILL_PARTS = [
  // front: five volumes along Campus Drive (end pavilions, wings, higher centre block behind the portico)
  { ring: [[38.9874062,-76.947316],[38.9874062,-76.9472236],[38.987636,-76.9472236],[38.987636,-76.947316]],
    height: 12.5, roof: {shape: 'flat', parapet: 0.5, color: '#6c6f72'}, windows: {type: 'georgian', floors: 3, floorHeight: 4.17, width: 1.1, spacing: 3.0} },
  { ring: [[38.9874062,-76.9472236],[38.9874062,-76.946921],[38.987636,-76.946921],[38.987636,-76.9472236]],
    height: 11.5, roof: {shape: 'flat', parapet: 0.5, color: '#6c6f72'}, windows: {type: 'georgian', floors: 3, floorHeight: 3.83, width: 1.1, spacing: 3.0} },
  { ring: [[38.9874062,-76.946921],[38.9874062,-76.946621],[38.987636,-76.946621],[38.987636,-76.946921]],
    height: 13.5, roof: {shape: 'flat', parapet: 0.5, color: '#6c6f72'}, windows: {type: 'georgian', floors: 3, floorHeight: 4.50, width: 1.1, spacing: 3.0} },
  { ring: [[38.9874062,-76.946621],[38.9874062,-76.9463186],[38.987636,-76.9463186],[38.987636,-76.946621]],
    height: 11.5, roof: {shape: 'flat', parapet: 0.5, color: '#6c6f72'}, windows: {type: 'georgian', floors: 3, floorHeight: 3.83, width: 1.1, spacing: 3.0} },
  { ring: [[38.9874062,-76.9463186],[38.9874062,-76.9462262],[38.987636,-76.9462262],[38.987636,-76.9463186]],
    height: 12.5, roof: {shape: 'flat', parapet: 0.5, color: '#6c6f72'}, windows: {type: 'georgian', floors: 3, floorHeight: 4.17, width: 1.1, spacing: 3.0} },
  { // arena ~9104 m2
    ring: [[38.987636,-76.9463325],[38.9889654,-76.9463325],[38.9889624,-76.947153],[38.987636,-76.947153]],
    height: 15, wall: '#d9dcdc', roof: {shape: 'barrel', ridge: 'long', rise: 11, color: '#e6e8e8'}, windows: {type: 'curtain', floors: 2, floorHeight: 7.5, frame: '#6c7378'} },
  { // glassN ~1193 m2
    ring: [[38.9889624,-76.947153],[38.9889591,-76.9479516],[38.9888044,-76.9479504],[38.9888071,-76.9474928],[38.9888026,-76.9474927],[38.9888026,-76.947153]],
    height: 10, roof: {shape: 'flat', parapet: 0.5}, windows: {type: 'curtain', floors: 2, floorHeight: 5} },
  { // base ~6745 m2
    ring: [[38.9877038,-76.9474824],[38.9876975,-76.9485976],[38.9875636,-76.9485965],[38.9875636,-76.9487005],[38.9874343,-76.9486993],[38.9874388,-76.9474928],[38.9875772,-76.9474939],[38.987578,-76.9473264],[38.987636,-76.9473264],[38.987636,-76.947153],[38.9888026,-76.947153],[38.9888026,-76.9474927],[38.9888071,-76.9474928]],
    height: 12, roof: {shape: 'flat', parapet: 0.8, color: '#55585b', rooftopUnits: 3}, windows: {type: 'ribbon', floors: 3, floorHeight: 4.0} },
  { // base ~4172 m2
    ring: [[38.9877074,-76.9462285],[38.9877101,-76.945594],[38.9879109,-76.9455952],[38.9879091,-76.9458945],[38.9881858,-76.9458968],[38.9881849,-76.946225],[38.9881135,-76.9462239],[38.9881126,-76.9463013],[38.9883278,-76.9463024],[38.9883287,-76.9461927],[38.9885069,-76.9461938],[38.9885069,-76.9463048],[38.9885222,-76.9463048],[38.9885231,-76.9462423],[38.9887465,-76.9462447],[38.9887456,-76.9464342],[38.9889654,-76.9464365],[38.987636,-76.9464365],[38.987636,-76.9462279]],
    height: 12, roof: {shape: 'flat', parapet: 0.8, color: '#55585b', rooftopUnits: 3}, windows: {type: 'ribbon', floors: 3, floorHeight: 4.0} },
];

// ---- Riggs Alumni Center (Hugh Newell Jacobsen, 2005): pale-brick office wing, white rotunda, white gabled hall.
const RIGGS_PARTS = [
  { // rotunda ~415 m2
    ring: [[38.9894103,-76.9490114],[38.9893787,-76.9490287],[38.9893217,-76.9490356],[38.9892738,-76.9490125],[38.9892466,-76.9489825],[38.9892277,-76.9489409],[38.9892195,-76.9488993],[38.9892204,-76.9488565],[38.9892448,-76.9487802],[38.9892096,-76.9487788],[38.9892096,-76.9487594],[38.9893144,-76.9487594],[38.9893145,-76.9487779],[38.9892873,-76.9487791],[38.9893036,-76.948816],[38.9893389,-76.9487999],[38.9893561,-76.9488022],[38.9893832,-76.9488207],[38.9893968,-76.9488426],[38.989404,-76.9488785],[38.9893922,-76.948927],[38.9894176,-76.9489478],[38.9894176,-76.9489224],[38.9894357,-76.9489224],[38.9894357,-76.9490599],[38.989411,-76.9490599]],
    height: 5, wall: '#f6f4ee', roof: {shape: 'flat', parapet: 0.3, color: '#e9e6df'}, windows: {type: 'none'} },
  { // hall ~1288 m2
    ring: [[38.9897784,-76.9489235],[38.9897811,-76.9489894],[38.9898236,-76.9489917],[38.98982,-76.949291],[38.9897549,-76.9492933],[38.9897567,-76.949261],[38.989414,-76.9492633],[38.989413,-76.9490599],[38.9894357,-76.9490599],[38.9894357,-76.9489224],[38.9894176,-76.9489224]],
    height: 11, wall: '#f6f4ee', roof: {shape: 'gable', pitch: 12, ridge: 'long', color: '#9a9fa3', overhang: 0.5}, windows: {type: 'slit', floors: 1, floorHeight: 8, width: 0.9, spacing: 4} },
  { // office pavilion 1, eaves facing the garden and the stadium walk
    ring: [[38.9893145,-76.9487779],[38.9893145,-76.948559],[38.989188,-76.948559],[38.989188,-76.9487779]],
    height: 15, wall: '#d6bfae', roof: {shape: 'gable', pitch: 38, ridge: 'long', color: '#8d9297'}, windows: {type: 'georgian', floors: 4, floorHeight: 3.6, width: 1.2, spacing: 3.2} },
  { // office pavilion 2, eaves facing the garden and the stadium walk
    ring: [[38.989268,-76.948559],[38.989268,-76.9483422],[38.989137,-76.9483422],[38.989137,-76.948559]],
    height: 15, wall: '#d6bfae', roof: {shape: 'gable', pitch: 38, ridge: 'long', color: '#8d9297'}, windows: {type: 'georgian', floors: 4, floorHeight: 3.6, width: 1.2, spacing: 3.2} },
  { // office pavilion 3, eaves facing the garden and the stadium walk
    ring: [[38.989314,-76.9483422],[38.989314,-76.9481273],[38.9891897,-76.9481273],[38.9891897,-76.9483422]],
    height: 15, wall: '#d6bfae', roof: {shape: 'gable', pitch: 38, ridge: 'long', color: '#8d9297'}, windows: {type: 'georgian', floors: 4, floorHeight: 3.6, width: 1.2, spacing: 3.2} },
  { // office pavilion 4, eaves facing the garden and the stadium walk
    ring: [[38.989263,-76.9481273],[38.989263,-76.9479088],[38.9891381,-76.9479088],[38.9891381,-76.9481273]],
    height: 15, wall: '#d6bfae', roof: {shape: 'gable', pitch: 38, ridge: 'long', color: '#8d9297'}, windows: {type: 'georgian', floors: 4, floorHeight: 3.6, width: 1.2, spacing: 3.2} },
];

export default {
  r9660599_1727: {
    name: 'Clarice Smith Performing Arts Center',
    sources: [
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/386.jpg',
      'https://www.openstreetmap.org/relation/9660599',
      'https://www.moorerubleyudell.com/project/clarice-smith-performing-arts-center/',
      'https://www.moorerubleyudell.com/wp-content/uploads/2026/06/186-mcpa_0051.jpg',
      'https://www.moorerubleyudell.com/wp-content/uploads/2026/06/186-mcpa_0130.jpg',
      'https://commons.wikimedia.org/wiki/File:Clarice_Smith_Performing_Arts_Center.jpg',
      'https://theclarice.umd.edu/sites/default/files/styles/header/public/2025-04/clarice-building-front.jpg',
      'https://commons.wikimedia.org/wiki/File:Renovations_at_the_entrance_to_the_Clarice_Smith_Performing_Arts_Center_2.jpg',
      'https://arboretum.umd.edu/clarice',
      'https://en.wikipedia.org/wiki/Clarice_Smith_Performing_Arts_Center',
      'Esri World Imagery z19-20',
    ],
    wall: '#a0583f', trim: TRIM, roofColor: '#5e646a', base: '#7d3a2a',
    height: 11.5,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.8, width: 1.6, spacing: 5.5 },
    // Adjacent sections of the low roof meet at one level without parapets across their seams.
    roof: { shape: 'flat', parapet: 0 },
    parts: CLARICE_PARTS,
    features: [
      // limestone base course and the cream band under the parapets (visible all round in photos)
      { type: 'band', y: 0.9, height: 0.45, color: LIME },
      { type: 'band', y: 10.4, height: 0.45, color: LIME },
      { type: 'band', y: 4.6, height: 0.3, color: LIME }, // photos 1-4: a second cream belt about 4 m up
      // main entrance off the Alumni Drive drop-off: glass-roofed porte-cochère on brick piers, then the lobby doors
      { type: 'entrance', ...CLARICE_DOOR, width: 7, height: 4.2, steps: 3, color: '#3d4a52' },
      { type: 'custom', name: 'clariceEntrance', ...CLARICE_DOOR },
      { type: 'sign', part: 3, edge: 'facing:-714,-555', text: 'CLARICE SMITH PERFORMING ARTS CENTER', y: 7.2, width: 16 },
      // Square posts line the garden walk. The performance-center arcade runs inside the lobby.
      { type: 'colonnade', edge: 'facing:-745,-436', columns: 8, width: 29, height: 3.4, depth: 2.2, order: 'square', color: '#b8977c' },
    ],
    notes: 'Dekelboum has four white-framed slots above the lower wings. The D-shaped Grand Pavilion meets the glazed drop-off. The theater fly tower and Cafritz have broad blank brick walls. Courtyard posts and the clerestory follow the architect and Arboretum views; exact heights are estimated.',
  },

  23543832: {
    name: 'Adele H. Stamp Student Union',
    sources: [
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/163.jpg', 'https://www.dpr.com/projects/university-of-maryland-stamp-student-union-north-entrance-renovation',
      'https://www.openstreetmap.org/way/23543832',
      'https://commons.wikimedia.org/wiki/File:UMD_Stamp.JPG',
      'https://en.wikipedia.org/wiki/Adele_H._Stamp_Student_Union',
      'Esri World Imagery z19-20',
    ],
    wall: '#a8583e', trim: '#f4f1ea', roofColor: SLATE, base: '#7d3a2a',
    height: 13,
    windows: { type: 'georgian', floors: 3, floorHeight: 4.0, width: 1.3, spacing: 3.8 },
    roof: { shape: 'mansard' },
    parts: STAMP_PARTS,
    features: [
      // the famous south front on Campus Drive: 4 giant white Tuscan columns, flat entablature lettered
      // ADELE H. STAMP STUDENT UNION with a balustrade on top, broad steps down to the brick walk
      { type: 'portico', edge: 'facing:-263,-120', at: 0.45, columns: 4, width: 11.5, depth: 4.5, height: 9.6, order: 'doric', pediment: false, steps: 7 },
      { type: 'dormers', edges: ['S', 'W', 'E'], spacing: 6.5, width: 1.6 },
      { type: 'quoins', color: TRIM },
      // north entrance from the Union Lane garage / bus loop side
      { type: 'custom', name: 'stampEntrances' },
      { type: 'entrance', edge: 'N', width: 3.8, height: 3.2, ground: true, color: '#c7cbca' },
      { type: 'canopy', edge: 'N', width: 12, depth: 2.4, height: 4.1, color: '#b7b9b5' },
      // east entrance by Nyumburu
      { type: 'entrance', edge: 'facing:-150,-230', at: 0.5, width: 5, height: 3.4, canopy: true, steps: 0 },
    ],
    notes: 'Replaces the OVERRIDE in buildings.js. Real roof: slate hips over the perimeter ranges with flat tan roofs over the infill and light courts; the main block is a mansard to read as slate all round. South front faces Campus Drive. North half (flat roofs) are 1970s-2000s additions.',
  },

  23543883: {
    name: 'Nyumburu Cultural Center',
    sources: [
      'https://www.openstreetmap.org/way/23543883',
      'https://commons.wikimedia.org/wiki/File:Nyumburu_Cultural_Center.jpg',
      'https://commons.wikimedia.org/wiki/File:UMD_Nyumburu.JPG',
    ],
    wall: '#a85a3e', trim: '#e9e1d2', roofColor: '#8a9397', base: '#7d3a2a',
    height: 7.5,
    windows: { type: 'georgian', floors: 2, floorHeight: 3.6, width: 1.3, spacing: 5 },
    roof: { shape: 'hip', pitch: 20, overhang: 0.4 },
    features: [
      // buff and black zig-zag brick band on the lower (plaza) level
      { type: 'band', y: 2.2, height: 0.7, color: '#d9c7a0' },
      { type: 'entrance', edge: 'facing:-176,-200', at: 0.5, width: 3, height: 3, canopy: false, steps: 2 },
    ],
    notes: 'Brick with patterned buff/black zig-zag band, standing-seam grey-green pyramidal roof. One storey on the Stamp side, two on the lower side.',
  },

  697009883: {
    name: 'Stamp east plaza pavilion',
    sources: ['https://www.openstreetmap.org/way/697009883', 'Esri World Imagery z19'],
    wall: BRICK, trim: TRIM, roofColor: SLATE,
    height: 4.5,
    windows: { type: 'arched', floors: 1, floorHeight: 4, width: 1.6, spacing: 3 },
    roof: { shape: 'hip', pitch: 30, overhang: 0.4 },
    notes: 'Octagonal brick pavilion with a slate pyramid roof (amenity=shelter); OSM height 11.2 is too tall.',
  },

  26764609: {
    name: 'HVAC Building',
    sources: ['https://www.openstreetmap.org/way/26764609', 'Esri World Imagery z19'],
    wall: BRICK, trim: TRIM, roofColor: '#7b7d80',
    height: 6,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.4 },
  },

  23502754: {
    name: 'Jones-Hill House (Cole Field House)',
    sources: [
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/162.jpg',
      'https://www.openstreetmap.org/way/23502754',
      'https://commons.wikimedia.org/wiki/File:Cole_Fieldhouse_OUTSIDE.jpg',
      'https://www.cannondesign.com/work/jones-hill-house',
      'https://www.enr.com/articles/41455-project-team-breathes-new-life-into-field-house',
      'https://en.wikipedia.org/wiki/Jones-Hill_House',
      'Esri World Imagery z18-19',
    ],
    wall: BRICK, trim: '#e3dccb', roofColor: '#55585b', base: '#7d3a2a',
    height: 12,
    windows: { type: 'ribbon', floors: 3, floorHeight: 4.0 },
    roof: { shape: 'flat', parapet: 0.8 },
    parts: JONES_HILL_PARTS,
    features: [
      // preserved 1955 Campus Drive front: limestone pier portico with the lettered frieze
      { type: 'portico', edge: 'facing:-425,-110', at: 0.5, columns: 5, width: 22, depth: 1.5, height: 11, order: 'square', pediment: false, steps: 4 },
      { type: 'custom', name: 'coleEndWall' },
      { type: 'custom', name: 'coleDoors' },
      { type: 'sign', edge: 'facing:-425,-110', at: 0.5, text: 'WM. P. COLE JR. STUDENT ACTIVITIES BUILDING', y: 12.2, width: 20 },
    ],
    notes: 'Old arena = white curved-purlin (barrel) roof, ~26 m at the crown, extended north with a glazed end wall facing the stadium. New 2-3 storey wings (brick, metal panel, glass) wrap three sides. The outdoor practice fields west of it are outside the OSM outline. OSM height 41 m is wrong.',
  },

  23502756: {
    name: 'Union Lane Parking Garage (ULG)',
    sources: ['https://facilities.umd.edu/sites/default/files/UMDBuildings/179.jpg', 'https://www.openstreetmap.org/way/23502756', 'Esri World Imagery z18'],
    wall: '#8a4a3a', trim: '#a8a29a', roofColor: '#8d8a84', base: '#6f3a2c',
    height: 12,
    windows: { type: 'garage', floors: 4, floorHeight: 3.0, frame: '#e9e9e6' },
    roof: { shape: 'flat', parapet: 0.6, color: '#8a4a3a' },
    notes: 'Open-top deck (cars on the roof in imagery); brick cladding assumed to match Stamp, not confirmed by a photo.',
  },

  24304953: {
    name: 'Satellite Central Utilities Building (DTP-3)',
    sources: ['https://www.openstreetmap.org/way/24304953', 'Esri World Imagery z19'],
    wall: '#a35b45', trim: '#d8d0c2', roofColor: '#6e7276',
    height: 7.5,
    windows: { type: 'slit', floors: 1, floorHeight: 6, width: 1, spacing: 5 },
    roof: { shape: 'gable', pitch: 18, ridge: 'long', overhang: 0.3 },
  },

  23579497: {
    name: 'Gossett Football Team House',
    sources: [
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/379.jpg', 'https://umterps.com/facilities/gossett-hall/1123', 'https://www.openstreetmap.org/way/23579497', 'Esri World Imagery z19'],
    wall: '#a85a40', trim: '#e2dccf', roofColor: '#5a5d60',
    height: 13,
    windows: { type: 'ribbon', floors: 3, floorHeight: 4.0 },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 4 },
    parts: [
      { name: 'stadium wing', height: 8.5, windows: { type: 'ribbon', floors: 2, floorHeight: 4.0, frame: '#3d4a52' }, ring: [[38.9894611, -76.9464931], [38.9895451, -76.9466376], [38.9895849, -76.9467196], [38.9897196, -76.9466168], [38.9897648, -76.9466873], [38.9898381, -76.9466411], [38.9899050, -76.9465786], [38.9899729, -76.9464885], [38.9901384, -76.9463417], [38.9900253, -76.9461464], [38.9899855, -76.9461846], [38.9899430, -76.9461106], [38.9898978, -76.9461545], [38.9898676, -76.9461034]] },
      { name: 'lower entry court', height: 5.9, windows: { type: 'storefront', floors: 1, floorHeight: 5.9, frame: '#2d3438' },
        roof: { shape: 'flat', parapet: 0.4 }, ring: [[38.9897178, -76.9460239], [38.9897124, -76.9461037], [38.9896590, -76.9461892], [38.9895921, -76.9462239], [38.9895261, -76.9461984], [38.9894764, -76.9462470], [38.9895261, -76.9463325], [38.9894248, -76.9464307], [38.9894611, -76.9464931], [38.9898676, -76.9461034], [38.9898643, -76.9460979], [38.9899294, -76.9460355], [38.9898291, -76.9458621], [38.9897052, -76.9459823]] },
    ],
    features: [
      { type: 'custom', name: 'gossettCourt' },
      { type: 'sign', edge: 'facing:-365,-399', text: 'GOSSETT HALL', width: 6.5, offset: 2.55, y: 5.3, color: '#534a40' },
    ],
    notes: "The low entrance faces the circular drive. A concave stone fascia and square piers follow its recessed brick court. Roof heights toward the field are estimates.",
  },

  25215513: {
    name: 'Tyser Tower (SECU Stadium press box)',
    sources: [
      'https://www.clarkconstruction.com/our-work/projects/umd-tyser-tower', 'https://www.openstreetmap.org/way/25215513', 'Esri World Imagery z18'],
    wall: '#a05a42', trim: '#e8e3d6', roofColor: '#dddcd8',
    height: 24.7,
    windows: { type: 'georgian', floors: 4, floorHeight: 5.4, width: 1.6, spacing: 3.2, frame: '#d3c9bb' },
    roof: { shape: 'flat', parapet: 0.6 },
    features: [
      { type: 'band', y: 21.4, height: 3.3, color: '#e5dfd3' },
      { type: 'custom', name: 'tyserSuites' },
      { type: 'sign', edge: 'SW', text: 'MARYLAND', y: 20.7, width: 14, font: 'sans', color: '#f1ede0' },
      { type: 'sign', edge: 'NE', text: 'MARYLAND TERRAPINS', y: 18, width: 22, font: 'sans', color: '#c8102e' },
    ],
    notes: 'Press box and suites tower above the south-side stands (stands themselves are the landmarks.js bowl).',
  },

  980371044: {
    name: 'SECU Stadium south concourse',
    sources: [
      'https://www.clarkconstruction.com/our-work/projects/umd-tyser-tower', 'https://www.openstreetmap.org/way/980371044', 'Esri World Imagery z18'],
    wall: '#a15f43', trim: '#d3c7b0', roofColor: '#898273',
    height: 6.5,
    windows: { type: 'storefront', floors: 1, floorHeight: 4.5 },
    roof: { shape: 'flat', parapet: 0.5, overhang: 0.55 },
    features: [{ type: 'band', y: 4.8, height: 0.38, color: '#c6b79b' }],
  },

  23972895: {
    name: 'Samuel Riggs IV Alumni Center',
    sources: [
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/407.jpg',
      'https://www.openstreetmap.org/way/23972895',
      'https://colleen-nasta.squarespace.com/umd-riggs',
      'https://commons.wikimedia.org/wiki/File:UMD_Riggs_Alumni_fountain.JPG',
      'https://alumni.umd.edu/news/the-legacy-hugh-newell-jacobsen-51',
      'Esri World Imagery z19',
    ],
    wall: '#d6bfae', trim: '#f4f1ea', roofColor: '#8d9297',
    height: 15,
    windows: { type: 'georgian', floors: 4, floorHeight: 3.6, width: 1.2, spacing: 3.2 },
    roof: { shape: 'gable', pitch: 38, ridge: 'long' },
    parts: RIGGS_PARTS,
    features: [
      ...[2, 3, 4, 5].flatMap(part => [
        { type: 'dormers', part, edges: ['N', 'S'], spacing: 4.2, width: 1.3 },
        { type: 'chimneys', part, count: 2, color: '#cdb6a4' },
      ]),
      { type: 'colonnade', part: 1, edge: 'E', width: 40, columns: 13, height: 3.4, depth: 2.0, order: 'square', color: '#eeeae0' },
      { type: 'custom', name: 'riggsLoggia' },
      { type: 'entrance', edge: 'facing:-560,-330', at: 0.5, width: 4, height: 3.6, canopy: false, steps: 3 },
    ],
    notes: 'Admin wing is four gabled pavilions in pale (whitewashed-looking) brick with rows of dormers; Orem Alumni Hall is a smooth white gabled hall with arched openings; the rotunda is white. Garden with fountain to the north (not modelled).',
  },

  23547219: {
    name: 'Varsity Sports Teamhouse',
    sources: ['https://www.openstreetmap.org/way/23547219', 'Esri World Imagery z20'],
    footprint: [[38.9899493,-76.9452126],[38.9898806,-76.9450901],[38.9900651,-76.9449202],[38.9902568,-76.9452635],[38.9900199,-76.9454819],[38.9898992,-76.9452654],[38.9899447,-76.9452212]],
    wall: '#a3573f', trim: '#e2dccf', roofColor: '#7d7f82',
    height: 8.5,
    windows: { type: 'georgian', floors: 2, floorHeight: 3.8, width: 1.4, spacing: 4 },
    roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 3 },
    features: [
      { type: 'entrance', edge: 'facing:-262,-485', at: 0.5, width: 3.2, height: 3, ground: true, canopy: true },
    ],
    notes: 'Footprint trimmed where it overlapped the hitting-facility dome (980367323). The door on the field side leads to the wide sidewalk from Stadium Drive.',
  },

  980367323: {
    name: 'Shipley Field hitting facility',
    sources: ['https://www.openstreetmap.org/way/980367323', 'Esri World Imagery z20'],
    wall: '#4a9fb0', trim: '#4a9fb0', roofColor: '#55aabb',
    height: 3,
    windows: { type: 'none' },
    roof: { shape: 'barrel' },
    notes: 'Teal fabric barrel-vault structure (batting cages) beside the Varsity Sports Teamhouse.',
  },

  612768245: {
    name: 'Shipley Field dugout shed',
    sources: ['https://www.openstreetmap.org/way/612768245', 'Esri World Imagery z20'],
    footprint: [[38.9898408,-76.9436894],[38.9897811,-76.943753],[38.9897278,-76.9436698],[38.9897585,-76.9436386],[38.9898001,-76.9436236]],
    wall: '#8e8a82', trim: '#b8b2a6', roofColor: '#3f4448',
    height: 3.3,
    windows: { type: 'none' },
    roof: { shape: 'flat' },
    notes: 'Merged with the overlapping duplicate 612767795 (hidden) to stop the z-fighting.',
  },
  612767795: { name: 'Shipley Field dugout shed (duplicate)', sources: ['https://www.openstreetmap.org/way/612767795'], hide: true },

  612764322: {
    name: 'University House (President’s Residence)',
    sources: [
      'https://facilities.umd.edu/sites/default/files/UMDBuildings/164.jpg', 'https://driskellcenter.umd.edu/david-c-driskell-university-house', 'https://www.openstreetmap.org/way/612764322', 'Esri World Imagery z18'],
    wall: BRICK, trim: TRIM, roofColor: SLATE, base: '#7d3a2a',
    height: 8.5,
    windows: { type: 'georgian', floors: 2, floorHeight: 3.6, width: 1.2, spacing: 3.2, shutters: false },
    roof: { shape: 'gable', pitch: 40, ridge: 'long', overhang: 0.3 },
    parts: [
      { name: 'north wing', height: 4.9, roof: { shape: 'gable', pitch: 39, ridge: 'long' }, ring: [[38.9892693, -76.9527511], [38.9892376, -76.9527049], [38.9892575, -76.9526818], [38.9892141, -76.9526217], [38.9891951, -76.9526448], [38.9891218, -76.9525408], [38.9890522, -76.9526217], [38.9890685, -76.9526448], [38.9890640, -76.9526500], [38.9891144, -76.9527335], [38.9891236, -76.9527246], [38.9892548, -76.9528991], [38.9893154, -76.9528286], [38.9892656, -76.9527569]] },
      { name: 'north link', height: 3.8, roof: { shape: 'gable', pitch: 30, ridge: 'short' }, ring: [[38.9890640, -76.9526500], [38.9890373, -76.9526815], [38.9890855, -76.9527614], [38.9891144, -76.9527335]] },
      { name: 'central house', height: 7.9, roof: { shape: 'gable', pitch: 43, ridge: 'long' }, ring: [[38.9890373, -76.9526815], [38.9890341, -76.9526853], [38.9890142, -76.9526518], [38.9889735, -76.9526968], [38.9889672, -76.9526887], [38.9889618, -76.9526945], [38.9889473, -76.9526714], [38.9889147, -76.9527038], [38.9889283, -76.9527246], [38.9889193, -76.9527327], [38.9889229, -76.9527373], [38.9888795, -76.9527800], [38.9888930, -76.9528020], [38.9888857, -76.9528097], [38.9889382, -76.9528964], [38.9889401, -76.9528944], [38.9889473, -76.9529048], [38.9890830, -76.9527731], [38.9890793, -76.9527673], [38.9890855, -76.9527614]] },
      { name: 'south link', height: 3.8, roof: { shape: 'gable', pitch: 30, ridge: 'short' }, ring: [[38.9888857, -76.9528097], [38.9888578, -76.9528390], [38.9888442, -76.9528147], [38.9888434, -76.9528153], [38.9889101, -76.9529258], [38.9889382, -76.9528964]] },
      { name: 'south wing', height: 4.9, roof: { shape: 'gable', pitch: 40, ridge: 'short' }, ring: [[38.9888434, -76.9528153], [38.9887664, -76.9528725], [38.9888270, -76.9530112], [38.9889084, -76.9529522], [38.9889003, -76.9529361], [38.9889101, -76.9529258]] },
    ],
    features: [
      { type: 'chimneys', part: 2, count: 2 },
      { type: 'chimneys', part: 4, count: 1 },
      { type: 'chimneys', part: 0, count: 1 },
      { type: 'pediment', edge: 'facing:-931,-324', part: 2, width: 5.7, height: 1.8, color: '#a25b43' },
      { type: 'portico', edge: 'facing:-931,-324', part: 2, columns: 4, width: 5.3, depth: 2.2, height: 3.1, order: 'doric', pediment: false, steps: 2 },
    ],
    notes: "The 2012 house has a steep central gable roof over two storeys, lower cross-gabled wings connected by links, end chimneys and a one-storey white porch. Rear roof intersections under trees are approximate.",
  },

  24942385: {
    name: 'Bubble Practice Facility',
    sources: ['https://www.openstreetmap.org/way/24942385', 'Esri World Imagery z18'],
    wall: '#eeeeea', trim: '#eeeeea', roofColor: '#f2f2ee',
    height: 2.5,
    windows: { type: 'none' },
    roof: { shape: 'barrel' },
    notes: 'White air-supported dome; crown about 12 m (OSM height).',
  },

  24942280: {
    name: 'Track/Soccer Ticket Booth',
    sources: ['https://www.openstreetmap.org/way/24942280'],
    wall: BRICK, trim: TRIM, roofColor: SLATE,
    height: 3,
    windows: { type: 'storefront', floors: 1, floorHeight: 3 },
    roof: { shape: 'hip', pitch: 30, overhang: 0.4 },
    notes: 'OSM height 15.3 m is wrong for an 18 m2 booth.',
  },

  23546057: {
    name: 'Kehoe Track grandstand building',
    sources: ['https://www.openstreetmap.org/way/23546057', 'Esri World Imagery z18'],
    wall: '#c4bfb5', trim: '#dcd7cd', roofColor: '#8d8f91',
    height: 7,
    windows: { type: 'storefront', floors: 2, floorHeight: 3.4 },
    roof: { shape: 'shed', pitch: 8 },
    notes: 'Long narrow building on the west side of the Kehoe Track (stands/press); unnamed in OSM.',
  },

  23546111: {
    name: '7898 Championship Lane field building',
    sources: [
      'https://www.openstreetmap.org/way/23546111',
      'Esri World Imagery z19',
    ],
    wall: '#d9d3c3', roofColor: '#6b7a70',
    height: 6,
    windows: { type: 'none' },
    roof: { shape: 'gable', pitch: 25, ridge: 'long', overhang: 0.3 },
    notes: 'Round 3 simple spec from 23546111.md; render-checked 2026-12-16 (.audit/r3scratch/w1). Use unknown; possibly athletics storage for the adjacent track.',
  },


  extra: [
    // Biology-Psychology Building (UMD bldg 144). OSM way 23958000 has the outline, but it is tagged as an inner ring of
    // the campus multipolygon, so the bake drops it: it is added here as an extra building instead.
    { name: 'Biology-Psychology Building', kind: 'building',
      ring: [[38.988574, -76.942293], [38.988564, -76.942596], [38.98856, -76.942951], [38.988623, -76.942953], [38.988886, -76.942962],
        [38.988898, -76.942388], [38.9889, -76.942305], [38.988723, -76.942299]],
      spec: {
        name: 'Biology-Psychology Building',
        sources: ['https://www.openstreetmap.org/way/23958000', 'https://facilities.umd.edu/sites/default/files/UMDBuildings/144.jpg'],
        // Red-orange brick, white 6-over-6 windows, limestone belt course and cornice, low brown hipped roof. The entrance
        // is a four-storey limestone frame of square piers with BIOLOGY-PSYCHOLOGY across the top and dark glass behind.
        wall: '#a85d40', trim: '#e6e0d2', roofColor: '#8d867c',
        height: 19,
        windows: { type: 'georgian', floors: 4, floorHeight: 4.0, width: 1.1, spacing: 3.4 },
        roof: { shape: 'mansard', pitch: 25, rise: 2.6, overhang: 0.4, color: '#8d867c', parapet: 0.8 },
        features: [
          { type: 'band', y: 16, height: 0.5, color: '#e6e0d2' },
          { type: 'custom', name: 'bioScreens' },
          { type: 'portico', edge: 'S', at: 0.5, columns: 4, width: 13, depth: 3, height: 12.3, order: 'square', pediment: false, steps: 5 },
          { type: 'sign', edge: 'S', at: 0.5, text: 'BIOLOGY - PSYCHOLOGY', y: 13.4, width: 10, offset: 3.4, color: '#1a1a1a' },
        ],
        notes: 'Portico on the south face (confirmed by aerial: steps at the south edge). Roof is a hipped rim around a flat centre.',
      } },
  ],
};
