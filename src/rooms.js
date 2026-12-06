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

export const ROOMS = [esj];
