// Quest-scale public spaces. The source maps are linked alongside the corresponding layouts.
const wood = '#b98b5c', stone = '#e2daca', red = '#93352f';
const lettering = { bg: '#373e43', fg: '#fff5dc', font: '700 72px Arial, sans-serif', w: 512 };

function plaque(R, text, u, v, width = 3.4, face = 'N', y = 2.4) {
  R.sign(text, u, y, v, face, width, 0.45, lettering);
}
function studyTable(R, u, v, width = 2.3) {
  R.table(u, v, width, 1.05, wood);
  for (const a of [-0.6, 0.6]) R.chair(u + a, v - 0.85, 'S').chair(u + a, v + 0.85, 'N');
}
function bench(R, u, v, width = 2.5) {
  R.solid(width, 0.46, 0.8, wood, u, v);
  R.box(width, 0.38, 0.12, wood, u, 0.48, v + 0.3);
}
function activity(R, u, v, role, label, text) {
  R.spot(u, v, label, () => ({ title: R.name, text }), 2.2, { role });
}
function classroom(R, outline, name, signU, signV, tables) {
  for (let i = 1; i < outline.length; i++) R.partition(...outline[i - 1], ...outline[i], '#d4ba95', 3.6);
  plaque(R, name, signU, signV);
  for (const [u, v] of tables) studyTable(R, u, v);
}
function lectureRows(R, u, v) {
  // Paired banks leave an aisle down the middle. Each row faces the projection screen.
  for (let row = 0; row < 3; row++) {
    const depth = v + row * 1.55;
    for (const side of [-1,1]) {
      const center = u + 1.45 * side;
      R.table(center, depth, 2.05, 0.58, '#af8d69');
      R.chair(center - 0.5, depth + 0.57, 'N').chair(center + 0.5, depth + 0.57, 'N');
    }
  }
}
function stairwellDoor(R, v, dest, label) {
  const wall = -R.w / 2;
  R.box(0.10, 2.55, 1.65, '#52595a', wall + 0.05, 0, v);
  R.box(0.06, 2.45, 1.48, '#ad815c', wall + 0.13, 0, v);
  R.box(0.04, 0.84, 0.35, '#a7c3ca', wall + 0.18, 1.28, v - 0.38);
  R.box(0.08, 0.07, 1.0, '#c7c9c6', wall + 0.21, 1.05, v);
  plaque(R, label, wall + 0.12, v, 2.6, 'E', 2.92);
  R.spot(wall + 1.15, v, label, null, 1.9, { toFloor: dest, arrivalYaw: Math.PI / 2 });
}

// https://provost.umd.edu/resources/esjmaps — first floor, approached from the Mall.
export const esj = {
  key: 'esj', name: 'Edward St. John Learning and Teaching Center', short: 'ESJ', w: 46, d: 36, h: 5.1,
  floor: '#dbd6cb', wall: '#eeeae2', base: red, questRole: 'meeting',
  welcome: 'The project group is in a huddle room off the Campus Drive lobby.',
  build(R) {
    R.rug(9, 8, 10, 10, '#c2b4a0'); // Atrium Lounge beside 1224
    bench(R, 13, 6); bench(R, 9, 10); R.plant(16, 11);
    // Tall windows pick out the atrium and Campus Drive lobby from the smaller teaching spaces.
    for (const v of [4,7.1,10.2,13.3,16.4,19.5,22.6,25.7]) {
      R.box(0.1, 3.8, 3.0, '#a9c8d0', 22.91, 0.68, v);
      R.box(0.15, 0.08, 3.1, '#6a7072', 22.86, 2.32, v);
    }
    for (const u of [-1,3,7,11,15]) {
      R.box(3.88, 2.65, 0.08, '#b5cdd3', u, 1.35, 35.91);
      R.box(0.1, 2.65, 0.12, '#737d7c', u, 1.35, 35.86);
    }
    for (const u of [6.6,10,13.4,16.8]) R.box(0.17,0.32,14,'#aa835f',u,4.74,8);
    plaque(R, 'ATRIUM LOUNGE', 13, 0.12, 4, 'S');
    classroom(R, [[1,5],[-4,5],[-6,8],[-6,14],[-4,16],[1,16],[3,13],[3,8]], '1224', -3.4, 4.87, []);
    lectureRows(R, -1.7, 8.8);
    R.box(3.1,1.5,0.08,'#e2e7e5',-1.8,1.28,5.16);
    R.rug(-1, 18, 40, 2.8, '#c4c1b8');
    classroom(R, [[8,20],[15,20],[18,23],[17,27],[14,29],[7,29],[4,26],[5,22]], '1202', 12, 19.86, [[9,23],[14,25]]);
    classroom(R, [[-5,25],[-5,34],[-11,34],[-11,25],[-8,25]], '1215', -9.5, 24.86, [[-8,29]]);
    R.wall(-15, 5, -15, 15).wall(-15, 21, -15, 31);
    plaque(R, 'CONCOURSE', -15, 19.5, 4);
    // Row of huddle rooms facing the Campus Drive lobby. An open bay holds the group meeting.
    R.wall(-3,34.1,17,34.1,'#ddd6c7',0.16,3);
    for (const u of [-3,1,5,9,13,17]) R.glassWall(u, 30.2, u, 34.0);
    for (const [u, name] of [[-1,'1212'],[3,'1210'],[7,'1208'],[11,'1206'],[15,'1204']]) {
      R.glassWall(u - 1.9, 30.2, u - 0.4, 30.2);
      plaque(R, name, u - 1.1, 30, 1.1);
      studyTable(R, u, 32.7, 1.9);
      R.box(0.75,0.38,0.04,'#36404a',u,0.83,32.8);
      R.box(1.88,1.05,0.08,'#73797a',u,1.32,33.97).box(1.8,0.97,0.06,'#f4f5ec',u,1.36,33.91);
    }
    R.person(14.4, 33.55, 15, 32.7, 0, true);
    R.person(15.6, 33.55, 15, 32.7, 3, true);
    activity(R, 15.7, 31.4, 'meeting', 'Join your group project meeting', 'Your group makes room at the table.');
    R.counter(20, 28, 3.5, 1); plaque(R, 'CAFÉ', 20, 28, 2.4);
    R.counter(9, 3.3, 3.2, 0.9);
    R.spot(9, 2.2, 'Ask at the info desk', () => ({title: 'ESJ info desk', text: '“Room 0202? Down the stairs, past the other stairs, then more stairs.”'}));
    R.box(1.6, 1.0, 0.09, '#355c77', 3.4, 1.5, 0.06);
    R.spot(3.4, 1.2, 'Check the room schedule', () => ({title: 'Room schedule', text: 'Every room is booked until 9 PM. Except yours. For once.'}));
    R.spot(9, 9.1, 'Sit in the atrium lounge', () => ({title: 'Atrium Lounge', text: 'Someone is giving a club pitch. You clap out of solidarity.'}));
    stairwellDoor(R, 18, 'esj-ground', 'Down to the ground floor');
  },
};

