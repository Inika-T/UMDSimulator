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
| `src/soundscape.js` | Chooses landing sounds, ride sounds, ambience and music based on what you are doing and where you are. |

## What makes a sound

**You.** Walking and running are quiet. Landings get louder with impact and sound different on grass, pavement,
asphalt, brick, sand, gravel, snow, fallen leaves and indoor floors. You also hear jumps, swimming strokes, crashes,
getting back up and splashes into water.

**Your ride.** The skateboard drops with a clack, rolls with a surface-dependent rumble and slab clicks, pops on an
ollie and clacks on landing. The e-scooter has a motor whine, the bike has tyre hum and a chain tick, and both clunk
when you hop on and off. The jetpack makes a soft electric whir that rises in pitch with thrust and climb speed.
It has an ignition sound, a puff when you cut it and a crack when you trigger the R boom. Wind rushes past once you
go fast, matching the wind streaks on screen.

**The world.** Crickets chirp outdoors from 8 pm to 5 am in short bursts with long pauses, outside snowy conditions.
You also hear wind in the trees, birds by day (placed around you), a crowd murmur where students gather, road
traffic (and an occasional horn from a car held up in front of you), the McKeldin fountain (louder and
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

The soundtrack is generated jazz with swung rhythms and a soft, lo-fi mix. It follows the in-game time of day.

- **Day** (7 am to 5:30 pm) plays at 84–90 BPM with electric piano, walking bass and swung brushes.
- **Evening** (5:30 to 9 pm) plays at 74–80 BPM with a rounder two-note bass, soft brushes and fewer melody notes.
- **Night** (9 pm to 7 am) plays at 70–74 BPM with minor progressions, sustained chords, a soft kick and a rim click.

Each eight-bar chorus repeats a four-bar progression and varies the key and tempo. Electric-piano voicings move
smoothly between chords, with occasional pentatonic phrases. Tape wobble and quiet vinyl crackle run underneath.
The first chorus uses the current mood, and later changes take effect at the next chorus. Indoors the music is
muffled and quieter. The timer schedules notes slightly ahead. After a long mute, playback continues from the next
unscheduled step.

## Checking and tuning

`node tools/soundcheck.mjs` renders every effect, landing surface, loop and music mood offline in headless Chromium
and checks each for silence, bad values, clipping and runaway length. It writes WAV files to `tools/sounds-out/`
(git-ignored) so you can listen to them. It also checks that the title music starts in the nighttime mood and resumes
cleanly after a long mute. After changing an effect, run it with `--calibrate` first to refresh
`src/audio/levels.js`. `tools/test.mjs` also checks that every sound name the game asks for exists, and that the
surface classifier gets the painted colours right.
