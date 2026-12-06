// The rooms you can walk into (built by src/interiors.js). One floor each, laid out from photos and public floor
// plans, simplified to what a quest needs. Room coordinates: u across (west to east, 0 in the middle), v in from the
// entrance wall (0 at the door), metres.
//
// A spot is something to press E at. `role` hands it to the game's quest logic for that building (game.js visitPlace):
// 'advisor', 'bookstore', 'dairy', 'food', 'meeting', 'laundry', 'bed'. `use` is the line you get when no quest wants it.
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const say = (title, lines) => () => ({ title, text: pick(lines) });

// ---------------------------------------------------------------- Edward St. John Learning and Teaching Center
// The lobby with its wide "learning stairs", and one glass-walled TERP classroom/study room with a round table.
const esj = {
  key: 'esj', name: 'Edward St. John Learning and Teaching Center', short: 'ESJ', w: 24, d: 16, h: 4.6,
  floor: '#ddd6c8', wall: '#f6f3ee', base: '#b01f2e', ceiling: '#fbfaf7',
  welcome: 'The lobby is packed between classes. Your group booked the study room on the right.',
  build(R) {
    const { w, d } = R;
    // the learning stairs: broad wooden steps you can sit on, against the back wall on the left
    for (let i = 0; i < 5; i++) R.box(9, 0.42 * (i + 1), 0.9, i % 2 ? '#b58a55' : '#c29863', -6.5, 0, d - 0.45 - i * 0.9);
    R.block(-11, d - 4.5, -2, d);
    for (const [u, v, i] of [[-8.5, d - 4.9, 1], [-5.2, d - 4.9, 4]]) R.person(u, v, u, 0, i, true);
    R.sign('EDWARD ST. JOHN', -6.5, 3.6, d - 0.02, 'N', 6.5, 0.6, { bg: '#f1eee8', fg: '#b01f2e' });
    R.spot(-6.5, d - 5.4, 'Sit on the learning stairs', say('The learning stairs', ['You sit on the big wooden steps and pretend to read. Everybody here is pretending to read.', 'Someone is giving a club pitch from the bottom step. You clap out of solidarity.']), 2.6);
    // info desk and the room-schedule screen
    R.counter(-8, 4.2, 3.2, 0.9, '#8a2a2a', '#f1eee8');
    R.person(-8, 5.1, -8, 0, 2);
    R.spot(-8, 3.2, 'Ask at the info desk', say('ESJ info desk', ['"Room 0202? Down the stairs, past the other stairs, then more stairs."', '"The 400-seat lecture hall is that way. So is everybody else."']), 2.2);
    R.box(1.6, 1.0, 0.08, '#1c2530', 3.4, 1.5, 0.06).box(1.5, 0.9, 0.02, '#3f6d94', 3.4, 1.55, 0.11);
    R.spot(3.4, 1.2, 'Check the room schedule', say('Room schedule', ['Every room is booked until 9 PM. Except yours. For once.', 'CMSC131 lecture: 300 seats, 340 students. Classic.']), 1.8);
    // benches and plants
    for (const u of [-3, 1.5]) { R.solid(2.2, 0.45, 0.6, '#6f7780', u, 7.5); }
    R.plant(-11, 1).plant(4.5, d - 1).plant(-1.4, d - 1);
    // the study room: glass front, door gap, a round table, a whiteboard and your group
    const u0 = 6, v0 = 5;
    R.glassWall(u0, v0, u0, 8.6).glassWall(u0, 10.4, u0, d);
    R.wall(u0, v0, w / 2, v0, '#e7e2d8');
    R.sign('TERP ROOM 1224', u0 - 0.02, 2.6, 9.5, 'W', 1.7, 0.32, { bg: '#b01f2e', fg: '#ffffff', font: '700 80px Arial, sans-serif' });
    const tu = 9.2, tv = 10.8;
    R.cyl(1.25, 0.06, '#c9a678', tu, 0.72, tv, 20).cyl(0.12, 0.72, '#4a4f55', tu, 0, tv).block(tu - 1.1, tv - 1.1, tu + 1.1, tv + 1.1);
    R.chair(tu, tv - 1.7, 'S').chair(tu, tv + 1.7, 'N').chair(tu + 1.7, tv, 'W').chair(tu - 1.7, tv, 'E');
    R.person(tu, tv + 1.7, tu, tv, 0, true); R.person(tu + 1.7, tv, tu, tv, 3, true); R.person(tu, tv - 1.7, tu, tv, 5, true);
    R.box(0.06, 1.3, 3.2, '#fbfbf8', w / 2 - 0.04, 1.0, tv).box(0.08, 1.4, 3.3, '#8a8f95', w / 2 - 0.02, 0.95, tv);
    R.box(0.9, 0.5, 0.03, '#20262c', tu - 0.2, 0.78, tv + 0.1, 0.4); // somebody's laptop
    R.spot(tu - 1.7, tv, 'Join your group project meeting', say('Group project', ['One person made the slides. One person "will look at it tonight". You are the third person.', 'You split the work four ways. You will do three of them.']), 2.4, { role: 'meeting' });
  },
};