export const esjGround = {
  key: 'esj-ground', building: 'esj', name: 'Edward St. John · Ground Floor', short: 'ESJ', w: 42, d: 31, h: 4.6, elevation: -8,
  floor: '#ddd6c9', wall: '#ebe8df', base: red,
  build(R) {
    R.rug(14.8, 14.6, 10.3, 7.2, '#c4b8a5');
    plaque(R, 'SCULPTURE LOUNGE', 20.84, 14, 4.5, 'W');
    R.cyl(0.78, 0.65, stone, 14.6, 0, 15.8).box(0.38, 1.7, 0.44, '#765641', 14.6, 0.65, 15.8, 0.6);
    bench(R, 10.4, 13.1); bench(R, 18, 17.8);
    R.rug(0, 15.5, 38, 2.6, '#c0b9aa');
    classroom(R, [[2,19],[9,19],[12,22],[10,28],[3,28],[1,25]], '0202', 6.4, 18.85, []);
    lectureRows(R, 6.7, 22);
    R.box(4,1.55,0.08,'#e5e9e6',6.1,1.3,19.16);
    classroom(R, [[-5,18],[-5,29],[-13,29],[-13,18],[-9,18]], '0215', -10, 17.85, [[-9,24]]);
    classroom(R, [[1,3],[-1,5],[-1,10],[1,12],[7,12],[9,10],[9,5],[7,3],[4,3]], '0224', 5.5, 2.86, []);
    lectureRows(R, 4, 6.1);
    R.box(2.55,1.4,0.08,'#e5e9e6',5.6,1.3,3.16);
    R.counter(18.8, 11.2, 3.2, 1); plaque(R, 'CAFÉ', 18.8, 11.2);
    stairwellDoor(R, 15.5, 'esj', 'Up to the first floor');
  },
};

// UMD CEEE TPTPR 2025 program, p. 20. Entry and registration wrap the free-standing Zupnik Forum.
export const clark = {
  key: 'clark', name: 'A. James Clark Hall', w: 32, d: 30, h: 6, entryU: 9,
  floor: '#cac7bd', wall: '#eeeae0', base: '#775e49', questRole: 'meeting',
  build(R) {
    classroom(R, [[6,7],[-3,6],[-6,8],[-6,20],[4,22],[7,19],[8,11]], 'ZUPNIK FORUM', 1.5, 6.2, [[1,11],[-2,15],[3,18]]);
    R.counter(11, 6, 4, 1.1); plaque(R, 'REGISTRATION', 11, 6);
    activity(R, 2.5, 12.4, 'meeting', 'Join the project meeting', 'The group has set up in the Forum.');
    for (const v of [8, 14, 20]) { R.glassWall(-10, v, -10, v + 3); bench(R, -12.8, v + 1); }
    for (const u of [-4, 2, 8]) R.cyl(0.26, 6, '#afa99c', u, 0, 25.5);
  },
};

// Smith IT first-floor visitor map, main entrance at the foot of the west wing.
export const vanMunching = {
  key: 'vanmunching', name: 'Van Munching Hall', w: 46, d: 31, h: 4.8, entryU: 12,
  floor: '#c9bcaa', wall: '#eadfca', base: '#785a44', questRole: 'competition',
  build(R) {
    R.rug(-1, 7.2, 42, 3.2, '#c9a888'); R.rug(12, 15.5, 4.4, 24, '#c9a888');
    R.solid(18, R.h, 15, '#e4d5bc', -1, 22.5); // courtyard separates the wings
    R.glassWall(8.7, 16, 8.7, 25.5);
    classroom(R, [[16,12],[21,12],[21,23],[16,23],[16,16]], 'FRANK AUDITORIUM', 18.4, 11.87, [[18.8,19]]);
    R.counter(12, 27.7, 5, 1.25); plaque(R, 'RUDY’S CAFÉ', 12, 27.6);
    classroom(R, [[-15,11],[-21,11],[-21,21],[-15,21],[-15,15]], 'TYSER AUDITORIUM', -18, 10.85, [[-18,16]]);
    for (const u of [-12,-5,3]) { R.table(u, 9.8, 3, 1.1, '#8f352e'); R.person(u, 10.9, u, 5, Math.abs(u) % 6); }
    plaque(R, 'SMITH SCHOOL OF BUSINESS', 2, 14.9, 6);
    activity(R, 3, 8.3, 'fair', 'Meet the recruiters', 'The recruiters have set up in the atrium.');
    activity(R, 18.6, 17.1, 'competition', 'Present your case', 'Your team takes the floor in Frank Auditorium.');
  },
};

