// Building specs for the stamp-hornbake zone. Format: docs/buildings/SPEC.md
// Research notes: docs/buildings/research/stamp-hornbake.md
// The `parts` rings below were cut from the OSM outlines (game metres -> lat/lon) so the parts tile the footprint
// exactly with no overlaps; each comment gives the volume name and its area.

const BRICK = '#a5523a', TRIM = '#efe6d6', SLATE = '#4e5560', LIME = '#e2d6bd';

// ---- The Clarice (Moore Ruble Yudell, 2001): red brick "academic village" of halls around an arcade/lobby spine.
const CLARICE_PARTS = [
  { // fly ~651 m2
    ring: [[38.9912082,-76.9505045],[38.9913439,-76.9506085],[38.9911721,-76.9509783],[38.9910364,-76.9508743]],
    height: 26, roof: {shape: 'flat', parapet: 0.6}, windows: {type: 'none'} },
  { // kay ~560 m2
    ring: [[38.9910816,-76.950412],[38.9912082,-76.9505045],[38.9910364,-76.9508743],[38.9909279,-76.9507819]],
    height: 18, roof: {shape: 'flat', parapet: 0.6}, windows: {type: 'slit', floors: 1, floorHeight: 16, width: 1.0, spacing: 4.5} },
  { // concert ~1566 m2
    ring: [[38.9903129,-76.9501925],[38.9908374,-76.9501925],[38.9908374,-76.9505045],[38.9903129,-76.9505045]],
    height: 20, roof: {shape: 'hip', pitch: 35, ridge: 'long', overhang: 0.4, color: '#959ca1'}, windows: {type: 'slit', floors: 1, floorHeight: 18, width: 1.1, spacing: 5} },
  { // cafritz ~539 m2
    ring: [[38.9911404,-76.9500353],[38.9912091,-76.9501439],[38.9912506,-76.9501736],[38.9913053,-76.9502713],[38.9912987,-76.9502872],[38.9913258,-76.950308],[38.9911992,-76.9504352],[38.9910235,-76.9501433]],
    height: 15, roof: {shape: 'flat', parapet: 0.6}, windows: {type: 'georgian', floors: 3, floorHeight: 4.5, width: 2.4, spacing: 9} },
  { // pavilion ~460 m2
    ring: [[38.9908736,-76.950412],[38.990946,-76.950308],[38.9910545,-76.9503543],[38.9910545,-76.9504773],[38.9909574,-76.9507108],[38.9909188,-76.950701]],
    height: 14, roof: {shape: 'flat', parapet: 0.5}, windows: {type: 'curtain', floors: 2, floorHeight: 6} },
  { // kogod ~979 m2
    ring: [[38.9903129,-76.9507609],[38.9903129,-76.9505045],[38.9906385,-76.9505045],[38.9906385,-76.9508281],[38.9904025,-76.9508281]],
    height: 16, roof: {shape: 'flat', parapet: 0.6}, windows: {type: 'none'} },
  { // library ~914 m2
    ring: [[38.9914614,-76.9505288],[38.9914835,-76.9505199],[38.9915148,-76.9505392],[38.9915627,-76.9504964],[38.9917328,-76.9508004],[38.9915293,-76.9509934],[38.991456,-76.9508674],[38.9915157,-76.9507322],[38.9913774,-76.9506311],[38.9913352,-76.9504367]],
    height: 11, roof: {shape: 'hip', pitch: 28, color: '#7d858c'}, windows: {type: 'georgian', floors: 2, floorHeight: 4.5, width: 2.2, spacing: 5} },
  { // music ~5 m2
    ring: [[38.9907759,-76.9499417],[38.9907902,-76.9499683],[38.990749,-76.9499683]],
    height: 11, roof: {shape: 'gable', pitch: 26, ridge: 'long', overhang: 0.5, color: '#5e646a'}, windows: {type: 'georgian', floors: 3, floorHeight: 3.6, width: 1.4, spacing: 4} },
  { // music ~849 m2
    ring: [[38.9902867,-76.9499648],[38.9902867,-76.9499683],[38.9902315,-76.9499683],[38.9902315,-76.949788],[38.9907969,-76.949788],[38.9907976,-76.9498284],[38.9907045,-76.9498296],[38.9907036,-76.9499267],[38.9907285,-76.9499683]],
    height: 11, roof: {shape: 'gable', pitch: 26, ridge: 'long', overhang: 0.5, color: '#5e646a'}, windows: {type: 'georgian', floors: 3, floorHeight: 3.6, width: 1.4, spacing: 4} },
  { // base ~4260 m2
    ring: [[38.9902378,-76.9499683],[38.9902867,-76.9499683],[38.9902867,-76.9501254],[38.990643,-76.9501301],[38.9906403,-76.9500307],[38.9905037,-76.9500087],[38.9904775,-76.9500341],[38.9904413,-76.9499694],[38.9902867,-76.9499648],[38.9907285,-76.9499683],[38.9907036,-76.9499267],[38.9907361,-76.949981],[38.9907759,-76.9499417],[38.990749,-76.9499683],[38.9907902,-76.9499683],[38.9908483,-76.9500769],[38.9908392,-76.950085],[38.9908139,-76.9500711],[38.9908447,-76.9501173],[38.9908401,-76.950122],[38.9909116,-76.9502468],[38.9911404,-76.9500353],[38.9910235,-76.9501433],[38.9911992,-76.9504352],[38.9913258,-76.950308],[38.9912987,-76.9502872],[38.9913746,-76.950345],[38.991333,-76.9504352],[38.9914614,-76.9505288],[38.9913352,-76.9504367],[38.9913782,-76.9506293],[38.9913486,-76.9506938],[38.9913042,-76.9506938],[38.9913439,-76.9506085],[38.9910816,-76.950412],[38.9909645,-76.9506938],[38.9910545,-76.9504773],[38.9910545,-76.9503543],[38.990946,-76.950308],[38.9908736,-76.950412],[38.9909177,-76.9506938],[38.9906385,-76.9506938],[38.9906385,-76.9505045],[38.9908374,-76.9505045],[38.9908374,-76.9501925],[38.9903129,-76.9501925],[38.9903129,-76.9506938],[38.98964,-76.9506938],[38.98964,-76.9506605],[38.9897413,-76.9506628],[38.9897413,-76.9504224],[38.9896382,-76.9504213],[38.9896355,-76.9501185],[38.9898309,-76.9501208],[38.98983,-76.9506617],[38.9900579,-76.9506605],[38.9901031,-76.9505577],[38.9901338,-76.9505796],[38.9901311,-76.9503138],[38.9900425,-76.9503138],[38.9900425,-76.9501277],[38.9902405,-76.9501277]],
    height: 11.5, roof: {shape: 'flat', parapet: 0.8, rooftopUnits: 2}, windows: {type: 'georgian', floors: 3, floorHeight: 3.8, width: 1.6, spacing: 5.5} },
  { // base ~2743 m2
    ring: [[38.9913486,-76.9506938],[38.9912905,-76.95082],[38.9913846,-76.9508917],[38.9913584,-76.9509564],[38.9913674,-76.9509772],[38.991163,-76.951169],[38.9910879,-76.9510338],[38.9911169,-76.9509749],[38.9910328,-76.9509125],[38.9909469,-76.9511147],[38.9908827,-76.951065],[38.9908076,-76.9512291],[38.9907126,-76.9511679],[38.9905209,-76.9515955],[38.9904079,-76.9515076],[38.9904359,-76.9514441],[38.9904666,-76.951466],[38.9906647,-76.9510246],[38.9904025,-76.9508281],[38.9906385,-76.9508281],[38.9906385,-76.9506938],[38.9909177,-76.9506938],[38.9909188,-76.950701],[38.9909574,-76.9507108],[38.9909645,-76.9506938],[38.9909279,-76.9507819],[38.9910364,-76.9508743],[38.9911721,-76.9509783],[38.9913042,-76.9506938]],
    height: 11.5, roof: {shape: 'flat', parapet: 0.8, rooftopUnits: 2}, windows: {type: 'georgian', floors: 3, floorHeight: 3.8, width: 1.6, spacing: 5.5} },
  { // base ~900 m2
    ring: [[38.9903129,-76.9506938],[38.9903129,-76.9507609],[38.9903993,-76.9508256],[38.9902252,-76.9506952],[38.9902035,-76.9507426],[38.9902514,-76.9507796],[38.9901447,-76.9510095],[38.9900588,-76.9509413],[38.9900931,-76.9508604],[38.9900271,-76.9508108],[38.98964,-76.9508142],[38.98964,-76.9506938]],
    height: 11.5, roof: {shape: 'flat', parapet: 0.8, rooftopUnits: 2}, windows: {type: 'georgian', floors: 3, floorHeight: 3.8, width: 1.6, spacing: 5.5} },
  { // base ~1592 m2
    ring: [[38.9900434,-76.9499683],[38.9900434,-76.9497926],[38.9899539,-76.9497949],[38.9899548,-76.9495961],[38.9899973,-76.9495961],[38.9899991,-76.9495788],[38.990227,-76.9495788],[38.990227,-76.9496562],[38.9907578,-76.9496493],[38.9907578,-76.9496863],[38.9907949,-76.949684],[38.9907976,-76.9498284],[38.9907969,-76.949788],[38.9902315,-76.949788],[38.9902315,-76.9499683]],
    height: 11.5, roof: {shape: 'flat', parapet: 0.8, rooftopUnits: 2}, windows: {type: 'georgian', floors: 3, floorHeight: 3.8, width: 1.6, spacing: 5.5} },
  { // base ~21 m2
    ring: [[38.991324,-76.950226],[38.9913053,-76.9502713],[38.9912506,-76.9501736]],
    height: 11.5, roof: {shape: 'flat', parapet: 0.8, rooftopUnits: 2}, windows: {type: 'georgian', floors: 3, floorHeight: 3.8, width: 1.6, spacing: 5.5} },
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
  { // front ~2375 m2
    ring: [[38.9875781,-76.947316],[38.9874062,-76.9473148],[38.9874108,-76.9462262],[38.987636,-76.9462279],[38.987636,-76.9473264],[38.987578,-76.9473264]],
    height: 15, roof: {shape: 'flat', parapet: 1.0, color: '#6c6f72'}, windows: {type: 'georgian', floors: 3, floorHeight: 4.2, width: 1.4, spacing: 3.9} },
  { // arena ~9104 m2
    ring: [[38.987636,-76.9464365],[38.9889654,-76.9464365],[38.9889624,-76.947153],[38.987636,-76.947153]],
    height: 15, roof: {shape: 'barrel', color: '#e6e8e8'}, windows: {type: 'curtain', floors: 3, floorHeight: 5} },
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
    height: 9, wall: '#f1eee7', roof: {shape: 'flat', parapet: 0.6, color: '#e9e6df'}, windows: {type: 'none'} },
  { // hall ~1288 m2
    ring: [[38.9897784,-76.9489235],[38.9897811,-76.9489894],[38.9898236,-76.9489917],[38.98982,-76.949291],[38.9897549,-76.9492933],[38.9897567,-76.949261],[38.989414,-76.9492633],[38.989413,-76.9490599],[38.9894357,-76.9490599],[38.9894357,-76.9489224],[38.9894176,-76.9489224]],
    height: 11, wall: '#f1eee7', roof: {shape: 'gable', pitch: 35, ridge: 'long', color: '#4e5560'}, windows: {type: 'arched', floors: 1, floorHeight: 8, width: 2.4, spacing: 7} },
  { // base ~1037 m2
    ring: [[38.989187,-76.9487779],[38.9891879,-76.9485595],[38.989139,-76.9485595],[38.9891354,-76.9483422],[38.9891897,-76.9483422],[38.9891897,-76.9481273],[38.9891381,-76.9481273],[38.9891381,-76.9479088],[38.989262,-76.9479077],[38.9892638,-76.9481273],[38.9893136,-76.9481273],[38.9893145,-76.9483422],[38.9892683,-76.9483422],[38.9892683,-76.9485583],[38.9893136,-76.9485583],[38.9893145,-76.9487779],[38.9893144,-76.9487594],[38.9892096,-76.9487594],[38.9892096,-76.9487788]],
    height: 15, wall: '#d6bfae', roof: {shape: 'gable', pitch: 38, ridge: 'long', color: '#8d9297'}, windows: {type: 'georgian', floors: 4, floorHeight: 3.6, width: 1.2, spacing: 3.2} },
];