// ---------------------------------------------------------------- Adele H. Stamp Student Union
// The ground floor in miniature: the lobby and information desk, the food court on the west side with the Maryland
// Dairy at the back of it, the University Book Center on the east side, and the advising office behind it.
const stamp = {
  key: 'stamp', name: 'Adele H. Stamp Student Union', short: 'Stamp', w: 32, d: 22, h: 5,
  floor: '#d9cfbd', wall: '#f4efe6', base: '#7a2a22', ceiling: '#faf8f3',
  welcome: 'Food court on your left, the Maryland Dairy behind it, the bookstore on your right and advising at the back.',
  build(R) {
    const { w, d } = R, W = -w / 2, E = w / 2;
    // ---- lobby: information desk, a club table, couches
    R.sign('ADELE H. STAMP STUDENT UNION', 0, 4.1, d - 0.02, 'N', 9, 0.6, { bg: '#f4efe6', fg: '#7a2a22' });
    R.counter(0, 8.2, 3.6, 1.0, '#7a2a22', '#f4efe6');
    R.sign('INFORMATION', 0, 0.62, 7.66, 'N', 2.4, 0.3, { bg: '#7a2a22', fg: '#ffffff', font: '700 80px Arial, sans-serif' });
    R.person(0, 9.2, 0, 0, 1);
    R.spot(0, 7.0, 'Ask at the information desk', say('Stamp information desk', ['"Bookstore is to your right, food is to your left, and no, we do not know where your class is."', 'You pick up a campus map. It is the same map as the one in the game.', '"The Hoff Theater? Down the hall. The movie is free. The popcorn is not."']), 2);
    R.table(-2.6, 14.5, 1.8, 0.8, '#e9e3d7').box(1.8, 0.7, 0.03, '#e21833', -2.6, 0.04, 14.1);
    R.person(-2.6, 15.4, -2.6, 0, 4);
    R.spot(-2.6, 13.4, 'Stop at the club table', say('Club tabling', ['"Do you like free pizza and a mailing list you can never leave?" You sign up.', 'The juggling club gives you a sticker. You now own a sticker.', 'You take a flyer to be polite. It is for a club that meets at 8 AM.']), 2);
    for (const [u, v] of [[3.5, 15], [3.5, 17.6]]) { R.solid(2.4, 0.42, 0.9, '#51586a', u, v); R.box(2.4, 0.5, 0.2, '#454c5c', u, 0.42, v + 0.35); }
    R.plant(-1.2, d - 0.9).plant(1.2, d - 0.9).plant(W + 0.8, 1).plant(E - 0.8, 1);

    // ---- food court (west): three counters on the west wall, tables in front
    const fc = W + 1.8;
    R.rug(W + 5.2, 7, 10, 13.6, '#cfc4ae');
    for (const [v, name, hex] of [[3.2, 'PIZZA', '#b8402a'], [7.4, 'NOODLES', '#2f6b4a'], [11.6, 'GRILL', '#33475e']]) {
      R.counter(fc, v, 1.2, 3.4, '#8a8f95', '#e9e3d7');
      R.box(0.12, 0.8, 3.4, hex, W + 0.07, 2.9, v);
      R.sign(name, W + 0.15, 3.3, v, 'E', 2.6, 0.5, { bg: hex, fg: '#ffffff', font: '700 90px Arial, sans-serif' });
    }
    R.person(W + 0.6, 7.4, 0, 7.4, 2); R.person(W + 0.6, 3.2, 0, 3.2, 5);
    R.spot(W + 3.2, 7.4, 'Grab food at the food court', null, 3.4, { role: 'food' });
    for (const [u, v] of [[W + 5, 3.2], [W + 8.2, 4.4], [W + 5, 8.2], [W + 8.4, 9.6], [W + 5.4, 12.4]]) {
      R.table(u, v, 1.1, 1.1, '#c9a678').chair(u, v - 1.0, 'S').chair(u, v + 1.0, 'N').chair(u - 1.0, v, 'E').chair(u + 1.0, v, 'W');
    }
    R.person(W + 5, 4.2, W + 5, 3.2, 0, true); R.person(W + 9.2, 4.4, W + 8.2, 4.4, 3, true); R.person(W + 8.4, 8.6, W + 8.4, 9.6, 5, true);

    // ---- Maryland Dairy (north-west corner at the back): the ice cream counter
    R.wall(W, 14.4, W + 4.2, 14.4, '#f7e9c8', 0.2, 1.1);
    R.counter(W + 4.2, d - 3.2, 4.6, 1.0, '#f7e9c8', '#ffffff');
    R.box(4.4, 0.5, 0.7, '#cfe6ee', W + 4.2, 1.05, d - 3.2); // the glass over the tubs
    for (let i = 0; i < 6; i++) R.box(0.5, 0.06, 0.5, ['#f6e3c0', '#7a4a2a', '#f4a6b8', '#bfe0b0', '#e21833', '#ffd200'][i], W + 2.4 + i * 0.72, 1.0, d - 3.2);
    R.box(8.2, 0.9, 0.1, '#e21833', W + 4.2, 3.0, d - 0.06);
    R.sign('MARYLAND DAIRY', W + 4.2, 3.45, d - 0.13, 'N', 6.4, 0.6, { bg: '#e21833', fg: '#ffffff', font: '700 84px Georgia, serif' });
    R.person(W + 4.2, d - 2.0, W + 4.2, 0, 4);
    R.spot(W + 4.2, d - 4.6, 'Order at the Maryland Dairy', say('Maryland Dairy', ['One scoop of Fear the Turtle. It is gone before you reach the door.', 'You try a sample of every flavour. The student behind the counter has seen this before.', 'Made on campus since 1924. You can taste the history. The history tastes like vanilla.']), 2.6, { role: 'dairy' });

    // ---- University Book Center (east): shelves, the register, the cap-and-gown rack
    const bu = 6.5; // the bookstore's west wall
    R.wall(bu, 0, bu, 4.0, '#e9e3d7').wall(bu, 7.0, bu, 12.4, '#e9e3d7').wall(bu, 12.4, E, 12.4, '#e9e3d7');
    R.box(0.3, 0.9, 3.0, '#7a2a22', bu, 3.2, 5.5);
    R.sign('UNIVERSITY BOOK CENTER', bu - 0.16, 3.65, 5.5, 'W', 2.9, 0.42, { bg: '#7a2a22', fg: '#ffffff', font: '700 70px Arial, sans-serif' });
    const BOOKS = ['#7d1b1b', '#2d4a6a', '#3f5e3a', '#c9a64a', '#5a3f6a', '#a5523a'];
    for (const u of [9.2, 11.8]) {
      R.solid(0.6, 2.0, 5.4, '#7b5a3c', u, 4.2);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) R.box(0.66, 0.34, 0.5, BOOKS[(i * 3 + j) % BOOKS.length], u, 0.25 + i * 0.46, 1.75 + j * 0.61);
    }
    // Terps gear along the east wall
    for (let i = 0; i < 6; i++) R.box(0.08, 0.7, 0.6, ['#e21833', '#1c1c1c', '#ffd200', '#f4f1ea'][i % 4], E - 0.1, 1.3, 1.4 + i * 0.9);
    R.box(0.06, 0.05, 6, '#8a8f95', E - 0.12, 2.05, 3.6);
    R.counter(9.6, 10.6, 3.6, 0.9, '#51463a', '#e9e3d7');
    R.person(9.6, 11.5, 9.6, 0, 0);
    // the gown rack: black gowns on a rail, caps on top
    R.box(3.2, 0.06, 0.06, '#8a8f95', E - 2.4, 1.75, 9.4).box(0.06, 1.75, 0.06, '#8a8f95', E - 4.0, 0, 9.4).box(0.06, 1.75, 0.06, '#8a8f95', E - 0.8, 0, 9.4);
    for (let i = 0; i < 7; i++) R.box(0.36, 1.2, 0.1, '#16181c', E - 3.7 + i * 0.44, 0.5, 9.4);
    for (let i = 0; i < 3; i++) R.box(0.42, 0.04, 0.42, '#16181c', E - 3.4 + i * 0.9, 1.84, 9.4);
    R.block(E - 4.1, 9.1, E - 0.7, 9.7);
    R.sign('CAPS & GOWNS', E - 2.4, 2.5, 12.28, 'N', 2.6, 0.36, { bg: '#16181c', fg: '#ffd200', font: '700 80px Arial, sans-serif' });
    R.spot(10.6, 9.4, 'Shop at the bookstore', say('University Book Center', ['A textbook costs more than your first car. You put it back gently.', 'You buy a Terps hoodie. It was not on your list. It never is.', 'The line for the register wraps around the shelves. It is the first week.']), 3.0, { role: 'bookstore' });

    // ---- advising (north-east, behind the bookstore): a glass front, a desk, your advisor
    R.glassWall(bu, 12.5, bu, 15.2).glassWall(bu, 17.0, bu, d);
    R.sign('ADVISING', bu - 0.02, 2.7, 16.1, 'W', 1.7, 0.32, { bg: '#2d4a6a', fg: '#ffffff', font: '700 80px Arial, sans-serif' });
    R.table(11.4, 17.2, 2.0, 1.0, '#8a6a48').chair(11.4, 15.9, 'S').chair(10.6, 15.9, 'S');
    R.person(11.4, 18.4, 11.4, 0, 3);
    R.box(0.5, 0.34, 0.03, '#20262c', 11.9, 0.8, 17.3, -0.3);
    R.solid(0.5, 1.9, 2.4, '#7b5a3c', E - 0.3, 18.5);
    for (let i = 0; i < 4; i++) R.box(0.52, 0.3, 2.2, BOOKS[i], E - 0.3, 0.2 + i * 0.44, 18.5);
    R.plant(bu + 0.9, d - 0.9);
    R.spot(11.4, 15.6, 'Talk to your advisor', say('Advising', ['"Have you thought about a minor?" You have not. You leave with three brochures.', 'Your advisor says you are on track. You ask them to say it again, slower.', '"Come back during registration." It is always almost registration.']), 2.6, { role: 'advisor' });
  },
};

