// Building specs for the south-hill-west zone. Format: docs/buildings/SPEC.md
// Research notes: docs/buildings/research/south-hill-west.md
// Zone = the strip west of South Hill: South Campus Dining Hall + LeFrak (the plaza with the Circle of Failure), the
// Caroline / Carroll / Wicomico Georgian dorm group, Prince Frederick Hall, South Campus Commons 5-7, Susquehanna,
// Mowatt Lane garage, Van Munching Hall, and the off-campus blocks along Mowatt Lane / Guilford Drive.
// The other South Hill dorms (Allegany, Garrett, ...) and SCC 1-4 are in south-campus.js.
const FAC = (n) => `https://facilities.umd.edu/sites/default/files/UMDBuildings/${n}.jpg`;
const OSM = (id) => `https://www.openstreetmap.org/way/${id}`;
const AER = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (z18-19)';
const UMDIO = 'https://api.umd.io/v1/map/buildings';

// game metres (x east, z south) -> [lat, lon]; same origin as tools/config.mjs
const LAT0 = 38.98599, LON0 = -76.94186, KX = 111320 * Math.cos((LAT0 * Math.PI) / 180), KZ = 110574;
const R = (...xz) => xz.map(([x, z]) => [+(LAT0 - z / KZ).toFixed(7), +(LON0 + x / KX).toFixed(7)]);

const BRICK = '#9e4d38', BASE = '#7d3a2a', TRIM = '#efe6d6', SLATE = '#5e646b', LIME = '#d6cfbf', METAL = '#8e9592';

