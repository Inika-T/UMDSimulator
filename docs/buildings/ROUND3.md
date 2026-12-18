# Round 3: queue and orchestrator state

Started 2026-12-15 at Kerry's request: research photos and floor plans, make outlines accurate, line up in-game
shots with real photos, run critic loops, and log every building touched for Kerry's manual audit
(`AUDIT_LOG.md`). Agent brief: `ROUND3_BRIEF.md`. The coordinator commits verified tasks on `buildings` as Kerry,
without a co-author trailer, and pushes to origin (Inika-T/UMDSimulator) after each commit.

## December 17 handoff for Claude

Both jobs interrupted on December 16 reached their checkpoints on buildings. Check the first line of the progress files before dispatch. The old cutoff lists below are historical.

- p4-east-campus-critfix completed its fix pass and independent review. Seven comparisons in .audit/<id>/crit-east.jpg. For 24942439 use the newer verified/ render in its dossier. AVW broadly matches. Zupnik and Gate House need clearer views. CSIC glazing, Wind Tunnel signage and the fire station arch remain open. Do not count these as seven complete visual matches.
- p4-nce-research, p4-nce-spec and p4-nce-render completed the first ten named buildings. All ten received independent review and render checks. Eight have partial source coverage. No repeat research sweep. See r3/progress/p4-nce-render.md for reference files, cameras and comparisons. Remaining gaps include the Animal Science tower location, Clark roof height and west entrance, and unphotographed elevations. The Atlantic arcade, Public Health steps and Physical Sciences through route have walking clearance regression tests.
- Keep the two-worker limit and one browser at a time. Use scripts for measurements and source checks. Reserve visual judgment for photos, geometry and critique. Check for an existing schedule before resuming any hourly loop.

- West-campus follow-up: all 11 crit-fix1 comparisons saved, then 11 new views plus four framing and entrance rechecks. The Inn walkway is open, and the Services Center and Marriott courtyard approaches passed the collision tests. See p4-west-pairs.md and p4-west-reshoot.md. The Architecture and Inn entrance viewpoints still need identification. Do not treat the full set as photo matches.
- Next dispatch: check the remaining named north-campus-east specs for missing dossiers, then advance north-campus-west in the T4 queue. Reuse evidence before fetching more. All December 17 render checks used local assets. The headless server logged a resource 404 during the captures, but all listed images were saved and inspected.

## Historical December 15 resume at 6 p.m. Eastern

Kerry's queued Claude prompt asks for the efficiency changes now recorded here. Use this file as the source for
dispatch. In the existing session, check the active model with `/model` and select Sonnet if the session retained
Opus. The repository default is Sonnet. At the first tick, compare `CronList` with the rules here. Replace the
old Round 3 hourly task if its prompt still assigns every research job to Haiku or retries the denied push. Keep
one hourly task on the existing cadence and within Kerry's original week. Its prompt only needs to say
“Read docs/buildings/ROUND3.md, reconcile current work, and advance the next eligible task.”

At cutoff the five interrupted workers were T2a, T2b, T2c and both halves of H3. Check the diff and the named
dossiers before continuing any of them. T1's independent critique is already committed (`46e26a5`).
H1 and the H2 audio redesign are committed (`a00199d`, `d5df416`).

Codex verified the H1 steps with walking controls in both directions. The H2/guide follow-up
(`74f773c`) fixes a late music restart, the first chorus at night and the floating “Follow me” tag.
The normal title switches and music slider passed in Chromium. The sound checker passed 102 renders and a
40-second mute/resume regression. Start with the detailed dossier status for the lower-priority jobs below.

