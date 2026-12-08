// UMD Dining station maps, viewed from the entry arrow. Facing into the room, left is +u.
const signs = { bg: '#394b49', fg: '#fff9e8', font: '700 70px Arial, sans-serif', w: 512 };
// the side of a counter the diners stand on: [du, dv, sign face]. v- is toward the entrance, u+ is to your left.
const SIDES = { 'v-': [0, -1, 'N'], 'v+': [0, 1, 'S'], 'u-': [-1, 0, 'W'], 'u+': [1, 0, 'E'] };
function station(R, u, v, name, color, width = 4, side = 'v-') {
  const [du, dv, face] = SIDES[side], across = dv !== 0; // across: the counter runs along u
  const [au, av] = across ? [1, 0] : [0, 1];
  R.counter(u, v, across ? width : 1.25, across ? 1.25 : width, color, '#eee7d6');
  R.box(across ? width - 0.3 : 0.6, 0.07, across ? 0.6 : width - 0.3, '#b2c4c2', u - du * 0.1, 1.34, v - dv * 0.1);
  for (const end of [-1, 1]) R.cyl(0.035, 0.33, '#555f60', u + au * end * (width / 2 - 0.22) - du * 0.1, 1.03, v + av * end * (width / 2 - 0.22) - dv * 0.1);
  const n = Math.max(3, Math.floor((width - 0.6) / 1.0));
  for (let i = 0; i < n; i++) {
    const o = i - (n - 1) / 2;
    R.box(across ? 0.68 : 0.45, 0.06, across ? 0.45 : 0.68, ['#bf6f44', '#799550', '#e1bb72'][i % 3], u + au * o, 1.05, v + av * o);
  }
  R.sign(name, u + du * 0.55, 2.2, v + dv * 0.55, face, Math.min(width, 6.5), 0.48, { ...signs, bg: color });
  R.spot(u + du * 1.45, v + dv * 1.45, 'Get a plate', null, 1.9, { role: 'food' });
}
function tables(R, positions, chair) {
  for (const [u, v] of positions) {
    R.table(u, v, 2.2, 1.05);
    for (const side of [-0.65, 0.65]) R.chair(u + side, v - 0.9, 'S', chair).chair(u + side, v + 0.9, 'N', chair);
  }
}
// a booth along the window: a table between two upholstered benches (teal, like the patterned booths in the photos)
function booth(R, u, v) {
  R.table(u, v, 1.3, 0.8, '#c9a46e');
  for (const s of [-1, 1]) R.solid(1.4, 0.45, 0.5, '#2f6f8a', u, v + s * 0.75).box(1.4, 0.7, 0.14, '#4f8f86', u, 0.45, v + s * 0.95);
}