// https://theclarice.umd.edu/visit-us/getting-here — follow the Grand Pavilion from the front plaza.
export const clarice = {
  key: 'clarice', name: 'The Clarice', w: 37, d: 33, h: 6.5,
  floor: '#cebba6', wall: '#e6cfb5', base: '#81513d', questRole: 'rehearsal',
  build(R) {
    R.rug(0, 14, 6, 22, '#d8cbb8');
    R.counter(4.3, 4.5, 3.3, 1); plaque(R, 'TICKET OFFICE', 4.3, 4.5);
    R.glassWall(7, 0.6, 7, 3).glassWall(7, 6.4, 7, 9.2);
    R.wall(7, 9.2, 18.3, 9.2);
    plaque(R, 'MICHELLE SMITH PERFORMING ARTS LIBRARY', 13, 9.05, 7);
    for (const u of [10,14]) { R.solid(0.65, 1.8, 3.8, wood, u, 5); }
    activity(R, 8.7, 5.1, 'library', 'Visit the performing arts library', 'You stop by the music collection.');
    classroom(R, [[6,12],[17,12],[17,21],[8,21],[6,19],[6,16]], 'DEKELBOUM CONCERT HALL', 11, 11.85, [[12,17]]);
    classroom(R, [[-5,12],[-16,12],[-16,23],[-8,22],[-5,18]], 'KAY THEATRE', -10, 11.85, []);
    for (let i = 0; i < 7; i++) R.box(5.6, 0.17 * (i + 1), 0.43, stone, -0.4, 0, 21 + 0.43 * i);
    R.block(-3.2,20.8,2.4,24);
    plaque(R, 'GILDENHORN RECITAL HALL', 7, 24.1, 5.5);
    R.wall(5.5, 24.3, 5.5, 27).wall(5.5, 30, 5.5, 33);
    for (const u of [8.6,12.2]) { R.chair(u, 28); R.box(0.7,0.5,0.08,'#383635',u,0.9,27.4); R.cyl(0.045,0.92,'#383635',u,0,27.4); }
    activity(R, 7.2, 28.5, 'rehearsal', 'Join rehearsal', 'The musicians are tuning up.');
    bench(R, -10, 6); R.plant(-6, 5); R.plant(3, 18);
  },
};

// Visitor route through Iribe's ground-floor atrium, auditorium and café (UMD Computer Science Day map).
export const iribe = {
  key: 'iribe', name: 'Brendan Iribe Center', w: 35, d: 30, h: 7, questRole: 'advisor',
  floor: '#d1ccc3', wall: '#f4f1ec', base: '#77716c',
  build(R) {
    R.rug(-6, 10, 12, 15, '#ded6c7');
    for (let i = 0; i < 11; i++) {
      const a = -0.8 + i * 0.13;
      R.box(3.4, 0.18 * (i + 1), 0.8, wood, -8 + 4.7 * Math.cos(a), 0, 15 + 4.7 * Math.sin(a), -a);
    }
    R.block(-6.9,11.1,-1.6,18.2);
    classroom(R, [[6,10],[15.5,10],[15.5,26],[6,26],[6,14]], 'ANTONOV AUDITORIUM', 10.5, 9.86, [[10,16],[12,20]]);
    for (const u of [-14,-10,-6]) { R.glassWall(u, 22, u + 2.8, 22); bench(R, u, 24); }
    R.counter(-12, 8, 5.6, 1.3); plaque(R, 'BREAKPOINTS CAFÉ', -12, 7.3, 4.5);
    R.table(2.5, 17, 3, 1.1); R.person(2.5, 18, 2.5, 14, 2);
    plaque(R, 'ADVISING', 2.5, 16.5, 2.4, 'N', 1.6);
    activity(R, 2.5, 15.6, 'advisor', 'Speak to your advisor', 'You stop at the advising table.');
    // your professor, standing just outside the auditorium door (retakes and office hours both happen here)
    R.person(4.7, 9.1, 0, 9.1, 1); R.box(0.3, 0.02, 0.22, '#f4f1ea', 4.45, 1.0, 9.1); // holding the exam papers
    plaque(R, 'OFFICE HOURS', 7.3, 9.86, 2.0, 'N', 2.1); // on the auditorium wall by its door
    activity(R, 3.9, 9.1, 'exam', 'Talk to your professor', 'Your professor has the exam papers ready.');
    // ---- the double-height atrium (HDR / Architect Magazine): 18 ft windows, white columns, lounges round the stair
    for (const [u0, u1] of [[-17.3, -1.8], [1.8, 17.3]]) {
      R.box(u1 - u0, 5.4, 0.05, '#cfe3ec', (u0 + u1) / 2, 0.5, 0.03);
      for (let u = u0; u <= u1 + 0.01; u += (u1 - u0) / 6) R.box(0.1, 5.5, 0.09, '#4a4f55', u, 0.45, 0.06);
      R.box(u1 - u0, 0.1, 0.09, '#4a4f55', (u0 + u1) / 2, 3.1, 0.06);
    }
    R.box(0.05, 5.4, 9, '#cfe3ec', -17.47, 0.5, 5); for (let v = 0.5; v < 9.6; v += 2.25) R.box(0.09, 5.5, 0.1, '#4a4f55', -17.44, 0.45, v);
    for (const [u, v] of [[-3.6, 6.4], [3.6, 6.4], [3.6, 23.5], [-16, 19.5]]) R.cyl(0.34, R.h, '#f3f0ea', u, 0, v, 14).block(u - 0.34, v - 0.34, u + 0.34, v + 0.34);
    const sofa = (u, v, face, hex) => { R.solid(2.2, 0.42, 0.9, hex, u, v).box(2.2, 0.5, 0.22, hex, u, 0.42, v + (face === 'S' ? -0.34 : 0.34)); for (const s of [-1, 1]) R.box(0.2, 0.22, 0.9, hex, u + s * 1.0, 0.42, v); };
    R.rug(-13, 15.6, 5.4, 5.2, '#8fa3ad');
    sofa(-13, 13.6, 'S', '#2f5f9a'); sofa(-13, 17.6, 'N', '#c8102e'); R.table(-13, 15.6, 1.3, 0.7, '#e9e3d7', 0.42); R.plant(-16.2, 13.2);
    R.person(-13.5, 16.9, -13, 15.6, 5, true); R.box(0.34, 0.02, 0.24, '#8a9095', -12.8, 0.49, 15.6); // someone with a laptop out
    // ---- Breakpoints Café: back bar with the menu, an espresso machine and a pastry case, café tables by the windows
    R.solid(5.6, 2.3, 0.5, '#3b4046', -12, 10.3).box(5.6, 0.05, 0.6, '#e9e3d7', -12, 1.0, 10.0);
    R.sign('COFFEE  ·  ESPRESSO  ·  BAGELS  ·  SMOOTHIES', -12, 2.75, 10.03, 'N', 5.2, 0.5, { bg: '#22262a', fg: '#fff5dc', font: '700 44px Arial, sans-serif' });
    R.box(0.8, 0.5, 0.45, '#c9ccd0', -13.6, 1.05, 10.05).box(0.5, 0.12, 0.3, '#22262a', -13.6, 1.55, 10.05); // espresso machine
    R.box(1.5, 0.42, 0.7, '#dfeaf0', -10.3, 1.05, 8).box(1.4, 0.05, 0.6, '#c79a5e', -10.3, 1.12, 8).box(1.4, 0.05, 0.6, '#b9814c', -10.3, 1.28, 8); // pastry case
    R.box(0.36, 0.3, 0.3, '#22262a', -13.9, 1.05, 7.9); R.person(-12.2, 9.2, -12.2, 5, 3);
    for (const u of [-15, -11.5, -8]) { R.cyl(0.42, 0.04, '#e9e3d7', u, 0.74, 3.4, 14).cyl(0.05, 0.74, '#4a4f55', u, 0, 3.4, 8).block(u - 0.4, 3, u + 0.4, 3.8); R.chair(u - 0.8, 3.4, 'E').chair(u + 0.8, 3.4, 'W'); }
    R.person(-11.5 + 0.8, 3.4, -11.5, 3.4, 0, true);
    // ---- the auditorium inside: tiered tables facing the screens, a lectern, and a display wall on its outside
    R.box(6.6, 2.5, 0.06, '#f6f6f2', 10.75, 1.4, 25.86).box(6.8, 2.7, 0.03, '#22262a', 10.75, 1.3, 25.9);
    R.solid(0.6, 1.1, 0.5, '#6b4a2e', 7.6, 24.2).box(0.5, 0.04, 0.4, '#22262a', 7.6, 1.1, 24.2);
    R.box(0.08, 2.4, 5.4, '#15181b', 5.86, 1.1, 21.6);
    for (let i = 0; i < 12; i++) R.box(0.02, 0.7, 1.2, ['#c8102e', '#ffd200', '#2f5f9a', '#3f7a45', '#e06a2a', '#7fb6d6'][(i * 5) % 6], 5.81, 1.2 + Math.floor(i / 4) * 0.76, 19.6 + (i % 4) * 1.32);
    studyTable(R, 10.5, 5.2); studyTable(R, 14, 5.2); R.plant(16.6, 1.0);
    R.sign('COMPUTER SCIENCE', 17.44, 4.7, 5.2, 'W', 7.4, 0.9, { bg: '#f4f1ec', fg: '#c8102e', font: '700 84px Arial, sans-serif' });
    // ---- the glass-walled labs: a header over the glass, work tables with 3D printers behind it, and the floor above
    R.box(12, 0.45, 0.14, '#373e43', -8.6, 3.0, 22); plaque(R, 'SANDBOX MAKERSPACE', -8.6, 21.92, 5.2, 'N', 3.22);
    for (const u of [-13, -8, -3.6]) {
      R.table(u, 27.6, 2.4, 0.9, '#d9d2c2');
      for (const s of [-0.6, 0.6]) R.box(0.5, 0.55, 0.5, '#22262a', u + s, 0.8, 27.6).box(0.4, 0.34, 0.03, '#ffb347', u + s, 0.92, 27.34).box(0.16, 0.12, 0.16, ['#c8102e', '#2f5f9a'][s > 0 ? 1 : 0], u + s, 0.86, 27.6);
    }
    R.person(-10.6, 26.6, -13, 27.6, 1);
    R.box(23.5, 0.3, 4.6, '#e4dfd6', -5.75, 4.0, 27.7).box(23.5, 0.95, 0.04, '#bcd3dc', -5.75, 4.3, 25.42).box(23.5, 0.06, 0.08, '#4a4f55', -5.75, 5.25, 25.42);
  },
};