// ---------------------------------------------------------------- Yahentamitsi Dining Hall
// One big dining room: the swipe desk by the door, the serving stations along the back wall, long tables in the
// middle, booths by the windows and the to-go station in the far corner. (The Dining Hall Heist uses `heist`.)
const y = {
  key: 'y', name: 'Yahentamitsi Dining Hall', short: 'The Y', w: 30, d: 22, h: 5.2,
  floor: '#cdbfa6', wall: '#f3eee4', base: '#3d5a47', ceiling: '#f8f6f1',
  welcome: 'Swipe in at the desk. The food stations are along the back wall.',
  heist: { guard: [-2.5, 3.2], station: [-9.2, 6.6] }, // in room coordinates: the checker looks into the room from the desk
  build(R) {
    const { w, d } = R, W = -w / 2, E = w / 2;
    // swipe desk by the door (the checker only stands here during the heist)
    R.counter(-4.3, 3.0, 1.6, 1.0, '#3d5a47', '#f3eee4');
    R.box(0.3, 0.22, 0.2, '#20262c', -4.3, 1.05, 2.9);
    R.sign('SWIPE IN HERE', -4.3, 2.4, 0.04, 'S', 2.2, 0.34, { bg: '#3d5a47', fg: '#ffffff', font: '700 80px Arial, sans-serif' });
    R.sign('YAHENTAMITSI', 0, 4.3, d - 0.02, 'N', 7.5, 0.62, { bg: '#f3eee4', fg: '#3d5a47' });
    // serving stations along the back (north) wall
    const ST = [['GRILL', '#8a3a2a'], ['PASTA', '#b8862e'], ['STIR-FRY', '#2f6b4a'], ['SALAD', '#4f7a3a'], ['DESSERT', '#7a4a6a']];
    ST.forEach(([name, hex], i) => {
      const u = W + 5 + i * 5.0;
      R.counter(u, d - 2.2, 4.2, 1.1, '#9a9fa5', '#e9e3d7');
      R.box(4.0, 0.34, 0.5, '#cfe6ee', u, 1.1, d - 2.4);
      for (let j = 0; j < 4; j++) R.box(0.7, 0.08, 0.5, ['#c9a64a', '#a5523a', '#3f6a38', '#e9d9b0'][(i + j) % 4], u - 1.4 + j * 0.93, 1.06, d - 2.0);
      R.box(4.2, 0.7, 0.1, hex, u, 3.1, d - 0.06);
      R.sign(name, u, 3.45, d - 0.13, 'N', 3.2, 0.46, { bg: hex, fg: '#ffffff', font: '700 90px Arial, sans-serif' });
      if (i % 2 === 0) R.person(u, d - 1.0, u, 0, i + 2);
    });
    R.spot(0, d - 3.8, 'Get a plate', null, 3.0, { role: 'food' });
    R.spot(W + 6, d - 3.8, 'Get a plate', null, 3.0, { role: 'food' });
    R.spot(E - 6, d - 3.8, 'Get a plate', null, 3.0, { role: 'food' });
    // long tables in the middle
    for (const u of [-5.5, 0.5, 6.5]) for (const v of [8.2, 12.6]) {
      R.table(u, v, 4.0, 0.9, '#c9a678');
      for (const o of [-1.3, 0, 1.3]) R.chair(u + o, v - 0.95, 'S').chair(u + o, v + 0.95, 'N');
    }
    R.person(-5.5, 9.15, -5.5, 8.2, 0, true); R.person(-4.2, 7.25, -4.2, 8.2, 3, true); R.person(0.5, 13.55, 0.5, 12.6, 1, true);
    R.person(6.5, 7.25, 6.5, 8.2, 4, true); R.person(7.8, 9.15, 7.8, 8.2, 5, true);
    R.spot(0.5, 10.4, 'Sit down and eat', say('The Y', ['You find a seat by the windows. Your friends show up twenty minutes later.', 'You eat alone and watch three people try to carry four plates each.', 'The table next to you is debating whether a hot dog is a sandwich. It has been an hour.']), 2.4);
    // booths along the east wall, under the big windows
    for (let i = 0; i < 3; i++) {
      const v = 6.5 + i * 4;
      R.box(0.06, 2.6, 3.0, '#bcd6e4', E - 0.04, 1.2, v);
      R.solid(1.0, 0.45, 1.2, '#3d5a47', E - 1.6, v - 1.0).solid(1.0, 0.45, 1.2, '#3d5a47', E - 1.6, v + 1.0);
      R.table(E - 1.6, v, 1.1, 0.7, '#c9a678');
    }
    // drinks and the dish return on the west wall
    R.counter(W + 0.7, 8.0, 0.9, 3.2, '#9a9fa5', '#e9e3d7');
    for (let i = 0; i < 4; i++) R.box(0.4, 0.6, 0.4, ['#e21833', '#2d4a6a', '#3f6a38', '#c9a64a'][i], W + 0.7, 1.05, 6.9 + i * 0.72);
    R.spot(W + 2.0, 8.0, 'Fill a cup', say('Drinks', ['You mix four sodas together. It is brown. You drink it anyway.', 'The ice machine makes a noise like a dying printer and gives you one cube.']), 2);
    R.counter(W + 0.7, 13.0, 0.9, 2.4, '#7b8087', '#5a5f66');
    R.sign('DISH RETURN', W + 0.15, 2.3, 13.0, 'E', 2.0, 0.3, { bg: '#51586a', fg: '#ffffff', font: '700 80px Arial, sans-serif' });
    R.plant(W + 0.8, 1).plant(E - 0.8, 1).plant(5, 1);
  },
};

export const ROOMS = [esj, stamp, y];