## Rules for the orchestrator (read on every loop tick)
- Every worker keeps docs/buildings/r3/progress/<task-id>.md (see ROUND3_BRIEF.md "Progress log"). On each tick and
  after any usage reset: list progress/*.md whose FIRST line is not `Status: done` (check `head -1`, not grep over the whole file), and re-dispatch each from its
  `Next step` with the same task id. Commit + push the progress logs together with the work at every checkpoint.
- After a usage reset, dispatch on the FIRST tick (don't let stacked ticks idle).
- Use Sonnet for coordination, interpreting photos and plans, implementation, and independent visual critique.
  Use the project `building-source-finder` (Haiku) only for a specific missing URL or labeled measurement.
  For well-specified small structures, Haiku can translate verified dimensions into the existing spec format.
  Run inventory lookups, measurement, rendering and spec checks with the existing tools.
- Trial two active workers total, one browser job at a time. Give each an independently finishable building or
  evidence gap. Reuse the worker's saved evidence across research, spec and render. Keep the critic independent.
- Never two agents writing the same `src/bldg/specs/<zone>.js` at once. Research agents only write dossiers.
- Per building pipeline: research -> spec -> render check -> critic -> (if any "must fix") spec+render fix once ->
  done. Log each step in AUDIT_LOG.md and tick it here.
- Check the changed zone after spec edits. Before committing the batch, use `node tools/checkspecs.mjs --quiet`.
  Record completed checks once. A source-only handoff needs a source check.
- Workers checkpoint evidence and render paths in the dossier at each completed stage. Return one line per
  building with ID, result, evidence path, blocker and next action. Keep the detailed critique in the dossier.
  After interruption, continue at the first missing step. Check whether a previously blocked source has a
  genuinely different alternative before assigning more searches.
- At the end of a usage window, record buildings that passed photo/render review, repeat research passes and
  unfinished tasks. When coordinator context grows large, compact at a batch boundary with queue IDs, evidence
  paths and unresolved items. The queue and dossiers carry the detailed state.
- Skip on purpose: Iribe Center (684949095) and its vestibule (698370196), McKeldin Library (23408799, hand-built),
  the McKeldin fountain. Check `src/landmarks.js`/`src/stadium*` before speccing a stadium/landmark id that might
  be hand-built (e.g. 980371045).

## Kerry's standing guidance (2026-12-15)
Take your time on every audit and aim for the best accuracy. But no incredible detail: keep the low-poly style so
the game is not laggy (few parts, merged geometry, no tiny ornaments).

## Queue (status: todo / running / done; owner = agent name)

### P0 framework
- [x] T0 tools (done: sidebyside.mjs, off-campus zone +16 inventory ids, far specs render as-is): `tools/sidebyside.mjs`; `off-campus` zone (schema ZONES, inventory extra entries for named
      apartment complexes near campus incl. `far` ones, renderer handles far specs); shoot.mjs default out dir to
      this session's scratch.

- [x] T0b tools/r3fetch.mjs: OSM outline + measured edges, aerial mosaic with outline, facilities photo (done)

### P0.5 Kerry's high-priority edits (2026-12-15)
- [x] H1 McKeldin Library entrances: brick-paved plaza past the Testudo statue, stairs DOWN to McKeldin Mall (elevation dip), check other entrances; brick-bordered planters with bushes on both sides of Testudo; remove the extra bench on the right side of the sundial circle (the one not in the ring). (done; pedestal colour + wall tier go to H3)
- [x] H2 audio: jetpack -> quieter whirring; background music -> generated jazz/lo-fi at similar loudness; remove walking footstep sounds; night crickets much sparser. (done: jet loop -12 dB whir, lo-fi jazz score within 2 dB, steps removed, crickets sparse)
- [x] H3 (critique, fixes and re-shoots done; small open items in dossiers: Health Center doorcase/pitch, Marshall W glazing, Worcester chimney; open: ESJ centre block (Kerry), marshallScreens trim, Chapel per-facade windows) (include: Testudo pedestal tan stone, McKeldin stone base greyer/rusticated, taller Mall-edge wall with lower tier) AFTER the currently running audits (T1, T2a, T2f, T3a) and H1: a very scrutinizing accuracy audit of every building around McKeldin Mall (mckeldin-mall zone + frontages): research, render line-ups, critic, fixes. Do this before P2b onwards.

- [x] H4 (done; walk test passed) (TOP PRIORITY, Kerry 2026-12-16) ESJ west entrance walkway. Kerry: "leave the main entrance to ESJ as is.
      The main sidewalk perpendicular to the entrance of ESJ should be straight, no changes in elevation. Instead, the
      stairs should be perpendicular at the top, but then turn to face the same direction (west), and the dip in the
      ground past the railing should be lower to accommodate. Validate through pictures and floor plans."
      Plan: research (photos, aerial, plans) to confirm the layout -> then edit esjWest in src/bldg/custom/mckeldin-mall.js
      (+ src/grades.js / terrain if the dip needs lowering) AFTER the H3 fix worker releases mckeldin-mall files ->
      render line-up + walk test both ways. Keep the portal/plinth/vestibule (main entrance) unchanged.
- [x] H5 (done in 5783653; revert with `git revert 5783653`) (Kerry 2026-12-16, after H4) Lower ESJ's central block (part 1, ~17 m) to the researched height and move the
      approved west signs + glassBox with it so the entrance still looks the same. Must be revertible: do it in its
      OWN commit (nothing else in it), record the old values in the commit message and the ESJ dossier.

- [x] H6 (done; confirm with Kerry) (TOP PRIORITY, Kerry 2026-12-17, task h6-brb-entrance) Biosciences Research Building r9681971_1730
      entrance: "the hollow section is correct but blocked by a solid wall that shouldn't be there. U shape you can
      walk into, bushes on either side, bike racks. Find a picture online and redesign."

### P1 University View (Kerry: "looks wrong")
- [x] T1 (garage verified not mirrored; entrance moved SE; optional: real arch, cream strips) University View r20447084_1737 + University View II r20447086_1739 (north-campus-east)

### P2 off-campus / apartment complexes
- [x] T2a (done; Tempo N bays need Kerry: filled N court OK?) Route 1 north: The Varsity r8676516_1725, Tempo r19050997_1733, Alloy r9674475_1728, Spellman House 375608495 (north-campus-east)
- [x] T2b (render-checked; optional: Hub cages/canopy/mural, CP Towers bays)
- [x] T2c (render-checked) Aspen Heights 1301797596 + 1184662014 (south-hill-west); The Domain r9621713_1726 (west-campus)
- [x] T2d (SCC 1-7 render-checked; optional tower caps, SCC 7 stepped wings) South Campus Commons 1-4 (south-campus: r9681950_1729, 23972962, 23987843, 23987842) and 5-7 (south-hill-west: 23891608, 23891618, 24942304)
- [x] T2e (render-checked; Smith Manor + Baltimore Ave fronts lack photos) Leonardtown (east-mall-clarice 23988742-23988745 + south-east 23988747/49/58), Smith Manor 613049571, Discovery House 1462831192
- [x] T2f initial build. New operator photos recovered for Parkside, The Courtyards and Vie Towers despite the
  earlier listing-site blocks. See the three dossiers for identified views and remaining coverage. The other
  complexes are Mosaic at Metro 246733766, The Six 746394054/1495231797/1495231798, Monument Village 495571846
  and Attick Towers 224818358. Their independent critiques remain open.

### P3 unspecced campus buildings (167; 45 over 150 m2) by zone, large first
- [x] T3a initial build and independent critique. One fix pass remains for the garage gateway and arcade, the
  clubhouse front canopy and the maintenance bay grouping. Use the findings and photo limits in the three dossiers.
- [~] T3b (7 large specced + render-checked; small sheds generic) south-hill-west (60): Rosenbloom Hillel 26367663, Hope Lutheran 26366694, LDS Institute 26367231, Campus Drive Substation 384614322, 613935073 (school), r20447091_1743, 613935425, then the rest
- [x] T3c (simple specs render-checked; Campus Village Shoppes demolished 2024: ask Kerry) north-campus-east (39): 1499355458, 1499355466, 1499355507, 302528826, 612767790, ... then the rest
- [~] T3d (retail strips specced, unrendered; Route 1 fronts still unphotographed; small sheds todo) south-campus (16) + south-east (11): Knox Rd / Route 1 retail 93686054, 93685970, 93686055, 93685963, 78456669, 78456671, 78456668, 697162281, then the rest
- [x] T3e (simple specs render-checked) stamp-hornbake (16; check 980371045 is not hand-built), east-mall-clarice (7), west-campus (11), north-campus-west (3)

### P4 re-verify the 420 existing specs (outline + dimensions vs plans/photos), zone by zone
- [~] T4 per zone (mckeldin-mall done via H3; engineering-iribe DONE (fixed, critiqued, critique fixes + line-ups; small open items in dossiers); stamp-hornbake DONE (small open items in dossiers); west-campus comparison follow-up complete (gaps in dossiers); east-campus critique fix pass complete (gaps above), north-campus-east first ten reviewed (see Dec 17 handoff); Nyumburu + Bubble next candidates), named/large first: mckeldin-mall, engineering-iribe (skip Iribe), stamp-hornbake, west-campus,
      east-campus, north-campus-east, north-campus-west, south-campus, south-hill-west, east-mall-clarice, athletics,
      south-east

## Orchestrator log
- 2026-12-15: local `buildings` was old pre-rewrite history with no unique commits; reset to origin/main
  (origin/buildings was already merged into main). Brief, queue, audit log written. Installed /sharpen and
  /reframe (cursor/plugins pstack) as personal skills for Kerry.
- 2026-12-15 6 p.m. resume: old hourly task replaced with the short prompt. Dev server was killed by the system for
  low memory (1.1 GB free): no browser/render jobs until memory recovers. Relaunched H3 west + east research
  (no browser). Uncommitted partial spec edits from interrupted T2a/UV (north-campus-east.js, custom) and T2c
  (south-hill-west.js, west-campus.js) are left in the tree for their reconcile+render workers.
- H3 rear/side photo gaps (15 Mall buildings): a building-source-finder run hit its 6-turn cap and then reported
  "source unavailable" for all 15 from the old dossiers, not from its own searches (flagged unreliable, not
  recorded). Gaps still OPEN. Retry in batches of 2-3 buildings per source-finder run.
- Source-finder retry (Taliaferro): none found, searches listed; Marie Mount/Symons not reached (6-turn cap fits
  ~1 building per run). Rear-facade gaps parked as low priority; render line-ups may settle heights instead.
- Tool bug: tools/r3fetch.mjs facilities.jpg matched SCC 7 (24942304) to umd.io place 281 (a garden apartment);
  the spec's 981 is right. Prefer the building number already in the spec's sources when present.
- RAM recovered to 2.4 GB; dev server restarted. Next free slot: ONE render worker. Render backlog order:
  (1) north-campus-east: reconcile partial T2a/UV edits, render Route 1 apts + University View, apply UV critique;
  (2) McKeldin Mall line-ups + deferred fixes; (3) T2c Aspen/Domain reconcile + render; (4) south-campus renders.
- 2026-12-15 evening: Claude Code restarted (hourly task, workers and dev server lost; task re-created). H3 west
  render + McKeldin leftovers done. T3d partial (usage limit, reset 11 p.m.). Dev server killed again by the system
  for low memory (1.6 GB free): no browser jobs until memory recovers.
- 23:20: dispatched (no browser) the south-hill-west + west-campus spec pass (T2c reconcile, SCC 5-7, T3b) and an
  independent critic for the Route 1 apartments + University View from existing side-by-sides.
- ~00:00 12-16: both workers (south-hill-west spec pass, north-campus-east fix pass) stalled 600 s with no edits
  (specs still valid). Free RAM ~1 GB of 15.5 (Kerry's browser/apps use most). Down to ONE small worker (Aspen +
  Domain reconcile, Read/Edit only). Re-dispatch north-campus-east fix pass and SCC 5-7/T3b specs after it.
- 12-16 ~01:00: retail spec worker (T3d, clusters 93686054 + 78456669) stalled with no edits; free RAM 0.5 GB.
  RULE until Kerry frees memory: do not dispatch when free RAM < 1.0 GB (workers stall); re-dispatch T3d spec first
  when it recovers, then render backlog once >= 2 GB (restart dev server then).
- 12-16 late morning: RAM back to 2.7 GB. Dev server restarted. Dispatched T3d retail spec (retry, no browser) and
  the north-campus-east render worker (University View mirroring check + verify Route 1 custom geometry).
- Note for render workers: shoot.mjs takes `--camrel "x,y,z,tx,ty,tz"` (relative y), not `--cam ... --camrel`.
- Lesson: "unspecced" lists must check ALL zone files (checkspecs duplicates), not just the inventory zone's file
  (inventory zone mismatches: e.g. 1499355469 lives in athletics.js, 23545796 too).
- Render-worker lesson (H3 critic): place --camrel at the PHOTO's viewpoint distance (most photos are 20-40 m from
  the facade at ~1.7 m eye height); a camera 46-150 m back can't be judged. Also: shared brick palette reads
  orange-red vs brown-red photos — candidate global tweak (ask Kerry; affects every building).
- 12-16: push fixed. The repo moved to https://github.com/Inika-T/UMDSimulator (old ayushj15234 remote is
  read-only for KerryLuo). origin now points there; buildings pushed (9ab1c5e..5e7cf6b, fast-forward). Push after
  each commit again. Inika main is 2 commits ahead (analytics), not merged into buildings.
- Note: shoot.mjs does not create the browser lock itself (r3fetch does); render workers must create/delete
  the lock file around each shoot.mjs run as the brief says.
- 12-16 ~14:30: usage limit (reset 18:10) cut the west-campus fix worker (no edits) and east-campus research (no
  dossier). Stacked hourly ticks after the reset did not dispatch until 21:23: relaunched both. Lesson: on the first
  tick after a reset, re-dispatch immediately.
- 12-16 21:30: PAUSED by Kerry. Stopped the west-campus fix worker and east-campus research (neither had saved
  edits), deleted the hourly task, stopped the dev server. To resume: re-create the hourly task and dispatch
  west-campus fix + render (dossiers ready) and east-campus research.
- 12-16 22:55: RESUMED by Kerry, with mandatory per-task progress logs (docs/buildings/r3/progress/). RAM 8.4 GB.
- 12-17 02:15: after the 02:10 reset. Codex (during the limit) finished: east-campus critique fixes, NCE research +
  spec + render (10 buildings), west-campus real-vs-game pairs + reshoots (54d318b, ca59919, 6515f85). Its local
  review tool (tools/building-review.js, review-ids.json, serve.mjs --review) is left uncommitted on purpose.
  Dispatched: p4-nce-critic, p4-ncw-research. Remaining P4 zones after these: south-campus, south-hill-west,
  east-mall-clarice, athletics, south-east.
- 12-17: NCE critique done (e6404b9). NEXT when RAM >= 1 GB and a slot frees: p4-nce-critfix (apply the 10 NCE
  critiques + line-ups at the critic's --camrel). RAM was 0.4 GB at the time.
- 12-17: p4-ncw-research done: 7 North Campus dorms (specced in north-campus-east.js) + Diner, 251 North, CYC.
  Floor-count fixes from drf.umd.edu. NEXT fix pass covers both the NCE critique and these dorms (all in
  north-campus-east.js) + north-campus-west.js — one worker.
- 12-17: p4-north-fix done (dorm floor counts, limestone pavilions, Oakland tower, partial NCE critique fixes).
  Many NCE critique items still open (Yahentamitsi glass pavilion + grade mound waits on src/grades.js, which
  someone else is editing). Remaining P4 zones: south-campus, south-hill-west, east-mall-clarice, athletics, south-east.
