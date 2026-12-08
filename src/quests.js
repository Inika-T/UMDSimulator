// Quest data: the year pools, curse quests, Diamondback crossword riddles and the senior trivia final.
// Rules and per-frame checks live in game.js; this file is only what the quests are.

// Each semester deals from its year's pool: 3 in Fall, 4 in Spring (solo and lobbies alike). The starred quests (star:
// true, the ones picked as the most fun) are dealt first, then the other new quests, and the easy ones (filler: true)
// only when nothing else is left. No quest comes back in a later year: each kind is dealt in one year only.
// q: { id, title, kind, ...params }. hint: a line under the title in the quest list.
export const POOLS = [
  [ // freshman
    { id: 'f-cross', title: 'Solve the Diamondback crossword', kind: 'crossword', tier: 'easy' },
    { id: 'f-tour', star: true, title: 'Crash a campus tour on an e-scooter', kind: 'tour', hint: 'The tour loops around McKeldin Mall. Press E next to a parked e-scooter.' },
    { id: 'f-dare', star: true, title: 'Circle dare: walk a lap around the Circle of Failure', kind: 'dare', laps: 1, hint: 'Stay off the brick circle, on foot, all the way round. Step on the bricks and the dare fails; touch the black middle and you are cursed. A glowing student near the Circle shows the way: follow them.' },
    { id: 'f-henson', title: 'Find the Muppets creator', kind: 'henson', hint: 'Go say hi to Kermit and his creator. They\'re near Stamp.' },
    { id: 'f-shuttle', title: 'Catch the Shuttle-UM', kind: 'shuttle' },
    { id: 'f-rub', filler: true, title: "Rub the McKeldin Testudo's nose for luck", kind: 'rub', statue: 'McKeldin' },
    { id: 'f-y', filler: true, title: 'Grab a meal at The Y', kind: 'interact', at: 'y' },
    { id: 'f-stamp', filler: true, title: 'Find your way to Stamp', kind: 'visit', at: 'stamp', r: 25 },
    // back from main
    { id: 'f-football', star: true, title: 'Go to a football game at SECU Stadium', kind: 'game', at: 'secu', secs: 30, fallOnly: true, hint: 'Game day! Scan in at the student gate (E) and stay in the student section for the game.' },
    { id: 'f-waitlist', title: 'Waitlist Warrior: get into CMSC131', kind: 'waitlist', at: 'iribe', course: 'CMSC131', start: 47, hint: 'Mash T to refresh Testudo (any refresh might get you in), or have your advisor sign you in: advising is at the Iribe Center.' },
    { id: 'f-heist', title: 'Take a cookie and an apple to go from The Y', kind: 'heist', at: 'y', hint: 'Go into The Y. The swipe checker stands at the desk right of the door, and the to-go station is on your left. Grab both (E) while they look away, then walk back out the door.' },
    { id: 'f-beach', title: 'Find La Plata Beach', kind: 'beach', steps: [
      { title: 'Upperclassmen keep talking about "the beach". Start in the Heritage courtyard behind Pyon-Chen Hall', kind: 'archgo' },
      { title: 'Walk through the Pyon-Chen archway to the beach, on foot', kind: 'archwalk' },
    ] },
    { id: 'f-fair', title: 'First Look Fair: sign up for 3 clubs on McKeldin Mall', kind: 'fair', need: 3, fallOnly: true, hint: 'The Mall is lined with club tables. E at a table to sign up.' },
    { id: 'f-laundry', title: 'Laundry Hostage: rescue your clothes', kind: 'laundry', steps: [
      { title: 'Someone dumped your laundry out of the dryer. Get to the laundry room at your dorm', kind: 'laundry' },
      { title: 'Pick up your clothes (E). All of them', kind: 'laundrypick' },
    ] },
    { id: 'f-scoot', filler: true, title: 'Ride an e-scooter 400 m', kind: 'ride', mode: 'scooter', dist: 400, hint: 'E next to a parked e-scooter.' },
  ],
  [ // sophomore
    { id: 's-thief', star: true, title: 'Catch a squirrel thief', kind: 'thief', speed: 4.4, hint: 'Carry something in your bag near the trees. When a squirrel grabs it, chase it down.' },
    { id: 's-turtle', title: 'FEAR THE TURTLE at a Ludwig Field soccer game', kind: 'turtle', hint: 'Be at Ludwig Field and press E right after the Terps score. Not before.' },
    { id: 's-dairy', title: 'Maryland Dairy ice cream run', kind: 'dairy' },
    { id: 's-251', title: 'Late-night food at 251 North', kind: 'interact', at: 'y251' },
    { id: 's-south', filler: true, title: 'Eat at South Campus Dining Hall', kind: 'interact', at: 'south' },
    // back from main
    { id: 's-football', star: true, title: 'Homecoming game at SECU Stadium', kind: 'game', at: 'secu', secs: 30, fallOnly: true, hint: 'Scan in at the student gate (E) and stay in the student section.' },
    { id: 's-flyers', title: 'Flyer Gauntlet: cross McKeldin Mall without taking 3 flyers', kind: 'gauntlet', steps: [
      { title: 'Go to the McKeldin Library end of the Mall', kind: 'gauntlet' },
      { title: 'Cross the Mall on foot to the far end. 3 flyers and you start over', kind: 'gauntrun' },
    ] },
    { id: 's-rush', title: 'Rush week: walk down Fraternity Row', kind: 'visit', at: 'fratrow', r: 35 },
    { id: 's-bike', filler: true, title: 'Bike 800 m across campus', kind: 'ride', mode: 'bike', dist: 800, hint: 'E next to a parked bike.' },
  ],
  [ // junior
    { id: 'j-library', title: 'Library crawl: McKeldin, Hornbake and the Michelle Smith library, before midnight', kind: 'crawl', mp: 'race' }, // (the junior board's race in a lobby)
    { id: 'j-eppley', title: 'Find Eppley Recreation Center and get a workout in', kind: 'interact', at: 'eppley', hint: 'North Campus, next to La Plata Beach. Walk up to the front doors.' },
    { id: 'j-volley', star: true, title: 'Pickup volleyball at La Plata Beach: win a game to 5', kind: 'volley', need: 4.4, ret: 0.5, spike: 0.15, hint: 'E at the south end of the west court to join. Get under the ball before it lands (the yellow ring). Sprint for the far ones.' },
    { id: 'j-fair', title: 'Career fair at Xfinity Center', kind: 'interact', at: 'xfinity' },
    { id: 'j-esj', title: 'Group project meeting at ESJ', kind: 'interact', at: 'esj', hint: 'Edward St. John, on the north side of the Mall. Your group is in the study room off the lobby (E at the table).' },
    // back from main
    { id: 'j-vmh', filler: true, title: 'Case competition at Van Munching Hall', kind: 'interact', at: 'vanmunching' },
    { id: 'j-clarice', filler: true, title: 'Rehearsal at The Clarice', kind: 'interact', at: 'clarice' },
    { id: 'j-skate', filler: true, title: 'Skate 500 m', kind: 'ride', mode: 'skate', dist: 500, hint: 'Press 2 to drop your board and hop on.' },
  ],
  [ // senior (the trivia final is added to the last semester on its own)
    { id: 'n-t7', star: true, title: 'Rub all 7 Testudos', kind: 'rubbed7' },
    { id: 'n-huey', star: true, title: 'The helicopter rumor', kind: 'huey', steps: [
      { title: 'Find the helicopter: "a black Huey hides in the trees by the Manufacturing Building on Regents Drive"', kind: 'hueyfind' },
      { title: 'Climb into the cockpit and try to start it', kind: 'hueystart' },
    ] },
    { id: 'n-fight', star: true, title: 'Fight the biggest squirrel on campus', kind: 'fight', base: 0.4 },
    { id: 'n-fountain', star: true, title: 'Senior tradition: be in the McKeldin fountain at midnight', kind: 'midnight', timed: true, hint: 'Exactly 12:00 AM. The clock is under the minimap.' },
    { id: 'n-corner', filler: true, title: 'Celebrate 21 at Cornerstone', kind: 'interact', at: 'cornerstone' },
    { id: 'n-looneys', filler: true, title: 'Last call on Route 1', kind: 'interact', at: 'looneys' },
    // back from main
    { id: 'n-fly', title: 'Fly the jetpack over McKeldin Library', kind: 'fly', at: 'mckeldin', hint: 'J for the jetpack, Space to climb. Get well above the roof.' },
    { id: 'n-turf', star: true, title: "Fishbowl Friday at Terrapin's Turf with James and Leeann", kind: 'turf', hint: "They're by the door on Knox Road. Press E to share a fishbowl with them (🎲)." },
  ],
];
// A pool in the order it should be dealt: starred quests, then other new quests, then fillers, each group shuffled.
// rng: a () -> [0, 1) source (the lobby server passes its own).
export function dealOrder(list, rng = Math.random) {
  const mix = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return [...mix(list.filter((q) => q.star && !q.filler)), ...mix(list.filter((q) => !q.star && !q.filler)), ...mix(list.filter((q) => q.filler))];
}
// how a quest ranks in that order (0 starred, 1 other new, 2 filler)
export const dealTier = (q) => (q.filler ? 2 : q.star ? 0 : 1);
// Freshman Fall always opens with these: your first offering (which a squirrel snatches), then the chase.
export const INTRO_QUEST = { id: 'f-first-offer', title: 'Leave your first offering for Testudo', kind: 'intro', intro: true, steps: [
  { title: 'Find something to offer: pick a flower on the Mall, or grab something off the free shelf in McKeldin', kind: 'pickfirst' },
  { title: 'Leave it at the McKeldin Testudo (O)', kind: 'offer', statue: 'McKeldin' },
] };
export const CHASE_QUEST = { id: 'f-chase', title: 'Bonus · Catch the squirrel that stole your offering', kind: 'thief', event: true, speed: 4.6, scripted: true, hint: 'Follow the yellow marker near the McKeldin Testudo. Huss (R) to catch the squirrel.' };
export const TRIVIA_QUEST = { id: 'n-trivia', star: true, title: 'Final exam: UMD trivia', kind: 'trivia', at: 'mckeldin', hint: 'At the McKeldin Library doors. 4 of 5 right to pass.' };