export default {
  r9660599_1727: {
    name: 'Clarice Smith Performing Arts Center',
    sources: [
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
    wall: '#a4553d', trim: TRIM, roofColor: '#5e646a', base: '#7d3a2a',
    height: 11.5,
    windows: { type: 'georgian', floors: 3, floorHeight: 3.8, width: 1.6, spacing: 5.5 },
    roof: { shape: 'flat', parapet: 0.8 },
    parts: CLARICE_PARTS,
    features: [
      // limestone base course and the cream band under the parapets (visible all round in photos)
      { type: 'band', y: 0.9, height: 0.45, color: LIME },
      { type: 'band', y: 10.4, height: 0.45, color: LIME },
      // main entrance off the Alumni Drive drop-off: glass-roofed porte-cochère on brick piers, then the lobby doors
      { type: 'canopy', edge: 'facing:-690,-545', at: 0.15, width: 14, depth: 9, height: 4.6, color: '#dfe7e4' },
      { type: 'entrance', edge: 'facing:-690,-545', at: 0.15, width: 7, height: 4.2, canopy: false, steps: 3, color: '#3d4a52' },
      { type: 'sign', edge: 'facing:-690,-545', at: 0.62, text: 'CLARICE SMITH PERFORMING ARTS CENTER', y: 7.2, width: 13 },
      // low brick arcade along the south (Library/School of Music) courtyard, facing the amphitheatre lawn
      { type: 'arcade', edge: 'facing:-745,-436', arches: 7, height: 4.2, depth: 3 },
      // glazed corner lanterns (white-framed glass stair towers) on the music and theatre wings
      { type: 'glassBox', edge: 'facing:-650,-470', at: 0.2, width: 5, depth: 3, height: 13 },
    ],
    notes: 'Halls: Dekelboum Concert Hall = tall box with light-grey standing-seam hip roof (behind the entrance); Kay Theatre fly tower = tallest plain box (NW of lobby); Cafritz Theatre block NE; Kogod Theatre box W of concert hall; School of Music wing (SE) under dark standing-seam gables; Performing Arts Library (NW) under hipped/gabled metal roofs. Roofs are grey zinc/standing seam in every photo, not copper. The real "arcade" is mostly the interior lobby spine (clerestory skylights); the exterior one here is a guess from the courtyard pergolas. Imagery is offset ~4 m NW of OSM; parts follow OSM.',
  },

  23543832: {
    name: 'Adele H. Stamp Student Union',
    sources: [
      'https://www.openstreetmap.org/way/23543832',
      'https://commons.wikimedia.org/wiki/File:UMD_Stamp.JPG',
      'https://en.wikipedia.org/wiki/Adele_H._Stamp_Student_Union',
      'Esri World Imagery z19-20',
    ],
    wall: BRICK, trim: TRIM, roofColor: SLATE, base: '#7d3a2a',
    height: 13,
    windows: { type: 'georgian', floors: 3, floorHeight: 4.0, width: 1.3, spacing: 3.8 },
    roof: { shape: 'mansard' },
    parts: STAMP_PARTS,
    features: [
      // the famous south front on Campus Drive: 4 giant white Tuscan columns, flat entablature lettered
      // ADELE H. STAMP STUDENT UNION with a balustrade on top, broad steps down to the brick walk
      { type: 'portico', edge: 'facing:-263,-120', at: 0.45, columns: 4, width: 11.5, depth: 4.5, height: 11, order: 'doric', pediment: false, steps: 7 },
      { type: 'sign', edge: 'facing:-263,-120', at: 0.45, text: 'ADELE H. STAMP STUDENT UNION', y: 11.6, width: 10 },
      { type: 'dormers', edges: ['S', 'W', 'E'], spacing: 4.2, width: 1.4 },
      { type: 'quoins', color: TRIM },
      // north entrance from the Union Lane garage / bus loop side
      { type: 'entrance', edge: 'facing:-235,-340', at: 0.5, width: 6, height: 3.6, canopy: true, steps: 2 },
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
      { type: 'portico', edge: 'facing:-425,-110', at: 0.5, columns: 6, width: 22, depth: 2.5, height: 11, order: 'square', pediment: false, steps: 5 },
      { type: 'sign', edge: 'facing:-425,-110', at: 0.5, text: 'WM. P. COLE JR. STUDENT ACTIVITIES BUILDING', y: 12.2, width: 20 },
    ],
    notes: 'Old arena = white curved-purlin (barrel) roof, ~26 m at the crown, extended north with a glazed end wall facing the stadium. New 2-3 storey wings (brick, metal panel, glass) wrap three sides. The outdoor practice fields west of it are outside the OSM outline. OSM height 41 m is wrong.',
  },

  23502756: {
    name: 'Union Lane Parking Garage (ULG)',
    sources: ['https://www.openstreetmap.org/way/23502756', 'Esri World Imagery z18'],
    wall: '#a35a44', trim: '#d8d0c2', roofColor: '#8d8a84',
    height: 12,
    windows: { type: 'garage', floors: 4, floorHeight: 3.0 },
    roof: { shape: 'flat', parapet: 1.1 },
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
    sources: ['https://www.openstreetmap.org/way/23579497', 'Esri World Imagery z19'],
    wall: '#a0583f', trim: '#e2dccf', roofColor: '#5a5d60',
    height: 13,
    windows: { type: 'ribbon', floors: 3, floorHeight: 4.0 },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 4 },
    features: [
      { type: 'glassBox', edge: 'facing:-330,-400', at: 0.5, width: 12, depth: 4, height: 9 },
    ],
    notes: 'Behind the stadium\'s north (open) end; brick and glass, flat roofs in two levels. No close photo found.',
  },

  25215513: {
    name: 'Tyser Tower (SECU Stadium press box)',
    sources: ['https://www.openstreetmap.org/way/25215513', 'Esri World Imagery z18'],
    wall: '#c9c6bf', trim: '#e8e6e1', roofColor: '#e6e6e3',
    height: 24.7,
    windows: { type: 'curtain', floors: 5, floorHeight: 4.2 },
    roof: { shape: 'flat', parapet: 0.6 },
    notes: 'Press box and suites tower above the south-side stands (stands themselves are the landmarks.js bowl).',
  },

  980371044: {
    name: 'SECU Stadium south concourse',
    sources: ['https://www.openstreetmap.org/way/980371044', 'Esri World Imagery z18'],
    wall: '#bdb8ae', trim: '#d9d4ca', roofColor: '#9a9a96',
    height: 6.5,
    windows: { type: 'storefront', floors: 1, floorHeight: 4.5 },
    roof: { shape: 'flat', parapet: 0.4 },
  },

  23972895: {
    name: 'Samuel Riggs IV Alumni Center',
    sources: [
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
      { type: 'dormers', edges: ['N', 'S'], spacing: 3.4, width: 1.3 },
      { type: 'chimneys', count: 4, color: '#cdb6a4' },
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
    notes: 'Footprint trimmed where it overlapped the hitting-facility dome (980367323).',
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
    name: 'President Residence',
    sources: ['https://www.openstreetmap.org/way/612764322', 'Esri World Imagery z18'],
    wall: BRICK, trim: TRIM, roofColor: SLATE, base: '#7d3a2a',
    height: 8.5,
    windows: { type: 'georgian', floors: 2, floorHeight: 3.6, width: 1.2, spacing: 3.2, shutters: true },
    roof: { shape: 'gable', pitch: 40, ridge: 'long', overhang: 0.3 },
    features: [
      { type: 'chimneys', count: 2 },
      { type: 'dormers', edges: ['E', 'W'], spacing: 4, width: 1.2 },
      { type: 'portico', edge: 'facing:-900,-320', at: 0.5, columns: 4, width: 7, depth: 3, height: 7, order: 'doric', pediment: true, steps: 3 },
    ],
    notes: 'Georgian brick house in the woods off Route 1 facing its circular drive (east). Portico assumed; no photo.',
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
};