// OSM outlines (lat/lon) re-used as parts
const VMH_RING = [[38.9823295,-76.9468846], [38.9823864,-76.9468877], [38.9823865,-76.9468774], [38.9824402,-76.9468788], [38.9824403,-76.9468754], [38.9825284,-76.9468785], [38.9825284,-76.9468819], [38.9825844,-76.9468841], [38.9825829,-76.946936], [38.9826109,-76.9469374], [38.9826089,-76.9470041], [38.9826583,-76.9470066], [38.9826635,-76.9470007], [38.9826669,-76.9469995], [38.9826674,-76.94697], [38.9827112,-76.9469708], [38.9827266,-76.9469716], [38.9827281,-76.9470012], [38.9827427,-76.9470047], [38.9827498,-76.9470106], [38.9828003,-76.9470121], [38.9828015,-76.9469436], [38.9828318,-76.9469445], [38.9828327,-76.9468947], [38.9831081,-76.9469027], [38.9831078,-76.9469195], [38.9831298,-76.9469205], [38.9831893,-76.9469217], [38.9831896,-76.9469078], [38.9834658,-76.9469154], [38.9834649,-76.9469746], [38.9834845,-76.9469751], [38.983485,-76.9469434], [38.983495,-76.9469436], [38.9834952,-76.9469327], [38.9835291,-76.9469336], [38.9835289,-76.9469424], [38.9835384,-76.9469426], [38.9835379,-76.9469724], [38.9835555,-76.9469729], [38.9835564,-76.9469198], [38.9836136,-76.9469214], [38.9836136,-76.9469179], [38.9837312,-76.9469211], [38.9837311,-76.9469255], [38.9837864,-76.946927], [38.9837844,-76.9470439], [38.983804,-76.9470444], [38.9838033,-76.9470853], [38.9838027,-76.9471222], [38.9837813,-76.9471216], [38.9837794,-76.9472363], [38.9837228,-76.9472347], [38.9837228,-76.9472399], [38.9836077,-76.9472368], [38.9836078,-76.9472316], [38.9835523,-76.9472301], [38.9835532,-76.9471777], [38.9834625,-76.9471753], [38.9834616,-76.9472264], [38.9834549,-76.9472262], [38.9834541,-76.9472773], [38.9835804,-76.9472808], [38.9835957,-76.9472843], [38.9836109,-76.9472908], [38.9836296,-76.9473014], [38.9836466,-76.947315], [38.9836627,-76.9473349], [38.9836751,-76.9473535], [38.9836845,-76.9473763], [38.9836919,-76.9474015], [38.9836956,-76.9474296], [38.9836936,-76.9474808], [38.9836754,-76.947532], [38.9836552,-76.9475621], [38.9836265,-76.9475904], [38.9836004,-76.9476011], [38.9835752,-76.9476041], [38.9834698,-76.9476017], [38.9834692,-76.9476438], [38.9834725,-76.9476439], [38.9834717,-76.9476996], [38.9834993,-76.9477002], [38.983497,-76.9478578], [38.9834694,-76.9478571], [38.9834686,-76.9479109], [38.9834199,-76.9479098], [38.983403,-76.9479231], [38.9833758,-76.9479331], [38.9833514,-76.9479297], [38.9833315,-76.9479284], [38.9833101,-76.9479176], [38.9833025,-76.9479037], [38.9832579,-76.9479051], [38.9832569,-76.9478481], [38.9832433,-76.9478477], [38.9832442,-76.9477719], [38.9832452,-76.9476921], [38.9832614,-76.9476925], [38.9832621,-76.9476372], [38.9833534,-76.9476352], [38.9833521,-76.9475875], [38.9833411,-76.9475853], [38.9833322,-76.9475788], [38.9833203,-76.9475435], [38.9833112,-76.9475051], [38.9833052,-76.9474556], [38.9833055,-76.9474315], [38.9833064,-76.9474105], [38.9833106,-76.9473718], [38.9833187,-76.9473367], [38.9833336,-76.9472994], [38.9833416,-76.9472813], [38.983347,-76.9472703], [38.9833509,-76.9472632], [38.9833607,-76.9472608], [38.9833625,-76.9472213], [38.9833545,-76.947222], [38.9831816,-76.9472188], [38.9831816,-76.9471924], [38.9831464,-76.9471923], [38.9831006,-76.9471923], [38.9831006,-76.9472127], [38.9828237,-76.9472042], [38.9828183,-76.9474054], [38.9828163,-76.9475359], [38.9828151,-76.9475643], [38.9828274,-76.9475638], [38.9828446,-76.947565], [38.9828618,-76.9475723], [38.9828732,-76.9475782], [38.982883,-76.9475849], [38.9828942,-76.9475952], [38.9829017,-76.9475844], [38.9829107,-76.9475969], [38.9829199,-76.9476099], [38.982912,-76.9476209], [38.9829181,-76.9476316], [38.9829256,-76.9476468], [38.9829301,-76.9476657], [38.9829314,-76.9476805], [38.982933,-76.9477047], [38.9829333,-76.9477279], [38.9829265,-76.9477577], [38.9829202,-76.9477728], [38.9829088,-76.9477615], [38.9828981,-76.947751], [38.9828819,-76.9477654], [38.982873,-76.9477728], [38.9828577,-76.9477839], [38.9828426,-76.9477862], [38.9828303,-76.9477859], [38.9828183,-76.9477829], [38.9828037,-76.9477748], [38.9827904,-76.9477658], [38.982774,-76.947745], [38.9827683,-76.9477292], [38.9827649,-76.9477118], [38.9827643,-76.947696], [38.9826914,-76.9476936], [38.9825698,-76.9476934], [38.9825721,-76.9475235], [38.9825648,-76.9475232], [38.9825439,-76.9475223], [38.9825441,-76.9475334], [38.9824542,-76.9475321], [38.9824291,-76.9475582], [38.9824151,-76.9475361], [38.9824029,-76.9475079], [38.9823917,-76.9474771], [38.9823862,-76.9474445], [38.9823836,-76.9474198], [38.9823841,-76.9473949], [38.9823865,-76.9473688], [38.9823918,-76.9473442], [38.982399,-76.9473188], [38.9824068,-76.9472954], [38.9824198,-76.9472712], [38.9824377,-76.9472456], [38.9824647,-76.9472786], [38.9825443,-76.9472806], [38.982544,-76.947292], [38.9825781,-76.9472931], [38.9825809,-76.9471436], [38.982581,-76.9471355], [38.9823794,-76.9471294], [38.9823792,-76.947117], [38.9823239,-76.9471161], [38.9823267,-76.9470483], [38.9823251,-76.9470482], [38.9823283,-76.9469536], [38.982329,-76.9469536]];
const SCC5_RING = [[38.9830044,-76.9444322], [38.9829899,-76.9444314], [38.9829913,-76.9443941], [38.9829525,-76.9443917], [38.9829539,-76.9443519], [38.9829009,-76.9443488], [38.9828994,-76.9443905], [38.9828547,-76.9443879], [38.9828534,-76.9444224], [38.982838,-76.9444215], [38.982834,-76.9445336], [38.982854,-76.9445348], [38.9828526,-76.9445735], [38.9828435,-76.9445901], [38.9828102,-76.9445881], [38.982811,-76.9445662], [38.9827223,-76.9445609], [38.9827214,-76.9445855], [38.9826911,-76.9445837], [38.9826819,-76.944568], [38.9826824,-76.9445602], [38.9826834,-76.9445256], [38.9826981,-76.9445265], [38.9827022,-76.9444147], [38.9826912,-76.944414], [38.9826929,-76.9443685], [38.9827025,-76.9443691], [38.9827067,-76.9442555], [38.9826917,-76.9442546], [38.9826927,-76.9442252], [38.9826456,-76.9442223], [38.9826468,-76.9441903], [38.9825946,-76.9441872], [38.9825934,-76.944222], [38.9825507,-76.9442194], [38.9825495,-76.9442536], [38.9825305,-76.9442524], [38.9825264,-76.9443632], [38.982547,-76.9443644], [38.9825452,-76.9444138], [38.9825298,-76.9444129], [38.9825258,-76.9445242], [38.982547,-76.9445255], [38.9825452,-76.9445765], [38.9825277,-76.9445755], [38.9825237,-76.9446869], [38.9825404,-76.9446879], [38.9825393,-76.9447174], [38.982546,-76.9447254], [38.9825726,-76.9447537], [38.982594,-76.9447549], [38.9825931,-76.9447788], [38.9826807,-76.9447841], [38.9826816,-76.9447587], [38.9827212,-76.9447611], [38.9827205,-76.9447799], [38.9828035,-76.9447849], [38.9828043,-76.9447624], [38.982848,-76.944765], [38.9828474,-76.9447828], [38.9829304,-76.9447878], [38.9829312,-76.9447654], [38.9829563,-76.9447669], [38.9829878,-76.9447277], [38.9829891,-76.9446904], [38.9829965,-76.9446908], [38.9830004,-76.9445858], [38.9829875,-76.9445851], [38.9829895,-76.9445311], [38.9830008,-76.9445318]];
const SCC6_RING = [[38.982418,-76.9442486], [38.9824017,-76.9442481], [38.9824023,-76.9442158], [38.9823597,-76.9442145], [38.9823603,-76.9441816], [38.982306,-76.94418], [38.9823054,-76.9442131], [38.9822658,-76.9442119], [38.9822652,-76.9442435], [38.9822484,-76.944243], [38.9822464,-76.9443556], [38.9822645,-76.9443561], [38.9822636,-76.9444068], [38.9822455,-76.9444062], [38.9822434,-76.9445168], [38.9822613,-76.9445174], [38.9822605,-76.9445586], [38.9822495,-76.9445717], [38.9822491,-76.944572], [38.9822166,-76.9445707], [38.982217,-76.9445486], [38.9821307,-76.944546], [38.9821303,-76.944568], [38.9820979,-76.944567], [38.9820873,-76.9445525], [38.9820882,-76.9445045], [38.9821051,-76.944505], [38.982107,-76.9444009], [38.9820909,-76.9444004], [38.9820915,-76.9443687], [38.9820585,-76.9443666], [38.9820483,-76.9443675], [38.9820491,-76.9443227], [38.9819944,-76.944321], [38.9819936,-76.9443667], [38.9819543,-76.9443655], [38.9819537,-76.9443979], [38.9819367,-76.9443974], [38.9819347,-76.944508], [38.981953,-76.9445086], [38.9819521,-76.944559], [38.9819344,-76.9445584], [38.9819323,-76.9446705], [38.9819507,-76.944671], [38.9819503,-76.9446974], [38.9819796,-76.9447379], [38.9820009,-76.9447385], [38.9820005,-76.944762], [38.982088,-76.9447646], [38.9820884,-76.9447432], [38.9821263,-76.9447444], [38.982126,-76.944765], [38.9822122,-76.9447676], [38.9822126,-76.9447459], [38.9822524,-76.9447471], [38.982252,-76.9447691], [38.9823399,-76.9447716], [38.9823403,-76.9447486], [38.9823595,-76.9447492], [38.9823823,-76.9447211], [38.9823931,-76.94471], [38.9823937,-76.9446782], [38.9824102,-76.9446787], [38.9824122,-76.9445718], [38.9823962,-76.9445713], [38.9823972,-76.9445178], [38.9824143,-76.9445183], [38.9824162,-76.9444102], [38.9823986,-76.9444097], [38.9823996,-76.9443563], [38.982416,-76.9443568]];
const SCC7_RING = [[38.9818037,-76.9443985], [38.981794,-76.9443988], [38.9817933,-76.9443648], [38.9817568,-76.944366], [38.981756,-76.9443297], [38.9816671,-76.9443327], [38.9816678,-76.9443693], [38.9816616,-76.9443695], [38.9816623,-76.9444017], [38.9816516,-76.9444021], [38.9816537,-76.9445066], [38.9816637,-76.9445062], [38.9816643,-76.9445388], [38.9816398,-76.9445688], [38.9816325,-76.9445686], [38.9816113,-76.9445698], [38.981611,-76.944554], [38.9815266,-76.9445569], [38.9815268,-76.94457], [38.9814919,-76.9445712], [38.9814812,-76.9445552], [38.9814802,-76.944508], [38.9814936,-76.9445075], [38.9814913,-76.9443964], [38.9814822,-76.9443967], [38.9814801,-76.9442949], [38.9814562,-76.9442957], [38.9814559,-76.944284], [38.9813737,-76.9442867], [38.9813739,-76.9442953], [38.9813486,-76.9442962], [38.9813508,-76.9443994], [38.9813388,-76.9443998], [38.981341,-76.9445047], [38.981351,-76.9445043], [38.9813522,-76.9445652], [38.9813387,-76.9445657], [38.9813409,-76.9446708], [38.9813748,-76.9446696], [38.9813751,-76.9446824], [38.981393,-76.9447033], [38.9814009,-76.9447031], [38.9814019,-76.9447534], [38.9814848,-76.9447506], [38.9814845,-76.944739], [38.9815295,-76.9447375], [38.9815298,-76.9447543], [38.9816138,-76.9447515], [38.9816135,-76.944739], [38.9816585,-76.9447375], [38.9816588,-76.9447523], [38.9817417,-76.9447495], [38.9817408,-76.9447035], [38.9817513,-76.9447032], [38.9817621,-76.9446921], [38.9817685,-76.9446832], [38.9817684,-76.944676], [38.981805,-76.9446748], [38.9818027,-76.9445632], [38.9817955,-76.9445634], [38.9817944,-76.9445095], [38.9818059,-76.9445091]];
const SDH_RING = [[38.9827979,-76.9433912], [38.982913,-76.9433913], [38.982983,-76.9433914], [38.982983,-76.943273], [38.9832115,-76.9432732], [38.9832115,-76.9433378], [38.9832115,-76.9434017], [38.9832991,-76.9434018], [38.9832991,-76.9435367], [38.983299,-76.9436922], [38.9832989,-76.9439905], [38.9832046,-76.9439905], [38.9832046,-76.9440334], [38.9832045,-76.9440945], [38.9831808,-76.9440945], [38.9830045,-76.9440944], [38.9830046,-76.9439769], [38.9827977,-76.9439767]];
const PFH_RING = [[38.9832727,-76.9451395], [38.9831502,-76.9451377], [38.9831134,-76.9451372], [38.983107,-76.9458413], [38.9831046,-76.946029], [38.9828327,-76.9460232], [38.9828308,-76.9461692], [38.9828301,-76.9462241], [38.9828466,-76.9462245], [38.9832137,-76.9462323], [38.9832628,-76.946233], [38.9832687,-76.9455837]];