// The newer UMD Dining floor plan, at 1.5x its first size so the hall feels as open as the real one.
// Plan pixels to metres: u = (801.5 - x) * 0.0365 * K, v = (1000 - y) * 0.0365 * K. Positions below are p(plan metres).
// Left wing: Sprouts, Gluten Free, Center Station, Chef's Corner, Mezza, Brew & Bubbles. Middle: MD Bakery, salad bar,
// dish return, restrooms, with the courtyard notch behind. Right wing: breakfast, Woks, Joe's Grill.
const K = 1.5, p = (x) => x * K;
export const yahentamitsi = {
  key: 'y', name: 'Yahentamitsi Dining Hall', short: 'The Y', w: 84, d: 47.25, h: 6.4, entryU: -12,
  floor: '#a9a49b', wall: '#f2eee7', base: '#654b38', ceiling: '#ece8df', questRole: 'food',
  welcome: 'Swipe in. The salad bar is straight ahead and MD Bakery is on your left, with Mezza, Center Station and Gluten Free beyond it. Breakfast, Woks and Joe’s Grill are to your right.',
  // the swipe checker just inside the door, the to-go station 6.3 m to their left and 1.9 m in (as in the old room)
  // the swipe checker stands behind the desk right of the door; the to-go station is 7.5 m off, to their left
  // and a little in (the same angle as in the old room, so their gaze still sweeps over it)
  heist: { guard: [-15, 2.4], station: [-7.8, 4.5] },
  build(R) {
    const brick = '#944d38', fill = '#e6e0d6', red = '#c8323a';
    // remember what is solid and where the counters are, so the tables can fill the open floor afterwards
    const taken = [], spots = [R.exit], block = R.block, spot = R.spot;
    R.block = (a, b, c, d) => { taken.push([Math.min(a, c), Math.min(b, d), Math.max(a, c), Math.max(b, d)]); return block(a, b, c, d); };
    R.spot = (...a) => { const s = spot(...a); spots.push(s); return s; };
    const solidRect = (u0, v0, u1, v1, hex = fill, top = R.h) => R.solid(u1 - u0, top, v1 - v0, hex, (u0 + u1) / 2, (v0 + v1) / 2);
    const planRect = (u0, v0, u1, v1, hex) => solidRect(p(u0), p(v0), p(u1), p(v1), hex);

    // ---- the outline: whatever is outside the plan's walls (kitchens, the courtyard notch) is filled in
    planRect(23.6, 15.3, 28, 31.5);       // behind Sprouts
    planRect(19.95, 18.5, 23.6, 31.5);
    planRect(14.2, 22.1, 19.95, 31.5);    // behind Center Station
    planRect(11.2, 22.1, 14.2, 31.5);
    R.partition(p(14.2), p(22.1), p(11.2), p(18.4), fill); // its angled corner
    planRect(5.27, 18.4, 11.2, 31.5);     // behind Chef's Corner
    planRect(-8.7, 9.4, 5.27, 31.5);      // the courtyard notch, behind the salad bar
    planRect(-11, 13.1, -8.7, 31.5);
    planRect(-14, 13.1, -11, 24);         // behind Woks
    planRect(-23.5, 29.2, -16.7, 31.5, red); // Joe's kitchen
    for (const [u, v0, v1] of [[R.w / 2 - 0.06, 0, p(15.3)], [-R.w / 2 + 0.06, 0, R.d]]) for (let v = v0 + 1.6; v < v1 - 1; v += 2.9) {
      R.box(0.12, R.h - 1.6, 2.84, '#a7c5cc', u, 0.7, v).box(0.17, R.h - 1.5, 0.08, '#414d52', u, 0.65, v - 1.42);
    }

    // ---- entrance: swipe stands either side of the door, the swipe desk and its checker on the right,
    // the name on brick over the salad bar. The heist quest's checker takes this one's place (game.js).
    R.counter(-15, 3.4, 2.2, 0.8, '#596468', '#e9e3d7').box(0.3, 0.12, 0.22, '#273137', -14.5, 1.05, 3.3).box(0.32, 0.22, 0.04, '#9fd0e0', -15.5, 1.05, 3.2);
    R.checker = R.person(-15, 2.4, -15, 10, { shirt: '#1c1c1c', trim: '#e21833', pants: '#2b3442', skin: '#9a6345', hair: '#1d1611' });
    for (const u of [-10.9, -13.1]) R.solid(0.35, 0.94, 0.5, '#596468', u, 2.4).box(0.27, 0.1, 0.34, '#273137', u, 0.94, 2.4);
    R.box(18.9, 5, 0.12, brick, p(-1.7), 0, p(9.4) - 0.08);
    R.sign('YAHENTAMITSI', p(-1.7), 4.0, p(9.4) - 0.15, 'N', 8, 0.84, { ...signs, bg: brick });

    // ---- stations, where the plan puts them
    station(R, p(2.7), 1.4, 'MD BAKERY', '#a7674f', 7.8, 'v+');
    station(R, p(-3), p(9.4) - 0.7, 'SALAD BAR', '#55754d', 11.7);
    station(R, p(7.8), p(16.6), 'CHEF’S CORNER', '#955e40', 4.7);
    station(R, p(16.9), p(20.2), 'CENTER STATION', '#8a5a3c', 6.5);
    station(R, p(23.6) - 0.9, p(16), 'SPROUTS 2.0', '#658152', 6, 'u-');
    station(R, p(23.6) - 0.9, p(11), 'GLUTEN FREE', '#3e7d86', 5, 'u-');
    station(R, p(21.3) - 0.63, p(4.75), 'BREW & BUBBLES', '#6e4a82', 3.4, 'u-');
    station(R, p(-15.6), p(19.5), 'WOKS', '#755142', 9, 'u-');
    station(R, p(-20.1), p(27.6), 'JOE’S GRILL', '#833c33', 8.4);
    R.solid(p(24.3) - p(23.6), R.h, p(15.3) - p(9.05), fill, (p(23.6) + p(24.3)) / 2, (p(9.05) + p(15.3)) / 2); // behind Gluten Free
    planRect(21.3, 1.9, 24.3, 7.6, '#5a3f6a');                                                         // the Brew & Bubbles kiosk
    // Mezza: the pizza oven in its blue subway-tile wall, between two serving counters
    const mu = p(13.3), mv = p(8.3);
    station(R, mu, mv - 2.6, 'MEZZA', '#2f4fb5', 5.7);
    station(R, mu, mv + 2.6, 'MEZZA', '#2f4fb5', 5.7, 'v+');
    R.solid(4, 3.6, 1.0, '#2f4fb5', mu, mv);
    for (let y = 0.35; y < 3.6; y += 0.35) R.box(4.02, 0.02, 1.02, '#26419a', mu, y, mv);
    for (const s of [-1, 1]) R.box(1.3, 1.0, 0.1, '#f4f3ef', mu, 0.9, mv + s * 0.53).box(0.7, 0.4, 0.05, '#1b1b1b', mu, 1.15, mv + s * 0.6).box(0.8, 0.5, 0.12, '#9aa4a6', mu, 2.1, mv + s * 0.55);
    for (const s of [-1, 1]) R.counter(mu + s * 2.55, mv, 0.6, 3.95, '#2f4fb5');
    // Breakfast: the grill counter in front of its kitchen, the bracket wall behind it, cereals and milks on the far side
    const b0 = p(-22.4), b1 = p(-16.85), bw = p(7.12); // the wall's ends and line
    station(R, (b0 + b1) / 2, bw - 3.1, 'BREAKFAST GRILL', '#ac7647', b1 - b0 - 0.6);
    solidRect(b0, bw - 0.15, b1, bw + 0.15);
    for (const u of [b0, b1]) R.solid(0.25, R.h, 0.9, fill, u, bw + 0.6).solid(0.2, 2.4, 2.2, fill, u + Math.sign(b1 - u || 1) * 0.15, bw - 1.35);
    station(R, p(-18.1), bw + 0.78, 'CEREALS', '#7c8a95', 3, 'v+');
    station(R, p(-21.3), bw + 0.78, 'MILKS', '#5f7f9a', 2.6, 'v+');
    // Joe's Grill: the sports-bar corner, red walls, TVs and red pendants over the counter
    R.box(p(23.5) - p(11), R.h, 0.06, red, p(-16.7 - 1.15), 0, R.d - 0.06);
    R.box(R.w / 2 - p(23.5), R.h, 0.06, red, (-R.w / 2 + p(-23.5)) / 2, 0, R.d - 0.06);
    for (const u of [-37, -40, -18.4, -22.6]) R.box(1.9, 1.07, 0.08, '#14181c', u, 2.6, R.d - 0.12);
    for (let u = p(-20.1) - 3.6; u <= p(-20.1) + 3.7; u += 1.2) R.box(0.02, R.h - 4.5, 0.02, '#2a2a2a', u, 4.5, p(27.6)).cyl(0.18, 0.22, red, u, 4.28, p(27.6), 10);

    // ---- drinks, dish return, restrooms, and the bracket wall on the right-hand side
    const drinks = (u, v, len, side) => {
      const [du, dv] = SIDES[side], across = dv !== 0;
      R.counter(u, v, across ? len : 0.9, across ? 0.9 : len, '#596468');
      for (let o = -len / 2 + 0.45; o < len / 2 - 0.2; o += 0.8) R.box(0.4, 0.6, 0.4, '#2b3033', u - du * 0.2 + (across ? o : 0), 1.05, v - dv * 0.2 + (across ? 0 : o));
      R.spot(u + du * 1.4, v + dv * 1.4, 'Fill a cup', () => ({ title: 'Drinks', text: 'You fill your cup.' }));
    };
    solidRect(p(-14), p(7.3), p(-8.7), p(13.1), '#d9d3c8');                         // restrooms
    for (const u of [p(-9.6), p(-13.1)]) R.box(1.0, 2.2, 0.06, '#5d6a70', u, 0, p(7.3) - 0.04);
    R.sign('RESTROOMS', p(-11.35), 2.7, p(7.3) - 0.06, 'N', 2.6, 0.4, signs);
    R.box(0.5, 0.9, 0.3, '#c9ccd0', p(-11.35), 0, p(7.3) - 0.18);
    solidRect(p(-22.3) - 0.15, p(14.24), p(-22.3) + 0.15, p(24.1));                // the bracket wall by the right drinks
    for (const v of [p(14.24), p(24.1)]) R.solid(0.8, R.h, 0.25, fill, p(-22.3) - 0.5, v);
    drinks(p(8.4) - 0.45, p(8.6), 3.4, 'u+'); drinks(p(-14) - 0.45, p(10.2), 6.5, 'u-'); drinks(p(-22.3) - 0.6, p(16), 3.9, 'u-');
    planRect(3.3, 7.3, 5.4, 9.4);                                                   // the dish room
    R.box(0.08, 0.5, 1.8, '#1d2225', p(5.4) + 0.02, 1.05, p(8.35)).box(0.5, 0.06, 1.9, '#9aa4a6', p(5.4) + 0.2, 1.0, p(8.35));
    R.sign('DISH RETURN', p(5.4) + 0.06, 2.1, p(8.35), 'E', 2, 0.4, signs);

    // ---- the Piscataway art: trade-route map by the entrance, the shad legend by the dish return, wrapped columns
    const mapU = -37.6;
    R.box(5.2, 2.6, 0.06, '#e7dcc4', mapU, 1.1, 0.05).box(5.2, 0.1, 0.05, '#2f6f7e', mapU, 1.7, 0.09).box(3.4, 0.08, 0.05, '#2f6f7e', mapU + 0.8, 2.5, 0.09);
    for (let i = 0; i < 7; i++) R.box(0.16, 0.16, 0.05, '#b5482f', mapU - 2.1 + i * 0.7, 1.5 + (i % 3) * 0.5, 0.1);
    R.sign('PISCATAWAY TRADE ROUTES', mapU, 3.95, 0.1, 'S', 5.2, 0.42, signs);
    const shU = p(5.27), shV = p(13);
    R.box(0.06, 2.6, 5.6, '#dfe9e6', shU + 0.06, 1.1, shV);
    for (let i = 0; i < 6; i++) {
      const y = 1.6 + (i % 2) * 0.9 + (i % 3) * 0.2;
      R.box(0.05, 0.28, 0.9, ['#4f8ea0', '#2f6f7e', '#8fb7bd'][i % 3], shU + 0.11, y, shV - 2.2 + i * 0.9).box(0.05, 0.2, 0.2, '#b5482f', shU + 0.12, y + 0.04, shV - 2.6 + i * 0.9);
    }
    R.sign('THE LEGEND OF THE SHAD', shU + 0.11, 3.95, shV, 'E', 5.6, 0.42, signs);
    for (const [u, v] of [[15.9, 12.85], [10.5, 12.85], [15.9, 1.9], [10.5, 1.9], [-5.9, 1.9], [-11.4, 1.9], [-16.8, 1.9], [-22.3, 1.9]].map(([u, v]) => [p(u), p(v)])) {
      R.cyl(0.4, R.h, '#efe9dc', u, 0, v, 12).block(u - 0.4, v - 0.4, u + 0.4, v + 0.4);
      R.cyl(0.41, 1.3, '#2f6f7e', u, 1.2, v, 12).cyl(0.415, 0.12, '#b5482f', u, 1.78, v, 12);
    }

    // ---- cooks behind the counters
    R.person(mu, mv - 1.5, mu, 0, 4); R.person(p(16.9), p(20.2) + 1.4, p(16.9), 0, 5); R.person(p(-20.1), p(27.6) + 1.4, p(-20.1), 0, 0);
    R.person(p(-15.6) + 1.3, p(19.5), -40, p(19.5), 2); R.person((b0 + b1) / 2, bw - 1.4, (b0 + b1) / 2, 0, 3);
    R.person(p(7.8), p(16.6) + 1.3, p(7.8), 0, 1); R.person(p(2.7), 0.4, p(2.7), 3, 1);

    // ---- seating: booths along the left glass, a stool counter on the right glass, then tables wherever the floor is open
    const lamps = [];
    for (let v = 1.6; v < p(15.3) - 1.2; v += 2.5) { booth(R, R.w / 2 - 1.8, v); lamps.push([R.w / 2 - 1.8, v]); }
    R.spot(R.w / 2 - 3.4, 6.6, 'Sit down and eat', () => ({ title: 'The Y', text: 'You slide into a booth by the window.' }));
    R.person(R.w / 2 - 2.1, 7.35, R.w / 2 - 2.1, 6.6, 2, true); R.person(R.w / 2 - 1.5, 10.35, R.w / 2 - 1.5, 11.1, 5, true);
    const cu = -R.w / 2 + 0.6;
    R.box(0.55, 0.06, 15, '#a77c55', cu, 1.02, 12).block(cu - 0.3, 4.5, cu + 1.15, 19.5);
    for (let v = 5.1; v < 19.5; v += 1.1) R.cyl(0.19, 0.05, '#2b3033', cu + 0.75, 0.72, v, 10).cyl(0.035, 0.72, '#70777a', cu + 0.75, 0, v, 6);
    R.person(cu + 0.75, 8.4, cu - 1, 8.4, 3, true); R.person(cu + 0.75, 14, cu - 1, 14, 0, true);
    const open = (u0, v0, u1, v1) => u0 > -R.w / 2 + 0.6 && u1 < R.w / 2 - 0.6 && v0 > 0.6 && v1 < R.d - 0.6
      && !taken.some(([a, b, c, d]) => u1 > a && u0 < c && v1 > b && v0 < d);
    const entryHall = (u, v) => u > -21.5 && u < -4 && v < p(9.4) + 1;
    const nearAngle = (u, v) => { // within reach of the angled wall behind Center Station
      const [au, av, bu, bv] = [p(14.2), p(22.1), p(11.2), p(18.4)], du = bu - au, dv = bv - av;
      const t = Math.max(0, Math.min(1, ((u - au) * du + (v - av) * dv) / (du * du + dv * dv)));
      return Math.hypot(u - au - t * du, v - av - t * dv) < 2.6;
    };
    const joes = (u, v) => u < p(-14) && v > p(22);
    let n = 0;
    for (let u = -40; u <= 40; u += 4.2) for (let v = 3; v < R.d - 2; v += 3.8) {
      if (entryHall(u, v) || nearAngle(u, v) || spots.some((s) => Math.hypot(s.u - u, s.v - v) < 3.3) || !open(u - 2, v - 2, u + 2, v + 2)) continue;
      tables(R, [[u, v]], joes(u, v) ? red : '#26292c'); lamps.push([u, v]);
      if (n++ % 3 === 0) R.person(u + 0.65, v + 0.9, u, v, n, true);
      if (n % 4 === 1) R.person(u - 0.65, v - 0.9, u, v, n + 2, true);
    }
    for (const [u, v] of lamps) R.box(0.02, R.h - 4.3, 0.02, '#3a3f42', u, 4.3, v).cyl(0.22, 0.26, '#f3d9a0', u, 4.04, v, 10);
    R.block = block; R.spot = spot;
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
