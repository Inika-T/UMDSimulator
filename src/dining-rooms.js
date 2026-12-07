// UMD Dining station maps, viewed from the entry arrow. Facing into the room, left is +u.
const signs = { bg: '#394b49', fg: '#fff9e8', font: '700 70px Arial, sans-serif', w: 512 };
function station(R, u, v, name, color, width = 4) {
  R.counter(u, v, width, 1.25, color, '#eee7d6');
  R.box(width - 0.3, 0.07, 0.6, '#b2c4c2', u, 1.34, v + 0.1);
  for (const end of [-1, 1]) R.cyl(0.035, 0.33, '#555f60', u + end * (width / 2 - 0.22), 1.03, v + 0.1);
  for (let i = 0; i < 3; i++) R.box(0.68, 0.06, 0.45, ['#bf6f44', '#799550', '#e1bb72'][i], u + i - 1, 1.05, v);
  R.sign(name, u, 2.2, v - 0.55, 'N', width, 0.48, { ...signs, bg: color });
  R.spot(u, v - 1.45, 'Get a plate', null, 1.9, { role: 'food' });
}
function tables(R, positions) {
  for (const [u, v] of positions) {
    R.table(u, v, 2.2, 1.05);
    for (const side of [-0.65, 0.65]) R.chair(u + side, v - 0.9, 'S').chair(u + side, v + 0.9, 'N');
  }
}

// https://dining.umd.edu/sites/default/files/inline-images/Yahentamitsi_floor%20plan_fall%202022_v2_1.png
export const yahentamitsi = {
  key: 'y', name: 'Yahentamitsi Dining Hall', short: 'The Y', w: 46, d: 30, h: 5.8, entryU: -5,
  floor: '#c6b8a6', wall: '#f2eee7', base: '#654b38', ceiling: '#ece8df', questRole: 'food',
  welcome: 'Swipe in by the bakery. Mezza and Terp Table are to your left, breakfast and Joe’s Grill to your right.',
  heist: { guard: [-4.2, 4.6], station: [2.1, 6.5] },
  build(R) {
    const brick = '#944d38';
    R.box(11, 4.4, 0.14, brick, 4, 0, 0.1);
    R.sign('YAHENTAMITSI', 4, 3.0, 0.19, 'S', 6.3, 0.66, { ...signs, bg: brick });
    for (let u = -11; u < 9; u += 0.6) R.box(0.47, 0.14, 7.3, '#b18a60', u, 5.3, 3.7);
    for (const u of [-9, -7, -3]) {
      R.solid(0.35, 0.94, 1.35, '#596468', u, 4.2);
      R.box(0.27, 0.1, 0.34, '#273137', u, 0.94, 3.9);
    }
    R.counter(-1.5, 3.8, 2.6, 1.0);
    // The connecting aisle passes the bakery, dish return and salad bar between two dining wings.
    R.solid(13, R.h, 15, '#cfbdac', 0, 22.5);
    R.sign('DISH RETURN', 4.4, 2, 14.96, 'N', 3.1, 0.4, signs);
    station(R, 5.8, 3.2, 'MD BAKERY', '#a7674f', 4.4);
    station(R, -1.4, 14.2, 'SALAD BAR', '#55754d', 6.2);
    station(R, 12, 13, 'MEZZA', '#31558a', 4.6);
    R.box(2.8, 1.7, 1.5, '#355d88', 12, 0, 14.4).box(1.35, 0.7, 0.1, '#463c37', 12, 0.55, 13.59);
    station(R, 17.4, 21.5, 'SPROUTS 2.0', '#658152');
    station(R, 12.6, 24.5, 'TERP TABLE', brick);
    station(R, 8.7, 20.9, 'CHEF’S CORNER', '#955e40', 3.4);
    station(R, -15.4, 9.4, 'BREAKFAST', '#ac7647');
    station(R, -11.1, 20, 'WOKS', '#755142');
    station(R, -16.7, 28.3, 'JOE’S GRILL', '#833c33', 6);
    for (const u of [-19, -16.7, -14.4]) R.box(2.05, 1.13, 0.1, '#263943', u, 3.2, 29.8);
    for (const u of [-22.9, 22.9]) for (let v = 2; v < 29; v += 2.9) {
      R.box(0.12, 4.2, 2.84, '#a7c5cc', u, 0.7, v);
      R.box(0.17, 4.3, 0.08, '#414d52', u, 0.65, v - 1.42);
    }
    tables(R, [[18,5],[18,9],[18,13],[9,8],[-20,5],[-20,13],[-20,17],[-17,23]]);
    R.person(18.6, 9.9, 18, 9, 3, true);
    R.spot(18, 10.8, 'Sit down and eat', () => ({ title: 'The Y', text: 'You take a window seat overlooking campus.' }));
    R.counter(21.7, 16.5, 1, 3.2, '#596468');
    R.spot(20.1, 16.5, 'Fill a cup', () => ({ title: 'Drinks', text: 'You fill your cup.' }));
  },
};

// https://dining.umd.edu/table-tent/south-campus
export const southCampus = {
  key: 'south', name: 'South Campus Dining Hall', w: 34, d: 32, h: 4.4, entryU: -3,
  floor: '#d8caaf', wall: '#eee4d5', base: '#774438', questRole: 'food',
  build(R) {
    R.solid(7.5, R.h, 19, '#cfbeab', -1, 22.5);
    station(R, 9, 4.1, 'DESSERTS', '#995f46');
    station(R, 12.7, 10.2, 'DELI', '#846046');
    station(R, 7.3, 15, 'WAFFLES', '#946b43');
    station(R, 6.2, 21, 'GRILL WORKS', '#934b38');
    station(R, 6.8, 28.7, 'PIZZA & PASTA', '#956041');
    station(R, -10.8, 22, 'ROMA SALADS & PANINIS', '#697946', 5);
    station(R, -10.8, 29.5, 'MONGOLIAN GRILL', '#8c493a', 5);
    R.counter(8.4, 9.5, 2, 3.6, '#708155');
    R.sign('SALAD BAR', 8.4, 1.75, 7.7, 'N', 2.4, 0.4, signs);
    tables(R, [[-10,5],[-14,8],[-10,12],[-14,16],[13,18],[12.5,25]]);
    R.sign('PLATE RETURN', 10.2, 2.35, 31.9, 'N', 4, 0.5, signs);
  },
};

// https://dining.umd.edu/table-tent/251-north
export const north251 = {
  key: 'y251', name: '251 North', w: 30, d: 24, h: 4.3, entryU: -10.7,
  floor: '#d3c3a9', wall: '#f2eadd', base: '#5d6655', questRole: 'food',
  build(R) {
    station(R, -5.7, 4, '251 CHILLZ', '#6e5883', 3.8);
    R.wall(-1.8, 0, -1.8, 4.2);
    station(R, 9.2, 7, 'HARVEST GREENS', '#688251', 6.2);
    station(R, 1.4, 13, 'CIAO', '#975445');
    station(R, 9.7, 20.4, 'CHEF’S TABLE', '#816345', 6.8);
    station(R, -7.4, 22, 'WEST SIDE BURGERS', '#864b40', 4.7);
    station(R, -12, 22, 'PURPLE ZONE', '#675475', 3.3);
    R.sign('24 SHOP', 7.5, 2.5, 0.1, 'S', 3, 0.5, signs);
    tables(R, [[-10.7,8],[-10.7,12],[-6.4,15],[9.5,13],[6.7,16.4]]);
  },
};