// Bonus quests: they only show up while their moment lasts (event: true) and they're optional. The semester ends
// when every regular quest is done; an open bonus quest just goes away with it.
// Which bonus quests a semester can bring (Freshman Fall first). They take turns, so each one comes up in at most two
// semesters out of the eight and never two semesters running; its own chance and moment still apply. The squirrel
// chase (Freshman Fall) and Senior Year Panic (your last semester) are on top of this.
export const BONUS_PLAN = [
  [], ['snow', 'fire'],          // freshman
  ['pool', 'chipotle'], ['am8', 'shrine'],   // sophomore
  ['fire'], ['pool', 'am8'],     // junior
  ['chipotle'], ['snow', 'shrine'],        // senior
];
export const bonusOn = (sem, kind) => !!BONUS_PLAN[((sem % BONUS_PLAN.length) + BONUS_PLAN.length) % BONUS_PLAN.length]?.includes(kind);
// 8 AM Survival: offered at the start of a semester's day (before UNTIL o'clock) with CHANCE. The class is a
// building MIN_D to MAX_D metres away (straight line); you get d / SPEED + SLACK seconds, which is a brisk walk with
// some sprinting, around corners. A bike or e-scooter makes it easy. Coffee or a snack on the way costs STOP s.
export const AM8 = { CHANCE: 0.5, UNTIL: 8.5, MIN_D: 200, MAX_D: 650, SPEED: 2.8, SLACK: 20, STOP: 10, CLASSES: ['iribe', 'clark', 'vanmunching', 'clarice'] };
export const AM8_QUEST = { id: 'e-8am', title: 'Bonus · 8 AM Survival', kind: 'am8', event: true };
export const AM8_LINES = {
  start: ['Your alarm did not go off. Class starts at 8:00. You are in pajamas. RUN.', 'You wake up at 7:59 to a group chat that just says "quiz today??". No time to change.'],
  win: ['You slide into the last seat as the professor says "Good morning." Nobody mentions the pajamas.', 'You make it. Your pajama pants have turtles on them. A classmate nods in respect.'],
  lose: ['You walk in at 8:14 in pajamas. The professor stops mid-sentence and waits for you to sit down.', 'The door is locked: quiz in progress. You walk back home in your pajamas.'],
};
// Finals Shrine: during finals week (the last FROM_WEEK..14 weeks of a semester) leave Testudo at McKeldin a snack,
// a textbook or a candle. It's a normal offering (it counts toward the 3 for the shield) plus LUCK luck.
export const SHRINE = { FROM_WEEK: 13, LUCK: 2, ITEMS: ['textbook', 'candle'] };
export const SHRINE_QUEST = { id: 'e-shrine', title: 'Bonus · Finals Shrine: leave McKeldin Testudo a snack, a textbook or a candle', kind: 'shrine', statue: 'McKeldin', event: true, hint: 'O at the statue. The free shelf in McKeldin has textbooks and candles; dining halls hand out snacks.' };
// Snow Day Rumor: Spring semester only, while it's still winter (Jan-Feb). Rolled once (CHANCE) after FROM of the
// semester. Everyone says class is canceled; check your email at the kiosks outside the 3 nearest of PLACES. The
// email never comes. Rumors repeat every RUMOR_EVERY seconds (random in the range) while it's open.
export const SNOW = { CHANCE: 0.6, FROM: 0.06, PLACES: ['stamp', 'iribe', 'clark', 'vanmunching', 'clarice', 'y', 'south', 'mitchell'], RUMOR_EVERY: [25, 40] };
export const SNOW_QUEST = { id: 'e-snow', title: 'Bonus · Snow Day Rumor: check your email at 3 kiosks', kind: 'snow', event: true };
export const SNOW_RUMORS = [
  'A guy in shorts and a Canada Goose jacket swears class is canceled. "My RA said so."',
  'Overheard by Stamp: "The president is literally typing the email right now."',
  'Someone on the Mall: "If it sticks by noon they HAVE to cancel." It is not sticking.',
  'Your group chat: 47 messages, all screenshots of a weather app.',
  'A grad student walks by: "They never cancel. I have been here six years."',
];
export const SNOW_EMAILS = [
  'Inbox: "Reminder: your parking permit expires soon." Nothing about snow.',
  'Inbox: a Diamondback newsletter and a club asking you to table. Still nothing.',
];
export const SNOW_END = 'UMD Alert: "The University is OPEN and operating on a normal schedule. Please use caution on walkways." Classic.';
// Senior Year Panic: your last semester only. Job fair, cap and gown, degree audit. Finishing it takes BONUS seconds
// off your graduation time (the leaderboard score).
export const PANIC = { BONUS: 60 };
export const PANIC_QUEST = { id: 'e-panic', title: 'Bonus · Senior Year Panic', kind: 'panic', event: true, steps: [
  { title: 'Find the job fair at Van Munching Hall (E)', kind: 'panic', at: 'vanmunching', line: 'You hand out four résumés and get one LinkedIn request. A recruiter says "great handshake." Progress.' },
  { title: 'Pick up your cap and gown at the bookstore in Stamp (E)', kind: 'panic', at: 'stamp', spot: 'bookstore', line: 'The gown is three sizes too big. The cap does not fit any human head. Perfect.' },
  { title: 'Get your degree audit signed by your advisor at the Iribe Center', kind: 'panic', at: 'iribe', line: 'Your advisor squints. "You need one more gen-ed." Long pause. "...Just kidding. Signed. Congratulations."' },
] };
// Flyer Gauntlet: club tablers line McKeldin Mall in staggered rows (every SLOT m along it, at the W offsets across,
// alternating). A tabler who sees you within LUNGE m steps out at SPEED m/s (up to LEASH m from the table); within
// TOUCH m you've got a flyer. MAX flyers and you start over. On foot, and on the Mall, the whole way.
// A tabler covers LEASH + TOUCH (7.2 m) each way and the rows' gaps never line up, so you have to weave.
export const GAUNTLET = {
  SLOT: 36, W: [[-40, -20, 0, 20, 40], [-50, -30, -10, 10, 30, 50]], END: 22, LUNGE: 9, SPEED: 3.2, LEASH: 6, TOUCH: 1.2, MAX: 3,
  CALLS: ['Come here!', 'I have free stuff for you!', 'You look like someone who needs a tiny frisbee.', 'Free pizza! Well, a flyer about free pizza.', 'Please take one. I printed 400.'],
};
export const FLYER_LINES = [
  'The Quidditch club. They have brooms. You have a flyer.',
  '"Do you like a cappella?" You now have a flyer for four a cappella groups.',
  'A sophomore in a suit hands you a flyer for a crypto club. "It\'s basically free money."',
  'The Ultimate Frisbee team throws the flyer at you. It lands perfectly.',
  'Free pizza Thursday! (It is a flyer for a 6-hour hackathon.)',
  'Someone dressed as Testudo gives you a flyer. You can\'t say no to Testudo.',
  'The juggling club. You take the flyer to make the eye contact stop.',
];
// Dining Hall Heist (no interior: the swipe checker stands at The Y's door). Their gaze sweeps ±SWEEP rad over PERIOD
// s; they see HALF rad either side of it, out to RANGE m. Seen at the station or carrying the goods: CAUGHT_T s of
// lecture and it all goes back. Get ESCAPE m from the door with both and the cookie is your snack.
export const HEIST = { SWEEP: 1.25, PERIOD: 7, HALF: 0.5, RANGE: 10, CAUGHT_T: 20, ESCAPE: 25, GRAB_R: 2.2, STATION: 5 };
// First Look Fair: the tables are the Flyer Gauntlet's, but nobody chases you. E at `need` different tables.
export const FAIR_LINES = [
  'Club Running. "We do 3 miles on Tuesdays and get bagels after." You are in for the bagels.',
  'The Diamondback is looking for writers. You put your name down for the crossword desk.',
  'Terrapin Trail Club: hiking, climbing, a kayak trip in October. Signed up.',
  'Maryland Robotics. They have a robot that hands out the pen. You sign with the robot\'s pen.',
  'An a cappella group sings your name back to you in four-part harmony. You sign up out of respect.',
  'The Board Game Club meets Fridays in Stamp. You are now on a mailing list forever.',
  'Club Ultimate tosses you a disc. You catch it. "You are on the B team."',
  'Terp Thon: a dance marathon for the kids. You sign up and immediately regret nothing.',
];
export const HEIST_CAUGHT = [
  '"Did you SWIPE in?" The swipe checker makes you put it all back and explains the meal plan for twenty seconds.',
  '"Sweetie. I saw that." You put the cookie back. They keep talking about dining dollars for a while.',
];
// Dorms (residence halls, by name) for the fire alarm and the laundry room
export const DORMS = /^((Hagerstown|Elkton|Ellicott|Anne Arundel|Cumberland|Cambridge|Centreville|Chestertown|Bel Air|Denton|Easton|Montgomery|Carroll|Wicomico|Caroline|Dorchester|St\. Mary's|Queen Anne's|Somerset|Washington|Howard|Baltimore|Frederick|Harford|Prince George's|Cecil|Kent|Calvert|Allegany|Charles|Garrett|Talbot|Annapolis|Oakland|Prince Frederick|Pyon Chen|Johnson-Whittle) Hall|South Campus Commons \d|Courtyard \d+)$/;
// 1 AM Fire Alarm: rolled between FROM and UNTIL (hours after midnight; the day ends at 2 AM). Within NEAR m of a dorm, rolled once (CHANCE)
// a semester. GET_OUT s to reach the assembly area (OUT m out from the dorm, R m across), then stay WAIT s. Back
// within IN m of the dorm, or more than R + LEAVE m away, and you fail.
export const FIRE = { CHANCE: 0.6, NEAR: 30, OUT: 26, R: 12, GET_OUT: 25, WAIT: 30, IN: 5, LEAVE: 12, FROM: 0.5, UNTIL: 1 };
export const FIRE_QUEST = { id: 'e-fire', title: 'Bonus · 1 AM Fire Alarm', kind: 'fire', event: true };
export const FIRE_LINES = {
  start: ['BEEEP BEEEP BEEEP. The fire alarm. Of course it is. Everyone shuffles out in blankets.', 'The alarm goes off. Somebody yells "WHO MADE POPCORN" down the hall.'],
  win: ['All clear. It was burnt popcorn. It is always burnt popcorn.', 'The firefighters leave. Your RA thanks everyone for "being so patient." You were not.'],
  inside: 'You went back inside before the all-clear. Your RA writes you up.',
  away: 'You wandered off. Your RA marks you missing and sends a very long email.',
  late: 'You never made it to the assembly area. Your RA is not amused.',
};
// Laundry Hostage (you live in Centreville Hall: the clothes are on its laundry room floor and the sock is outside the
// front door; without that interior, the old way): PIECES pieces scattered SPREAD m around the laundry room door; the last one is a sock, and when
// you get within SNATCH m of it a squirrel runs off with it. Catch the squirrel.
export const LAUNDRY = { SPREAD: [4, 14], SNATCH: 6, PIECES: ['hoodie', 'jeans', 'T-shirt', 'towel', 'sock'] };
// La Plata Beach: through the Pyon-Chen Hall archway (its spec feature gives the passage) from the Heritage courtyard.
// You have to be in the passage (within W m of its line) and come out more than OUT m past the beach end, on foot.
export const BEACH = { NEAR: 9, W: 4, OUT: 3, BACK: 4 };
export const BEACH_LINES = {
  win: 'La Plata Beach! There is no water. There has never been water. It is a lawn with two volleyball courts and a hundred people in sunglasses acting like it is the Outer Banks.',
  wheels: 'The archway is a walk-through. Off the wheels and walk it.',
};
// Pickup volleyball on La Plata Beach's west court (you play the south half). The other side hits the ball to a spot on
// your half; it hangs in the air REACT + d / need seconds (d = how far the spot is from you, need from the quest:
// 4.4 m/s is between a walk and a sprint, 4.9 is nearly a full sprint), so every ball is reachable if you go at once.
// Be within REACH m when it lands and you dig it back; they return it with the quest's ret chance, else it's your point.
// A return is a spike with the quest's spike chance: SPIKE times as fast and flatter, so the far ones get away.
// First to TO wins. Leave the court (LEAVE m) or get on wheels and you forfeit.
export const VOLLEY = { TO: 5, SPIKE: 1.6, REACT: 0.65, JITTER: 0.25, REACH: 1.7, ARC: 4.2, BACK_T: 1.1, PAUSE: 1.6, LEAVE: 16, NEAR: 4, AIM: 3, BUILD: 150 };
export const VOLLEY_LINES = {
  join: ['Two guys in matching tank tops wave you over. "We need a fourth." Your partner is on their phone.', 'A pickup game needs one more. Your partner is wearing jeans. In the sand. Good luck.'],
  club: ['The club team is out here practicing. "Sure, play us." They are smiling in a scary way.'],
  dig: ['Nice dig.', 'You bump it back. Your forearms are bright red.', 'Sand in your shoes, ball over the net.', 'You get a hand on it. It goes over. Somehow.'],
  point: ['They hit it into Denton. Your point.', 'Their spike goes into the net. Your point.', 'They argue about whether it was in. It was out. Your point.', 'Their setter trips. Your point.'],
  spiked: ['SPIKED. Right at your feet. Their point.', 'Their hitter yells "SEND IT" and buries it. Their point.', 'You see the spike coming. Your legs do not. Their point.'],
  miss: ['It lands right next to you. Their point.', 'You dive and come up with a mouthful of sand. Their point.', 'Your partner yells "MINE" and does not move. Their point.'],
  win: 'You win {us}–{them}. They ask if you are on the club team. You say "not yet".',
  lose: 'You lose {us}–{them}. "Good game," they say, already looking for someone better. E for a rematch.',
  forfeit: 'You walked off the court. The game goes on without you.',
};
// Pool Day at Eppley: the Outdoor Aquatic Center is open the first weeks of the Fall semester (before FALL_UNTIL of it)
// and the last weeks of Spring (from SPRING_FROM). Rolled once (CHANCE) per semester while it's open. Swim SWIM m in the
// pools.
export const POOL = { CHANCE: 0.7, FALL_UNTIL: 0.2, SPRING_FROM: 0.8, SWIM: 50 };
export const POOL_QUEST = { id: 'e-pool', title: 'Bonus · Pool Day: swim 50 m at the Eppley outdoor pool', kind: 'pool', event: true, hint: 'In through the bathhouse archway behind Eppley, then swim laps.' };
export const POOL_LINES = {
  open: 'The Eppley outdoor pool is open. It is 90 degrees and you have a 2 PM. Choose wisely.',
  win: "Fifty meters. The lifeguard nods at you. You feel like you could sprint across campus.",
  closed: 'The outdoor pool closed for the season. Your goggles go back in the drawer.',
};
// Late-night Chipotle: from FROM o'clock (10 PM) the craving hits. Get to the Chipotle in the College Park Shopping
// Center (its shopfront, src/downtown.js) before it closes at midnight: within R m of the door.
export const CHIPOTLE = { FROM: 22, R: 5, SHOP: 'CHIPOTLE' };
export const CHIPOTLE_QUEST = { id: 'e-chipotle', title: 'Bonus · Late-night Chipotle run', kind: 'chipotle', event: true, hint: 'Chipotle is in the College Park Shopping Center on Route 1, just south of Knox Road. Get to its door before midnight.' };
export const CHIPOTLE_LINES = {
  start: ['It is 10 PM and the dining halls are closed. You need a burrito bowl. Chipotle closes at midnight.', 'Your roommate texts: "chipotle run??" It is 10 PM. You are already putting on shoes.'],
  win: ['The line is out the door and every single person is a Terp. You get the bowl. Guac was extra. Worth it.', 'They are out of chicken, steak and fajita veggies. You get a bowl of rice, beans and regret. Still counts.'],
  closed: 'Midnight. Chipotle is closed. You eat a granola bar from the bottom of your backpack.',
};
export const CURSE_QUESTS = [
  { id: 'c-advising', title: 'Circle of Failure: see your advisor at the Iribe Center', kind: 'interact', at: 'iribe', advising: true },
  { id: 'c-retake', title: 'Circle of Failure: retake the exam at Iribe', kind: 'retake', at: 'iribe', hint: 'A 🎲 roll, 70% plus luck.' },
  { id: 'c-id', title: 'Circle of Failure: you lost your ID. Get a new one at the Mitchell Building', kind: 'interact', at: 'mitchell' },
];
export const ADVISOR_LINES = [
  'Your advisor leans back. "Honestly? Everyone steps in it once. You are going to be fine."',
  '"An extra semester is not the end of the world. Have you considered a minor in something fun?"',
  'Your advisor shows you a four-year plan that somehow still works. You leave feeling lighter.',
];
// Waitlist Warrior: each refresh (T) moves your number by one of STEPS, and has a LUCKY chance (+LUCK_PER per luck
// point) of someone dropping the class right then. Reaching #0 gets you in too, but the walk drifts upward.
export const WAITLIST = { STEPS: [-3, -2, -2, -1, -1, -1, 0, 1, 2, 3, 6], LUCKY: 0.02, LUCK_PER: 0.003 };
export const WAITLIST_JUMPS = [
  'Someone with priority registration just cut the line. You hate seniors.',
  'The page logs you out mid-refresh. You log back in. The number went up.',
  'Testudo shows a spinning turtle for ten seconds. When it stops, you are further back.',
];
export const RETAKE = { base: 0.7, beg: 0.5 };
export const BEG_LINES = {
  win: ['You go to office hours and walk through what went wrong. Your professor gives you a makeup problem set. You pass it.', 'You ask for one more shot and show your corrected work. "That is what I wanted to see." It counts.'],
  lose: ['Your professor is with another student. "Office hours are on the syllabus. Come back then."', 'You have not looked at what you got wrong yet. "Go over the exam first, then come see me." Try again later.'],
};

// Diamondback crossword: the clue's answer is a place; go there and press E. key: an interaction target.
export const RIDDLES = {
  easy: [
    { at: 'stamp', clue: 'Named for the university\'s first dean of women, this is where the whole campus eats, meets and tables.' },
    { at: 'y', clue: 'A dining hall whose name comes from the Piscataway language and means roughly "a place to go eat".' },
    { at: 'iribe', clue: 'Named for an Oculus VR co-founder, this curvy glass building is home to computer science.' },
    { at: 'south', clue: 'Pancakes all day at this dining hall. The Circle of Failure is right next door.' },
    { at: 'xfinity', clue: 'Where the Terps play basketball. On career fair day it is all booths and free tote bags.' },
    { at: 'clarice', clue: 'Named for Clarice Smith, this is where music, theatre and dance students rehearse.' },
  ],
  hard: [
    { at: 'vanmunching', clue: 'Business students pitch here, in a hall named for the family that brought Heineken to America.' },
    { at: 'clark', clue: 'Engineers meet in a hall named for an alum whose company built half of Washington.' },
    { at: 'y251', clue: 'A number, a direction, and chicken tenders after dark.' },
    { at: 'mitchell', clue: 'Lose your ID, fix your registration or pay your bill: it all happens in this building just past the east end of the Mall.' },
    { at: 'iribe', clue: 'Virtual reality money, very real computer science.' },
    { at: 'stamp', clue: 'Adele would want you to grab a coffee and join a club.' },
  ],
};

// Senior trivia: 5 drawn at random, 4 right to pass. Only facts we are sure of.
export const TRIVIA = [
  { q: 'What kind of animal is Testudo?', a: ['A diamondback terrapin', 'A snapping turtle', 'A box turtle', 'A sea turtle'] },
  { q: 'In what year was the university founded?', a: ['1856', '1807', '1892', '1920'] },
  { q: 'What was the university first called?', a: ['Maryland Agricultural College', 'College Park Institute', 'Maryland State Normal School', 'Terrapin College'] },
  { q: 'What are UMD\'s colors?', a: ['Red, white, black and gold', 'Red and white', 'Black and gold', 'Red, black and silver'] },
  { q: 'What is the name of the student newspaper?', a: ['The Diamondback', 'The Shell', 'The Terrapin Times', 'The Mall Street Journal'] },
  { q: 'Which athletic conference did Maryland join in 2014?', a: ['The Big Ten', 'The ACC', 'The Big East', 'The SEC'] },
  { q: 'In what year did Maryland men\'s basketball win the national championship?', a: ['2002', '1999', '2006', '2010'] },
  { q: 'In what year did Maryland women\'s basketball win the national championship?', a: ['2006', '2002', '2014', '1989'] },
  { q: 'Which Muppets creator, a UMD alum, is remembered with a statue (with Kermit) outside Stamp?', a: ['Jim Henson', 'Frank Oz', 'Fred Rogers', 'Walt Disney'] },
  { q: 'Which Google co-founder graduated from UMD?', a: ['Sergey Brin', 'Larry Page', 'Eric Schmidt', 'Sundar Pichai'] },
  { q: 'What is the name of UMD\'s fight song?', a: ['Maryland, We\'re All Behind You', 'Fear the Turtle', 'Hail to the Terps', 'Go Terps Go'] },
  { q: 'Before it became Maryland Stadium (now SECU Stadium), what was the football stadium called?', a: ['Byrd Stadium', 'Terrapin Field', 'Cole Field', 'Testudo Stadium'] },
  { q: 'What is the name of UMD\'s big campus-wide open house held every spring?', a: ['Maryland Day', 'Terp Fest', 'Testudo Day', 'Shell Day'] },
  { q: 'Which "Seinfeld" co-creator is a UMD alum?', a: ['Larry David', 'Jerry Seinfeld', 'Jason Alexander', 'Julia Louis-Dreyfus'] },
];
export const TRIVIA_N = 5, TRIVIA_PASS = 4;
