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
    activity(R, 8.8, 15.7, 'exam', 'Meet your professor', 'Your professor has the exam papers ready.');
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

export const eppley = {
  key: 'eppley', name: 'Eppley Recreation Center', w: 38, d: 29, h: 6.4, questRole: 'workout',
  floor: '#c6bca8', wall: '#ebe4d6', base: '#963a32',
  build(R) {
    R.counter(4.5,5.7,4.5,1.1); R.person(4.5,6.8,4.5,3,0);
    plaque(R,'MEMBER SERVICES',4.5,5,3.8);
    for (const u of [-4,-2,0]) R.solid(0.4,0.95,1.4,'#687377',u,6.5);
    R.glassWall(-8,4,-8,27,4);
    R.rug(-13.5,15,8.8,20,'#729fb3');
    for (const u of [-16,-14,-12,-10]) R.box(0.09,0.04,19.5,'#263c58',u,0.03,15);
    plaque(R,'NATATORIUM',-8,8,3.4,'E');
    R.rug(8.2,18.8,16,15,'#565858');
    // RecWell's suspended track overlooks the gym and weight room.
    R.box(17,0.23,2.2,'#757a7b',8.2,4.2,24.8);
    for (const u of [0.4,4.3,8.2,12.1,16]) R.box(0.08,1,0.08,'#5b6264',u,4.4,23.75);
    R.box(17,0.08,0.08,'#616668',8.2,5.4,23.75);
    for (const u of [5,10,15]) for (const v of [15,20]) {
      R.solid(1.2,0.23,2.25,'#353b41',u,v);
      R.box(1.1,0.6,0.2,'#525b63',u,0.55,v+0.9).box(0.16,0.65,0.16,'#50565a',u,0.15,v+0.8);
    }
    plaque(R,'FITNESS CENTER',9,28.87,4.5);
    activity(R,5,13.3,'workout','Start your workout','You claim an open treadmill.');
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