// Libraries' first-floor visitor guide places the exhibition gallery and Maryland Room by the lobby.
export const hornbake = {
  key: 'hornbake', name: 'Hornbake Library', w: 29, d: 23, h: 4.4, questRole: 'library',
  floor: '#d2c3ab', wall: '#ede3ce', base: '#775e48',
  build(R) {
    R.counter(0, 6.4, 3.8, 1.2); R.person(0, 7.5, 0, 4, 1);
    plaque(R, 'WELCOME DESK', 0, 5.75, 3, 'N', 1.6);
    R.wall(3,10,3,22); R.glassWall(3,10,7,10).glassWall(10,10,14.3,10);
    plaque(R, 'MARYLAND ROOM', 6, 9.85, 4);
    for (const u of [6.4,11.2]) for (const v of [14.6,19.2]) studyTable(R,u,v);
    activity(R, 8.8, 12.2, 'library', 'Visit the Maryland Room', 'You sign in at the special collections reading room.');
    R.rug(-8, 13, 9, 14, '#bdab91'); plaque(R, 'EXHIBITION GALLERY', -8, 22.9, 4.7);
    for (const v of [8,13,18]) {
      R.solid(3.3,0.82,1.2,wood,-9,v);
      R.box(3.15,0.3,1.08,'#b9cfd2',-9,0.82,v).box(1.1,0.03,0.52,'#ebd6ab',-9,1.13,v);
    }
  },
};

// The Registrar issues IDs at the counter in Mitchell's first-floor lobby.
export const mitchell = {
  key: 'mitchell', name: 'Mitchell Building', w: 22, d: 18, h: 3.8, questRole: 'id',
  floor: '#d9cfbb', wall: '#ece3d4', base: '#775d4f',
  build(R) {
    R.wall(-11, 12.5, -4, 12.5).wall(4, 12.5, 11, 12.5);
    R.counter(0, 12.5, 8, 1.05, '#85634c'); R.person(2.2,13.7,2.2,8,1);
    plaque(R, 'OFFICE OF THE REGISTRAR', 0, 17.87, 6);
    for (const u of [-2.5,0,2.5]) R.box(0.65,0.4,0.1,'#303435',u,1.05,12.4);
    R.box(2.3,2.1,0.14,'#7b99af',7,0.2,12.34); R.cyl(0.12,1.4,'#34373a',7,0,9);
    for (const v of [4,7,10]) bench(R,-7,v);
    activity(R,2.2,11,'id','Request a replacement ID','The registrar checks your information at the ID counter.');
  },
};

