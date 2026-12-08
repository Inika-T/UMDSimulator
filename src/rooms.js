import { esj, esjGround, clark, vanMunching, clarice, iribe, hornbake, mitchell, eppley, xfinity, turf } from './campus-rooms.js';
import { yahentamitsi, southCampus, north251 } from './dining-rooms.js';
// The rooms you can walk into (built by src/interiors.js). Room coordinates: u across, v in from the
// entrance wall (0 at the door), metres.
//
// A spot is something to press E at. `role` hands it to the game's quest logic for that building (game.js visitPlace):
// 'advisor', 'bookstore', 'dairy', 'food', 'meeting', 'laundry', 'bed'. `use` is the line you get when no quest wants it.
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const say = (title, lines) => () => ({ title, text: pick(lines) });

// ---------------------------------------------------------------- Adele H. Stamp Student Union
// Stamp visitor map, ground floor viewed from the southeast entry. The Book Center spans the south end.
const stamp = {
  key: 'stamp', name: 'Adele H. Stamp Student Union', short: 'Stamp', questRole: 'food',
  w: 38, d: 32, h: 4.8, entryU: -14, floor: '#d8cbb4', wall: '#f4efe6', base: '#76362a',
  welcome: 'The Book Center is by the entrance. Follow the food court to the Maryland Dairy and Hoff Theater.',
  build(R) {
    const banner = (text, u, v, width, face = 'N') => R.sign(text, u, 2.75, v, face, width, 0.44, { bg: '#7b3531', fg: '#fff3df', w: 512 });
    R.rug(-0.5, 7.9, 35, 2.6, '#bbae98');
    R.rug(4, 17, 5, 16.5, '#d2bd9d');
    // South storefront with book stacks, register and cap-and-gown rail.
    R.glassWall(-8,6,-0.5,6).glassWall(3,6,17.5,6);
    banner('UNIVERSITY BOOK CENTER', 8, 6.1, 6.6, 'S');
    for (const u of [5.5,9.5,13.5]) {
      R.solid(0.65,1.6,3.6,'#755a43',u,2.8);
      for (let shelf=0;shelf<3;shelf++) for (let j=0;j<7;j++)
        R.box(0.71,0.33,0.38,['#7d3333','#38516a','#486345','#b69861'][(shelf+j)%4],u,0.2+0.48*shelf,1.4+j*0.45);
    }
    R.counter(-3.6,3,3.3,0.9); R.person(-3.6,1.9,-3.6,5,0);
    R.box(2.8,0.08,0.08,'#7e8587',-7,1.6,3.2);
    for (let i=0;i<6;i++) R.box(0.36,1.1,0.16,'#202228',-8.1+0.44*i,0.48,3.2);
    R.spot(-3.6,4.3,'Shop at the bookstore',say('University Book Center',['A textbook costs more than your first car. You put it back gently.','You buy a Terps hoodie. It was not on your list. It never is.']),2.4,{role:'bookstore'});
    // Food vendors face one another on the two sides of the central seating area.
    for (const [u, shops] of [[9.7,['PANDA EXPRESS','QDOBA']],[-1.8,['UNION PIZZA','SUBWAY','CHICK-FIL-A']]]) {
      shops.forEach((name,i) => {
        const v = 12 + 4.45*i, face = u>0 ? 'W':'E';
        R.counter(u,v,1.45,3.7,'#9b7662','#e8dfce');
        banner(name,u+(u>0?-0.76:0.76),v,3.1,face);
      });
    }
    for (const u of [2.5,5.8]) for (const v of [12,16.5,21]) {
      R.table(u,v,1.4,1.0); R.chair(u,v-0.84,'S').chair(u,v+0.84,'N');
    }
    R.person(5.8,12.84,5.8,12,4,true);
    R.spot(8.2,16.45,'Grab food at the food court',null,2.15,{role:'food'});
    // East wing and its club table. The shop opens on the southeast cross-corridor.
    R.glassWall(-5,10,-5,15).glassWall(-5,18.5,-5,22);
    banner('STUDENT INVOLVEMENT SUITE',-5.1,16.8,4.8,'E');
    banner('THE UNION SHOP',-4.9,10,2.6);
    R.table(-9,15,2.4,0.9); R.person(-9,16,-9,13,3);
    R.spot(-9,13.6,'Talk to the student org adviser',say('Student organizations',['“There are over 800 clubs. Yes, there is one for that.”']),2.4);
    R.table(-13.6,20,2.6,1); R.person(-13.6,21,-13.6,16,4);
    R.spot(-13.6,18.6,'Stop at the club table',say('Club tabling',['You take a flyer to be polite. It is for a club that meets at 8 AM.']),2.2);
    R.counter(-12,7.9,2.6,0.9); R.person(-12,8.86,-12,6,1);
    R.spot(-12,6.6,'Ask at the information desk',say('Stamp information desk',['“The Hoff Theater? Down the hall. The movie is free. The popcorn is not.”']),2);
    // Dairy beside the Baltimore Room across the north lobby from the theater entrance.
    R.wall(-19,25,-8,25).wall(-5,25,-1.5,25);
    banner('BALTIMORE ROOM',-7,24.85,4.8);
    R.counter(0.9,27.4,3.8,1,'#eddbb8'); R.person(0.9,28.6,0.9,24,4);
    for (let i=0;i<6;i++) R.box(0.42,0.12,0.42,['#f6e3c0','#825632','#edaab4','#a7c491','#e3bc6b','#bb8064'][i],-0.6+i*0.57,1.06,27.3);
    banner('MARYLAND DAIRY',0.9,27,3.7);
    R.spot(0.9,25.9,'Order at the Maryland Dairy',say('Maryland Dairy',['One scoop of Fear the Turtle. It is gone before you reach the door.']),2.3,{role:'dairy'});
    R.wall(8,24.5,12,24.5).wall(15,24.5,18.9,24.5);
    banner('HOFF THEATER',13.5,24.35,4.1);
    for (const u of [10,12.5,15]) for (const v of [27,29.5]) R.chair(u,v,'S','#822f35');
    R.plant(16,8.5).plant(-16,24.3);
  },
};