// Caroline / Carroll / Wicomico: 1950s neo-Georgian dorms like the rest of South Hill. Red brick, white wood trim,
// six-over-six sash windows, grey slate gable roofs with rows of white gabled dormers, end chimneys.
const hill = (name, num, id, o) => ({
  name,
  sources: [FAC(num), UMDIO, OSM(id), AER],
  wall: BRICK, trim: TRIM, base: BASE,
  ...(o.footprint ? { footprint: o.footprint } : {}),
  height: o.height,
  windows: { type: 'georgian', floors: o.floors, width: 1.15, spacing: 3.4 },
  roof: { shape: 'gable', pitch: 42, ridge: 'long', overhang: 0.3, color: SLATE },
  features: [
    { type: 'dormers', edges: o.dormers || ['N', 'S'], spacing: 3.6, width: 1.4 },
    { type: 'chimneys', count: o.chimneys ?? 2, color: '#8f4632' },
    ...(o.features || []),
  ],
  notes: o.notes,
});

// SCC 5/6/7: brick body, beige-brick top storey (a second part stacked with minHeight)
const commons = (name, num, id, ring, o) => ({
  name,
  sources: [...(num ? [FAC(num)] : []), UMDIO, OSM(id), AER],
  wall: o.wall || '#a8553a', trim: '#ece4d2', base: '#8b452f',
  windows: { type: 'georgian', floors: o.floors, width: 1.2, spacing: 3.2 },
  parts: [
    { ring, height: o.body },
    { ring, minHeight: o.body, height: o.top, wall: '#e2d5b6', windows: { type: 'georgian', floors: 1, width: 1.2, spacing: 3.2 },
      roof: o.roof },
  ],
  features: [
    { type: 'band', y: o.body - 0.2, height: 0.5, color: '#ece4d2' },
    { type: 'band', y: 3.6, height: 0.35, color: '#ece4d2' },
    ...(o.features || []),
  ],
  notes: o.notes,
});