// ---- gym equipment for Eppley (all low boxes: the treadmill and bike consoles face +u, toward the windows)
function treadmill(R, u, v) {
  R.solid(1.9, 0.22, 0.8, '#2b3036', u, v).box(1.3, 0.03, 0.6, '#15181b', u - 0.2, 0.22, v);
  for (const s of [-1, 1]) R.box(0.09, 1.15, 0.09, '#50565a', u + 0.8, 0.2, v + s * 0.33).box(0.75, 0.05, 0.05, '#8a9095', u + 0.45, 1.1, v + s * 0.36);
  R.box(0.12, 0.36, 0.72, '#1d2126', u + 0.82, 1.3, v).box(0.02, 0.24, 0.5, '#7fb6d6', u + 0.75, 1.36, v);
}
function benchPress(R, u, v) {
  R.solid(0.5, 0.45, 1.5, '#22262a', u, v).box(0.42, 0.08, 1.4, '#b3262e', u, 0.45, v);
  for (const s of [-1, 1]) R.box(0.08, 1.15, 0.08, '#8a9095', u + s * 0.55, 0, v - 0.6).box(0.07, 0.46, 0.46, '#15181b', u + s * 0.82, 0.86, v - 0.6);
  R.box(2.0, 0.05, 0.05, '#c9ccd0', u, 1.07, v - 0.6);
}
function squatRack(R, u, v) {
  R.rug(u, v, 2.6, 2.3, '#8a6a45');
  for (const a of [-1, 1]) for (const b of [-1, 1]) R.box(0.1, 2.35, 0.1, '#b3262e', u + a * 0.62, 0, v + b * 0.6);
  for (const a of [-1, 1]) R.box(0.1, 0.1, 1.3, '#b3262e', u + a * 0.62, 2.3, v);
  R.box(1.34, 0.1, 0.1, '#b3262e', u, 2.3, v + 0.6);
  R.box(2.15, 0.05, 0.05, '#c9ccd0', u, 1.45, v - 0.6);
  for (const a of [-1, 1]) R.box(0.07, 0.46, 0.46, '#15181b', u + a * 0.9, 1.24, v - 0.6).box(0.05, 0.36, 0.36, '#2f5f9a', u + a * 0.98, 1.29, v - 0.6);
  R.block(u - 0.7, v - 0.7, u + 0.7, v + 0.7);
}
function machine(R, u, v) { // a selectorized machine: weight stack tower, seat and pad
  R.solid(0.5, 1.9, 0.35, '#3a4046', u, v + 0.6).box(0.3, 1.3, 0.06, '#15181b', u, 0.3, v + 0.4);
  R.solid(0.5, 0.5, 0.5, '#22262a', u, v - 0.1).box(0.44, 0.08, 0.46, '#b3262e', u, 0.5, v - 0.1).box(0.44, 0.6, 0.08, '#b3262e', u, 0.58, v + 0.18);
  R.box(1.1, 0.05, 0.05, '#c9ccd0', u, 1.75, v + 0.3);
}
function bike(R, u, v) {
  R.solid(1.1, 0.12, 0.5, '#2b3036', u, v).box(0.1, 0.9, 0.1, '#50565a', u - 0.25, 0.1, v).box(0.3, 0.07, 0.24, '#15181b', u - 0.28, 1.0, v);
  R.box(0.1, 1.1, 0.1, '#50565a', u + 0.38, 0.1, v).box(0.06, 0.05, 0.5, '#8a9095', u + 0.38, 1.2, v).box(0.04, 0.2, 0.28, '#7fb6d6', u + 0.44, 1.25, v);
  R.cyl(0.24, 0.06, '#15181b', u + 0.05, 0.2, v, 10);
}