// ---------------------------------------------------------------- Centreville Hall (your dorm)
// A Cambridge Community high-rise, ground floor: the lobby and front desk, the shared laundry room on the left and
// your room on the right. (Laundry Hostage uses `laundry`: the room's zone and where the clothes land.)
const centreville = {
  key: 'centreville', name: 'Centreville Hall', short: 'Centreville Hall', w: 24, d: 18, h: 3.6,
  floor: '#cbbfa8', wall: '#efe9dc', base: '#5a4636', ceiling: '#f7f4ee',
  welcome: 'Home. The laundry room is on your left, your room is on your right, and the elevator is still broken.',
  laundry: { zone: [-12, 6.2, -4.6, 18], pieces: [[-9.6, 9.4], [-6.6, 12.6], [-10.2, 14.4], [-7.4, 8.2]] },
  build(R) {
    const { w, d } = R, W = -w / 2, E = w / 2;
    // ---- lobby: front desk, mailboxes, couches and the TV, vending machine, the elevator
    R.counter(0, 9.4, 3.4, 0.9, '#5a4636', '#efe9dc');
    R.sign('FRONT DESK', 0, 0.6, 8.92, 'N', 2.2, 0.28, { bg: '#5a4636', fg: '#ffffff', font: '700 80px Arial, sans-serif' });
    R.person(0, 10.3, 0, 0, 3);
    R.spot(0, 8.2, 'Talk to the community assistant', say('Front desk', ['"Locked out again? That is the third time this week." They hand you the spare key.', '"Quiet hours start at 11." Someone upstairs drops what sounds like a bowling ball.', 'You pick up a package. It is the phone charger you ordered three weeks ago.']), 2.2);
    R.sign('CENTREVILLE HALL', 0, 3.0, d - 0.02, 'N', 5.4, 0.42, { bg: '#efe9dc', fg: '#5a4636' });
    // the elevator, in the middle of the back wall
    R.box(1.9, 2.3, 0.08, '#aeb3b8', 0, 0, d - 0.05).box(0.04, 2.3, 0.1, '#6f757c', 0, 0, d - 0.06).box(2.2, 0.16, 0.12, '#6f757c', 0, 2.3, d - 0.06);
    R.box(0.14, 0.2, 0.06, '#20262c', 1.25, 1.1, d - 0.05);
    R.spot(0, d - 1.4, 'Call the elevator', say('Elevator', ['OUT OF ORDER. The sign has been up since move-in. (The upper floors are not open yet.)', 'The elevator dings, opens an inch, and thinks better of it.']), 1.8);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) R.box(0.42, 0.3, 0.06, (i + j) % 2 ? '#b8a27a' : '#a8926a', 2.6 + i * 0.46, 1.0 + j * 0.34, d - 0.05);
    R.spot(3.3, d - 1.4, 'Check your mailbox', say('Mailboxes', ['One credit card offer and a flyer for a floor meeting that already happened.', 'A care package slip! It is for your roommate.']), 1.6);
    R.solid(2.6, 0.42, 0.95, '#6a4a3a', -1.6, 3.6); R.box(2.6, 0.5, 0.2, '#5a3f31', -1.6, 0.42, 3.95);
    R.solid(0.95, 0.42, 2.2, '#6a4a3a', -4.0, 4.4);
    R.box(1.6, 0.95, 0.08, '#15181c', -1.6, 1.3, 0.06).box(1.5, 0.85, 0.02, '#2f5f86', -1.6, 1.35, 0.11);
    R.spot(-1.6, 2.6, 'Watch the lounge TV', say('Lounge', ['Somebody left it on a cooking show. You watch a man make risotto for forty minutes.', 'Six people are watching the Terps game. You make it seven.']), 1.8);
    R.solid(1.0, 1.9, 0.8, '#b01f2e', 4.0, 0.5); R.box(0.7, 1.1, 0.04, '#20262c', 4.0, 0.6, 0.92);
    R.spot(4.0, 1.8, 'Use the vending machine', say('Vending machine', ['It takes your dollar and gives you nothing. You shake it. It gives you nothing, louder.', 'B4. The chips hang on the spiral. A second bag knocks both down. A good day.']), 1.6);
    R.plant(W + 0.8, 1).plant(E - 0.8, 1);

    // The residential facilities guide lists a shared kitchenette and lounge on this dorm's amenities page.
    R.counter(-10, 2.2, 3.1, 0.85, '#866c51', '#d3cbbb');
    R.box(0.82, 0.38, 0.48, '#b2b7bb', -10.9, 1.05, 2.2).box(0.59, 0.23, 0.04, '#37434a', -10.9, 1.12, 2.46);
    R.box(0.72, 0.05, 0.55, '#819499', -9.15, 1.05, 2.2);
    // ---- laundry room (west): washers on the west wall, dryers along the back, a folding table
    const lu = -4.6, lv = 6.2;
    R.wall(W, lv, -9.4, lv, '#dfe6ea').wall(-7.2, lv, lu, lv, '#dfe6ea').wall(lu, lv, lu, d, '#dfe6ea');
    R.sign('LAUNDRY', -8.3, 2.75, lv - 0.12, 'N', 1.8, 0.34, { bg: '#2d4a6a', fg: '#ffffff', font: '700 84px Arial, sans-serif' });
    R.rug(-8.3, 12.1, 7.2, 11.6, '#d6dde2');
    for (let i = 0; i < 4; i++) { const v = 8.2 + i * 1.5; R.solid(1.0, 1.0, 1.2, '#f4f6f7', W + 0.6, v); R.box(0.04, 0.5, 0.5, '#3c4a57', W + 1.12, 0.3, v); R.box(1.0, 0.2, 1.2, '#cdd3d8', W + 0.6, 1.0, v); }
    for (let i = 0; i < 4; i++) { const u = W + 2.4 + i * 1.3; R.solid(1.1, 1.9, 1.0, '#e6e9ec', u, d - 0.6); for (const y of [0.25, 1.15]) R.box(0.6, 0.6, 0.04, '#2c3640', u, y, d - 1.12); }
    R.table(-6.6, 10.4, 2.2, 1.0, '#e9e3d7', 0.9);
    R.box(0.6, 0.5, 0.45, '#7fb0d8', -6.2, 0.96, 10.4); // somebody else's basket, on the folding table
    R.spot(W + 3.0, d - 2.0, 'Check the dryers', say('Laundry room', ['All four dryers are taken. One has been "done" for two days.', 'You find a dryer sheet and a single quarter. Profit.', 'A note on dryer 3: "DO NOT TOUCH MY CLOTHES." You know what happens next.']), 2.2);

    // ---- your room (east): two beds, two desks, a fridge and the poster you swore you would hang straight
    const ru = 4.6, rv = 6.2;
    R.wall(ru, rv, 7.0, rv, '#efe9dc').wall(9.2, rv, E, rv, '#efe9dc').wall(ru, rv, ru, d, '#efe9dc');
    R.sign('0114 · YOUR ROOM', 8.1, 2.75, rv - 0.12, 'N', 2.1, 0.32, { bg: '#e21833', fg: '#ffffff', font: '700 80px Arial, sans-serif' });
    R.rug(8.3, 12.2, 3.2, 4.6, '#b8402a');
    for (const [u, hex] of [[E - 0.75, '#e21833'], [ru + 0.85, '#2d4a6a']]) {
      R.solid(1.2, 0.5, 2.3, '#8a6a48', u, d - 1.35); R.box(1.1, 0.16, 2.2, '#f4f1ea', u, 0.5, d - 1.35); R.box(1.1, 0.1, 1.5, hex, u, 0.62, d - 1.05); R.box(0.8, 0.14, 0.45, '#ffffff', u, 0.66, d - 2.2);
    }
    R.table(E - 0.65, 9.0, 0.9, 1.6, '#b08a5a').chair(E - 1.6, 9.0, 'W');
    R.box(0.5, 0.34, 0.03, '#20262c', E - 0.5, 0.8, 9.0, Math.PI / 2 - 0.2);
    R.table(ru + 0.75, 9.0, 0.9, 1.6, '#b08a5a').chair(ru + 1.7, 9.0, 'E');
    R.solid(0.6, 0.85, 0.6, '#e9ecef', E - 0.5, 11.2);
    R.box(0.04, 1.3, 1.0, '#e21833', E - 0.03, 1.5, 13.4).box(0.05, 0.9, 0.7, '#ffd200', E - 0.04, 1.7, 13.4);
    R.box(1.6, 1.3, 0.05, '#bcd6e4', 8.3, 1.2, d - 0.04); // the window between the beds
    R.spot(E - 1.7, d - 1.6, 'Flop onto your bed', say('Your room', ['You lie down for five minutes. It is now tomorrow.', 'Your roommate is not here. You play your music out loud like an animal.', 'You stare at the ceiling and do the math on how many classes you can skip. Zero. The answer is zero.']), 2.0);
    R.spot(E - 1.5, 9.0, 'Sit at your desk', say('Your desk', ['You open the textbook. You open your phone. The textbook loses.', 'You write half an essay and reward yourself with a three-hour break.']), 1.6);
  },
};

export const ROOMS = [esj, esjGround, stamp, yahentamitsi, centreville, southCampus, north251, clark, vanMunching, clarice, iribe, hornbake, mitchell, eppley, xfinity, turf];
