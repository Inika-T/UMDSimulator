// Building specs for the off-campus zone: named apartment complexes near campus that are outside the campus inventory
// (Parkside, The Courtyards, Mosaic at Metro, The Six, Monument Village, Attick Towers, Towers at University Town Center).
// Several are 'far' buildings (drawn in far chunks); specs apply to them like any other. Format: docs/buildings/SPEC.md
// Round 3: heights and colours from aerials and the photos listed in docs/buildings/r3/dossiers/.

// The Courtyards at College Park (8000 Boteler Ln, 2000, 4 storeys): beige siding, white trim, dark hipped shingle roofs.
const courtyard = (id, name, o = {}) => ({
  name,
  sources: [
    `https://www.openstreetmap.org/way/${id}`,
    'Esri World Imagery z19 (hipped dark roofs with gabled bays)',
    'https://www.cbgbuildingcompany.com/projects/mosaic-at-metro/ (comparable 2000s siding palette; no Courtyards ground photo found)',
  ],
  wall: '#d6c7a4', trim: '#f1ece0', roofColor: '#46494d', base: '#8c6b52',
  height: o.h || 11.8,
  windows: { type: 'georgian', floors: o.f || 4, floorHeight: o.fh || 2.95, width: 1.2, spacing: 3.3, frame: '#f1ece0' },
  roof: { shape: 'hip', pitch: o.p || 22, overhang: 0.5, color: '#46494d' },
  notes: o.n || 'Four storeys under a hipped dark shingle roof (OSM 16.3 m total = 11.8 m eave + roof). No ground photo found; wall colour is a guess.',
});