// RecWell: natatorium, fitness centre with cardio, free weights and selectorized machines, courts, a bouldering zone
// and the indoor track above. https://recwell.umd.edu/eppley-recreation-center-0
export const eppley = {
  key: 'eppley', name: 'Eppley Recreation Center', w: 38, d: 29, h: 6.4, questRole: 'workout',
  floor: '#c6bca8', wall: '#ebe4d6', base: '#963a32',
  welcome: 'Swipe in at Member Services. The pool is to your left, the fitness center straight ahead.',
  build(R) {
    // ---- lobby: member services, turnstiles, lockers and a Maryland-red band round the wall
    R.box(38, 0.45, 0.05, '#c8102e', 0, 4.1, 0.03);
    R.sign('UNIVERSITY RECREATION & WELLNESS', 9.5, 4.95, 0.08, 'S', 9.5, 0.6, { bg: '#c8102e', fg: '#ffffff', font: '700 64px Arial, sans-serif' });
    R.counter(4.5, 5.7, 4.5, 1.1); R.person(4.5, 6.8, 4.5, 3, 0);
    R.box(1.0, 0.3, 0.04, '#1d2126', 3.4, 1.05, 5.3).box(0.5, 0.32, 0.3, '#f4f1ea', 5.9, 1.05, 5.6); // a screen and a stack of towels
    plaque(R, 'MEMBER SERVICES', 4.5, 5, 3.8);
    for (const u of [-4, -2, 0]) { R.solid(0.4, 0.95, 1.4, '#687377', u, 6.5); R.box(0.42, 0.06, 0.5, '#c8102e', u, 0.95, 6.1).box(0.75, 0.05, 0.05, '#c9ccd0', u + 0.55, 0.8, 6.5); }
    R.solid(5, 1.9, 0.5, '#8b9399', -5, 0.35); // day lockers
    for (let u = -7.3; u < -2.6; u += 0.5) R.box(0.02, 1.8, 0.02, '#5b6368', u, 0.05, 0.61).box(0.06, 0.1, 0.03, '#2b3036', u + 0.25, 1.0, 0.61).box(0.06, 0.1, 0.03, '#2b3036', u + 0.25, 0.45, 0.61);
    bench(R, 11, 2.2); R.plant(8.4, 0.9); R.plant(14.2, 0.9);
    // ---- natatorium behind glass: a six-lane lap pool with lane ropes, starting blocks, flags and a guard chair
    R.glassWall(-8, 4, -8, 27, 4);
    plaque(R, 'NATATORIUM', -8, 8, 3.4, 'E');
    R.rug(-13.5, 16.5, 10.9, 24.8, '#d6ddd8'); // tile deck
    R.box(9.6, 0.1, 18, '#3f8fb5', -13.8, 0, 16).block(-18.6, 7, -9, 25);
    for (const [su, sv, u, v] of [[10.2, 0.3, -13.8, 6.85], [10.2, 0.3, -13.8, 25.15], [0.3, 18, -18.75, 16], [0.3, 18, -8.85, 16]]) R.box(su, 0.14, sv, '#ecebe3', u, 0, v); // coping
    for (let lane = 0; lane < 6; lane++) {
      const u = -17.8 + lane * 1.6;
      R.box(0.26, 0.012, 16.4, '#1f4f73', u, 0.1, 16).box(0.9, 0.012, 0.26, '#1f4f73', u, 0.1, 7.9).box(0.9, 0.012, 0.26, '#1f4f73', u, 0.1, 24.1); // lane line and its T ends
      R.solid(0.55, 0.42, 0.55, '#d9dcdf', u, 6.4).box(0.6, 0.06, 0.62, '#2f5f9a', u, 0.42, 6.4); // starting block
      if (lane) for (let v = 7.3, i = 0; v < 24.8; v += 0.6, i++) R.box(0.11, 0.09, 0.52, i % 2 ? '#f4f1ea' : '#c8102e', u - 0.8, 0.07, v); // lane rope
    }
    for (const v of [11, 21]) { // backstroke flags across the pool
      R.box(10.6, 0.02, 0.02, '#f4f1ea', -13.8, 2.5, v);
      for (let u = -18.6, i = 0; u < -9; u += 0.48, i++) R.box(0.3, 0.26, 0.02, ['#c8102e', '#ffd200', '#f4f1ea', '#1c1c1c'][i % 4], u, 2.24, v);
      for (const u of [-19, -8.5]) R.box(0.07, 2.55, 0.07, '#8a9095', u, 0, v);
    }
    R.solid(0.7, 1.7, 0.7, '#f4f1ea', -8.7, 16).box(0.74, 0.08, 0.74, '#c8102e', -8.7, 1.7, 16).box(0.08, 0.6, 0.74, '#c8102e', -8.4, 1.78, 16); // lifeguard chair
    R.box(0.06, 1.2, 1.2, '#f4f1ea', -18.96, 3.2, 16).box(0.03, 0.05, 0.5, '#c8102e', -18.92, 3.8, 16.2).box(0.03, 0.4, 0.05, '#1c1c1c', -18.92, 3.8, 16); // pace clock
    for (let v = 8; v < 25; v += 4.2) R.solid(0.5, 0.42, 3.2, '#8b9399', -18.55, v); // benches along the far wall
    // ---- fitness centre: mirrors and dumbbells, benches, racks, machines, cardio along the windows
    R.rug(9.6, 17, 18.6, 12.4, '#4d5052');
    R.wall(7, 10.6, 16, 10.6, '#d9d2c2', 0.2, 3.2).box(8.6, 1.9, 0.04, '#bcd3dc', 11.5, 0.9, 10.73);
    R.solid(8.2, 0.9, 0.5, '#30353a', 11.5, 11.25);
    for (let u = 7.7; u < 15.4; u += 0.62) for (const y of [0.92, 0.5]) R.box(0.36, 0.13, 0.13, '#15181b', u, y, y > 0.6 ? 11.2 : 11.52).box(0.08, 0.2, 0.2, '#8a9095', u - 0.16, y - 0.03, y > 0.6 ? 11.2 : 11.52).box(0.08, 0.2, 0.2, '#8a9095', u + 0.16, y - 0.03, y > 0.6 ? 11.2 : 11.52);
    for (const u of [4, 8]) for (const v of [14.8, 18.4]) benchPress(R, u, v);
    for (const v of [14.8, 18.6]) squatRack(R, 12.5, v);
    for (const u of [4, 8, 12]) machine(R, u, 21.7);
    for (let v = 12.2; v < 22; v += 1.5) treadmill(R, 17.2, v);
    for (const v of [12.2, 13.5]) bike(R, 1.6, v);
    R.box(0.06, 3.8, 12.6, '#cfe3ec', 18.97, 1.0, 17); // the window wall the cardio row looks out of
    for (let v = 10.7; v < 23.5; v += 2.1) R.box(0.1, 3.9, 0.09, '#4a4f55', 18.93, 0.95, v);
    R.person(11.4, 16.6, 12.5, 14.8, 4); R.person(9.4, 12.3, 9.4, 11.2, 1); R.person(15.9, 15.2, 17.2, 15.2, 2);
    activity(R, 5, 13.3, 'workout', 'Start your workout', 'You grab an open bench and start your first set.');
    // ---- a court under the track, and the bouldering zone by the entrance
    R.rug(9.6, 26.1, 18.6, 5.4, '#c79a5e');
    R.box(18.6, 0.012, 0.08, '#f4f1ea', 9.6, 0.026, 23.45).box(0.08, 0.012, 5.4, '#f4f1ea', 0.35, 0.026, 26.1);
    R.box(4.6, 0.012, 3.6, '#c8102e', 16.6, 0.026, 26.1).cyl(1.8, 0.012, '#f4f1ea', 14.3, 0.027, 26.1, 20).cyl(1.72, 0.012, '#c79a5e', 14.3, 0.028, 26.1, 20);
    R.box(0.08, 1.1, 1.8, '#f6f6f2', 18.45, 2.9, 26.1).box(0.04, 0.45, 0.6, '#c8102e', 18.4, 3.0, 26.1).box(0.46, 0.04, 0.46, '#e06a2a', 18.18, 3.05, 26.1).box(0.5, 0.12, 0.12, '#30353a', 18.72, 3.3, 26.1);
    // RecWell's suspended track overlooks the gym and weight room.
    R.box(17, 0.23, 2.2, '#757a7b', 8.2, 4.2, 24.8).box(17, 0.02, 0.06, '#f4f1ea', 8.2, 4.43, 24.8);
    for (const u of [0.4, 4.3, 8.2, 12.1, 16]) R.box(0.08, 1, 0.08, '#5b6264', u, 4.4, 23.75);
    R.box(17, 0.08, 0.08, '#616668', 8.2, 5.4, 23.75);
    plaque(R, 'FITNESS CENTER', 9, 28.87, 4.5);
    R.solid(0.6, 5.2, 6, '#8f8577', 18.7, 4.6).box(0.5, 1.6, 6, '#7d7467', 18.3, 3.6, 4.6); // bouldering wall, overhanging at the top
    const holds = ['#c8102e', '#ffd200', '#2f5f9a', '#3f7a45', '#e06a2a', '#7a4a8a'];
    for (let i = 0; i < 46; i++) { const y = 0.5 + ((i * 37) % 44) / 10, v = 1.9 + ((i * 53) % 54) / 10; R.box(0.12, 0.14 + (i % 3) * 0.04, 0.16 + (i % 2) * 0.08, holds[i % 6], y > 3.6 ? 18.02 : 18.36, y, v); }
    R.box(3.2, 0.28, 6.2, '#2f5f9a', 16.7, 0, 4.6).box(3.2, 0.02, 0.1, '#ffd200', 16.7, 0.28, 4.6);
    plaque(R, 'BOULDERING ZONE', 15.1, 0.12, 3.6, 'S', 3.2);
  },
};

