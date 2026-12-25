// The Controls popup: every key and what it does, then how a semester works.
const KEYS = [
  ['W A S D', 'Move (camera-relative)'],
  ['Mouse', 'Look (click the game to capture the mouse)'],
  ['Shift', 'Sprint / go faster'],
  ['Hold R', 'Huss while moving on foot, push a skateboard, pedal a bike, throttle an e-scooter, or repeatedly boom forward with the jetpack. Release to stop boosting.'],
  ['S', 'Skateboard, e-scooter or bike: brake'],
  ['Space', 'Jump · random skateboard trick · jetpack thrust'],
  ['E', 'Use the nearby action shown on screen. In open space, ride your skateboard or pick it up.'],
  ['J', 'Jetpack on, hold to thrust (it comes off by itself when you land)'],
  ['1 – 5', "Walk · skateboard (anywhere) · e-scooter · bike (both: stand next to a parked one) · jetpack. The key of the mode you're in puts you back on foot"],
  ['I', 'Show controls for your current ride'],
  ['O', 'Leave an offering at a Testudo (your snack first, else the oldest thing in your bag)'],
  ['F', 'Eat your snack (or food from your bag) before a squirrel gets it'],
  ['T', "Refresh Testudo while you're on a waitlist (mash it)"],
  ['Q', 'Show or hide quests'],
  ['M', 'Campus map, with a Return to McKeldin button (every 30 s)'],
  ['B', 'Return to campus (only when you are off the map)'],
  ['Esc', 'Pause (in a lobby: the lobby menu; the campus keeps going)'],
  ['L', 'In a lobby: the waiting room and its settings, or the lobby menu once the game is on'],
  ['Enter · Tab · G', 'In a lobby: chat · hold for the scoreboard · give your snack or oldest item to the player next to you'],
  ['X · K · Z', 'In a lobby, facing another player: punch (three in a row knocks them down) · kiss · pick them up. Carrying: Z drops them, X throws them'],
  ['Space (carried)', 'On someone\'s head: jump off'],
];

function KeyRow({ keys, does }) {
  return <><span>{keys}</span><span>{does}</span></>;
}

export function Controls() {
  return (
    <>
      <h2>Controls</h2>
      <div className="keys">{KEYS.map(([k, d]) => <KeyRow key={k} keys={k} does={d} />)}</div>
      <p>Each semester is one long day, 8 AM to 2 AM. Rub a Testudo's nose for luck (the first 3 rubs each semester count), which raises the odds of every 🎲 roll. Offerings use up an item from your bag and earn Testudo's blessing; make 3 in one semester and Testudo shields you from the Circle of Failure once. Finish every quest before the semester runs out. Eight semesters means graduating on time. Stay away from the middle of the Circle of Failure by South Campus Dining Hall.</p>
    </>
  );
}