export default {
  227830301: {
    name: 'Parkside at College Park',
    sources: [
      'https://www.openstreetmap.org/way/227830301',
      'Esri World Imagery z19 (Y plan, brick and white panel south faces, flat roof)',
      'https://amberstudent.com/places/parkside-college-park-2411271100105 (built 1984 as the Berkley Apartments, condo 2004)',
    ],
    wall: '#b98064', trim: '#ece7dc', roofColor: '#7a7460', base: '#8a5a45',
    height: 23.2,
    windows: { type: 'georgian', floors: 6, floorHeight: 3.85, width: 1.5, spacing: 3.4, frame: '#ece7dc' },
    roof: { shape: 'flat', parapet: 0.6, rooftopUnits: 3, color: '#7a7460' },
    notes: 'Y-shaped three-wing slab (OSM outline matches the aerial). Brick with white panel bays on the south faces; no exterior ground photo found.',
  },
  235770846: courtyard(235770846, 'Courtyard 100'),
  235770843: courtyard(235770843, 'Courtyard 200'),
  235770851: courtyard(235770851, 'Courtyard 300'),
  235770841: courtyard(235770841, 'Courtyard 400'),
  235770852: courtyard(235770852, 'Courtyard 500'),
  235770848: courtyard(235770848, 'Courtyard 600'),
  235770855: courtyard(235770855, 'Courtyard 700'),
  235770844: courtyard(235770844, 'Courtyard Clubhouse', {
    h: 7.8, f: 2, fh: 3.6, p: 20,
    n: 'Clubhouse: OSM 13.1 m total, drawn as two tall storeys under a hip roof.',
  }),
  246733766: {
    name: 'Mosaic at Metro Apartments',
    sources: [
      'https://www.openstreetmap.org/way/246733766',
      'https://www.cbgbuildingcompany.com/projects/mosaic-at-metro/ (courtyard photo: brick, cream stucco bays, 4 to 5 storeys, hipped roofs)',
      'https://rebusinessonline.com/?p=70051 (264 units, seven 4/5-storey buildings with a precast garage)',
    ],
    wall: '#9b4d3c', trim: '#ece2c6', roofColor: '#4b4e52', base: '#7a3e30',
    height: 13.4,
    windows: { type: 'georgian', floors: 4, floorHeight: 3.3, width: 1.4, spacing: 3.1, frame: '#f1ead4' },
    roof: { shape: 'hip', pitch: 16, overhang: 0.5, color: '#4b4e52' },
    notes: 'Complex multi-wing outline (OSM matches the aerial). Brick with cream stucco upper bays, dark hipped shingle roofs; the central garage deck is flat grey and is not drawn separately.',
  },
  746394054: {
    name: 'The Six Apartments',
    sources: [
      'https://www.openstreetmap.org/way/746394054',
      'https://www.cbgbuildingcompany.com/projects/the-six/ (photo from America Blvd; wraps a five-storey precast garage)',
      'https://www.bctdesigngroup.com/wp-content/uploads/2024/11/The-Six-University-Town-Center-2-1024x683.jpg',
    ],
    wall: '#a8543a', trim: '#9ea3a6', roofColor: '#d9d8d2', base: '#3b3d40',
    height: 25.5,
    windows: { type: 'ribbon', floors: 7, floorHeight: 3.6, width: 1.6, spacing: 3.0, frame: '#2e3135' },
    roof: { shape: 'flat', parapet: 0.8, color: '#d9d8d2' },
    features: [{ type: 'band', y: 14.4, height: 0.5, color: '#9ea3a6' }],
    notes: '7 storeys: red brick lower storeys, grey fibre-cement panels above, charcoal ground floor with glazing and murals, white membrane roof. Outline wraps the garage (1495231798).',
  },
  1495231798: {
    name: 'The Six garage',
    sources: [
      'https://www.cbgbuildingcompany.com/projects/the-six/ (five-storey 276-space precast garage inside the wrap)',
      'Esri World Imagery z19 (pale concrete deck)',
    ],
    wall: '#b9b7b0', trim: '#cfcdc6', roofColor: '#c4c2bb',
    height: 15.5,
    windows: { type: 'garage', floors: 5, floorHeight: 3.1 },
    roof: { shape: 'flat', parapet: 0.9, color: '#c4c2bb' },
    notes: 'OSM tags this ring as 7-level apartments at 27.4 m; the CBG page says the core is a five-storey garage, so it is drawn as one (about 15.5 m).',
  },
  1495231797: {
    name: 'The Six pool terrace',
    sources: [
      'https://www.cbgbuildingcompany.com/projects/the-six/ (rooftop pool terrace)',
      'Esri World Imagery z19',
    ],
    wall: '#b9b7b0', trim: '#cfcdc6', roofColor: '#c4c2bb',
    height: 16.5,
    windows: { type: 'none' },
    roof: { shape: 'flat', parapet: 0.9, color: '#c4c2bb' },
    notes: 'Small block under the pool terrace beside the garage (OSM 7 levels, 27.4 m looks wrong). Low confidence.',
  },
  495571846: {
    name: 'Monument Village',
    sources: [
      'https://www.openstreetmap.org/way/495571846',
      'https://www.multihousingnews.com/wp-content/uploads/sites/57/2016/09/Monument-Village-College-Park-Md..jpg (Baltimore Ave facade: 5 storeys, red brick, tan and white panels)',
      'https://www.foulgerpratt.com/wp-content/uploads/2023/05/MonumentVillage_Ext_Amenities_pool2_May2017-scaled.jpg (courtyard siding)',
    ],
    wall: '#9c473a', trim: '#e8e4da', roofColor: '#5c6066', base: '#6f3a30',
    height: 19.2,
    windows: { type: 'georgian', floors: 5, floorHeight: 3.8, width: 1.5, spacing: 3.0, frame: '#f1efe8' },
    roof: { shape: 'flat', parapet: 0.9, color: '#5c6066' },
    features: [{ type: 'band', y: 18.6, height: 0.6, color: '#f1efe8' }],
    notes: 'Five storeys (235 units, 2016): red brick street faces with tan and white panel bays, white cornice, flat roof. OSM flags the location as approximate.',
  },
  224818358: {
    name: 'Attick Towers',
    sources: [
      'https://www.openstreetmap.org/way/224818358',
      'https://dbknews.com/wp-content/uploads/2023/10/101523_attick.towers_GL-4.jpg',
      'https://streetcarsuburbs.news/wp-content/uploads/2025/01/ATTIC-TOWERS-1-scaled-1-1200x900.jpg',
    ],
    wall: '#cbb68a', trim: '#f2efe8', roofColor: '#4d4f52', base: '#a8946c',
    height: 29.6,
    windows: { type: 'georgian', floors: 8, floorHeight: 3.7, width: 1.1, spacing: 2.9, frame: '#5a4636' },
    roof: { shape: 'flat', parapet: 0.8, color: '#4d4f52' },
    features: [
      { type: 'entrance', edge: 'S', at: 0.3, width: 4.5, height: 3.2, canopy: true, color: '#f2efe8' },
      { type: 'sign', edge: 'S', at: 0.3, text: 'ATTICK TOWERS', y: 3.6, width: 7 },
    ],
    notes: 'Buff brick, brown windows, white entrance canopy with lettering (photos). Eight storeys (1971, 108 units). Which edge the door is on is a guess.',
  },
  184499881: {
    name: 'Towers at University Town Center',
    sources: [
      'https://www.openstreetmap.org/way/184499881',
      'https://www.universityliving.com/united-states/hyattsville/property/vie-towers (lobby photo shows buff brick and large glass; 16 storeys)',
    ],
    wall: '#cbb88f', trim: '#e9e3d2', roofColor: '#9a9488', base: '#8d7b59',
    height: 59.5,
    windows: { type: 'georgian', floors: 16, floorHeight: 3.7, width: 1.4, spacing: 2.8, frame: '#4c4d50' },
    roof: { shape: 'flat', parapet: 1.0, rooftopUnits: 4, color: '#9a9488' },
    notes: 'Stepped slab tower, 16 storeys, buff brick (interior photo of the lobby window, tan roofs in the aerial). No exterior ground photo found; window pattern is a guess.',
  },
};