// XFINITY's public seating chart and arena guide place the Walk of Fame on the plaza concourse.
export const xfinity = {
  key: 'xfinity', name: 'XFINITY Center', w: 42, d: 35, h: 8, questRole: 'fair',
  floor: '#d2c9b9', wall: '#eee8de', base: red,
  build(R) {
    R.rug(0,7.5,38,5.6,'#b9594f');
    R.counter(15,3,5,1); plaque(R,'TEAM STORE',15,3,4);
    for (const u of [-16,-12,-8]) {
      R.solid(3.1,0.88,1.2,'#614a3c',u,3);
      R.box(3,1.1,1,'#adbfbe',u,0.88,3).cyl(0.22,0.48,'#c99b45',u,1.99,3);
    }
    plaque(R,'WALK OF FAME',-12,0.12,4.2,'S');
    for (const u of [-10,-4,3,10]) { R.table(u,11.6,3.2,1.15,red); R.person(u,12.7,u,7,Math.abs(u)%6); }
    activity(R,3,10,'fair','Visit the career fair booths','A recruiter hands you a tote bag.');
    R.wall(-21,15,-3,15,stone,0.3,2.1).wall(3,15,21,15,stone,0.3,2.1);
    R.rug(0,26,19,10,'#cda36c'); R.rug(0,26,0.12,10,'#f8edce');
    for (const side of [-1,1]) for (let row=0; row<5; row++) {
      R.solid(1.2,0.4+row*0.54,16, row%2 ? '#8a292e' : '#a03638',side*(11+1.2*row),25);
    }
    for (const u of [-9,9]) R.box(0.08,1.05,1.65,'#e5e1d3',u,2.6,26).box(0.55,0.09,0.55,'#ac5138',u-Math.sign(u)*0.35,2.73,26);
  },
};

