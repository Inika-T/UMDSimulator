# Sound

Everything you hear is generated in the browser with the Web Audio API. There are no audio files. Sound and music
each have an on/off button on the title screen, and the Settings screen has a volume slider for each.

## Where it lives

| File | What it is |
| --- | --- |
| `src/sound.js` | The engine: audio context, three buses (effects, ambience, music), a soft limiter, `play`, `playAt` (placed in the world), `loop`, volumes. |
| `src/audio/synth.js` | Building blocks: tones, filtered noise, FM bells, swells, rings, a small reverb, and the noise buffers. |
| `src/audio/fx.js` | The one-shot effects (about 90) and `playFx`, which applies the loudness trims. |
| `src/audio/levels.js` | Generated loudness trims. Rewrite with `node tools/soundcheck.mjs --calibrate`. |
| `src/audio/loops.js` | Continuous voices: wheels, jetpack, wind, bus engine, scooter motor, trees, crowd, traffic, fountain, crickets, room tone. |
| `src/audio/surface.js` | What the ground is made of at a spot, read from the painted terrain colours. Also indoor floors. |
| `src/audio/music.js` | The generative background music. |
| `src/soundscape.js` | Per frame: decides which footsteps, loops, ambience and music you hear from what you are doing and where you are. |

## What makes a sound

**You.** Footsteps for the ground under you: grass, pavement, asphalt, brick, sand, gravel, snow (in winter), fallen
leaves (in fall), shallow water, and indoor wood or tile. Sprinting steps are heavier. Jumps, landings (louder the
harder you land, and they change with the surface), swimming strokes, tumbling and getting back up, the splash into
water.

**Your ride.** The skateboard drops with a clack, rolls with a surface-dependent rumble and slab clicks, pops on an
ollie and clacks on landing. The e-scooter has a motor whine, the bike has tyre hum and a chain tick, and both clunk
when you hop on and off. The jetpack has an ignition, a continuous engine (rumble, roar, hiss and whine that follow
the thrust and how fast you rise), a puff when you cut it, and the R boom with a crack. Wind rushes past once you go
fast (the bike at top speed, a long jetpack fall), matching the wind streaks on screen.

**The world.** Wind in the trees, birds by day (placed around you), crickets at night, a crowd murmur where students
gather, road traffic (and an occasional horn from a car held up in front of you), the McKeldin fountain (louder and
panned as you get close), the Shuttle-UM's engine, brakes, doors and stop chime, the stadium crowd on game days
(cheers and a whistle on a score), a far-off bell at 9, noon, 3 and 6, a room tone indoors, doors opening and closing
as you enter and leave buildings, students bumped flying, squirrels (chitter, squeak, nibble, snatch), volleyball
hits and the soccer and football crowds.

**Interface and quests.** Every toast has a sound chosen from its title (`TOAST_FX` in `src/ui.js`): a quest done, a
step, a finished semester, graduation, a failed one, a pickup, eating, an offering, rubbing Testudo (and a sparkle
for luck), a groan, the fire alarm siren, the 8 AM alarm, a squirrel stealing, cheers, a referee whistle, a page
turning, laundry, the ice cream jingle, the bus door, someone joining or leaving a lobby, a gift. Anything else
chimes by kind (good, bad, warn, tick). Menu buttons click, the map rustles. Fanfares lower the music for a moment.

**Other players.** Punches, kisses, picking up, dropping, throwing, a knockout and chat messages. Punches, kisses and
carries are placed where the other player is.

## Music

Calm and loopy, following the in-game time of day:

- **Day** (7:00 to 5:30 pm): a major key at 84 BPM, soft pad, bass, a drifting electric-piano melody and a light shaker.
- **Evening** (5:30 to 9 pm): slower (68 BPM), warmer, sparser, more room.
- **Night:** a minor key at 58 BPM, long pads, a few high bells, no percussion.

Each bar is a chord (a pad, a bass note, and a pentatonic melody that stays on the chord). The mood changes on a bar
line. Indoors the music is muffled and quieter. Notes are scheduled slightly ahead on a timer, so it keeps going when
the tab is in the background.

## Checking and tuning

`node tools/soundcheck.mjs` renders every effect, footstep surface, loop and music mood offline in headless Chromium
and checks each for silence, bad values, clipping and runaway length. It writes WAV files to `tools/sounds-out/`
(git-ignored) so you can listen to them. After changing an effect, run it with `--calibrate` first to refresh
`src/audio/levels.js`. `tools/test.mjs` also checks that every sound name the game asks for exists, and that the
surface classifier gets the painted colours right.