export default {
  // ---------------------------------------------------------------- South Campus Dining Hall
  23891590: {
    name: 'South Campus Dining Hall',
    sources: [FAC('026'), UMDIO, OSM(23891590), AER, 'https://facilities.umd.edu/node/283',
      'https://en.wikipedia.org/wiki/List_of_University_of_Maryland,_College_Park_Campus_Buildings'],
    // 1974 "Food Services Facility", renovated 1989. Dark red/black checkered brick block on the LeFrak plaza
    // (glass entrance doors up a wide flight of steps), a taller grey-beige stucco/precast block behind with small
    // Juliet balconies and a dark sloped (mansard-like) roof edge, and the glass "gazebo" dining pavilion with a
    // green standing-seam roof at its north-east corner. Flat roofs with mechanical units. No cupola.
    wall: '#94503b', trim: LIME, base: '#6f3a2b',
    height: 11,
    windows: { type: 'georgian', floors: 3, width: 1.5, spacing: 4.5 },
    roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 8, color: '#9b9a94' },
    parts: [
      { ring: SDH_RING, height: 11 },
      { ring: R([-177, 299], [-141, 299], [-141, 323], [-177, 323]), height: 14.5, wall: '#bdb6a8', trim: '#e6e1d6',
        windows: { type: 'georgian', floors: 3, width: 1.4, spacing: 4.2 },
        roof: { shape: 'mansard', rise: 1.8, color: '#5b6066' } },
    ],
    features: [
      { type: 'entrance', edge: 'facing:-139,280', at: 0.5, width: 8, height: 3.4, canopy: true, steps: 4, color: LIME },
      { type: 'glassBox', edge: 'facing:-171,280', at: 0.15, width: 9, depth: 3.2, height: 3.5, color: '#a1b9b5' },
      { type: 'custom', name: 'diningVestibule', edge: 'facing:-171,280', at: 0.15 },
      { type: 'sign', edge: 'facing:-139,280', at: 0.5, text: 'SOUTH CAMPUS DINING HALL', y: 8.6, width: 9, font: 'sans', color: '#efeae0' },
    ],
    notes: 'Raised centre block outline is from the aerial (darker inner roof); which half of the north front is brick vs. grey is read from one photo and may be mirrored. The hand-built cupola in landmarks.js is intentionally not reproduced: the 1974 building has none.',
  },

  // ---------------------------------------------------------------- LeFrak Hall
  314901003: {
    name: 'LeFrak Hall',
    sources: [FAC('038'), UMDIO, OSM(314901003), AER],
    // Two tall storeys of dark red brick, cast-stone cornice and window surrounds. South front on the flagstone plaza
    // (shared with the dining hall): a portico in antis of six Ionic limestone columns under a plain pediment
    // inscribed SAMUEL J. LEFRAK HALL, three doors in stone surrounds, brick seat walls and steps.
    wall: '#9b4a35', trim: '#e8e2d6', base: '#7d3a2a',
    height: 12.6,
    windows: { type: 'georgian', floors: 2, width: 1.7, spacing: 4.4, frame: '#f1ede6' },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 4, color: '#8f8f8a' },
    features: [
      { type: 'portico', edge: 'S', at: 0.5, columns: 6, width: 21, depth: 2.6, height: 10, order: 'ionic', pediment: true, steps: 3 },
      { type: 'entrance', edge: 'S', at: 0.40, width: 2.2, height: 3.1, steps: 0, color: '#ded7c5' },
      { type: 'entrance', edge: 'S', at: 0.60, width: 2.2, height: 3.1, steps: 0, color: '#ded7c5' },
      { type: 'sign', edge: 'S', at: 0.5, text: 'SAMUEL J. LEFRAK HALL', y: 10.95, offset: 2.85, width: 9, font: 'serif', color: '#4a4440' },
      { type: 'band', y: 11.4, height: 1.2, color: LIME },
    ],
    notes: 'Portico placed mid-way along the long south side facing the dining-hall plaza; exact position along the 95 m front not confirmed.',
  },

  // ---------------------------------------------------------------- Van Munching Hall
  24006939: {
    name: 'Van Munching Hall',
    sources: [FAC('039'), FAC('400'), UMDIO, OSM(24006939), AER,
      'https://www.rhsmith.umd.edu/about/location', 'https://www.rhsmith.umd.edu/about/reimagining-van-munching-hall'],
    // Smith School of Business: 1993 core, 2002 South Wing, 2008 North Wing. Four storeys of red brick with a
    // limestone ground floor and limestone string courses at every floor, paired windows; grey standing-seam metal
    // hip/gable roofs on the corner pavilions (the north-east one is a pyramid with a lantern), a half-round
    // skylit rotunda, flat roofs elsewhere (solar panels on the south wing). Clock tower and stone pillars at the
    // south-campus gateway on Mowatt Lane.
    wall: '#a3553c', trim: LIME, base: LIME,
    height: 17.5,
    windows: { type: 'georgian', floors: 4, width: 1.5, spacing: 3.4 },
    roof: { shape: 'flat', parapet: 0.45, color: '#a3a39d' },
    parts: [
      { ring: VMH_RING, height: 17.5 },
      { ring: R([-457.4, 250], [-447, 250], [-447, 265], [-457.4, 265]), minHeight: 17.5, height: 17.9, noBands: true,
        roof: { shape: 'hip', pitch: 30, color: METAL } },
    ],
    features: [
      { type: 'custom', name: 'smithRoofs' },
      { type: 'custom', name: 'smithClock' },
      { type: 'cupola', at: [-452.2, 257.5], size: 1.7, height: 2, color: TRIM },
      // limestone ground floor: a plinth up to the sills and a course over the window heads. (One 4.2 m band covered
      // the ground-floor windows and read as a blank wall.)
      { type: 'band', y: 0.5, height: 1.0, color: LIME },
      { type: 'band', y: 4.2, height: 0.45, color: LIME },
      { type: 'band', y: 8.2, height: 0.4, color: LIME },
      { type: 'band', y: 12.2, height: 0.4, color: LIME },
      { type: 'band', y: 16.1, height: 1.4, color: LIME },
      { type: 'entrance', edge: 'facing:-466,345', at: 0.5, width: 3.2, height: 3.4, canopy: true, color: LIME },
    ],
    notes: 'The curved north rotunda, skylight spines, metal pavilions and fan auditorium are traced from the roof aerial. Glazing height and roof pitches are estimated.',
  },

  // ---------------------------------------------------------------- Caroline / Carroll / Wicomico
  23579434: hill('Caroline Hall', '070', 23579434, {
    height: 10.5, floors: 3, footprint: R([-373.2, 271.6], [-314, 270.4], [-313.7, 282.8], [-373, 283.9]),
    features: [{ type: 'entrance', edge: 'N', at: 0.55, width: 2.2, height: 3.2, steps: 4, color: TRIM },
      { type: 'custom', name: 'residenceDoor', edge: 'N', at: 0.55, steps: 4 }],
    notes: 'Three storeys over a half-sunken basement, dormer attic. Pedimented door on the court (north) side from the photo; main entrance not seen.',
  }),
  23579432: hill('Carroll Hall', '065', 23579432, {
    height: 8, floors: 2, footprint: R([-354.1, 215.3], [-294.3, 215.2], [-294.3, 227.6], [-354, 228.6]),
    features: [
      { type: 'colonnade', edge: 'N', at: 0.5, columns: 6, height: 7.2, depth: 2.8, width: 14, order: 'doric', color: TRIM },
      { type: 'sign', edge: 'N', at: 0.5, text: 'CARROLL HALL', y: 7.5, width: 4, font: 'serif', color: '#3d3a36' },
      { type: 'entrance', edge: 'N', at: 0.5, width: 2.4, height: 3.2, steps: 3, color: TRIM },
      { type: 'custom', name: 'residenceDoor', edge: 'N', at: 0.5, steps: 3, fanlight: true },
    ],
    notes: 'Two storeys + dormer attic. Footprint simplified to a rectangle (the 1.2 m centre-bay jog is dropped) so dormers run the full length. Six white Tuscan columns with a flat entablature (no pediment) in front of the slightly projecting centre bay; front assumed to face north onto the big lawn.',
  }),
  1499355454: hill('Wicomico Hall (west wing)', '069', 1499355454, {
    height: 8, floors: 2, chimneys: 1, footprint: R([-374.6, 243.6], [-335.5, 243.3], [-335.3, 255.3], [-374.4, 255.9]),
    notes: 'Dorm wing behind Wicomico Hall, dormers on both slopes (aerial). Height assumed equal to the main block.',
  }),
  23579433: {
    ...hill('Wicomico Hall', '069', 23579433, { height: 8, floors: 2 }),
    // Two-storey main block facing east, full-height portico of six white Tuscan columns with a flat entablature
    // lettered WICOMICO HALL, broken-pediment door surround; open colonnaded walks (white columns, brick lintel)
    // link it north to Carroll and south to Caroline.
    parts: [
      { ring: R([-331.3, 238.1], [-319.3, 237.9], [-319.2, 258.2], [-330.7, 258.4]), height: 8 },
      { ring: R([-327.2, 226.7], [-324.1, 226.6], [-323.8, 238.1], [-326.9, 238.1]), minHeight: 2.9, height: 3.5,
        windows: { type: 'none' }, roof: { shape: 'flat', color: '#8a8580' } },
      { ring: R([-326.3, 258.3], [-323.3, 258.2], [-323, 270.6], [-326, 270.6]), minHeight: 2.9, height: 3.5,
        windows: { type: 'none' }, roof: { shape: 'flat', color: '#8a8580' } },
    ],
    features: [
      { type: 'dormers', part: 0, edges: ['E', 'W'], spacing: 3.3, width: 1.4 },
      { type: 'chimneys', count: 2, color: '#8f4632' },
      { type: 'portico', part: 0, edge: 'E', at: 0.5, columns: 6, width: 15, depth: 3.2, height: 7.6, order: 'doric', pediment: false, steps: 4 },
      { type: 'custom', name: 'residenceDoor', part: 0, edge: 'E', steps: 4 },
      { type: 'sign', part: 0, edge: 'E', at: 0.5, text: 'WICOMICO HALL', y: 8.75, offset: 3.43, width: 4, font: 'serif', color: '#3d3a36' },
      { type: 'colonnade', part: 1, edge: 'E', columns: 4, height: 2.9, depth: 0.4, color: TRIM },
      { type: 'colonnade', part: 2, edge: 'E', columns: 4, height: 2.9, depth: 0.4, color: TRIM },
    ],
    notes: 'OSM way = main block + the two covered walks (3 m wide strips); the walks are raised slabs you can walk under. Portico fills the 3 m bump on the east side of the OSM outline.',
  },

  // ---------------------------------------------------------------- Prince Frederick Hall
  238683607: {
    name: 'Prince Frederick Hall',
    sources: [FAC('425'), UMDIO, OSM(238683607), AER],
    // 2015 eight-storey L-shaped residence hall. Cast-stone ground floor, orange-red brick above with grey metal
    // panel corners and vertical bands of grey panels between paired windows; glazed stair/lounge strip at the
    // inside corner, flat roof with a thin projecting cornice, steel-and-glass entrance canopy on the lawn side.
    wall: '#c0704f', trim: '#dcd6cb', base: LIME,
    height: 31,
    windows: { type: 'georgian', floors: 7, width: 1.4, spacing: 3.4, frame: '#e6e3dc' },
    roof: { shape: 'flat', parapet: 0.6, overhang: 0.6, rooftopUnits: 4, color: '#a4a5a2' },
    parts: [
      { ring: PFH_RING, height: 4.6, wall: '#d6d1c4', windows: { type: 'storefront', floors: 1 }, roof: { shape: 'flat', color: '#a4a5a2' } },
      { ring: PFH_RING, minHeight: 4.6, height: 31 },
    ],
    features: [
      { type: 'canopy', edge: 'facing:-320,345', at: 0.13, width: 16, depth: 4.5, height: 4.2, color: '#4d5257' },
      { type: 'entrance', edge: 'facing:-320,345', at: 0.13, width: 6, height: 3.4, steps: 2, color: '#4d5257' },
      { type: 'glassBox', edge: 'facing:-320,345', at: 0.03, width: 5, depth: 0.8, height: 29, color: '#6f8790' },
      { type: 'custom', name: 'windowBays', edge: 'facing:-320,345', bays: [0.34, 0.47, 0.60, 0.73, 0.86], width: 3.2, bottom: 12.8, top: 29.2, floors: 5, paneHeight: 1.8, frame: '#808889' },
    ],
    notes: 'The lawn elevation has a tall corner lounge and five groups of metal-framed windows over the stone base. Bay lengths and spacing are estimated from the entrance elevation.',
  },

  // ---------------------------------------------------------------- South Campus Commons 5, 6, 7
  // SCC 5/6: four storeys of red brick with cast-stone bands and white bay windows, a beige-brick fifth storey and
  // a dark grey mansard with dormers (OSM 6 levels incl. the roof).
  23891608: commons('South Campus Commons 5', '974', 23891608, SCC5_RING, {
    floors: 4, body: 13.8, top: 17.6, roof: { shape: 'mansard', rise: 3.7, color: '#4c5157' },
    features: [{ type: 'dormers', edges: ['N', 'S', 'E', 'W'], spacing: 4.5, width: 1.4 },
      { type: 'custom', name: 'windowBays', edge: 'E', bays: [0.28, 0.72], width: 3.4, bottom: 3.9, top: 14, floors: 3, paneHeight: 1.85, frame: '#eee8dc' },
      { type: 'custom', name: 'windowBays', edge: 'W', bays: [0.12, 0.38, 0.62, 0.88], width: 3.4, bottom: 3.9, top: 14, floors: 3, paneHeight: 1.85, frame: '#eee8dc' },
      { type: 'entrance', edge: 'SW', at: 0.5, width: 4.5, height: 6.2, steps: 4, color: '#e6dcc6' }, { type: 'entrance', edge: 'N', at: 0.75, width: 4.5, height: 6.2, steps: 4, color: '#e6dcc6' }, { type: 'entrance', edge: 'S', at: 0.25, width: 4.5, height: 6.2, steps: 4, color: '#e6dcc6' }],
    notes: 'Paired white projecting window bays span the middle brick floors below a buff brick top storey. Stacks on the long west face (4 about 14 m apart) and the courtyard faces; cream 2-floor portals on the SW canted tower and the arm ends facing the passages (R3 spec pass; positions along the arm ends unverified, render pending). Hip caps on the corner towers and the 1 m cornice soffit are deferred: inset mansard roofs take no overhang.',
  }),
  23891618: commons('South Campus Commons 6', '975', 23891618, SCC6_RING, {
    floors: 4, body: 13.8, top: 17.6, roof: { shape: 'mansard', rise: 3.7, color: '#4c5157' },
    features: [{ type: 'dormers', edges: ['N', 'S', 'E', 'W'], spacing: 4.5, width: 1.4 },
      { type: 'custom', name: 'windowBays', edge: 'W', bays: [0.12, 0.38, 0.62, 0.88], width: 3.4, bottom: 3.9, top: 14, floors: 3, paneHeight: 1.85, frame: '#eee8dc' },
      { type: 'entrance', edge: 'NW', at: 0.5, width: 4.5, height: 6.2, steps: 5, color: '#e6dcc6' }, { type: 'entrance', edge: 'W', at: 0.96, width: 4.5, height: 6.2, steps: 5, color: '#e6dcc6' }],
    notes: 'Four white 3-floor bay stacks about 15 m apart on the west bar; cream 2-floor portals (5 steps) on the NW canted tower and the south end of the west face by the passage to SCC 7 (R3 spec pass; which end carries the photographed tower is unconfirmed, render pending). Hip-capped corner towers and the cornice soffit are deferred: inset mansard roofs take no overhang.',
  }),
  // SCC 7: taller later block, flat white roof with solar panels and units, beige rim (aerial).
  24942304: commons('South Campus Commons 7', '981', 24942304, SCC7_RING, {
    floors: 7, body: 23.5, top: 27.3, wall: '#b05a3f', roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 8, color: '#d9d9d4' },
    features: [{ type: 'custom', name: 'windowBays', edge: 'W', bays: [0.12, 0.38, 0.62, 0.88], width: 3.4, bottom: 3.9, top: 23, floors: 6, paneHeight: 1.8, frame: '#eee8dc' },
      { type: 'band', y: 21.0, height: 0.5, color: '#ece4d2' },
      { type: 'entrance', edge: 'SW', at: 0.5, width: 6, height: 7, steps: 8, color: '#e6dcc6' }],
    notes: 'Facilities 981 shows a brick corner with a full-height pale window bay, buff top storey and shallow cap. Roof membrane and plant follow the aerial. R3 pass: brick #b05a3f (newer, more orange than SCC 5/6), four bay stacks on the west bar, 8-step cream portal on the canted SW corner, cream belt at floor 6. Deferred: stepped wings 24.1 m vs centre 27.3 m (needs a render line-up to split the outline) and courtyard-face stacks.',
  }),

  // ---------------------------------------------------------------- Susquehanna Hall
  23937386: {
    name: 'Susquehanna Hall',
    sources: [FAC('233'), UMDIO, OSM(23937386), AER],
    // Four-storey 1980s office block: red-brown brick, long dark ribbon windows on each floor, a cast-stone band
    // under the top floor's continuous glazing, buff-block base, brick stair tower with a glazed slot, entrance
    // under a flat canopy on brick piers.
    wall: '#9a4c37', trim: '#d8cfbd', base: '#cdbf9e',
    height: 16.3,
    windows: { type: 'ribbon', floors: 4, frame: '#3a3c3f' },
    roof: { shape: 'flat', parapet: 1.2, rooftopUnits: 3, color: '#8f8e89' },
    features: [
      { type: 'band', y: 12.6, height: 0.35, color: '#d8cfbd' },
      { type: 'tower', at: [-184, 423], width: 4.5, height: 18, roof: 'flat', wall: '#9a4c37' },
      { type: 'entrance', edge: 'W', at: 0.15, width: 4, height: 3.2, canopy: true, color: '#d8cfbd' },
      { type: 'band', y: 13.0, height: 0.34, color: '#c2a990' },
      { type: 'band', y: 3.45, height: 0.32, color: '#c6bca8' },
    ],
    notes: 'Stair tower = the 3 m bump on the west side of the OSM outline; entrance canopy beside it from the photo.',
  },

  // ---------------------------------------------------------------- Mowatt Lane Parking Garage
  23579407: {
    name: 'Mowatt Lane Parking Garage',
    sources: [FAC('404'), OSM(23579407), AER],
    // 2003, 1628 spaces. Beige precast concrete frame with open bays, recessed red-brick panels, stair towers with
    // punched windows and low pyramid standing-seam roofs at the corners; solar canopies on the top deck.
    wall: '#c8bfae', trim: '#c8bfae',
    height: 17.5,
    windows: { type: 'garage', floors: 5 },
    roof: { shape: 'flat', parapet: 1.1, color: '#9d9a93' },
    features: [
      { type: 'tower', at: [-372, 429], width: 7, height: 22, roof: 'pyramid', wall: '#c8bfae', windows: { type: 'georgian' } },
      { type: 'tower', at: [-371, 489], width: 7, height: 22, roof: 'pyramid', wall: '#c8bfae', windows: { type: 'georgian' } },
    ],
    notes: 'Stair tower positions guessed (the photo shows one at a street corner and another far down the long side). Solar canopies on the roof deck not modelled.',
  },

  // ---------------------------------------------------------------- Aspen Heights (two buildings over Knox Road)
  // Bldg 1 (4206 Knox Rd, OSM height 0.49 m is wrong): 9 storeys, U open to the south. Brick base 2 storeys, light grey
  // fibre cement above, charcoal top storey (BSB Design photos). Two stacked parts on the OSM outline give the brick base.
  1301797596: {
    name: 'Aspen Heights College Park',
    sources: [OSM(1301797596), 'https://bsbdesign.com/projects/aspen-college-park', AER],
    wall: '#c8cacb', trim: '#eceeee', roofColor: '#d9d9d4',
    height: 30,
    windows: { type: 'georgian', floors: 7, floorHeight: 3.3, width: 1.3, spacing: 3.6, frame: '#3a3d44', groundFloor: 'storefront' },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 8, color: '#d9d9d4' },
    parts: [
      { ring: [[38.9816188, -76.9439486], [38.9816461, -76.9437632], [38.9816332, -76.9437601], [38.981641, -76.9437073], [38.9816004, -76.9436974], [38.9816178, -76.9435801], [38.9815542, -76.9435647], [38.9815564, -76.9435497], [38.9813945, -76.9435105], [38.9813967, -76.9434954], [38.981341, -76.9434819], [38.9813346, -76.9435255], [38.9812876, -76.9435141], [38.9812585, -76.9437118], [38.9813375, -76.943731], [38.9813479, -76.9437228], [38.9814173, -76.9437396], [38.9814192, -76.943727], [38.9814448, -76.9437332], [38.9814265, -76.9438573], [38.9812379, -76.9438116], [38.9812098, -76.9440023], [38.9812682, -76.9440165], [38.981267, -76.9440248], [38.9815503, -76.9440935], [38.9815494, -76.9440999], [38.981614, -76.9441155], [38.9816152, -76.9441077], [38.9816385, -76.9441133], [38.9816613, -76.9439589]], height: 6.6, wall: '#7b3d33', windows: { type: 'storefront', floors: 2, floorHeight: 3.3, width: 1.4, spacing: 3.6, frame: '#3a3d44' } },
      { ring: [[38.9816188, -76.9439486], [38.9816461, -76.9437632], [38.9816332, -76.9437601], [38.981641, -76.9437073], [38.9816004, -76.9436974], [38.9816178, -76.9435801], [38.9815542, -76.9435647], [38.9815564, -76.9435497], [38.9813945, -76.9435105], [38.9813967, -76.9434954], [38.981341, -76.9434819], [38.9813346, -76.9435255], [38.9812876, -76.9435141], [38.9812585, -76.9437118], [38.9813375, -76.943731], [38.9813479, -76.9437228], [38.9814173, -76.9437396], [38.9814192, -76.943727], [38.9814448, -76.9437332], [38.9814265, -76.9438573], [38.9812379, -76.9438116], [38.9812098, -76.9440023], [38.9812682, -76.9440165], [38.981267, -76.9440248], [38.9815503, -76.9440935], [38.9815494, -76.9440999], [38.981614, -76.9441155], [38.9816152, -76.9441077], [38.9816385, -76.9441133], [38.9816613, -76.9439589]], minHeight: 6.6, height: 30, wall: '#c8cacb', windows: { type: 'georgian', floors: 7, floorHeight: 3.3, width: 1.3, spacing: 3.6, frame: '#3a3d44' } },
    ],
    features: [
      { type: 'band', y: 26.7, height: 3.3, color: '#4b4e55', parts: [1] },
      { type: 'glassBox', edge: 'facing:-186,545', at: 0.5, width: 9, depth: 1.2, height: 9.9, color: '#6f94a8' },
      { type: 'canopy', edge: 'facing:-150,540', at: 0.5, width: 8, depth: 2.5, height: 3.6, color: '#e8a21c' },
      { type: 'sign', edge: 'facing:-186,545', at: 0.5, text: 'ASPEN HEIGHTS', y: 12, width: 9, font: 'sans' },
    ],
    notes: 'BSB Design photos (dusk, no plan/dimensions public): 2-storey brick base, light grey fibre cement above, charcoal top storeys, blue/yellow window reveals not modelled, murals not modelled. Storey height 3.3 m is an assumption (9 x 3.3 = 30 m). OSM outline matches the aerial to 1-2 m. Glass corner bay and canopy positions read from the street photos, not surveyed.',
  },
  // Bldg 2 (4205 Knox Rd), 7 storeys. OSM outline checked against the aerial: the roof notch at the NE is real, the brick wall that
  // continues SE along the road is the neighbouring Terrapin Row, so the polygon is kept as is.
  1184662014: {
    name: 'Aspen Heights College Park (Building 2)',
    sources: [OSM(1184662014), 'https://bsbdesign.com/projects/aspen-college-park', AER],
    wall: '#c8cacb', trim: '#eceeee', roofColor: '#d9d9d4',
    height: 24,
    windows: { type: 'georgian', floors: 5, floorHeight: 3.3, width: 1.3, spacing: 3.6, frame: '#3a3d44' },
    roof: { shape: 'flat', parapet: 0.8, rooftopUnits: 6, color: '#d9d9d4' },
    parts: [
      { ring: [[38.9809499, -76.9439226], [38.9810629, -76.9437903], [38.9810106, -76.9437164], [38.9810973, -76.9436149], [38.9810144, -76.9434977], [38.9809568, -76.9435651], [38.9809168, -76.9435085], [38.9807746, -76.943675]], height: 6.6, wall: '#7b3d33', windows: { type: 'storefront', floors: 2, floorHeight: 3.3, width: 1.4, spacing: 3.6, frame: '#3a3d44' } },
      { ring: [[38.9809499, -76.9439226], [38.9810629, -76.9437903], [38.9810106, -76.9437164], [38.9810973, -76.9436149], [38.9810144, -76.9434977], [38.9809568, -76.9435651], [38.9809168, -76.9435085], [38.9807746, -76.943675]], minHeight: 6.6, height: 24, wall: '#c8cacb', windows: { type: 'georgian', floors: 5, floorHeight: 3.3, width: 1.3, spacing: 3.6, frame: '#3a3d44' } },
    ],
    features: [{ type: 'band', y: 20.7, height: 3.3, color: '#4b4e55', parts: [1] }],
    notes: 'OSM levels 7 (BSB lists two buildings, 9 storeys max); 7 x 3.3 = 23 m, set 24 with parapet. Not confirmed against a photo of this block (pool deck photo shows a 6-7 storey wing).',
  },

  // ---------------------------------------------------------------- off-campus blocks (R3 spec pass 2026-12-16)
  26367663: {
    name: 'Hillel Center for Jewish Life (old building)',
    sources: [OSM(26367663), 'https://theclio.com/tour/2954/6', AER],
    wall: '#8c4a3c', trim: '#b8a58a', base: '#6f3a2b', height: 7.5,
    windows: { type: 'ribbon', floors: 2, width: 2.4, spacing: 4.2, frame: '#4a3f36' },
    roof: { shape: 'flat', parapet: 0.3, color: '#4f5256' },
    features: [{ type: 'canopy', edge: 'E', at: 0.5, width: 8, depth: 3, height: 3.6, color: '#b8a58a' },
      { type: 'entrance', edge: 'E', at: 0.5, width: 3, height: 2.8, color: '#b8a58a' }],
    notes: 'One front photo only (E face, Mowatt Lane): dark brick, tan flat canopy on brick piers, 1-storey entrance block, taller 2-storey atrium core. Heights unmeasured (7.5 m assumed for 2 storeys); other facades unseen; the 1-storey entrance block is not split from the core. Render pending.',
  },
  26366694: {
    name: 'Hope Lutheran Church and Student Center',
    sources: [OSM(26366694), AER],
    wall: '#9a4a3c', trim: '#b9b7b0', base: '#7d3a2a', height: 7.25,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.3, color: '#4a4a4a' },
    // R3 render pass: sanctuary (rect 22 x 15.5 m) = mono-pitch roof falling from the SE front wall; low SW wing and NW annex flat.
    parts: [
      { ring: [[38.9801427, -76.9439365], [38.9802458, -76.9438156], [38.9802781, -76.9438614], [38.9802911, -76.9438789], [38.9802676, -76.9439065], [38.9802924, -76.9439412], [38.9803036, -76.9439281], [38.9803684, -76.9440188], [38.9803571, -76.944032], [38.9802979, -76.9441022], [38.9802117, -76.9440331]], height: 7.25, roof: { shape: 'shed', pitch: 6, high: 'SE', overhang: 0.6, color: '#4a4a4a' }, windows: { type: 'none' } },
      { ring: [[38.9802117, -76.9440331], [38.9801552, -76.9440993], [38.9801306, -76.9440648], [38.9800685, -76.9441376], [38.9800965, -76.9441767], [38.9800881, -76.9441866], [38.9801445, -76.9442658], [38.9801537, -76.9442551], [38.9801815, -76.944294], [38.9802435, -76.9442214], [38.9802219, -76.9441912], [38.9802979, -76.9441022]], height: 4.2, roof: { shape: 'flat', parapet: 0.3, overhang: 0.4, color: '#4a4a4a' }, windows: { type: 'ribbon', floors: 1, floorHeight: 3.2, width: 2.2, spacing: 3.2, frame: '#8a2a2a' } },
      { ring: [[38.9802979, -76.9441022], [38.9803276, -76.9441438], [38.9803871, -76.944074], [38.9803571, -76.944032]], height: 4.2, roof: { shape: 'flat', parapet: 0.3, color: '#4a4a4a' }, windows: { type: 'none' } },
    ],
    features: [
      { type: 'portico', edge: 'facing:-150,670', at: 0.5, columns: 4, width: 9, depth: 2.8, height: 3.5, order: 'doric', pediment: false, steps: 4 },
    ],
    notes: 'Commons photo: tall blank brick front (SE, 15.5 m wide) with scattered glass blocks, shallow mono-pitch roof falling away to the NW with a deep white overhang, concrete slab porch on 4 round columns with 4 steps, 2-storey brick wing right (NE), low glass-ribbon wing left (SW). Front face SE deduced from the footprint (SE edge 15.5 m = photo width; low wing at left). No steeple.',
  },
  26367231: {
    name: 'College Park LDS Institute of Religion',
    sources: [OSM(26367231), AER],
    wall: '#a0583f', trim: '#e6dfd0', height: 7,
    windows: { type: 'georgian', floors: 2, width: 1.2, spacing: 4 },
    roof: { shape: 'gable', pitch: 28, ridge: 'long', overhang: 0.4, color: '#4d5a55' },
    notes: 'Aerial only: dark gabled main ridge along the long axis (bearing 122 deg), lower SW wing, entrance toward the SE end. Walls, storeys and entrances unseen, so the brick, 7 m wall height and two floors are placeholders. Render pending.',
  },
  384614322: {
    name: 'Campus Drive Substation',
    sources: [OSM(384614322), AER],
    wall: '#b9b6ad', trim: '#cfcdc6', height: 9,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.5, color: '#c4c3bd' },
    notes: 'Aerial only: flat pale roof with a panel grid and lighter parapet; height 9 m is the OSM value. Wall material, louvres and doors unseen. Render pending.',
  },
  613935073: {
    name: 'St. Mark the Evangelist School (former)',
    sources: [OSM(613935073), AER],
    wall: '#a8825f', trim: '#d9d2c2', height: 6.87,
    windows: { type: 'ribbon', floors: 2, width: 2.4, spacing: 4.5 },
    roof: { shape: 'flat', parapet: 0.4, color: '#c8b99a' },
    notes: 'Aerial only: ring is one connected complex of flat-roofed wings (W wing, N wing, NW stub, taller dark-roofed centre-south block, probably the gym). OSM gives one height, 6.87 m; the taller centre block is not split out. Wall colour and windows are placeholders. Render pending.',
  },
  r20447091_1743: {
    name: 'Catholic Student Center',
    sources: [AER, 'https://www.openstreetmap.org/relation/20447091'],
    wall: '#a9553f', trim: '#f2eee6', base: '#7d3a2a', height: 7.97,
    windows: { type: 'georgian', floors: 2, width: 1.15, spacing: 3.4 },
    roof: { shape: 'gable', pitch: 32, ridge: 'long', overhang: 0.3, color: '#5b6068' },
    features: [{ type: 'chimneys', count: 2, color: '#8f4632' }],
    notes: 'Georgian brick house with slate roof, two-storey block on Guilford Dr, 1-storey wings and chapel (dossier photos, lawn side only). The portico, the NW grey roof outside the OSM ring and the 2020 flat additions in the old courtyard are not modelled. Render pending.',
  },
  613935425: {
    name: 'St. Mark the Evangelist Catholic Church',
    sources: [OSM(613935425), AER],
    wall: '#a24a3a', trim: '#d8c9a8', base: '#7d3a2a', height: 10,
    windows: { type: 'arched', floors: 1, floorHeight: 6, width: 1.4, spacing: 6 },
    roof: { shape: 'hip', pitch: 50, ridge: 'long', color: '#5d7d78' },
    features: [{ type: 'entrance', edge: 'S', at: 0.4, width: 7, height: 5.5, steps: 3, color: '#d8c9a8' },
      { type: 'tower', edge: 'S', at: 0.78, width: 5, height: 17, roof: 'pyramid', wall: '#a24a3a' }],
    notes: 'R3: SE brick bell tower added from the Commons photo (about 17 m, pyramidal metal cap; position/height by eye). Cruciform nave and transept with steep green-grey metal roofs; OSM height 18 m taken as the ridge (walls 10 m + hip). South porch under a glazed gable. Deferred: SE brick bell tower (height and position unmeasured), flat NE annex, stacked gables, which a hip roof only approximates. Render pending.',
  },

  // ---------------------------------------------------------------- utilities
  24306218: {
    name: 'Mowatt Substation',
    sources: [FAC('400'), OSM(24306218), UMDIO],
    // PEPCO substation house: red brick with cast-stone stripes, no windows, steel doors, standing-seam metal gable
    // with louvred gable ends.
    wall: '#8f4433', trim: LIME, base: LIME,
    height: 6.6,
    windows: { type: 'none' },
    roof: { shape: 'gable', pitch: 45, ridge: 'long', overhang: 0.2, color: METAL },
    features: [
      { type: 'band', y: 1.6, height: 0.3, color: LIME },
      { type: 'band', y: 2.6, height: 0.3, color: LIME },
      { type: 'band', y: 3.6, height: 0.3, color: LIME },
      { type: 'band', y: 5.6, height: 1, color: LIME },
    ],
  },
  23891621: {
    name: 'Satellite Central Utilities Building (DTP-2)',
    sources: [OSM(23891621), UMDIO, AER],
    wall: '#9c4c38', trim: TRIM,
    height: 4.6,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.4, rooftopUnits: 2, color: '#a6a7a2' },
    notes: 'No photo; one-storey brick plant house assumed like DTP-1 (south-campus.js). Pentagon outline, so flat roof.',
  },
};