// ---------------------------------------------------------------- Terrapin's Turf
// One floor, from The Diamondback's opening-night report and the bar's event listing: a central bar ringed by
// flat-screen TVs, booths along the walls, a dining area, an open dance floor and a low-lit lounge with couches.
// https://dbknews.com/tag/terrapins-turf  ·  https://www.eventective.com/college-park-md/terrapins-turf-786875.html
export const turf = {
  key: 'turf', name: "Terrapin's Turf", short: 'Turf', w: 26, d: 22, h: 4.2, questRole: 'food',
  floor: '#7a6552', wall: '#9a3a32', base: '#2b2624', ceiling: '#55504c',
  welcome: 'The bar is in the middle, booths along the wall, and the dance floor is at the back.',
  build(R) {
    const dark = '#3a3533', oak = '#8a6239', neon = { bg: '#1d1a19', fg: '#ff4d5e', font: '700 84px Arial, sans-serif' };
    const tv = (u, y, v, face) => {
      const side = face === 'E' || face === 'W';
      R.box(side ? 0.08 : 1.7, 0.95, side ? 1.7 : 0.08, '#0d0f11', u, y, v);
      const o = { N: [0, -0.05], S: [0, 0.05], E: [0.05, 0], W: [-0.05, 0] }[face];
      R.box(side ? 0.02 : 1.56, 0.8, side ? 1.56 : 0.02, '#3f8a45', u + o[0], y + 0.07, v + o[1]); // the game is on
      R.box(side ? 0.02 : 1.56, 0.12, side ? 1.56 : 0.02, '#c8102e', u + o[0] * 1.2, y + 0.07, v + o[1] * 1.2); // score bug
    };
    // ---- the central bar: an island counter, a back-bar tower of bottles, TVs on every side, stools all round
    const bu = 0, bv = 9.5, bw = 8, bd = 4;
    R.counter(bu, bv - bd / 2, bw, 0.7, oak, dark, 1.1).counter(bu, bv + bd / 2, bw, 0.7, oak, dark, 1.1);
    R.counter(bu - bw / 2, bv, 0.7, bd - 0.7, oak, dark, 1.1).counter(bu + bw / 2, bv, 0.7, bd - 0.7, oak, dark, 1.1);
    R.solid(3.2, 2.3, 0.9, dark, bu, bv);
    for (let i = 0; i < 10; i++) for (const s of [-1, 1]) R.box(0.1, 0.3, 0.1, ['#3f7a45', '#c79a3e', '#7fb6d6', '#b5482f', '#e9e3d7'][i % 5], bu - 1.35 + i * 0.3, 2.3, bv + s * 0.3);
    for (let i = 0; i < 4; i++) R.cyl(0.05, 0.3, '#c9ccd0', bu - 2.4 + i * 0.35, 1.1, bv - bd / 2, 8); // taps
    R.box(bw + 1.4, 0.25, bd + 1.4, dark, bu, 3.1, bv);
    for (const u of [-2.2, 2.2]) { tv(bu + u, 2.1, bv - bd / 2 - 0.75, 'N'); tv(bu + u, 2.1, bv + bd / 2 + 0.75, 'S'); }
    tv(bu - bw / 2 - 0.75, 2.1, bv, 'W'); tv(bu + bw / 2 + 0.75, 2.1, bv, 'E');
    const stool = (u, v) => R.cyl(0.2, 0.06, '#7d1b1b', u, 0.74, v, 10).cyl(0.04, 0.74, '#8a8f95', u, 0, v, 6);
    for (let u = -3.3; u <= 3.4; u += 1.1) { stool(bu + u, bv - bd / 2 - 0.8); stool(bu + u, bv + bd / 2 + 0.8); }
    for (const v of [-0.8, 0.8]) { stool(bu - bw / 2 - 0.8, bv + v); stool(bu + bw / 2 + 0.8, bv + v); }
    R.person(bu - 1.8, bv - 0.9, bu - 1.8, 0, 2); R.person(bu + 2.2, bv + 0.9, bu + 2.2, 22, 4); // bartenders
    R.person(bu - 1.1, bv - bd / 2 - 0.8, bu - 1.1, bv, 1, true); R.person(bu + 2.2, bv - bd / 2 - 0.8, bu + 2.2, bv, 5, true);
    activity(R, bu + 0.6, bv - bd / 2 - 1.5, 'food', 'Order wings at the bar', 'A basket of Old Bay wings lands in front of you.');
    // ---- booths along the left wall, each under a framed Terps photo
    for (const v of [3.4, 7.2, 11, 14.8]) {
      for (const s of [-1, 1]) R.solid(1.7, 0.46, 0.5, '#7d1b1b', -11.9, v + s * 0.95).box(1.7, 0.7, 0.14, '#7d1b1b', -11.9, 0.46, v + s * 1.2);
      R.table(-11.9, v, 1.3, 1.0, oak);
      R.box(0.04, 0.6, 0.9, '#e9e3d7', -12.96, 2.0, v).box(0.03, 0.46, 0.76, ['#c8102e', '#ffd200', '#2b2e33', '#3f8a45'][Math.round(v) % 4], -12.93, 2.07, v);
      R.box(0.02, 0.8, 0.02, '#3a3f42', -11.9, 3.4, v).cyl(0.18, 0.2, '#f3b05a', -11.9, 3.2, v, 10);
    }
    R.person(-11.9, 2.45, -11.9, 3.4, 0, true); R.person(-11.9, 4.35, -11.9, 3.4, 3, true); R.person(-11.9, 10.05, -11.9, 11, 5, true);
    // ---- high-top dining by the front windows, and tonight's sign
    for (const u of [6.5, 10]) for (const v of [2.6, 5.4]) { R.cyl(0.45, 0.05, oak, u, 1.05, v, 12).cyl(0.06, 1.05, '#8a8f95', u, 0, v, 8).block(u - 0.4, v - 0.4, u + 0.4, v + 0.4); stool(u - 0.85, v); stool(u + 0.85, v); }
    R.person(10.85, 2.6, 10, 2.6, 2, true);
    R.sign('TRIVIA NIGHT  ·  TUESDAYS 8 PM', 8.2, 2.9, 0.08, 'S', 6, 0.6, { bg: '#1d1a19', fg: '#ffd200', font: '700 60px Arial, sans-serif' });
    R.sign("TERRAPIN'S TURF", -6, 2.9, 0.08, 'S', 5, 0.7, neon);
    R.solid(0.5, 0.75, 0.5, dark, 3.2, 1.6); R.person(3.2, 2.5, 0, 1, 4); // the bouncer and his stool
    // ---- the dance floor at the back right: lit tiles, a DJ booth, speakers and coloured lights
    const tiles = ['#c8102e', '#ffd200', '#2f5f9a', '#8a2fb0', '#e9e3d7'];
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) R.box(1.26, 0.03, 1.26, tiles[(i * 2 + j * 3) % 5], 6.2 + i * 1.3, 0.005, 14.9 + j * 1.3);
    R.solid(3.4, 1.15, 0.9, dark, 8.8, 21.2).box(1.2, 0.1, 0.5, '#8a8f95', 8.8, 1.15, 21.2).box(3.4, 0.5, 0.06, '#8a2fb0', 8.8, 0.5, 20.72);
    R.person(8.8, 21.75, 8.8, 15, 1);
    for (const u of [6.2, 11.4]) R.solid(0.8, 1.7, 0.7, '#111315', u, 21.3).cyl(0.26, 0.04, '#3a3f42', u, 1.1, 20.93, 12);
    for (let i = 0; i < 6; i++) R.box(0.3, 0.3, 0.3, tiles[i % 4], 6.4 + (i % 3) * 2.5, 3.75, 15.4 + Math.floor(i / 3) * 3);
    R.person(7.6, 16.4, 9, 17.5, 0); R.person(9.6, 17.6, 7.6, 16.4, 3); R.person(10.6, 15.6, 9, 17, 5); R.person(8.2, 18.9, 9.5, 17.6, 2);
    R.spot(9, 17.2, 'Dance', () => ({ title: 'Turf', text: 'You hit the dance floor. Nobody is watching. Probably.' }), 2.4);
    // ---- the low-lit lounge at the back left: couches round low tables, behind a rope
    R.rug(-7.5, 18.6, 7.5, 5.4, '#5a2a3c');
    const couch = (u, v, face) => { const s = face === 'N' ? 1 : -1; R.solid(2.4, 0.42, 0.9, '#2f3f5a', u, v).box(2.4, 0.5, 0.2, '#2f3f5a', u, 0.42, v + s * 0.35); };
    couch(-9.4, 20.9, 'N'); couch(-5.6, 20.9, 'N'); couch(-7.5, 16.6, 'S');
    R.table(-7.5, 18.8, 1.6, 0.8, dark, 0.42); R.box(0.12, 0.3, 0.12, '#3f7a45', -7.3, 0.42, 18.8);
    R.person(-9.4, 20.5, -7.5, 18.8, 4, true); R.person(-5.6, 20.5, -7.5, 18.8, 1, true);
    for (const u of [-11.2, -3.8]) R.cyl(0.05, 0.95, '#c79a3e', u, 0, 15.4, 8).cyl(0.16, 0.04, '#c79a3e', u, 0, 15.4, 10);
    R.box(7.4, 0.05, 0.05, '#7d1b1b', -7.5, 0.82, 15.4).block(-11.3, 15.3, -3.7, 15.5);
    R.sign('RESERVED', -7.5, 2.9, 21.92, 'N', 3, 0.5, neon);
    R.sign('FEAR THE TURTLE', 2, 3.0, 21.92, 'N', 5, 0.6, { bg: '#1d1a19', fg: '#ffd200', font: '700 72px Arial, sans-serif' });
    // the patio window, where you can order from outside
    R.box(0.06, 1.4, 3, '#1b2836', 12.96, 1.2, 9.5).box(0.4, 0.06, 3.2, oak, 12.8, 1.15, 9.5);
    plaque(R, 'PATIO ORDERS', 12.92, 9.5, 2.6, 'W', 3.0);
  },
};
